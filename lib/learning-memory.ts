import 'server-only';

import { getDb } from '@/lib/db';
import {
  MASTERY_STATUSES,
  REVIEW_STATUSES,
  type ActiveChapterMemory,
  type ChapterMasteryItem,
  type LearningMemorySummary,
  type MasteryStatus,
  type MisconceptionItem,
  type ReviewScheduleItem,
  type ReviewStatus,
} from '@/lib/learning-memory-types';

const SM2_INTERVAL_LADDER = [1, 3, 7, 14, 30] as const;
const DAY_MS = 86_400_000;

export interface RecordLearningEvaluationInput {
  studentId: string;
  classLevel: number;
  subject: string;
  chapter: string;
  concept?: string | null;
  description?: string | null;
  evaluation: 'correct' | 'partial' | 'incorrect';
  masteryDelta?: number;
  source: 'ai-teacher' | 'question-bank';
}

export interface RecordedEvaluationResult {
  chapterMastery: ChapterMasteryItem;
  review: ReviewScheduleItem;
  misconceptionUpdated: boolean;
}

function normalizeStatus(raw: string): MasteryStatus {
  return MASTERY_STATUSES.includes(raw as MasteryStatus) ? raw as MasteryStatus : 'NOT_STARTED';
}

function normalizeReviewStatus(raw: string): ReviewStatus {
  return REVIEW_STATUSES.includes(raw as ReviewStatus) ? raw as ReviewStatus : 'DUE';
}

export function computeMasteryStatus(
  score: number,
  attemptsCount: number,
  correctCount: number,
  evaluation: 'correct' | 'partial' | 'incorrect',
): MasteryStatus {
  if (attemptsCount <= 0) return 'NOT_STARTED';
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const incorrectCount = attemptsCount - correctCount;
  const repeatedFailures = evaluation === 'incorrect' && incorrectCount >= 2 && clamped < 55;
  if (clamped < 40 || repeatedFailures) return 'NEEDS_REVISION';
  if (clamped < 60) return 'LEARNING';
  if (clamped < 80) return 'DEVELOPING';
  return 'PROFICIENT';
}

export function computeNextSm2Schedule(params: {
  evaluation: 'correct' | 'partial' | 'incorrect';
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  now?: Date;
}): {
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: Date;
  status: ReviewStatus;
} {
  const now = params.now ?? new Date();
  if (params.evaluation === 'correct') {
    const nextReps = params.repetitions + 1;
    const ladderInterval = SM2_INTERVAL_LADDER[Math.min(nextReps - 1, SM2_INTERVAL_LADDER.length - 1)];
    const nextInterval = nextReps <= SM2_INTERVAL_LADDER.length
      ? (ladderInterval ?? 30)
      : Math.min(60, Math.max(30, Math.round(params.intervalDays * params.easeFactor)));
    const nextEase = Math.min(3.0, Number((params.easeFactor + 0.1).toFixed(2)));
    const status: ReviewStatus = nextReps >= 3 ? 'MASTERED' : 'SCHEDULED';
    return {
      repetitions: nextReps,
      intervalDays: nextInterval,
      easeFactor: nextEase,
      dueAt: new Date(now.getTime() + nextInterval * DAY_MS),
      status,
    };
  }

  const easePenalty = params.evaluation === 'incorrect' ? 0.2 : 0.08;
  return {
    repetitions: 0,
    intervalDays: 1,
    easeFactor: Math.max(1.3, Number((params.easeFactor - easePenalty).toFixed(2))),
    dueAt: new Date(now.getTime() + DAY_MS),
    status: 'DUE',
  };
}

function toMasteryItem(row: {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  status: string;
  masteryScore: number;
  attemptsCount: number;
  correctCount: number;
  lastEvaluatedAt: Date | null;
}): ChapterMasteryItem {
  return {
    id: row.id,
    classLevel: row.classLevel,
    subject: row.subject,
    chapter: row.chapter,
    status: normalizeStatus(row.status),
    masteryScore: row.masteryScore,
    attemptsCount: row.attemptsCount,
    correctCount: row.correctCount,
    lastEvaluatedAt: row.lastEvaluatedAt ? row.lastEvaluatedAt.toISOString() : null,
  };
}

function toMisconceptionItem(row: {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  concept: string;
  description: string;
  occurrences: number;
  resolved: boolean;
  lastSeenAt: Date;
}): MisconceptionItem {
  return {
    id: row.id,
    classLevel: row.classLevel,
    subject: row.subject,
    chapter: row.chapter,
    concept: row.concept,
    description: row.description,
    occurrences: row.occurrences,
    resolved: row.resolved,
    lastSeenAt: row.lastSeenAt.toISOString(),
  };
}

