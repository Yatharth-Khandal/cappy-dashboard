import 'server-only';

import { z } from 'zod';
import type { GeneratedPaper, Question } from '@prisma/client';
import { getDb } from '@/lib/db';
import { callStructuredJsonProvider, hasLiveAiProvider } from '@/lib/regain';
import {
  difficultyForQuestion,
  fromBankQuestion,
  generatedFromReference,
  type PaperQuestionType,
} from '@/lib/paperGenerator';
import {
  buildMarksPlanForTotal,
  buildQuotaPlan,
  buildStandard80MarkPlan,
  countSectionQuestions,
  ENGINE_MARKS_BY_TYPE,
  sectionMetaForType,
  verifySectionMarks,
  type PlannedQuestionSlot,
} from '@/lib/academic-engine/marksValidator';
import { selectBankQuestions } from '@/lib/academic-engine/sourceSelector';
import { getKnownChaptersForSubject } from '@/lib/academic-engine/syllabusIndex';
import {
  academicArtifactSchema,
  artifactSectionSchema,
  artifactSummarySchema,
  ENGINE_DIFFICULTIES,
  ENGINE_QUESTION_TYPES,
  GENERATED_PRACTICE_SOURCE_REF,
  sourceFilterSchema,
  type AcademicArtifactPayload,
  type AcademicArtifactQuestion,
  type AcademicArtifactSection,
  type AcademicArtifactSummary,
  type AcademicRequest,
  type ArtifactShortage,
  type CompactArtifactMeta,
  type EngineDifficulty,
  type EngineQuestionType,
  type SourceBreakdown,
} from '@/lib/academic-engine/types';

const aiGeneratedItemSchema = z.object({
  questionText: z.string().min(8).max(2000),
  options: z.array(z.string().min(1).max(300)).optional(),
  answerText: z.string().min(1).max(2000),
  markingScheme: z.string().min(1).max(2000),
});

const aiBatchResponseSchema = z.object({
  questions: z.array(aiGeneratedItemSchema),
});

type SingleDifficulty = Exclude<EngineDifficulty, 'Mixed'>;

function resolveDifficulty(requested: EngineDifficulty, index: number): SingleDifficulty {
  if (requested !== 'Mixed') return requested;
  return difficultyForQuestion('Mixed', index);
}

function buildSourceBreakdown(sections: AcademicArtifactSection[]): SourceBreakdown {
  const counts: SourceBreakdown = {};
  for (const section of sections) {
    for (const q of section.questions) {
      counts[q.sourceType] = (counts[q.sourceType] ?? 0) + 1;
    }
  }
  return counts;
}

