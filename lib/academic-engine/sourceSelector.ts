import 'server-only';

import type { Question } from '@prisma/client';
import { getDb } from '@/lib/db';
import { extractYearFromSourceRef } from '@/lib/academic-engine/syllabusIndex';
import type { EngineDifficulty, EngineQuestionType, SourceFilter } from '@/lib/academic-engine/types';
import type { CatalogChapter } from '@/lib/academic-engine/intentParser';

export interface QuestionSelectionCriteria {
  classLevel: number;
  subject: string;
  chapters?: string[];
  difficulty: EngineDifficulty;
  questionTypes?: EngineQuestionType[];
  sourceFilter?: SourceFilter;
}

export interface SelectedQuestionsResult {
  questions: Question[];
  totalInClassSubject: number;
  matchedBeforeYearFilter: number;
}

function normalizeChapterKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

export async function loadQuestionCatalog(classLevel?: number): Promise<CatalogChapter[]> {
  const rows = await getDb().question.findMany({
    where: classLevel !== undefined ? { classLevel } : undefined,
    select: { classLevel: true, subject: true, chapter: true },
    orderBy: [{ classLevel: 'asc' }, { subject: 'asc' }, { chapter: 'asc' }],
  });
  const seen = new Set<string>();
  const catalog: CatalogChapter[] = [];
  for (const row of rows) {
    const key = `${row.classLevel}|${row.subject}|${row.chapter}`;
    if (!seen.has(key)) {
      seen.add(key);
      catalog.push({ classLevel: row.classLevel, subject: row.subject, chapter: row.chapter });
    }
  }
  return catalog;
}

export function getQuestionYear(question: Pick<Question, 'year' | 'sourceRef'>): number | null {
  if (typeof question.year === 'number' && Number.isInteger(question.year)) return question.year;
  return extractYearFromSourceRef(question.sourceRef);
}

export async function selectBankQuestions(criteria: QuestionSelectionCriteria): Promise<SelectedQuestionsResult> {
  const db = getDb();
  const sourceTypes = criteria.sourceFilter?.sourceTypes;
  const yearFrom = criteria.sourceFilter?.yearFrom;
  const yearTo = criteria.sourceFilter?.yearTo;
  const courseVariant = criteria.sourceFilter?.courseVariant;

  const where = {
    classLevel: criteria.classLevel,
    subject: criteria.subject,
    ...(criteria.difficulty !== 'Mixed' ? { difficulty: criteria.difficulty } : {}),
    ...(criteria.questionTypes && criteria.questionTypes.length > 0 ? { type: { in: criteria.questionTypes } } : {}),
    ...(sourceTypes && sourceTypes.length > 0 ? { sourceType: { in: sourceTypes } } : {}),
  };

  const [candidates, totalInClassSubject] = await Promise.all([
    db.question.findMany({ where, orderBy: [{ chapter: 'asc' }, { createdAt: 'asc' }] }),
    db.question.count({ where: { classLevel: criteria.classLevel, subject: criteria.subject } }),
  ]);

  let filtered = candidates;

  if (criteria.chapters && criteria.chapters.length > 0) {
    const normalizedRequested = criteria.chapters.map(normalizeChapterKey);
    filtered = filtered.filter((question) => {
      const normalizedChapter = normalizeChapterKey(question.chapter);
      return normalizedRequested.some(
        (req) => normalizedChapter === req || normalizedChapter.includes(req) || req.includes(normalizedChapter),
      );
    });
  }

  if (courseVariant) {
    const variantMatches = filtered.filter((question) => {
      if (question.courseVariant && question.courseVariant.toLowerCase() === courseVariant.toLowerCase()) return true;
      return new RegExp(`\\b${courseVariant}\\b`, 'i').test(question.sourceRef);
    });
    // Only narrow by courseVariant if strict or if tagged variants actually exist
    if (variantMatches.length > 0) {
      filtered = variantMatches;
    }
  }

  const matchedBeforeYearFilter = filtered.length;

  if (yearFrom !== undefined || yearTo !== undefined) {
    filtered = filtered.filter((question) => {
      const year = getQuestionYear(question);
      if (year === null) return false;
      if (yearFrom !== undefined && year < yearFrom) return false;
      if (yearTo !== undefined && year > yearTo) return false;
      return true;
    });
  }

  return {
    questions: filtered,
    totalInClassSubject,
    matchedBeforeYearFilter,
  };
}
