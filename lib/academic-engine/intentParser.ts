import {
  ENGINE_QUESTION_TYPES,
  MAX_BANK_QUESTIONS,
  type AcademicRequest,
  type EngineDifficulty,
  type EngineQuestionType,
  type EngineSourceType,
  type ParsedAcademicIntent,
  type TypeQuota,
} from '@/lib/academic-engine/types';
import {
  detectExplicitClassLevel,
  extractSubjectFromText,
  getKnownChaptersForSubject,
  normalizeSubject,
  parseClassLevel,
  resolveChapterByNumber,
} from '@/lib/academic-engine/syllabusIndex';

export interface CatalogChapter {
  classLevel: number;
  subject: string;
  chapter: string;
}

export interface IntentParserContext {
  studentClassName?: string | null;
  lockedClassLevel?: number;
  activeSubject?: string | null;
  activeChapter?: string | null;
  recentMessages?: Array<{ role: 'user' | 'assistant'; content: string }>;
  catalog?: CatalogChapter[];
  currentYear?: number;
}

export function checkPromptGradeMismatch(rawMessage: string, lockedClassLevel: number): string | null {
  const explicitClass = detectExplicitClassLevel(rawMessage);
  if (explicitClass !== null && explicitClass !== lockedClassLevel) {
    return `Your account is registered for Class ${lockedClassLevel}, so I can only generate Class ${lockedClassLevel} material. You can update your class in Profile if needed.`;
  }
  return null;
}

const GENERATION_VERB_RE = /\b(generate|create|build|make|prepare|compile|combine|merge|assemble|give me|draft|curate)\b/i;
const ARTIFACT_NOUN_RE = /\b(question bank|sample paper|practice paper|mock paper|test paper|model paper|board paper|exam paper|\d+\s*-?\s*marks?\s+paper|\bpaper\b|\bquestions\b|\bmcqs?\b|assertion[\s-]*reason|descriptive|question set|worksheet|test series)\b/i;
const TUTORING_GUARD_RE = /\b(ask me a check question|teach me|explain (?:this |that |it )?simpler|give me (?:a |the next )?hint|show (?:me )?(?:the )?solution|show marking scheme|reset this topic|quiz me on)\b/i;

const COMBINE_RE = /\b(combine|merge|pool|gather|consolidate)\b/i;
const REFERENTIAL_CHAPTERS_RE = /\b(these|those|above|mentioned|listed)\s+(?:\d+\s+)?chapters?\b/i;

function detectDifficulty(text: string): EngineDifficulty {
  if (/\b(only\s+difficult|difficult|hard|tough|challenging|hots|high[\s-]*difficulty|advanced)\b/i.test(text)) return 'Hard';
  if (/\b(only\s+easy|easy|basic|beginner|simple)\b/i.test(text)) return 'Easy';
  if (/\b(only\s+medium|medium|moderate|average)\b/i.test(text)) return 'Medium';
  return 'Mixed';
}

function detectCourseVariant(text: string): 'Standard' | 'Basic' | undefined {
  if (/\bmath(?:ematics|s)?\s+standard\b|\bstandard\s+math(?:ematics|s)?\b|\bstandard\b/i.test(text)) return 'Standard';
  if (/\bmath(?:ematics|s)?\s+basic\b|\bbasic\s+math(?:ematics|s)?\b/i.test(text)) return 'Basic';
  return undefined;
}

function detectTotalMarks(text: string): number | undefined {
  const match = text.match(/\b(\d{2,3})\s*-?\s*marks?\b/i);
  if (!match) return undefined;
  const value = Number(match[1]);
  if (Number.isInteger(value) && value >= 10 && value <= 120) return value;
  return undefined;
}

function detectDurationMinutes(text: string, totalMarks?: number): number | undefined {
  const hrMatch = text.match(/\b(\d(?:\.\d)?)\s*(?:hours?|hrs?)\b/i);
  if (hrMatch) return Math.min(240, Math.max(30, Math.round(Number(hrMatch[1]) * 60)));
  const minMatch = text.match(/\b(\d{2,3})\s*(?:minutes?|mins?)\b/i);
  if (minMatch) return Math.min(240, Math.max(30, Number(minMatch[1])));
  if (totalMarks === 80) return 180;
  if (totalMarks === 40) return 90;
  if (totalMarks === 20) return 45;
  return undefined;
}

