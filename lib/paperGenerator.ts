import 'server-only';

import { z } from 'zod';
import type { Question } from '@prisma/client';
import { getDb } from '@/lib/db';

export const paperQuestionTypes = ['MCQ', 'Assertion-Reason', 'Short-Answer', 'Numerical', 'Long-Answer', 'Case-Based'] as const;
export const paperDifficulties = ['Easy', 'Medium', 'Hard', 'Mixed'] as const;

export const paperRequestSchema = z.object({
  classLevel: z.number().int().min(9).max(12),
  subject: z.string().trim().min(1).max(80),
  difficulty: z.enum(paperDifficulties),
  chapters: z.array(z.string().trim().min(1).max(160)).min(1).max(20).transform((items) => [...new Set(items)]),
  totalMarks: z.number().int().min(20).max(80),
  durationMinutes: z.number().int().min(45).max(180),
  questionTypes: z.array(z.enum(paperQuestionTypes)).min(1).max(paperQuestionTypes.length).transform((items) => [...new Set(items)]),
});

export type PaperRequest = z.infer<typeof paperRequestSchema>;
export type PaperQuestionType = typeof paperQuestionTypes[number];

export class PaperGenerationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaperGenerationError';
  }
}

function fail(message: string): never {
  throw new PaperGenerationError(message);
}

export interface PaperQuestion {
  number: number;
  type: PaperQuestionType;
  chapter: string;
  marks: number;
  difficulty: Exclude<PaperRequest['difficulty'], 'Mixed'>;
  questionText: string;
  options: string[];
  sourceType: string;
  sourceRef: string;
  answerText: string;
  markingScheme: string;
  internalChoice?: Omit<PaperQuestion, 'internalChoice'>;
}

export interface PaperSection {
  code: string;
  heading: string;
  totalMarks: number;
  questions: PaperQuestion[];
}

export interface GeneratedPaperPayload {
  classLevel: number;
  subject: string;
  difficulty: PaperRequest['difficulty'];
  chapters: string[];
  totalMarks: number;
  durationMinutes: number;
  sections: PaperSection[];
}

export const generatedReference = 'Generated CBSE-pattern practice question (not an official CBSE paper or PYQ)';
export const marksByType: Record<PaperQuestionType, number> = {
  MCQ: 1,
  'Assertion-Reason': 1,
  'Short-Answer': 2,
  Numerical: 3,
  'Long-Answer': 5,
  'Case-Based': 4,
};

interface PlannedItem {
  type: PaperQuestionType;
  marks: number;
}

function typeBitCount(mask: number): number {
  let count = 0;
  for (let value = mask; value > 0; value >>= 1) count += value & 1;
  return count;
}

export function makeMarksPlan(totalMarks: number, selectedTypes: PaperQuestionType[]): PlannedItem[] {
  const states: Array<Map<number, PlannedItem[]>> = Array.from({ length: totalMarks + 1 }, () => new Map());
  states[0]?.set(0, []);

  for (let sum = 0; sum <= totalMarks; sum += 1) {
    const current = states[sum];
    if (!current) continue;
    for (const [mask, currentPlan] of current.entries()) {
      for (const type of selectedTypes) {
        const marks = marksByType[type];
        const nextSum = sum + marks;
        if (nextSum > totalMarks) continue;
        const bit = 1 << selectedTypes.indexOf(type);
        const nextMask = mask | bit;
        const nextPlan = [...currentPlan, { type, marks }];
        const existing = states[nextSum]?.get(nextMask);
        if (!existing || nextPlan.length < existing.length) states[nextSum]?.set(nextMask, nextPlan);
      }
    }
  }

  const completed = states[totalMarks];
  if (!completed || completed.size === 0) {
    const denominations = selectedTypes.map((type) => `${type} (${marksByType[type]} mark${marksByType[type] === 1 ? '' : 's'})`).join(', ');
    fail(`Cannot make exactly ${totalMarks} marks from the selected question types: ${denominations}. Choose another type or marks total.`);
  }

  let bestMask = -1;
  let bestPlan: PlannedItem[] | undefined;
  for (const [mask, plan] of completed.entries()) {
    if (bestPlan === undefined || typeBitCount(mask) > typeBitCount(bestMask) || (typeBitCount(mask) === typeBitCount(bestMask) && plan.length < bestPlan.length)) {
      bestMask = mask;
      bestPlan = plan;
    }
  }
  if (!bestPlan) fail(`Could not create a ${totalMarks}-mark paper with these question types.`);
  return bestPlan;
}

export function parseOptions(optionsJson: string | null): string[] {
  if (!optionsJson) return [];
  try {
    const value: unknown = JSON.parse(optionsJson);
    return Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : [];
  } catch {
    return [];
  }
}