function synthesizeTemplateQuestion(params: {
  number: number;
  classLevel: number;
  subject: string;
  chapter: string;
  type: EngineQuestionType;
  marks: number;
  difficulty: SingleDifficulty;
  variationIndex: number;
}): AcademicArtifactQuestion {
  const { number, classLevel, subject, chapter, type, marks, difficulty, variationIndex } = params;
  const tag = `#${variationIndex + 1}`;
  let questionText = '';
  let options: string[] = [];
  let answerText = '';
  let markingScheme = '';

  if (type === 'MCQ') {
    questionText = `[${chapter} · Practice ${tag}] Which statement best applies a core Class ${classLevel} ${subject} concept from ${chapter} at ${difficulty.toLowerCase()} level?`;
    options = [
      `A. Apply the standard NCERT definition/theorem from ${chapter} with verified conditions.`,
      `B. Reverse the sign or condition of the core rule in ${chapter}.`,
      `C. Ignore units, constraints, or assumptions stated in the problem.`,
      `D. Use an unrelated formula from a different unit.`,
    ];
    answerText = options[0] ?? '';
    markingScheme = `1 mark for selecting the option grounded in the correct ${chapter} rule and its required conditions.`;
  } else if (type === 'Assertion-Reason') {
    questionText = `[${chapter} · Practice ${tag}] Assertion (A): Solving ${difficulty.toLowerCase()}-level ${chapter} problems requires stating the governing law or relation first. Reason (R): The validity of the result in ${chapter} depends on verifying the conditions of that relation.`;
    options = [
      'A. Both A and R are true, and R correctly explains A.',
      'B. Both A and R are true, but R does not explain A.',
      'C. A is true, but R is false.',
      'D. A is false, but R is true.',
    ];
    answerText = options[0] ?? '';
    markingScheme = `1 mark for identifying that both statements are accurate and R provides the logical justification for A.`;
  } else if (type === 'Numerical') {
    questionText = `[${chapter} · Practice ${tag}] Formulate and solve a multi-step ${difficulty.toLowerCase()}-level numerical problem from Class ${classLevel} ${subject}, Chapter "${chapter}". State given values, the governing formula, substitution with units, and the final result.`;
    answerText = `Expected structure: (1) Given data, (2) Governing ${chapter} formula, (3) Step-by-step substitution and arithmetic, (4) Final answer with correct units.`;
    markingScheme = `Award ${marks} marks total: 1 mark for formula/setup, 1 mark for correct substitution and working, 1 mark for accurate final value with units.`;
  } else if (type === 'Long-Answer') {
    questionText = `[${chapter} · Practice ${tag}] Explain a central concept or derivation from Class ${classLevel} ${subject} ("${chapter}") in detail. Include definitions, step-by-step reasoning or proof, a supporting diagram/example where relevant, and a concluding statement.`;
    answerText = `A structured ${marks}-mark response covering definition/premise, logical derivation or key points, example/application from ${chapter}, and conclusion.`;
    markingScheme = `Distribute ${marks} marks: 1 mark for key concept/definition, 2–3 marks for structured reasoning/derivation steps, 1 mark for example or application and clear conclusion.`;
  } else if (type === 'Case-Based') {
    questionText = `[${chapter} · Practice ${tag}] Case Study: A student investigates a real-world scenario linked to Class ${classLevel} ${subject} ("${chapter}").\n(a) Identify the primary concept or principle from ${chapter} governing this situation. [1 mark]\n(b) Explain how changing one condition affects the outcome. [1 mark]\n(c) Apply the principle to solve or justify the final conclusion. [2 marks]`;
    answerText = `(a) Core principle from ${chapter}. (b) Causal relationship under the changed condition. (c) Justified application supported by chapter evidence/formula.`;
    markingScheme = `Award 1 mark for part (a), 1 mark for part (b), and 2 marks for reasoned application in part (c).`;
  } else {
    questionText = `[${chapter} · Practice ${tag}] Briefly explain an important relationship or application from Class ${classLevel} ${subject}, Chapter "${chapter}", supporting your answer with one clear example or step.`;
    answerText = `State the core point from ${chapter} clearly and support it with one accurate reason, step, or NCERT-aligned example.`;
    markingScheme = `Award ${marks} marks: 1 mark for the accurate core point and ${Math.max(1, marks - 1)} mark(s) for supporting explanation or example.`;
  }

  return {
    number,
    type,
    chapter,
    marks,
    difficulty,
    questionText,
    options,
    sourceType: 'GENERATED',
    sourceRef: GENERATED_PRACTICE_SOURCE_REF,
    answerText,
    markingScheme,
  };
}

interface GapSlotRequest {
  slotIndex: number;
  number: number;
  type: EngineQuestionType;
  marks: number;
  difficulty: SingleDifficulty;
  chapter: string;
}

async function generateAiBatch(
  batch: GapSlotRequest[],
  classLevel: number,
  subject: string,
  courseVariant?: 'Standard' | 'Basic',
): Promise<Array<z.infer<typeof aiGeneratedItemSchema> | null>> {
  const specs = batch.map((slot, i) => ({
    idx: i,
    type: slot.type,
    marks: slot.marks,
    difficulty: slot.difficulty,
    chapter: slot.chapter,
  }));

  const variantNote = courseVariant ? ` (${courseVariant} level)` : '';
  const systemPrompt = [
    `You are generating ORIGINAL CBSE-pattern practice questions for Class ${classLevel} ${subject}${variantNote}.`,
    'Never claim any question is an official CBSE paper, PYQ, or quoted NCERT Exemplar item.',
    'Generate distinct, accurate, syllabus-aligned questions with complete answerText and clear step-wise markingScheme.',
    'For MCQ and Assertion-Reason, include exactly 4 options labeled "A. ...", "B. ...", "C. ...", "D. ...".',
    'Return ONLY valid JSON: {"questions":[{"questionText":"...","options":["A. ..."],"answerText":"...","markingScheme":"..."}]} matching the exact count and order of the input specs.',
  ].join('\n');

  const raw = await callStructuredJsonProvider(
    systemPrompt,
    [{ role: 'user', content: JSON.stringify({ count: batch.length, specs }) }],
    { maxTokens: 3200, timeoutMs: 18000, temperature: 0.45 },
  );
  if (raw === null) return batch.map(() => null);

  const parsed = aiBatchResponseSchema.safeParse(raw);
  if (!parsed.success) return batch.map(() => null);

  return batch.map((_, idx) => parsed.data.questions[idx] ?? null);
}