function detectSources(text: string, currentYear: number): {
  sourceTypes: EngineSourceType[] | undefined;
  yearFrom: number | undefined;
  yearTo: number | undefined;
  strictSourceOnly: boolean;
} {
  const sources = new Set<EngineSourceType>();
  if (/\b(pyqs?|past[\s-]*year|previous[\s-]*year|board papers?|cbse papers?)\b/i.test(text)) sources.add('PYQ');
  if (/\bexemplar\b/i.test(text)) sources.add('EXEMPLAR');
  if (/\bncert\b/i.test(text) && !/\bncert\s+exemplar\b(?!.*\bncert\b)/i.test(text)) {
    sources.add('NCERT');
  } else if (/\bncert\s+(?:textbook|book|exercises?|and)\b/i.test(text)) {
    sources.add('NCERT');
  }
  if (/\bsample\s+papers?\b/i.test(text) && /\bfrom\s+(?:the\s+)?(?:official\s+)?(?:cbse\s+)?sample\s+papers?\b|\bincluding\s+sample\b/i.test(text)) {
    sources.add('SAMPLE');
  }

  let yearFrom: number | undefined;
  let yearTo: number | undefined;
  const lastYearsMatch = text.match(/\b(?:last|past)\s+(\d{1,2})\s+years?\b/i);
  if (lastYearsMatch) {
    const span = Number(lastYearsMatch[1]);
    if (Number.isInteger(span) && span >= 1 && span <= 20) {
      yearFrom = currentYear - span;
      yearTo = currentYear;
      if (sources.size === 0) sources.add('PYQ');
    }
  } else {
    const rangeMatch = text.match(/\b(20\d{2})\s*(?:-|to|–)\s*(20\d{2})\b/i);
    if (rangeMatch) {
      const a = Number(rangeMatch[1]);
      const b = Number(rangeMatch[2]);
      if (a >= 2005 && b <= currentYear + 1 && a <= b) {
        yearFrom = a;
        yearTo = b;
      }
    }
  }

  const strictSourceOnly =
    /\bonly\b/i.test(text) && (sources.size > 0 || yearFrom !== undefined);

  return {
    sourceTypes: sources.size > 0 ? [...sources] : undefined,
    yearFrom,
    yearTo,
    strictSourceOnly,
  };
}

