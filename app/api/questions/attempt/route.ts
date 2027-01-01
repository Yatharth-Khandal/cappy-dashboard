import { z } from 'zod';
import { getCurrentStudentGrade, getCurrentStudentId, gradeMismatchMessage } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { recordLearningEvaluation } from '@/lib/learning-memory';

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
    const grade = await getCurrentStudentGrade(studentId);
    if (!grade) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'Invalid JSON' }, { status: 400 });
    }

    const parsed = attemptSchema.safeParse(body);
    if (!parsed.success) return Response.json({ error: 'Invalid body' }, { status: 400 });

    const db = getDb();
    const question = await db.question.findUnique({
      where: { id: parsed.data.questionId },
      select: { id: true, classLevel: true, subject: true, chapter: true },
    });
    if (!question) return Response.json({ error: 'Question not found' }, { status: 404 });
    if (question.classLevel !== grade.classLevel) {
      return Response.json({ error: gradeMismatchMessage(grade.classLevel) }, { status: 403 });
    }

    const attempt = await db.questionAttempt.create({
      data: { ...parsed.data, studentId },
      select: { id: true, questionId: true, selectedAnswer: true, isCorrect: true, createdAt: true },
    });
    const memoryResult = await recordLearningEvaluation({
      studentId,
      classLevel: grade.classLevel,
      subject: question.subject,
      chapter: question.chapter,
      concept: question.chapter,
      evaluation: parsed.data.isCorrect ? 'correct' : 'incorrect',
      source: 'question-bank',
    });
    const [attempted, correct] = await Promise.all([
      db.questionAttempt.count({ where: { studentId, question: { classLevel: grade.classLevel } } }),
      db.questionAttempt.count({ where: { studentId, isCorrect: true, question: { classLevel: grade.classLevel } } }),
    ]);

    return Response.json({
      attempt,
      chapterMastery: memoryResult.chapterMastery,
      review: memoryResult.review,
      summary: { attempted, correct, accuracy: attempted === 0 ? 0 : Math.round((correct / attempted) * 100) },
    }, { status: 201 });
  } catch {
    return Response.json({ error: 'Failed to save attempt' }, { status: 500 });
  }
}