function toReviewItem(row: {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  concept: string | null;
  dueAt: Date;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lastReviewedAt: Date | null;
  status: string;
}): ReviewScheduleItem {
  return {
    id: row.id,
    classLevel: row.classLevel,
    subject: row.subject,
    chapter: row.chapter,
    concept: row.concept,
    dueAt: row.dueAt.toISOString(),
    intervalDays: row.intervalDays,
    easeFactor: row.easeFactor,
    repetitions: row.repetitions,
    lastReviewedAt: row.lastReviewedAt ? row.lastReviewedAt.toISOString() : null,
    status: normalizeReviewStatus(row.status),
  };
}

export async function recordLearningEvaluation(
  input: RecordLearningEvaluationInput,
): Promise<RecordedEvaluationResult> {
  const db = getDb();
  const chapter = input.chapter.trim() || `${input.subject} General`;
  const subject = input.subject.trim();
  const concept = input.concept?.trim() || null;
  const now = new Date();

  const existingMastery = await db.chapterMastery.findUnique({
    where: {
      studentId_classLevel_subject_chapter: {
        studentId: input.studentId,
        classLevel: input.classLevel,
        subject,
        chapter,
      },
    },
  });

  const delta = input.masteryDelta !== undefined
    ? Math.round(input.masteryDelta)
    : input.evaluation === 'correct'
      ? 12
      : input.evaluation === 'partial'
        ? 3
        : -10;

  const baseScore = existingMastery
    ? existingMastery.masteryScore
    : input.evaluation === 'correct'
      ? 55
      : input.evaluation === 'partial'
        ? 42
        : 35;

  const nextScore = Math.max(0, Math.min(100, baseScore + delta));
  const nextAttempts = (existingMastery?.attemptsCount ?? 0) + 1;
  const nextCorrect = (existingMastery?.correctCount ?? 0) + (input.evaluation === 'correct' ? 1 : 0);
  const nextStatus = computeMasteryStatus(nextScore, nextAttempts, nextCorrect, input.evaluation);

  const savedMastery = await db.chapterMastery.upsert({
    where: {
      studentId_classLevel_subject_chapter: {
        studentId: input.studentId,
        classLevel: input.classLevel,
        subject,
        chapter,
      },
    },
    update: {
      masteryScore: nextScore,
      attemptsCount: nextAttempts,
      correctCount: nextCorrect,
      status: nextStatus,
      lastEvaluatedAt: now,
    },
    create: {
      studentId: input.studentId,
      classLevel: input.classLevel,
      subject,
      chapter,
      masteryScore: nextScore,
      attemptsCount: nextAttempts,
      correctCount: nextCorrect,
      status: nextStatus,
      lastEvaluatedAt: now,
    },
  });

  const existingReview = await db.reviewSchedule.findFirst({
    where: {
      studentId: input.studentId,
      classLevel: input.classLevel,
      subject,
      chapter,
      ...(concept ? { concept } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  });

  const nextSm2 = computeNextSm2Schedule({
    evaluation: input.evaluation,
    repetitions: existingReview?.repetitions ?? 0,
    intervalDays: existingReview?.intervalDays ?? 1,
    easeFactor: existingReview?.easeFactor ?? 2.5,
    now,
  });

  const savedReview = existingReview
    ? await db.reviewSchedule.update({
      where: { id: existingReview.id },
      data: {
        dueAt: nextSm2.dueAt,
        intervalDays: nextSm2.intervalDays,
        easeFactor: nextSm2.easeFactor,
        repetitions: nextSm2.repetitions,
        lastReviewedAt: now,
        status: nextSm2.status,
      },
    })
    : await db.reviewSchedule.create({
      data: {
        studentId: input.studentId,
        classLevel: input.classLevel,
        subject,
        chapter,
        concept,
        dueAt: nextSm2.dueAt,
        intervalDays: nextSm2.intervalDays,
        easeFactor: nextSm2.easeFactor,
        repetitions: nextSm2.repetitions,
        lastReviewedAt: now,
        status: nextSm2.status,
      },
    });

  let misconceptionUpdated = false;
  if (concept) {
    if (input.evaluation === 'incorrect' || input.evaluation === 'partial') {
      const description = input.description?.trim()
        || (input.source === 'question-bank'
          ? `Missed a practice question involving ${concept} in ${chapter}.`
          : `Needs reinforcement on ${concept} while practicing ${chapter}.`);

      const existingMisconception = await db.misconceptionRecord.findFirst({
        where: {
          studentId: input.studentId,
          classLevel: input.classLevel,
          subject,
          chapter,
          concept,
          resolved: false,
        },
        orderBy: { lastSeenAt: 'desc' },
      });

      if (existingMisconception) {
        await db.misconceptionRecord.update({
          where: { id: existingMisconception.id },
          data: {
            occurrences: { increment: 1 },
            description,
            lastSeenAt: now,
          },
        });
      } else {
        await db.misconceptionRecord.create({
          data: {
            studentId: input.studentId,
            classLevel: input.classLevel,
            subject,
            chapter,
            concept,
            description,
            occurrences: 1,
            resolved: false,
            lastSeenAt: now,
          },
        });
      }
      misconceptionUpdated = true;
    } else {
      const resolved = await db.misconceptionRecord.updateMany({
        where: {
          studentId: input.studentId,
          classLevel: input.classLevel,
          subject,
          chapter,
          concept,
          resolved: false,
        },
        data: { resolved: true, lastSeenAt: now },
      });
      misconceptionUpdated = resolved.count > 0;
    }
  }

  return {
    chapterMastery: toMasteryItem(savedMastery),
    review: toReviewItem(savedReview),
    misconceptionUpdated,
  };
}

export async function getDueReviews(
  studentId: string,
  classLevel: number,
  limit = 12,
): Promise<ReviewScheduleItem[]> {
  const rows = await getDb().reviewSchedule.findMany({
    where: {
      studentId,
      classLevel,
      dueAt: { lte: new Date() },
      status: { not: 'MASTERED' },
    },
    orderBy: [{ dueAt: 'asc' }, { updatedAt: 'asc' }],
    take: limit,
  });
  return rows.map(toReviewItem);
}

export async function getLearningMemorySummary(
  studentId: string,
  classLevel: number,
): Promise<LearningMemorySummary> {
  const db = getDb();
  const now = new Date();
  const [masteryRows, dueRows, dueReviewCount, misconceptionRows] = await Promise.all([
    db.chapterMastery.findMany({
      where: { studentId, classLevel },
      orderBy: [{ masteryScore: 'asc' }, { updatedAt: 'desc' }],
    }),
    db.reviewSchedule.findMany({
      where: {
        studentId,
        classLevel,
        dueAt: { lte: now },
        status: { not: 'MASTERED' },
      },
      orderBy: { dueAt: 'asc' },
      take: 12,
    }),
    db.reviewSchedule.count({
      where: {
        studentId,
        classLevel,
        dueAt: { lte: now },
        status: { not: 'MASTERED' },
      },
    }),
    db.misconceptionRecord.findMany({
      where: {
        studentId,
        classLevel,
        resolved: false,
      },
      orderBy: [{ occurrences: 'desc' }, { lastSeenAt: 'desc' }],
      take: 10,
    }),
  ]);

  const masteries = masteryRows.map(toMasteryItem);
  const byStatus: Record<MasteryStatus, ChapterMasteryItem[]> = {
    NOT_STARTED: [],
    LEARNING: [],
    DEVELOPING: [],
    PROFICIENT: [],
    NEEDS_REVISION: [],
  };
  for (const item of masteries) {
    byStatus[item.status].push(item);
  }

  const weakestChapters = masteries
    .filter((item) => item.attemptsCount > 0 && item.status !== 'PROFICIENT')
    .slice(0, 5);

  return {
    classLevel,
    masteries,
    byStatus,
    dueReviews: dueRows.map(toReviewItem),
    dueReviewCount,
    recurringMisconceptions: misconceptionRows.map(toMisconceptionItem),
    weakestChapters,
  };
}

export async function getActiveChapterMemory(
  studentId: string,
  classLevel: number,
  subject: string,
  chapter: string | null,
): Promise<ActiveChapterMemory> {
  const db = getDb();
  const cleanChapter = chapter?.trim() || null;
  const dueReviewCount = await db.reviewSchedule.count({
    where: {
      studentId,
      classLevel,
      dueAt: { lte: new Date() },
      status: { not: 'MASTERED' },
    },
  });

  if (!cleanChapter) {
    return {
      status: 'NOT_STARTED',
      masteryScore: 0,
      attemptsCount: 0,
      correctCount: 0,
      dueReviewCount,
      misconceptions: [],
    };
  }

  const [mastery, misconceptions] = await Promise.all([
    db.chapterMastery.findUnique({
      where: {
        studentId_classLevel_subject_chapter: {
          studentId,
          classLevel,
          subject,
          chapter: cleanChapter,
        },
      },
    }),
    db.misconceptionRecord.findMany({
      where: {
        studentId,
        classLevel,
        subject,
        chapter: cleanChapter,
        resolved: false,
      },
      orderBy: [{ occurrences: 'desc' }, { lastSeenAt: 'desc' }],
      take: 3,
    }),
  ]);

  return {
    status: mastery ? normalizeStatus(mastery.status) : 'NOT_STARTED',
    masteryScore: mastery?.masteryScore ?? 0,
    attemptsCount: mastery?.attemptsCount ?? 0,
    correctCount: mastery?.correctCount ?? 0,
    dueReviewCount,
    misconceptions: misconceptions.map(toMisconceptionItem),
  };
}