function detectTypeQuotas(text: string): {
  requestedCount?: number;
  countByType?: TypeQuota;
  questionTypes?: EngineQuestionType[];
  notes: string[];
} {
  const quota: TypeQuota = {};
  const notes: string[] = [];

  const mcqMatch = text.match(/\b(\d{1,3})\s*mcqs?\b|\b(\d{1,3})\s*multiple[\s-]*choice\b/i);
  if (mcqMatch) quota.MCQ = Number(mcqMatch[1] ?? mcqMatch[2]);

  const arMatch = text.match(/\b(\d{1,3})\s*assertion[\s-]*(?:and\s*)?reason(?:ing)?(?:\s+questions?)?\b/i);
  if (arMatch) quota['Assertion-Reason'] = Number(arMatch[1]);

  const shortMatch = text.match(/\b(\d{1,3})\s*(?:very\s+)?short[\s-]*answers?(?:\s+questions?)?\b/i);
  if (shortMatch) quota['Short-Answer'] = Number(shortMatch[1]);

  const longMatch = text.match(/\b(\d{1,3})\s*long[\s-]*answers?(?:\s+questions?)?\b/i);
  if (longMatch) quota['Long-Answer'] = Number(longMatch[1]);

  const numMatch = text.match(/\b(\d{1,3})\s*numericals?(?:\s+questions?)?\b/i);
  if (numMatch) quota.Numerical = Number(numMatch[1]);

  const caseMatch = text.match(/\b(\d{1,3})\s*case[\s-]*based(?:\s+questions?)?\b/i);
  if (caseMatch) quota['Case-Based'] = Number(caseMatch[1]);

  const descMatch = text.match(/\b(\d{1,3})\s*descriptive(?:\s+questions?)?\b/i);
  if (descMatch) {
    const descCount = Number(descMatch[1]);
    if (descCount > 0) {
      const shortShare = Math.ceil(descCount * 0.6);
      const longShare = descCount - shortShare;
      quota['Short-Answer'] = (quota['Short-Answer'] ?? 0) + shortShare;
      quota['Long-Answer'] = (quota['Long-Answer'] ?? 0) + longShare;
      notes.push(`Mapped ${descCount} descriptive questions to ${shortShare} Short-Answer and ${longShare} Long-Answer items.`);
    }
  }

  const quotaSum = ENGINE_QUESTION_TYPES.reduce((sum, type) => sum + (quota[type] ?? 0), 0);
  const totalMatch = text.match(/\b(\d{1,3})\s+questions?\b/i);
  const explicitTotal = totalMatch ? Number(totalMatch[1]) : undefined;

  if (quotaSum > 0) {
    if (explicitTotal && explicitTotal !== quotaSum) {
      notes.push(`Adjusted total count to ${quotaSum} to match the sum of requested question types.`);
    }
    const clampedTotal = Math.min(MAX_BANK_QUESTIONS, quotaSum);
    return {
      requestedCount: clampedTotal,
      countByType: quota,
      questionTypes: ENGINE_QUESTION_TYPES.filter((type) => (quota[type] ?? 0) > 0),
      notes,
    };
  }

  const selectedTypes: EngineQuestionType[] = [];
  if (/\bmcqs?\b|\bmultiple[\s-]*choice\b/i.test(text)) selectedTypes.push('MCQ');
  if (/\bassertion[\s-]*reason/i.test(text)) selectedTypes.push('Assertion-Reason');
  if (/\bshort[\s-]*answer/i.test(text)) selectedTypes.push('Short-Answer');
  if (/\bnumerical/i.test(text)) selectedTypes.push('Numerical');
  if (/\blong[\s-]*answer/i.test(text)) selectedTypes.push('Long-Answer');
  if (/\bcase[\s-]*based/i.test(text)) selectedTypes.push('Case-Based');

  return {
    requestedCount: explicitTotal !== undefined ? Math.min(MAX_BANK_QUESTIONS, Math.max(1, explicitTotal)) : undefined,
    questionTypes: selectedTypes.length > 0 ? selectedTypes : undefined,
    notes,
  };
}

function matchChaptersInText(
  text: string,
  classLevel: number,
  subject: string,
  catalog: CatalogChapter[],
): string[] {
  const found = new Set<string>();
  const lower = text.toLowerCase();

  // 1. Resolve explicit chapter numbers ("Chapter 3", "Ch 3", "Chapters 1, 2, 3, 4 and 5")
  const numPattern = /\b(?:chapters?|ch\.?)\s*(\d{1,2})(?:\s*(?:,|and|&)\s*(\d{1,2}))*/gi;
  let numMatch: RegExpExecArray | null = numPattern.exec(text);
  while (numMatch !== null) {
    const chunk = numMatch[0];
    const digits = chunk.match(/\d{1,2}/g) ?? [];
    for (const digit of digits) {
      const resolved = resolveChapterByNumber(classLevel, subject, Number(digit));
      if (resolved) found.add(resolved);
    }
    numMatch = numPattern.exec(text);
  }

  // 2. Match known NCERT syllabus names and DB catalog chapters
  const candidateNames = new Set<string>([
    ...getKnownChaptersForSubject(classLevel, subject),
    ...catalog
      .filter((item) => item.classLevel === classLevel && item.subject === subject)
      .map((item) => item.chapter),
  ]);
  for (const name of candidateNames) {
    if (name.length >= 4 && lower.includes(name.toLowerCase())) {
      found.add(name);
    }
  }

  return [...found];
}