async function fillGaps(
  gaps: GapSlotRequest[],
  referencePool: Question[],
  classLevel: number,
  subject: string,
  courseVariant?: 'Standard' | 'Basic',
): Promise<{
  filled: Map<number, AcademicArtifactQuestion>;
  usedLiveAi: boolean;
  usedFallback: boolean;
}> {
  const filled = new Map<number, AcademicArtifactQuestion>();
  let usedLiveAi = false;
  let usedFallback = false;

  if (gaps.length === 0) return { filled, usedLiveAi, usedFallback };

  const liveEnabled = hasLiveAiProvider();
  const batchSize = 10;
  const maxLiveBatches = 4; // cap latency for very large requests (e.g. 100 Qs)

  if (liveEnabled) {
    const batches: GapSlotRequest[][] = [];
    for (let i = 0; i < gaps.length && batches.length < maxLiveBatches; i += batchSize) {
      batches.push(gaps.slice(i, i + batchSize));
    }

    // Run up to 2 batches concurrently
    for (let b = 0; b < batches.length; b += 2) {
      const wave = batches.slice(b, b + 2);
      const results = await Promise.all(
        wave.map((batch) => generateAiBatch(batch, classLevel, subject, courseVariant)),
      );
      wave.forEach((batch, waveIdx) => {
        const aiItems = results[waveIdx] ?? [];
        batch.forEach((slot, itemIdx) => {
          const generated = aiItems[itemIdx];
          if (!generated) return;
          usedLiveAi = true;
          filled.set(slot.slotIndex, {
            number: slot.number,
            type: slot.type,
            chapter: slot.chapter,
            marks: slot.marks,
            difficulty: slot.difficulty,
            questionText: generated.questionText,
            options: generated.options ?? [],
            sourceType: 'GENERATED',
            sourceRef: GENERATED_PRACTICE_SOURCE_REF,
            answerText: generated.answerText,
            markingScheme: generated.markingScheme,
          });
        });
      });
    }
  }

  for (let i = 0; i < gaps.length; i += 1) {
    const slot = gaps[i];
    if (!slot || filled.has(slot.slotIndex)) continue;
    usedFallback = true;

    const chapterRef = referencePool.find((q) => q.chapter === slot.chapter && q.type === slot.type)
      ?? referencePool.find((q) => q.chapter === slot.chapter)
      ?? referencePool[i % Math.max(1, referencePool.length)];

    if (chapterRef && referencePool.length > 0 && i < referencePool.length * 2) {
      const adapted = generatedFromReference(
        chapterRef,
        slot.chapter,
        slot.type as PaperQuestionType,
        slot.marks,
        slot.difficulty,
        slot.number,
        i,
      );
      filled.set(slot.slotIndex, {
        ...adapted,
        sourceType: 'GENERATED',
        sourceRef: GENERATED_PRACTICE_SOURCE_REF,
      });
    } else {
      filled.set(slot.slotIndex, synthesizeTemplateQuestion({
        number: slot.number,
        classLevel,
        subject,
        chapter: slot.chapter,
        type: slot.type,
        marks: slot.marks,
        difficulty: slot.difficulty,
        variationIndex: i,
      }));
    }
  }

  return { filled, usedLiveAi, usedFallback };
}

function groupIntoSections(questions: AcademicArtifactQuestion[]): AcademicArtifactSection[] {
  const map = new Map<string, AcademicArtifactSection>();
  for (const question of questions) {
    const meta = sectionMetaForType(question.type);
    let section = map.get(meta.code);
    if (!section) {
      section = { code: meta.code, heading: meta.heading, totalMarks: 0, questions: [] };
      map.set(meta.code, section);
    }
    section.questions.push(question);
    section.totalMarks += question.marks;
  }
  return [...map.values()].sort((a, b) => a.code.localeCompare(b.code));
}

