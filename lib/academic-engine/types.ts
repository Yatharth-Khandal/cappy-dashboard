import { z } from 'zod';

export const ARTIFACT_KINDS = ['paper', 'question_bank'] as const;
export type ArtifactKind = (typeof ARTIFACT_KINDS)[number];

export const ARTIFACT_MODES = ['paper', 'question_bank', 'combine'] as const;
export type ArtifactMode = (typeof ARTIFACT_MODES)[number];

export const ENGINE_QUESTION_TYPES = [
  'MCQ',
  'Assertion-Reason',
  'Short-Answer',
  'Numerical',
  'Long-Answer',
  'Case-Based',
] as const;
export type EngineQuestionType = (typeof ENGINE_QUESTION_TYPES)[number];

export const ENGINE_DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Mixed'] as const;
export type EngineDifficulty = (typeof ENGINE_DIFFICULTIES)[number];

export const ENGINE_SOURCE_TYPES = ['PYQ', 'NCERT', 'EXEMPLAR', 'SAMPLE', 'GENERATED'] as const;
export type EngineSourceType = (typeof ENGINE_SOURCE_TYPES)[number];

export const MAX_BANK_QUESTIONS = 120;
export const MAX_PAPER_MARKS = 120;

export const GENERATED_PRACTICE_SOURCE_REF = 'Generated CBSE-pattern practice (not an official CBSE paper or PYQ)';

export const sourceFilterSchema = z.object({
  sourceTypes: z.array(z.enum(ENGINE_SOURCE_TYPES)).optional(),
  yearFrom: z.number().int().min(2005).max(2100).optional(),
  yearTo: z.number().int().min(2005).max(2100).optional(),
  strictSourceOnly: z.boolean().default(false),
  courseVariant: z.enum(['Standard', 'Basic']).optional(),
});
export type SourceFilter = z.infer<typeof sourceFilterSchema>;

export const typeQuotaSchema = z.object({
  MCQ: z.number().int().min(0).max(MAX_BANK_QUESTIONS).optional(),
  'Assertion-Reason': z.number().int().min(0).max(MAX_BANK_QUESTIONS).optional(),
  'Short-Answer': z.number().int().min(0).max(MAX_BANK_QUESTIONS).optional(),
  Numerical: z.number().int().min(0).max(MAX_BANK_QUESTIONS).optional(),
  'Long-Answer': z.number().int().min(0).max(MAX_BANK_QUESTIONS).optional(),
  'Case-Based': z.number().int().min(0).max(MAX_BANK_QUESTIONS).optional(),
});
export type TypeQuota = z.infer<typeof typeQuotaSchema>;

export const artifactAlternativeQuestionSchema = z.object({
  number: z.number().int().min(1),
  type: z.enum(ENGINE_QUESTION_TYPES),
  chapter: z.string(),
  marks: z.number().int().min(0),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  questionText: z.string(),
  options: z.array(z.string()),
  sourceType: z.string(),
  sourceRef: z.string(),
  answerText: z.string(),
  markingScheme: z.string(),
});

export const artifactQuestionSchema = artifactAlternativeQuestionSchema.extend({
  internalChoice: artifactAlternativeQuestionSchema.optional(),
});
export type AcademicArtifactQuestion = z.infer<typeof artifactQuestionSchema>;

export const artifactSectionSchema = z.object({
  code: z.string(),
  heading: z.string(),
  totalMarks: z.number().int().min(0),
  questions: z.array(artifactQuestionSchema),
});
export type AcademicArtifactSection = z.infer<typeof artifactSectionSchema>;

export const sourceBreakdownSchema = z.record(z.string(), z.number().int().min(0));
export type SourceBreakdown = z.infer<typeof sourceBreakdownSchema>;

export const artifactShortageSchema = z.object({
  label: z.string(),
  requested: z.number().int().min(0),
  available: z.number().int().min(0),
  filledWithGenerated: z.number().int().min(0),
});
export type ArtifactShortage = z.infer<typeof artifactShortageSchema>;

export const artifactSummarySchema = z.object({
  kind: z.enum(ARTIFACT_KINDS),
  mode: z.enum(ARTIFACT_MODES),
  requestedCount: z.number().int().min(0),
  actualCount: z.number().int().min(0),
  retrievedCount: z.number().int().min(0),
  generatedCount: z.number().int().min(0),
  sourceBreakdown: sourceBreakdownSchema,
  shortages: z.array(artifactShortageSchema),
  warnings: z.array(z.string()),
  marksVerified: z.boolean(),
  countVerified: z.boolean(),
  generationMode: z.enum(['bank-only', 'live-ai', 'template-fallback', 'mixed']),
  strictSourceOnly: z.boolean().default(false),
  courseVariant: z.enum(['Standard', 'Basic']).optional(),
  yearFrom: z.number().int().optional(),
  yearTo: z.number().int().optional(),
});
export type AcademicArtifactSummary = z.infer<typeof artifactSummarySchema>;

export const academicArtifactSchema = z.object({
  id: z.string(),
  kind: z.enum(ARTIFACT_KINDS),
  title: z.string(),
  classLevel: z.number().int().min(9).max(12),
  subject: z.string(),
  difficulty: z.enum(ENGINE_DIFFICULTIES),
  chapters: z.array(z.string()),
  totalMarks: z.number().int().min(0),
  durationMinutes: z.number().int().min(0),
  createdAt: z.string(),
  sections: z.array(artifactSectionSchema),
  summary: artifactSummarySchema,
});
export type AcademicArtifactPayload = z.infer<typeof academicArtifactSchema>;

export const academicRequestSchema = z.object({
  mode: z.enum(ARTIFACT_MODES),
  kind: z.enum(ARTIFACT_KINDS),
  title: z.string().trim().min(1).max(200),
  classLevel: z.number().int().min(9).max(12),
  subject: z.string().trim().min(1).max(80),
  difficulty: z.enum(ENGINE_DIFFICULTIES),
  chapters: z.array(z.string().trim().min(1).max(160)).max(25),
  totalMarks: z.number().int().min(0).max(MAX_PAPER_MARKS).optional(),
  durationMinutes: z.number().int().min(0).max(240).optional(),
  requestedCount: z.number().int().min(1).max(MAX_BANK_QUESTIONS).optional(),
  countByType: typeQuotaSchema.optional(),
  questionTypes: z.array(z.enum(ENGINE_QUESTION_TYPES)).optional(),
  sourceFilter: sourceFilterSchema.default({ strictSourceOnly: false }),
  useStandardBlueprint: z.boolean().default(false),
});
export type AcademicRequest = z.infer<typeof academicRequestSchema>;

export interface ParsedAcademicIntent {
  isGenerationIntent: boolean;
  confidence: 'high' | 'medium' | 'low';
  request: AcademicRequest | null;
  missingFields: string[];
  clarificationPrompt: string | null;
  notes: string[];
}

export interface CompactArtifactMeta {
  id: string;
  kind: ArtifactKind;
  title: string;
  classLevel: number;
  subject: string;
  difficulty: EngineDifficulty;
  chapters: string[];
  totalMarks: number;
  durationMinutes: number;
  questionCount: number;
  retrievedCount: number;
  generatedCount: number;
  marksVerified: boolean;
  countVerified: boolean;
  sourceBreakdown: SourceBreakdown;
  warnings: string[];
}