export function difficultyForQuestion(requested: PaperRequest['difficulty'], index: number): Exclude<PaperRequest['difficulty'], 'Mixed'> {
  if (requested !== 'Mixed') return requested;
  const values: Exclude<PaperRequest['difficulty'], 'Mixed'>[] = ['Easy', 'Medium', 'Medium', 'Hard'];
  return values[index % values.length] ?? 'Medium';
}

export function sectionFor(type: PaperQuestionType): { code: string; heading: string } {
  if (type === 'MCQ' || type === 'Assertion-Reason') return { code: 'A', heading: 'Objective Questions' };
  if (type === 'Short-Answer') return { code: 'B', heading: 'Short Answer Questions' };
  if (type === 'Numerical') return { code: 'C', heading: 'Numerical Questions' };
  if (type === 'Long-Answer') return { code: 'D', heading: 'Long Answer Questions' };
  return { code: 'E', heading: 'Case-Based Questions' };
}

export function generatedFromReference(
  reference: Question,
  chapter: string,
  type: PaperQuestionType,
  marks: number,
  difficulty: Exclude<PaperRequest['difficulty'], 'Mixed'>,
  number: number,
  variation: number,
): Omit<PaperQuestion, 'internalChoice'> {
  const originalOptions = parseOptions(reference.optionsJson);
  let questionText = reference.questionText;
  let options: string[] = [];
  let answerText = reference.answerText;
  let markingScheme = reference.markingScheme ?? `Award marks for a correct response supported by relevant reasoning from ${chapter}.`;

  if (type === 'MCQ') {
    if (reference.type === 'MCQ' && originalOptions.length >= 2) {
      options = originalOptions;
    } else {
      questionText = `Based on ${chapter}, choose the answer to this practice question: ${reference.questionText}`;
      const correctAnswer = reference.answerText;
      options = [correctAnswer, 'The information given is not sufficient to reach this result.', 'The opposite result, with the same reasoning.', 'A result that does not use the stated chapter concept.'];
      answerText = correctAnswer;
      markingScheme = `One mark for the option stating “${correctAnswer}”. The other options contradict the result or do not use the chapter concept.`;
    }
  } else if (type === 'Assertion-Reason') {
    const assertion = `The result for the following ${chapter} problem is ${reference.answerText}`;
    const reason = `The result follows from applying the relevant ${chapter} concept to the information given`;
    questionText = `Assertion (A): ${assertion}. Reason (R): ${reason}.`;
    options = [
      'A. Both A and R are true, and R correctly explains A.',
      'B. Both A and R are true, but R does not explain A.',
      'C. A is true, but R is false.',
      'D. A is false, but R is true.',
    ];
    answerText = options[0] ?? 'A. Both A and R are true, and R correctly explains A.';
    markingScheme = 'Award one mark for identifying that both statements are true and that the stated reasoning supports the answer.';
  } else if (type === 'Numerical') {
    questionText = `Show the calculation and include units where appropriate: ${reference.questionText}`;
    markingScheme = `${markingScheme} Award method marks for a correct setup and calculation marks for the final answer (${reference.answerText}).`;
  } else if (type === 'Long-Answer') {
    questionText = `Answer in a clear sequence, showing the reasoning or evidence: ${reference.questionText}`;
    markingScheme = `${markingScheme} Distribute ${marks} marks across the relevant steps, explanation, and final conclusion.`;
  } else if (type === 'Case-Based') {
    questionText = `Case: A learner is applying ideas from ${chapter}. Use the task below as the central situation, then respond to both parts.\n(a) Identify the key idea or relationship needed.\n(b) Apply it to answer: ${reference.questionText}`;
    answerText = `Key idea: the relevant ${chapter} concept. Application: ${reference.answerText}`;
    markingScheme = `Award marks for naming the relevant ${chapter} idea and applying it accurately. Expected application: ${reference.answerText}`;
  }

  if (variation > 0) questionText = `${questionText}${type === 'Long-Answer' ? ' Include a labelled step or a supporting example.' : ''}`;
  return {
    number,
    type,
    chapter,
    marks,
    difficulty,
    questionText,
    options,
    sourceType: 'GENERATED',
    sourceRef: generatedReference,
    answerText,
    markingScheme,
  };
}

export function fromBankQuestion(question: Question, marks: number, difficulty: Exclude<PaperRequest['difficulty'], 'Mixed'>, number: number): Omit<PaperQuestion, 'internalChoice'> {
  return {
    number,
    type: question.type as PaperQuestionType,
    chapter: question.chapter,
    marks,
    difficulty,
    questionText: question.questionText,
    options: parseOptions(question.optionsJson),
    sourceType: question.sourceType,
    sourceRef: question.sourceRef,
    answerText: question.answerText,
    markingScheme: question.markingScheme ?? 'Award marks for the correct answer and relevant working or explanation.',
  };
}