export async function generateAndPersistArtifact(
  request: AcademicRequest,
  studentId: string,
  lockedClassLevel?: number,
): Promise<AcademicArtifactPayload> {
  if (lockedClassLevel !== undefined && request.classLevel !== lockedClassLevel) {
    throw new Error(
      `Your account is registered for Class ${lockedClassLevel}, so I can only generate Class ${lockedClassLevel} material. You can update your class in Profile if needed.`,
    );
  }
  const db = getDb();
  const warnings: string[] = [];
  const shortages: ArtifactShortage[] = [];

  const selection = await selectBankQuestions({
    classLevel: request.classLevel,
    subject: request.subject,
    chapters: request.chapters.length > 0 ? request.chapters : undefined,
    difficulty: request.difficulty,
    questionTypes: request.questionTypes,
    sourceFilter: request.sourceFilter,
  });

  // Also grab a broader reference pool for gap-filling (never labeled as PYQ)
  const referencePool = request.sourceFilter.strictSourceOnly
    ? []
    : await db.question.findMany({
      where: {
        classLevel: request.classLevel,
        subject: request.subject,
      },
      orderBy: [{ chapter: 'asc' }, { createdAt: 'asc' }],
    });

  const knownChapters = request.chapters.length > 0
    ? request.chapters
    : [...new Set([
      ...selection.questions.map((q) => q.chapter),
      ...referencePool.map((q) => q.chapter),
      ...getKnownChaptersForSubject(request.classLevel, request.subject),
    ])];
  const chaptersToUse = knownChapters.length > 0 ? knownChapters : [`${request.subject} Syllabus`];

  let sections: AcademicArtifactSection[] = [];
  let retrievedCount = 0;
  let generatedCount = 0;
  let requestedCount = 0;
  let totalMarks = 0;
  let usedLiveAi = false;
  let usedFallback = false;

  if (request.mode === 'combine' || (request.sourceFilter.strictSourceOnly && request.mode === 'question_bank')) {
    const questions: AcademicArtifactQuestion[] = selection.questions.map((q, index) => {
      const qType = (ENGINE_QUESTION_TYPES.includes(q.type as EngineQuestionType)
        ? q.type
        : 'Short-Answer') as EngineQuestionType;
      const diff = (ENGINE_DIFFICULTIES.includes(q.difficulty as EngineDifficulty) && q.difficulty !== 'Mixed'
        ? q.difficulty
        : 'Medium') as SingleDifficulty;
      const marks = ENGINE_MARKS_BY_TYPE[qType];
      return {
        ...fromBankQuestion(q, marks, diff, index + 1),
        type: qType,
        difficulty: diff,
      };
    });

    retrievedCount = questions.length;
    requestedCount = request.requestedCount ?? questions.length;
    sections = groupIntoSections(questions);
    totalMarks = sections.reduce((sum, s) => sum + s.totalMarks, 0);

    if (questions.length === 0) {
      const filterDesc = [
        request.difficulty !== 'Mixed' ? request.difficulty : '',
        request.sourceFilter.sourceTypes?.join('/') ?? '',
        request.sourceFilter.yearFrom ? `${request.sourceFilter.yearFrom}–${request.sourceFilter.yearTo ?? new Date().getFullYear()}` : '',
      ].filter(Boolean).join(' ');
      warnings.push(
        `No verified matching questions found in the local database for ${filterDesc || 'these filters'}. No fake PYQs were fabricated.`,
      );
      if (request.sourceFilter.strictSourceOnly) {
        shortages.push({
          label: filterDesc || 'Strict source filter',
          requested: request.requestedCount ?? 1,
          available: 0,
          filledWithGenerated: 0,
        });
      }
    } else if (request.sourceFilter.strictSourceOnly && request.requestedCount && questions.length < request.requestedCount) {
      shortages.push({
        label: 'Verified strict-source matches',
        requested: request.requestedCount,
        available: questions.length,
        filledWithGenerated: 0,
      });
      warnings.push(
        `Only ${questions.length} verified question${questions.length === 1 ? '' : 's'} matched your strict source filter. No generated items were mixed in.`,
      );
    }
  } else {
    let slots: PlannedQuestionSlot[] = [];
    if (request.mode === 'paper') {
      const targetMarks = request.totalMarks ?? 80;
      if (request.useStandardBlueprint && targetMarks === 80) {
        slots = buildStandard80MarkPlan(request.subject);
      } else {
        slots = buildMarksPlanForTotal(targetMarks, request.questionTypes ?? [...ENGINE_QUESTION_TYPES]);
      }
    } else if (request.countByType) {
      slots = buildQuotaPlan(request.countByType);
    } else {
      const count = request.requestedCount ?? 10;
      const types = request.questionTypes && request.questionTypes.length > 0
        ? request.questionTypes
        : (['MCQ', 'Assertion-Reason', 'Short-Answer', 'Long-Answer'] as EngineQuestionType[]);
      for (let i = 0; i < count; i += 1) {
        const type = types[i % types.length] ?? 'Short-Answer';
        const meta = sectionMetaForType(type);
        slots.push({ type, marks: ENGINE_MARKS_BY_TYPE[type], sectionCode: meta.code, sectionHeading: meta.heading });
      }
    }

    requestedCount = slots.length;
    const usedIds = new Set<string>();
    const arranged = new Array<AcademicArtifactQuestion | undefined>(slots.length);
    const gaps: GapSlotRequest[] = [];

    for (let i = 0; i < slots.length; i += 1) {
      const slot = slots[i];
      if (!slot) continue;
      const chapter = chaptersToUse[i % chaptersToUse.length] ?? chaptersToUse[0] ?? request.subject;
      const difficulty = resolveDifficulty(request.difficulty, i);

      const exactMatch = selection.questions.find(
        (q) => !usedIds.has(q.id) && q.type === slot.type && q.chapter === chapter && (request.difficulty === 'Mixed' || q.difficulty === difficulty),
      ) ?? selection.questions.find(
        (q) => !usedIds.has(q.id) && q.type === slot.type && (request.difficulty === 'Mixed' || q.difficulty === difficulty),
      );

      if (exactMatch) {
        usedIds.add(exactMatch.id);
        retrievedCount += 1;
        const sourceDiff = (request.difficulty === 'Mixed' && (exactMatch.difficulty === 'Easy' || exactMatch.difficulty === 'Medium' || exactMatch.difficulty === 'Hard'))
          ? exactMatch.difficulty
          : difficulty;
        arranged[i] = {
          ...fromBankQuestion(exactMatch, slot.marks, sourceDiff, i + 1),
          type: slot.type,
          difficulty: sourceDiff,
        };
      } else {
        gaps.push({
          slotIndex: i,
          number: i + 1,
          type: slot.type,
          marks: slot.marks,
          difficulty,
          chapter,
        });
      }
    }

    if (gaps.length > 0) {
      const gapFill = await fillGaps(gaps, referencePool, request.classLevel, request.subject, request.sourceFilter.courseVariant);
      usedLiveAi = gapFill.usedLiveAi;
      usedFallback = gapFill.usedFallback;

      for (const gap of gaps) {
        const question = gapFill.filled.get(gap.slotIndex);
        if (question) {
          arranged[gap.slotIndex] = question;
          generatedCount += 1;
        }
      }

      if (request.sourceFilter.sourceTypes && request.sourceFilter.sourceTypes.length > 0) {
        shortages.push({
          label: `${request.sourceFilter.sourceTypes.join(' / ')} matches`,
          requested: requestedCount,
          available: retrievedCount,
          filledWithGenerated: generatedCount,
        });
        warnings.push(
          `Found ${retrievedCount} verified ${request.sourceFilter.sourceTypes.join('/')} item(s). Filled the remaining ${generatedCount} slot(s) with clearly labeled Generated CBSE-pattern practice questions.`,
        );
      } else {
        warnings.push(
          `${retrievedCount} question(s) retrieved from the bank and ${generatedCount} question(s) generated as CBSE-pattern practice (not official PYQs).`,
        );
      }
      if (!hasLiveAiProvider()) {
        warnings.push('No live AI provider key is configured, so generated gaps used deterministic CBSE-pattern templates.');
      }
    }

    const finalQuestions = arranged.filter((item): item is AcademicArtifactQuestion => item !== undefined);

    // Add internal choices for Long-Answer / Case-Based in paper mode (max 2)
    if (request.mode === 'paper') {
      let internalChoicesAdded = 0;
      for (let i = 0; i < finalQuestions.length && internalChoicesAdded < 2; i += 1) {
        const q = finalQuestions[i];
        if (!q || (q.type !== 'Long-Answer' && q.type !== 'Case-Based')) continue;
        const alt = synthesizeTemplateQuestion({
          number: q.number,
          classLevel: request.classLevel,
          subject: request.subject,
          chapter: q.chapter,
          type: q.type,
          marks: q.marks,
          difficulty: q.difficulty,
          variationIndex: 100 + i,
        });
        q.internalChoice = {
          number: q.number,
          type: alt.type,
          chapter: alt.chapter,
          marks: alt.marks,
          difficulty: alt.difficulty,
          questionText: alt.questionText,
          options: alt.options,
          sourceType: alt.sourceType,
          sourceRef: alt.sourceRef,
          answerText: alt.answerText,
          markingScheme: alt.markingScheme,
        };
        internalChoicesAdded += 1;
      }
    }

    sections = groupIntoSections(finalQuestions);
    totalMarks = request.mode === 'paper'
      ? (request.totalMarks ?? sections.reduce((sum, s) => sum + s.totalMarks, 0))
      : sections.reduce((sum, s) => sum + s.totalMarks, 0);
  }

  const actualCount = countSectionQuestions(sections);
  const marksVerified = request.mode === 'paper'
    ? verifySectionMarks(sections, request.totalMarks ?? totalMarks)
    : verifySectionMarks(sections, totalMarks);
  const countVerified = request.mode === 'combine'
    ? true
    : actualCount === requestedCount;

  const generationMode: AcademicArtifactSummary['generationMode'] = generatedCount === 0
    ? 'bank-only'
    : usedLiveAi && !usedFallback
      ? 'live-ai'
      : usedLiveAi && usedFallback
        ? 'mixed'
        : 'template-fallback';

  const summary: AcademicArtifactSummary = {
    kind: request.kind,
    mode: request.mode,
    requestedCount,
    actualCount,
    retrievedCount,
    generatedCount,
    sourceBreakdown: buildSourceBreakdown(sections),
    shortages,
    warnings,
    marksVerified,
    countVerified,
    generationMode,
    strictSourceOnly: request.sourceFilter.strictSourceOnly,
    courseVariant: request.sourceFilter.courseVariant,
    yearFrom: request.sourceFilter.yearFrom,
    yearTo: request.sourceFilter.yearTo,
  };

  const chaptersUsed = [...new Set(sections.flatMap((s) => s.questions.map((q) => q.chapter)))];
  const chaptersToSave = chaptersUsed.length > 0 ? chaptersUsed : request.chapters;

  const saved = await db.generatedPaper.create({
    data: {
      studentId,
      classLevel: request.classLevel,
      subject: request.subject,
      difficulty: request.difficulty,
      chaptersJson: JSON.stringify(chaptersToSave),
      totalMarks,
      durationMinutes: request.durationMinutes ?? 0,
      sectionsJson: JSON.stringify(sections),
      kind: request.kind,
      title: request.title,
      sourceFilterJson: JSON.stringify(request.sourceFilter),
      summaryJson: JSON.stringify(summary),
    },
  });

  return {
    id: saved.id,
    kind: request.kind,
    title: request.title,
    classLevel: saved.classLevel,
    subject: saved.subject,
    difficulty: request.difficulty,
    chapters: chaptersToSave,
    totalMarks: saved.totalMarks,
    durationMinutes: saved.durationMinutes,
    createdAt: saved.createdAt.toISOString(),
    sections,
    summary,
  };
}

