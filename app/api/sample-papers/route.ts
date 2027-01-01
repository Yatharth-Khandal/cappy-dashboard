import { z } from 'zod';
import { getCurrentStudentGrade, getCurrentStudentId, gradeMismatchMessage } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { generatePaper, PaperGenerationError, paperRequestSchema } from '@/lib/paperGenerator';

export const dynamic = 'force-dynamic';

const requestSchema = paperRequestSchema;

export async function GET(): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const grade = await getCurrentStudentGrade(studentId);
    if (!grade) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const papers = await getDb().generatedPaper.findMany({
      where: { studentId, classLevel: grade.classLevel },
      orderBy: { createdAt: 'desc' },
      select: { id: true, classLevel: true, subject: true, difficulty: true, chaptersJson: true, totalMarks: true, durationMinutes: true, kind: true, title: true, createdAt: true },
    });
    return Response.json({ papers: papers.map((paper) => ({
      id: paper.id,
      classLevel: paper.classLevel,
      subject: paper.subject,
      difficulty: paper.difficulty,
      chapters: JSON.parse(paper.chaptersJson) as string[],
      totalMarks: paper.totalMarks,
      durationMinutes: paper.durationMinutes,
      kind: paper.kind,
      title: paper.title,
      createdAt: paper.createdAt,
    })) });
  } catch {
    return Response.json({ error: 'Failed to load saved papers' }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const grade = await getCurrentStudentGrade(studentId);
    if (!grade) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid paper settings' }, { status: 400 });
    if (parsed.data.classLevel !== grade.classLevel) {
      return Response.json({ error: gradeMismatchMessage(grade.classLevel) }, { status: 403 });
    }
    const generated = await generatePaper(parsed.data);
    const paper = await getDb().generatedPaper.create({
      data: {
        studentId,
        classLevel: grade.classLevel,
        subject: generated.subject,
        difficulty: generated.difficulty,
        chaptersJson: JSON.stringify(generated.chapters),
        totalMarks: generated.totalMarks,
        durationMinutes: generated.durationMinutes,
        sectionsJson: JSON.stringify(generated.sections),
        kind: 'paper',
        title: `Class ${grade.classLevel} ${generated.subject} · ${generated.totalMarks} Marks`,
      },
      select: { id: true, classLevel: true, subject: true, difficulty: true, totalMarks: true, durationMinutes: true, createdAt: true },
    });

    return Response.json({
      id: paper.id,
      metadata: { ...paper, chapters: generated.chapters, questionCount: generated.sections.reduce((sum, section) => sum + section.questions.length, 0) },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof PaperGenerationError) return Response.json({ error: error.message }, { status: 400 });
    if (error instanceof z.ZodError) return Response.json({ error: 'Invalid paper settings' }, { status: 400 });
    return Response.json({ error: 'Failed to generate sample paper' }, { status: 500 });
  }
}
