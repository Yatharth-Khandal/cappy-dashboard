import 'server-only';

import { getDb } from './db';
import type { StudySession } from './types';

const DAY_MILLISECONDS = 86400000;

export interface ProductivitySummary {
  todayMinutes: number;
  weekMinutes: number;
  completedCount: number;
}

export async function getSessionsForStudent(studentId: string): Promise<StudySession[]> {
  try {
    return await getDb().studySession.findMany({
      where: { studentId },
      orderBy: { startedAt: 'desc' },
    });
  } catch (error) {
    throw error;
  }
}

export async function getProductivitySummary(studentId: string): Promise<ProductivitySummary> {
  const sessions = await getSessionsForStudent(studentId);
  const now = Date.now();
  const startOfToday = Math.floor(now / DAY_MILLISECONDS) * DAY_MILLISECONDS;
  const utcDayOfWeek = (Math.floor(now / DAY_MILLISECONDS) + 4) % 7;
  const daysSinceMonday = (utcDayOfWeek + 6) % 7;
  const startOfWeek = startOfToday - daysSinceMonday * DAY_MILLISECONDS;

  const todayMinutes = sessions
    .filter((session) => session.startedAt.getTime() >= startOfToday && session.startedAt.getTime() <= now)
    .reduce((total, session) => total + session.durationMinutes, 0);
  const weekMinutes = sessions
    .filter((session) => session.startedAt.getTime() >= startOfWeek && session.startedAt.getTime() <= now)
    .reduce((total, session) => total + session.durationMinutes, 0);
  const completedCount = sessions.filter((session) => session.objectiveAchieved).length;

  return { todayMinutes, weekMinutes, completedCount };
}