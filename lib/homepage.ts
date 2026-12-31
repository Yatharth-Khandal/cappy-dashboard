import 'server-only';

import { getDb } from './db';
import type { Exam, HomepagePayload } from './types';

async function runPrismaQuery<T>(query: () => Promise<T>): Promise<T> {
  try {
    return await query();
  } catch (error) {
    throw error;
  }
}

export async function getHomepagePayload(studentId: string): Promise<HomepagePayload> {
  const db = getDb();
  const [student, regain, priorities, exams, goals, recentSessions, subjects, cappy] = await Promise.all([
    runPrismaQuery(() => db.student.findUnique({ where: { id: studentId } })),
    runPrismaQuery(() => db.regainMessage.findFirst({ where: { studentId }, orderBy: { createdAt: 'desc' } })),
    runPrismaQuery(() => db.priority.findMany({ where: { studentId }, orderBy: { order: 'asc' } })),
    runPrismaQuery(() => db.exam.findMany({ where: { studentId }, orderBy: { examDate: 'asc' } })),
    runPrismaQuery(() => db.goal.findMany({ where: { studentId } })),
    runPrismaQuery(() => db.studySession.findMany({ where: { studentId }, orderBy: { startedAt: 'desc' }, take: 4 })),
    runPrismaQuery(() => db.subjectProgress.findMany({ where: { studentId } })),
    runPrismaQuery(() => db.cappyState.findUnique({ where: { studentId } })),
  ]);

  if (student === null) {
    throw new Error(`Student ${studentId} was not found`);
  }

  const examPayload: Exam[] = exams.map((exam) => ({
    ...exam,
    daysRemaining: Math.max(0, Math.ceil((exam.examDate.getTime() - Date.now()) / 86400000)),
  }));

  return {
    student: {
      id: student.id,
      name: student.name,
      className: student.className,
      board: student.board,
    },
    regain,
    priorities,
    exams: examPayload,
    goals,
    recentSessions,
    subjects,
    cappy,
  };
}