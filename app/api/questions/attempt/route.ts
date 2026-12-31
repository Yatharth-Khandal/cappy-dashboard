import { z } from 'zod';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

const attemptSchema = z.object({
  questionId: z.string().min(1),
  selectedAnswer: z.string().max(4000).optional(),
  isCorrect: z.boolean(),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const studentId = await getCurrentStudentId();
    if (!studentId) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = attemptSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid body' }, { status: 400 });

    const db = getDb();
    const question = await db.question.findUnique({ where: { id: parsed.data.questionId }, select: { id: true } });
    if (!question) return Response.json({ error: 'Question not found' }, { status: 404 });

    const attempt = await db.questionAttempt.create({
      data: { ...parsed.data, studentId },
      select: { id: true, questionId: true, selectedAnswer: true, isCorrect: true, createdAt: true },
    });
    const [attempted, correct] = await Promise.all([
      db.questionAttempt.count({ where: { studentId } }),
      db.questionAttempt.count({ where: { studentId, isCorrect: true } }),
    ]);

    return Response.json({
      attempt,
      summary: { attempted, correct, accuracy: attempted === 0 ? 0 : Math.round((correct / attempted) * 100) },
    }, { status: 201 });
  } catch {
    return Response.json({ error: 'Failed to save attempt' }, { status: 500 });
  }
}
