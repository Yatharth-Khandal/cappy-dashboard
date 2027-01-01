import { getCurrentStudentGrade, getCurrentStudentId, gradeMismatchMessage } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export async function GET(request: Request): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const grade = await getCurrentStudentGrade(studentId);
    if (!grade) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const params = new URL(request.url).searchParams;
    const subject = params.get('subject')?.trim();
    const chapter = params.get('chapter')?.trim();
    const type = params.get('type')?.trim();
    const difficulty = params.get('difficulty')?.trim();
    const sourceType = params.get('sourceType')?.trim();
    const search = params.get('search')?.trim();
    const classLevelParam = params.get('classLevel');
    if (classLevelParam && classLevelParam.trim()) {
      const requestedClassLevel = Number(classLevelParam);
      if (!Number.isInteger(requestedClassLevel) || requestedClassLevel < 1 || requestedClassLevel > 12) {
        return Response.json({ error: 'Invalid classLevel' }, { status: 400 });
      }
      if (requestedClassLevel !== grade.classLevel) {
        return Response.json({ error: gradeMismatchMessage(grade.classLevel) }, { status: 403 });
      }
    }

    const db = getDb();
    const where = {
      classLevel: grade.classLevel,
      ...(subject ? { subject } : {}),
      ...(chapter ? { chapter } : {}),
      ...(type ? { type } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(sourceType ? { sourceType } : {}),
      ...(search ? {
        OR: [
          { questionText: { contains: search } },
          { chapter: { contains: search } },
          { answerText: { contains: search } },
        ],
      } : {}),
    };

    const [questions, allQuestions] = await Promise.all([
      db.question.findMany({ where, orderBy: [{ subject: 'asc' }, { chapter: 'asc' }], take: 200 }),
      db.question.findMany({
        where: { classLevel: grade.classLevel },
        select: { subject: true, chapter: true, type: true, difficulty: true, sourceType: true },
      }),
    ]);

    return Response.json({
      classLevel: grade.classLevel,
      questions,
      filters: {
        subjects: uniqueSorted(allQuestions.map((question) => question.subject)),
        chapters: uniqueSorted(allQuestions.map((question) => question.chapter)),
        types: uniqueSorted(allQuestions.map((question) => question.type)),
        difficulties: uniqueSorted(allQuestions.map((question) => question.difficulty)),
        sourceTypes: uniqueSorted(allQuestions.map((question) => question.sourceType)),
      },
    });
  } catch {
    return Response.json({ error: 'Failed to load questions' }, { status: 500 });
  }
}
