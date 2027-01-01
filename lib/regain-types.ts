import type { AcademicArtifactPayload, CompactArtifactMeta } from '@/lib/academic-engine/types';

export const REGAIN_MODES = ['socratic', 'step_by_step', 'hint_ladder', 'quick_quiz', 'teach_back'] as const;
export type RegainMode = (typeof REGAIN_MODES)[number];

export const REGAIN_ACTIONS = ['normal', 'hint', 'check_question', 'simpler', 'show_solution', 'reset'] as const;
export type RegainAction = (typeof REGAIN_ACTIONS)[number];

export const REGAIN_EVALUATIONS = ['correct', 'partial', 'incorrect', 'question'] as const;
export type RegainEvaluation = (typeof REGAIN_EVALUATIONS)[number];

export const REGAIN_SOURCES = ['Actual PYQ', 'NCERT', 'Exemplar', 'Sample', 'Generated CBSE-pattern'] as const;
export type RegainSource = (typeof REGAIN_SOURCES)[number];

export interface RegainCheckQuestion {
  question: string;
  options?: string[];
}

export interface RegainMessageMeta {
  mode?: RegainMode;
  subject?: string;
  chapter?: string | null;
  step?: number;
  checkQuestion?: RegainCheckQuestion | string | null;
  expectedConcepts?: string[];
  masteryDelta?: number;
  sourceType?: RegainSource;
  sourceRef?: string | null;
  evaluation?: RegainEvaluation;
  action?: RegainAction;
  sessionId?: string;
  kind?: 'teaching' | 'artifact';
  artifactId?: string;
  artifactSummary?: CompactArtifactMeta;
  artifact?: AcademicArtifactPayload;
  gradeLockedRefusal?: boolean;
}

export interface RegainChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  meta: RegainMessageMeta | null;
}

export interface RegainLearningState {
  attempts: number;
  hintLevel: number;
  quizIndex: number;
  checkQuestion: RegainCheckQuestion | null;
  expectedConcepts: string[];
  workedSolution: string;
  conceptsPassed: string[];
}

export interface RegainLearningSessionSummary {
  id: string;
  subject: string;
  chapter: string | null;
  topic: string | null;
  mode: RegainMode;
  currentStep: number;
  mastery: number;
  status: 'active' | 'completed';
  state: RegainLearningState | null;
  updatedAt: string;
}

export interface RegainSnapshotSummary {
  studentName: string;
  className: string;
  academicTarget: string | null;
  ambition: string | null;
  dailyStudyHours: number | null;
  strongestSubjects: string[];
  weakestSubjects: string[];
  daysToNextExam: number | null;
  nextExamLabel: string | null;
  nextExamSubject: string | null;
  recentAccuracy: number | null;
}