export async function generatePaper(input: unknown): Promise<GeneratedPaperPayload> {
  const parsed = paperRequestSchema.safeParse(input);
  if (!parsed.success) fail('Invalid paper settings. Check class, subject, difficulty, chapters, marks, duration, and question types.');
  const request = parsed.data;
  const plan = makeMarksPlan(request.totalMarks, request.questionTypes);
  if (plan.length < request.chapters.length) {
    fail(`This ${request.totalMarks}-mark paper can fit ${plan.length} questions with the selected types, but ${request.chapters.length} chapters were selected. Choose fewer chapters or include a lower-mark question type.`);
  }

  const db = getDb();
  const chapterQuestions = await db.question.findMany({
    where: { classLevel: request.classLevel, subject: request.subject, chapter: { in: request.chapters } },
    orderBy: [{ chapter: 'asc' }, { createdAt: 'asc' }],
  });
  const availableChapters = new Set(chapterQuestions.map((question) => question.chapter));
  const missingChapters = request.chapters.filter((chapter) => !availableChapters.has(chapter));
  if (missingChapters.length > 0) fail(`No question-bank material was found for: ${missingChapters.join(', ')}. Refresh the chapter selection and try again.`);

  const sections = new Map<string, PaperSection>();
  const usedBankIds = new Set<string>();
  let questionNumber = 1;
  let internalChoiceUsed = false;

  for (let index = 0; index < plan.length; index += 1) {
    const planned = plan[index];
    if (!planned) continue;
    const chapter = request.chapters[index % request.chapters.length] ?? request.chapters[0];
    if (!chapter) fail('Select at least one chapter.');
    const difficulty = difficultyForQuestion(request.difficulty, index);
    const candidates = chapterQuestions.filter((question) => question.chapter === chapter && question.type === planned.type && (request.difficulty === 'Mixed' || question.difficulty === difficulty) && !usedBankIds.has(question.id));
    const selected = candidates[0];
    let paperQuestion: PaperQuestion;
    let baseQuestion: Question;

    if (selected) {
      usedBankIds.add(selected.id);
      baseQuestion = selected;
      const sourceDifficulty = request.difficulty === 'Mixed' ? selected.difficulty as Exclude<PaperRequest['difficulty'], 'Mixed'> : difficulty;
      paperQuestion = fromBankQuestion(selected, planned.marks, sourceDifficulty, questionNumber);
    } else {
      const chapterPool = chapterQuestions.filter((question) => question.chapter === chapter);
      const reference = chapterPool.find((question) => question.type === planned.type) ?? chapterPool[(index + questionNumber) % chapterPool.length];
      if (!reference) fail(`Could not prepare a practice item for ${chapter}.`);
      baseQuestion = reference;
      paperQuestion = generatedFromReference(reference, chapter, planned.type, planned.marks, difficulty, questionNumber, 0);
    }

    const sectionInfo = sectionFor(planned.type);
    let section = sections.get(sectionInfo.code);
    if (!section) {
      section = { code: sectionInfo.code, heading: sectionInfo.heading, totalMarks: 0, questions: [] };
      sections.set(sectionInfo.code, section);
    }

    if (!internalChoiceUsed && (planned.type === 'Long-Answer' || planned.type === 'Case-Based')) {
      const alternativeBase = chapterQuestions.find((question) => question.chapter === chapter && question.id !== baseQuestion.id) ?? baseQuestion;
      const alternative = generatedFromReference(alternativeBase, chapter, planned.type, planned.marks, difficulty, questionNumber, 1);
      paperQuestion.internalChoice = { ...alternative, number: questionNumber };
      internalChoiceUsed = true;
    }

    section.questions.push(paperQuestion);
    section.totalMarks += planned.marks;
    questionNumber += 1;
  }

  const orderedSections = [...sections.values()].sort((a, b) => a.code.localeCompare(b.code));
  const actualMarks = orderedSections.reduce((total, section) => total + section.questions.reduce((sum, question) => sum + question.marks, 0), 0);
  if (actualMarks !== request.totalMarks) fail(`Paper generation produced ${actualMarks} marks instead of ${request.totalMarks}. Please adjust the selected types.`);
  const coveredChapters = new Set(orderedSections.flatMap((section) => section.questions.map((question) => question.chapter)));
  if (request.chapters.some((chapter) => !coveredChapters.has(chapter))) fail('Could not include every selected chapter. Choose fewer chapters and try again.');

  return {
    classLevel: request.classLevel,
    subject: request.subject,
    difficulty: request.difficulty,
    chapters: request.chapters,
    totalMarks: request.totalMarks,
    durationMinutes: request.durationMinutes,
    sections: orderedSections,
  };
}