export function toCompactArtifactMeta(artifact: AcademicArtifactPayload): CompactArtifactMeta {
  return {
    id: artifact.id,
    kind: artifact.kind,
    title: artifact.title,
    classLevel: artifact.classLevel,
    subject: artifact.subject,
    difficulty: artifact.difficulty,
    chapters: artifact.chapters,
    totalMarks: artifact.totalMarks,
    durationMinutes: artifact.durationMinutes,
    questionCount: artifact.summary.actualCount,
    retrievedCount: artifact.summary.retrievedCount,
    generatedCount: artifact.summary.generatedCount,
    marksVerified: artifact.summary.marksVerified,
    countVerified: artifact.summary.countVerified,
    sourceBreakdown: artifact.summary.sourceBreakdown,
    warnings: artifact.summary.warnings,
  };
}

export function hydrateArtifactFromRow(row: GeneratedPaper): AcademicArtifactPayload | null {
  try {
    const rawSections: unknown = JSON.parse(row.sectionsJson);
    const rawChapters: unknown = JSON.parse(row.chaptersJson);
    const sectionsParsed = z.array(artifactSectionSchema).safeParse(rawSections);
    const chaptersParsed = z.array(z.string()).safeParse(rawChapters);
    if (!sectionsParsed.success || !chaptersParsed.success) return null;

    const sections = sectionsParsed.data;
    const chapters = chaptersParsed.data;
    const actualCount = countSectionQuestions(sections);
    const sourceBreakdown = buildSourceBreakdown(sections);
    const generatedCount = sourceBreakdown.GENERATED ?? 0;
    const retrievedCount = actualCount - generatedCount;

    let summary: AcademicArtifactSummary;
    if (row.summaryJson) {
      const parsedSummary = artifactSummarySchema.safeParse(JSON.parse(row.summaryJson) as unknown);
      if (parsedSummary.success) {
        summary = parsedSummary.data;
      } else {
        summary = {
          kind: row.kind === 'question_bank' ? 'question_bank' : 'paper',
          mode: row.kind === 'question_bank' ? 'question_bank' : 'paper',
          requestedCount: actualCount,
          actualCount,
          retrievedCount,
          generatedCount,
          sourceBreakdown,
          shortages: [],
          warnings: [],
          marksVerified: verifySectionMarks(sections, row.totalMarks),
          countVerified: true,
          generationMode: generatedCount > 0 ? 'mixed' : 'bank-only',
          strictSourceOnly: false,
        };
      }
    } else {
      let courseVariant: 'Standard' | 'Basic' | undefined;
      if (row.sourceFilterJson) {
        const parsedFilter = sourceFilterSchema.safeParse(JSON.parse(row.sourceFilterJson) as unknown);
        if (parsedFilter.success) courseVariant = parsedFilter.data.courseVariant;
      }
      summary = {
        kind: row.kind === 'question_bank' ? 'question_bank' : 'paper',
        mode: row.kind === 'question_bank' ? 'question_bank' : 'paper',
        requestedCount: actualCount,
        actualCount,
        retrievedCount,
        generatedCount,
        sourceBreakdown,
        shortages: [],
        warnings: [],
        marksVerified: verifySectionMarks(sections, row.totalMarks),
        countVerified: true,
        generationMode: generatedCount > 0 ? 'mixed' : 'bank-only',
        strictSourceOnly: false,
        courseVariant,
      };
    }

    const difficulty: EngineDifficulty = ENGINE_DIFFICULTIES.includes(row.difficulty as EngineDifficulty)
      ? row.difficulty as EngineDifficulty
      : 'Mixed';

    const candidate: AcademicArtifactPayload = {
      id: row.id,
      kind: row.kind === 'question_bank' ? 'question_bank' : 'paper',
      title: row.title ?? `Class ${row.classLevel} ${row.subject} · ${row.totalMarks} Marks`,
      classLevel: row.classLevel,
      subject: row.subject,
      difficulty,
      chapters,
      totalMarks: row.totalMarks,
      durationMinutes: row.durationMinutes,
      createdAt: row.createdAt.toISOString(),
      sections,
      summary,
    };

    const validated = academicArtifactSchema.safeParse(candidate);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}

export async function hydrateArtifactsByIds(
  studentId: string,
  artifactIds: string[],
  lockedClassLevel?: number,
): Promise<Map<string, AcademicArtifactPayload>> {
  const uniqueIds = [...new Set(artifactIds.filter((id) => id.length > 0))];
  const map = new Map<string, AcademicArtifactPayload>();
  if (uniqueIds.length === 0) return map;

  const rows = await getDb().generatedPaper.findMany({
    where: {
      studentId,
      id: { in: uniqueIds },
      ...(lockedClassLevel !== undefined ? { classLevel: lockedClassLevel } : {}),
    },
  });
  for (const row of rows) {
    const hydrated = hydrateArtifactFromRow(row);
    if (hydrated) map.set(row.id, hydrated);
  }
  return map;
}
