export const MASTERY_STATUSES = [
  'NOT_STARTED',
  'LEARNING',
  'DEVELOPING',
  'PROFICIENT',
  'NEEDS_REVISION',
] as const;

export type MasteryStatus = (typeof MASTERY_STATUSES)[number];

export const REVIEW_STATUSES = ['DUE', 'SCHEDULED', 'MASTERED'] as const;
export type ReviewStatus = (typeof REVIEW_STATUSES)[number];

export const MASTERY_STATUS_LABELS: Record<MasteryStatus, string> = {
  NOT_STARTED: 'Not started',
  LEARNING: 'Learning',
  DEVELOPING: 'Developing',
  PROFICIENT: 'Proficient',
  NEEDS_REVISION: 'Needs revision',
};

export interface ChapterMasteryItem {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  status: MasteryStatus;
  masteryScore: number;
  attemptsCount: number;
  correctCount: number;
  lastEvaluatedAt: string | null;
}

export interface MisconceptionItem {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  concept: string;
  description: string;
  occurrences: number;
  resolved: boolean;
  lastSeenAt: string;
}

export interface ReviewScheduleItem {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  concept: string | null;
  dueAt: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  lastReviewedAt: string | null;
  status: ReviewStatus;
}

export interface LearningMemorySummary {
  classLevel: number;
  masteries: ChapterMasteryItem[];
  byStatus: Record<MasteryStatus, ChapterMasteryItem[]>;
  dueReviews: ReviewScheduleItem[];
  dueReviewCount: number;
  recurringMisconceptions: MisconceptionItem[];
  weakestChapters: ChapterMasteryItem[];
}

export interface ActiveChapterMemory {
  status: MasteryStatus;
  masteryScore: number;
  attemptsCount: number;
  correctCount: number;
  dueReviewCount: number;
  misconceptions: MisconceptionItem[];
}
