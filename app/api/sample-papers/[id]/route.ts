import { z } from 'zod';
import { getCurrentStudentGrade, getCurrentStudentId, gradeMismatchMessage } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { PaperSection } from '@/lib/paperGenerator';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: { id: string };
}

const routeParamsSchema = z.object({ id: z.string().min(1).max(128) });

export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const grade = await getCurrentStudentGrade(studentId);
    if (!grade) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const parsedParams = routeParamsSchema.safeParse(params);
    if (!parsedParams.success) return Response.json({ error: 'Invalid paper id' }, { status: 400 });

    const paper = await getDb().generatedPaper.findUnique({ where: { id: parsedParams.data.id } });
    if (!paper || paper.studentId !== studentId) return Response.json({ error: 'Paper not found' }, { status: 404 });
    if (paper.classLevel !== grade.classLevel) {
      return Response.json({ error: gradeMismatchMessage(grade.classLevel) }, { status: 403 });
    }
    let sections: PaperSection[];
    let chapters: string[];
    try {
      sections = JSON.parse(paper.sectionsJson) as PaperSection[];
      chapters = JSON.parse(paper.chaptersJson) as string[];
      if (!Array.isArray(sections) || !Array.isArray(chapters)) throw new Error('Invalid paper data');
    } catch {
      return Response.json({ error: 'Saved paper data is invalid' }, { status: 500 });
    }
    return Response.json({
      paper: {
        id: paper.id,
        classLevel: paper.classLevel,
        subject: paper.subject,
        difficulty: paper.difficulty,
        chapters,
        totalMarks: paper.totalMarks,
        durationMinutes: paper.durationMinutes,
        kind: paper.kind,
        title: paper.title,
        createdAt: paper.createdAt,
        sections,
      },
    });
  } catch {
    return Response.json({ error: 'Failed to load paper' }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const parsedParams = routeParamsSchema.safeParse(params);
    if (!parsedParams.success) return Response.json({ error: 'Invalid paper id' }, { status: 400 });

    const result = await getDb().generatedPaper.deleteMany({ where: { id: parsedParams.data.id, studentId } });
    if (result.count === 0) return Response.json({ error: 'Paper not found' }, { status: 404 });
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: 'Failed to delete paper' }, { status: 500 });
  }
}
