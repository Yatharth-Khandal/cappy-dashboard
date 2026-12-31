import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

export async function GET(request: Request): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const params = new URL(request.url).searchParams;
    const subject = params.get('subject')?.trim();
    const chapter = params.get('chapter')?.trim();
    const type = params.get('type')?.trim();
    const difficulty = params.get('difficulty')?.trim();
    const sourceType = params.get('sourceType')?.trim();
    const search = params.get('search')?.trim();
    const classLevelParam = params.get('classLevel');
    const classLevel = classLevelParam && classLevelParam.trim() ? Number(classLevelParam) : undefined;
    if (classLevel !== undefined && (!Number.isInteger(classLevel) || classLevel < 1 || classLevel > 12)) {
      return Response.json({ error: 'Invalid classLevel' }, { status: 400 });
    }

    const db = getDb();
    const where = {
      ...(subject ? { subject } : {}),
      ...(chapter ? { chapter } : {}),
      ...(type ? { type } : {}),
      ...(difficulty ? { difficulty } : {}),
      ...(sourceType ? { sourceType } : {}),
      ...(classLevel !== undefined ? { classLevel } : {}),
      ...(search ? {
        OR: [
          { questionText: { contains: search } },
          { chapter: { contains: search } },
          { answerText: { contains: search } },
        ],
      } : {}),
    };

    const [questions, allQuestions] = await Promise.all([
      db.question.findMany({ where, orderBy: [{ classLevel: 'asc' }, { subject: 'asc' }, { chapter: 'asc' }], take: 200 }),
      db.question.findMany({ select: { subject: true, chapter: true, type: true, difficulty: true, sourceType: true } }),
    ]);

    return Response.json({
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
