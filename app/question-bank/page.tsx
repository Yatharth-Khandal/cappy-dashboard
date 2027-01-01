export const dynamic = 'force-dynamic';

import { redirect } from 'next/navigation';
import { QuestionBankClient, type QuestionRecord } from '@/components/question-bank/QuestionBankClient';
import { Navbar } from '@/components/home/Navbar';
import { getCurrentStudentId, parseStudentClassLevel } from '@/lib/auth';
import { getDb } from '@/lib/db';

export default async function QuestionBankPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const db = getDb();
  const student = await db.student.findUnique({ where: { id: studentId }, select: { name: true, className: true, board: true } });
  if (!student) redirect('/login');
  const studentClassLevel = parseStudentClassLevel(student.className);

  const [questions, attempted, correct] = await Promise.all([
    db.question.findMany({
      where: { classLevel: studentClassLevel },
      orderBy: [{ subject: 'asc' }, { chapter: 'asc' }],
      take: 200,
    }),
    db.questionAttempt.count({ where: { studentId, question: { classLevel: studentClassLevel } } }),
    db.questionAttempt.count({ where: { studentId, isCorrect: true, question: { classLevel: studentClassLevel } } }),
  ]);

  const records: QuestionRecord[] = questions.map((question) => ({
    ...question,
    createdAt: question.createdAt.toISOString(),
  }));
  const values = <K extends keyof Pick<QuestionRecord, 'subject' | 'chapter' | 'type' | 'difficulty' | 'sourceType'>>(key: K) =>
    [...new Set(records.map((question) => question[key]))].sort((a, b) => a.localeCompare(b));

  return (
    <main className="min-h-screen bg-transparent">
      <Navbar studentName={student.name} studentClass={String(studentClassLevel)} board={student.board} />
      <QuestionBankClient
        lockedClassLevel={studentClassLevel}
        initialQuestions={records}
        initialFilters={{ subjects: values('subject'), chapters: values('chapter'), types: values('type'), difficulties: values('difficulty'), sourceTypes: values('sourceType') }}
        initialSummary={{ attempted, correct, accuracy: attempted === 0 ? 0 : Math.round((correct / attempted) * 100) }}
      />
    </main>
  );
}
