import 'server-only';

import { getDb } from '@/lib/db';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface LeaderboardMetrics {
  activeDaysLast7: number;
  weeklyFocusMinutes: number;
  completedGoals: number;
  practiceAttempts: number;
  consistencyScore: number;
}

export interface PreviousWeekMetrics {
  activeDaysLast7: number;
  weeklyFocusMinutes: number;
}

function emptyMetrics(): LeaderboardMetrics {
  return { activeDaysLast7: 0, weeklyFocusMinutes: 0, completedGoals: 0, practiceAttempts: 0, consistencyScore: 0 };
}

function scoreConsistency(metrics: Omit<LeaderboardMetrics, 'consistencyScore'>): number {
  const activeDays = Math.min(metrics.activeDaysLast7 / 7, 1) * 40;
  const focus = Math.min(metrics.weeklyFocusMinutes / 600, 1) * 30;
  const goals = Math.min(metrics.completedGoals / 4, 1) * 15;
  const practice = Math.min(metrics.practiceAttempts / 40, 1) * 15;
  return Math.round(activeDays + focus + goals + practice);
}

function buildTrendHint(current: LeaderboardMetrics, previous: PreviousWeekMetrics): string {
  const minutesDelta = current.weeklyFocusMinutes - previous.weeklyFocusMinutes;
  const daysDelta = current.activeDaysLast7 - previous.activeDaysLast7;
  if (current.weeklyFocusMinutes === 0 && previous.weeklyFocusMinutes === 0) {
    return 'Your previous 14 days have no saved focus sessions yet. One short session is a useful place to begin.';
  }
  const minuteText = minutesDelta === 0 ? 'the same focus time' : `${Math.abs(minutesDelta)} ${minutesDelta > 0 ? 'more' : 'fewer'} focus minutes`;
  const dayText = daysDelta === 0 ? 'the same number of active days' : `${Math.abs(daysDelta)} ${daysDelta > 0 ? 'more' : 'fewer'} active days`;
  return `Compared with the previous seven days, you logged ${minuteText} and studied on ${dayText}.`;
}

export function suggestedLeaderboardAlias(seed: string): string {
  const aliases = ['Calm Capy', 'Focus Fox', 'Study Owl', 'Meadow Bear', 'Bright Finch', 'Quiet Koala'];
  const hash = [...seed].reduce((value, character) => (value * 31 + character.charCodeAt(0)) >>> 0, 7);
  return `${aliases[hash % aliases.length]} ${String(10 + (hash % 90)).padStart(2, '0')}`;
}