function extractChaptersFromRecentHistory(
  recentMessages: Array<{ role: 'user' | 'assistant'; content: string }>,
  classLevel: number,
  subject: string,
  catalog: CatalogChapter[],
): string[] {
  const collected = new Set<string>();
  for (const message of [...recentMessages].reverse().slice(0, 6)) {
    const matches = matchChaptersInText(message.content, classLevel, subject, catalog);
    for (const ch of matches) collected.add(ch);
    if (collected.size >= 5) break;
  }
  return [...collected];
}

function buildTitle(params: {
  kind: 'paper' | 'question_bank';
  mode: 'paper' | 'question_bank' | 'combine';
  classLevel: number;
  subject: string;
  difficulty: EngineDifficulty;
  totalMarks?: number;
  requestedCount?: number;
  courseVariant?: 'Standard' | 'Basic';
  chapters: string[];
}): string {
  const subjectLabel = params.courseVariant ? `${params.subject} ${params.courseVariant}` : params.subject;
  const diffLabel = params.difficulty === 'Mixed' ? '' : ` · ${params.difficulty}`;
  if (params.kind === 'paper') {
    return `Class ${params.classLevel} ${subjectLabel} · ${params.totalMarks ?? 80} Marks Paper${diffLabel}`;
  }
  if (params.mode === 'combine') {
    return `Combined Question Bank · ${subjectLabel} (${params.chapters.length} Chapters)`;
  }
  const countLabel = params.requestedCount ? ` (${params.requestedCount} Qs)` : '';
  return `Class ${params.classLevel} ${subjectLabel} Question Bank${countLabel}${diffLabel}`;
}