export async function getLeaderboardOverview(studentId: string, now = new Date()) {
  const db = getDb();
  const [currentProfile, optedInProfiles] = await Promise.all([
    db.leaderboardProfile.findUnique({
      where: { studentId },
      select: { alias: true, optIn: true, showStreak: true, showFocusHours: true, showGoals: true, showPractice: true },
    }),
    db.leaderboardProfile.findMany({
      where: { optIn: true },
      select: { studentId: true, alias: true, showStreak: true, showFocusHours: true, showGoals: true, showPractice: true },
    }),
  ]);

  const studentIds = [...new Set([studentId, ...optedInProfiles.map((profile) => profile.studentId)])];
  const currentWeekStart = new Date(now.getTime() - 7 * DAY_MS);
  const previousWeekStart = new Date(now.getTime() - 14 * DAY_MS);
  const [sessions, goals, attempts] = await Promise.all([
    db.studySession.findMany({
      where: { studentId: { in: studentIds }, startedAt: { gte: previousWeekStart, lt: now } },
      select: { studentId: true, durationMinutes: true, startedAt: true },
    }),
    db.goal.findMany({
      where: { studentId: { in: studentIds } },
      select: { studentId: true, current: true, target: true },
    }),
    db.questionAttempt.findMany({
      where: { studentId: { in: studentIds } },
      select: { studentId: true },
    }),
  ]);

  const metricsByStudent = new Map<string, LeaderboardMetrics>();
  const previousByStudent = new Map<string, PreviousWeekMetrics>();
  for (const id of studentIds) {
    metricsByStudent.set(id, emptyMetrics());
    previousByStudent.set(id, { activeDaysLast7: 0, weeklyFocusMinutes: 0 });
  }

  const currentActiveDays = new Map<string, Set<string>>();
  const previousActiveDays = new Map<string, Set<string>>();
  for (const session of sessions) {
    if (session.startedAt >= currentWeekStart && session.startedAt < now) {
      const metrics = metricsByStudent.get(session.studentId);
      if (!metrics) continue;
      metrics.weeklyFocusMinutes += session.durationMinutes;
      const activeDays = currentActiveDays.get(session.studentId) ?? new Set<string>();
      activeDays.add(session.startedAt.toISOString().slice(0, 10));
      currentActiveDays.set(session.studentId, activeDays);
    } else if (session.startedAt >= previousWeekStart && session.startedAt < currentWeekStart) {
      const previous = previousByStudent.get(session.studentId);
      if (!previous) continue;
      previous.weeklyFocusMinutes += session.durationMinutes;
      const activeDays = previousActiveDays.get(session.studentId) ?? new Set<string>();
      activeDays.add(session.startedAt.toISOString().slice(0, 10));
      previousActiveDays.set(session.studentId, activeDays);
    }
  }

  for (const [id, days] of currentActiveDays) {
    const metrics = metricsByStudent.get(id);
    if (metrics) metrics.activeDaysLast7 = days.size;
  }
  for (const [id, days] of previousActiveDays) {
    const previous = previousByStudent.get(id);
    if (previous) previous.activeDaysLast7 = days.size;
  }
  for (const goal of goals) {
    if (goal.current >= goal.target) {
      const metrics = metricsByStudent.get(goal.studentId);
      if (metrics) metrics.completedGoals += 1;
    }
  }
  for (const attempt of attempts) {
    const metrics = metricsByStudent.get(attempt.studentId);
    if (metrics) metrics.practiceAttempts += 1;
  }
  for (const metrics of metricsByStudent.values()) {
    metrics.consistencyScore = scoreConsistency(metrics);
  }

  const rankedProfiles = [...optedInProfiles].sort((a, b) => {
    const first = metricsByStudent.get(a.studentId) ?? emptyMetrics();
    const second = metricsByStudent.get(b.studentId) ?? emptyMetrics();
    return second.consistencyScore - first.consistencyScore
      || second.weeklyFocusMinutes - first.weeklyFocusMinutes
      || second.completedGoals - first.completedGoals
      || second.practiceAttempts - first.practiceAttempts;
  });
  const currentMetrics = metricsByStudent.get(studentId) ?? emptyMetrics();
  const previousWeekMetrics = previousByStudent.get(studentId) ?? { activeDaysLast7: 0, weeklyFocusMinutes: 0 };
  const currentRank = currentProfile?.optIn ? rankedProfiles.findIndex((profile) => profile.studentId === studentId) + 1 : null;
  const percentile = currentRank === null ? null : rankedProfiles.length <= 1
    ? 100
    : Math.round(((rankedProfiles.length - currentRank) / (rankedProfiles.length - 1)) * 100);

  const entries = rankedProfiles.map((profile) => {
    const metrics = metricsByStudent.get(profile.studentId) ?? emptyMetrics();
    return {
      alias: profile.alias,
      isCurrentUser: profile.studentId === studentId,
      activeDaysLast7: profile.showStreak ? metrics.activeDaysLast7 : null,
      weeklyFocusMinutes: profile.showFocusHours ? metrics.weeklyFocusMinutes : null,
      completedGoals: profile.showGoals ? metrics.completedGoals : null,
      practiceAttempts: profile.showPractice ? metrics.practiceAttempts : null,
      consistencyScore: metrics.consistencyScore,
    };
  });

  const average = (values: Array<number | null>): number | null => {
    const visible = values.filter((value): value is number => value !== null);
    return visible.length === 0 ? null : Math.round(visible.reduce((sum, value) => sum + value, 0) / visible.length);
  };
  const cohortAverage = {
    activeDaysLast7: average(entries.map((entry) => entry.activeDaysLast7)),
    weeklyFocusMinutes: average(entries.map((entry) => entry.weeklyFocusMinutes)),
    completedGoals: average(entries.map((entry) => entry.completedGoals)),
    practiceAttempts: average(entries.map((entry) => entry.practiceAttempts)),
    consistencyScore: average(entries.map((entry) => entry.consistencyScore)),
  };

  return {
    me: {
      optedIn: currentProfile?.optIn ?? false,
      alias: currentProfile?.alias ?? suggestedLeaderboardAlias(studentId),
      metrics: currentMetrics,
      previousWeekMetrics,
      personalTrendHint: buildTrendHint(currentMetrics, previousWeekMetrics),
      rank: currentRank,
      percentile,
    },
    cohortAverage,
    entries,
  };
}