export function parseAcademicIntent(
  rawMessage: string,
  context: IntentParserContext = {},
): ParsedAcademicIntent {
  const text = rawMessage.trim();
  if (!text) {
    return { isGenerationIntent: false, confidence: 'low', request: null, missingFields: [], clarificationPrompt: null, notes: [] };
  }

  if (TUTORING_GUARD_RE.test(text) && !/\b(question bank|sample paper|practice paper|\d+\s*-?\s*marks?\s+paper|\bcombine\b)\b/i.test(text)) {
    return { isGenerationIntent: false, confidence: 'low', request: null, missingFields: [], clarificationPrompt: null, notes: [] };
  }

  const hasVerb = GENERATION_VERB_RE.test(text);
  const hasNoun = ARTIFACT_NOUN_RE.test(text);
  const hasQuota = /\b\d{1,3}\s*(?:mcqs?|assertion[\s-]*reason|descriptive|short[\s-]*answer|long[\s-]*answer|numericals?|case[\s-]*based)\b/i.test(text);
  const isCombine = COMBINE_RE.test(text) && /\b(questions?|chapters?)\b/i.test(text);

  if (!((hasVerb && hasNoun) || isCombine || hasQuota)) {
    return { isGenerationIntent: false, confidence: 'low', request: null, missingFields: [], clarificationPrompt: null, notes: [] };
  }

  const currentYear = context.currentYear ?? new Date().getFullYear();
  const catalog = context.catalog ?? [];
  const notes: string[] = [];

  const isQuestionBankPhrase = /\b(question bank|question set|worksheet|compile|combine|merge)\b/i.test(text);
  const isPaperPhrase = /\b(sample paper|practice paper|mock paper|test paper|model paper|exam paper|\d+\s*-?\s*marks?\s+paper|\bpaper\b)\b/i.test(text)
    && !/\bfrom\s+(?:the\s+)?(?:last|past)\s+\d+\s+years?\s+of\s+cbse\s+papers?\b/i.test(text);

  const mode: AcademicRequest['mode'] = isCombine
    ? 'combine'
    : (isQuestionBankPhrase || hasQuota || !isPaperPhrase)
      ? 'question_bank'
      : 'paper';
  const kind: AcademicRequest['kind'] = mode === 'paper' ? 'paper' : 'question_bank';

  const explicitClass = detectExplicitClassLevel(text);
  if (context.lockedClassLevel !== undefined && explicitClass !== null && explicitClass !== context.lockedClassLevel) {
    return {
      isGenerationIntent: true,
      confidence: 'high',
      request: null,
      missingFields: ['classLevel'],
      clarificationPrompt: `Your account is registered for Class ${context.lockedClassLevel}, so I can only generate Class ${context.lockedClassLevel} material. You can update your class in Profile if needed.`,
      notes: [`Blocked cross-grade request for Class ${explicitClass}.`],
    };
  }

  const classLevel = context.lockedClassLevel ?? explicitClass ?? parseClassLevel(context.studentClassName) ?? 10;
  const detectedSubject = extractSubjectFromText(text);
  const fallbackSubject = normalizeSubject(context.activeSubject);
  const subject = detectedSubject ?? fallbackSubject ?? 'Math';

  const difficulty = detectDifficulty(text);
  const courseVariant = detectCourseVariant(text);
  const totalMarks = detectTotalMarks(text);
  const durationMinutes = detectDurationMinutes(text, totalMarks ?? (mode === 'paper' ? 80 : undefined));
  const sources = detectSources(text, currentYear);
  const quotas = detectTypeQuotas(text);
  notes.push(...quotas.notes);

  let chapters = matchChaptersInText(text, classLevel, subject, catalog);
  if (chapters.length === 0 && REFERENTIAL_CHAPTERS_RE.test(text) && context.recentMessages) {
    chapters = extractChaptersFromRecentHistory(context.recentMessages, classLevel, subject, catalog);
  }
  if (chapters.length === 0 && /\bchapter\s*\d+\b/i.test(text) && !detectedSubject) {
    return {
      isGenerationIntent: true,
      confidence: 'medium',
      request: null,
      missingFields: ['subject'],
      clarificationPrompt: `Which subject is that chapter from (e.g., Class ${classLevel} Math, Science, Social Science, English, or Hindi)?`,
      notes,
    };
  }
  if (chapters.length === 0 && REFERENTIAL_CHAPTERS_RE.test(text) && isCombine) {
    return {
      isGenerationIntent: true,
      confidence: 'medium',
      request: null,
      missingFields: ['chapters'],
      clarificationPrompt: `Please list the chapter names or numbers you want to combine (for example: "Combine Class ${classLevel} Math chapters 1, 2, 3, 4, and 5").`,
      notes,
    };
  }
  if (chapters.length === 0 && context.activeChapter && !isPaperPhrase && !sources.yearFrom && !hasQuota && !isCombine) {
    // Only inherit active chapter for narrow single-topic requests if it actually belongs to the active subject
    if (!detectedSubject || detectedSubject === fallbackSubject) {
      chapters = [context.activeChapter];
    }
  }

  const effectiveTotalMarks = mode === 'paper' ? (totalMarks ?? 80) : totalMarks;
  const useStandardBlueprint = mode === 'paper' && effectiveTotalMarks === 80 && !quotas.questionTypes;
  const effectiveDuration = mode === 'paper' ? (durationMinutes ?? (effectiveTotalMarks === 80 ? 180 : 90)) : 0;

  if (sources.sourceTypes && sources.yearFrom) {
    notes.push(`Filtering verified sources from ${sources.yearFrom}–${sources.yearTo ?? currentYear}.`);
  }
  if (courseVariant) {
    notes.push(`Requested ${subject} ${courseVariant} blueprint.`);
  }

  const requestedCount = quotas.requestedCount;
  const request: AcademicRequest = {
    mode,
    kind,
    title: buildTitle({
      kind,
      mode,
      classLevel,
      subject,
      difficulty,
      totalMarks: effectiveTotalMarks,
      requestedCount,
      courseVariant,
      chapters,
    }),
    classLevel,
    subject,
    difficulty,
    chapters,
    totalMarks: effectiveTotalMarks,
    durationMinutes: effectiveDuration,
    requestedCount,
    countByType: quotas.countByType,
    questionTypes: quotas.questionTypes,
    sourceFilter: {
      sourceTypes: sources.sourceTypes,
      yearFrom: sources.yearFrom,
      yearTo: sources.yearTo,
      strictSourceOnly: sources.strictSourceOnly,
      courseVariant,
    },
    useStandardBlueprint,
  };

  return {
    isGenerationIntent: true,
    confidence: 'high',
    request,
    missingFields: [],
    clarificationPrompt: null,
    notes,
  };
}
