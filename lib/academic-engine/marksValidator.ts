import {
  ENGINE_QUESTION_TYPES,
  MAX_BANK_QUESTIONS,
  type AcademicArtifactSection,
  type EngineQuestionType,
  type TypeQuota,
} from '@/lib/academic-engine/types';

export const ENGINE_MARKS_BY_TYPE: Record<EngineQuestionType, number> = {
  MCQ: 1,
  'Assertion-Reason': 1,
  'Short-Answer': 2,
  Numerical: 3,
  'Long-Answer': 5,
  'Case-Based': 4,
};

export interface PlannedQuestionSlot {
  type: EngineQuestionType;
  marks: number;
  sectionCode: string;
  sectionHeading: string;
}

export function sectionMetaForType(type: EngineQuestionType): { code: string; heading: string } {
  if (type === 'MCQ' || type === 'Assertion-Reason') return { code: 'A', heading: 'Objective Questions' };
  if (type === 'Short-Answer') return { code: 'B', heading: 'Short Answer Questions' };
  if (type === 'Numerical') return { code: 'C', heading: 'Numerical Questions' };
  if (type === 'Long-Answer') return { code: 'D', heading: 'Long Answer Questions' };
  return { code: 'E', heading: 'Case-Based Questions' };
}

/**
 * Standard CBSE Class 9–12 80-mark structure:
 * Section A: 18 MCQ + 2 Assertion-Reason (20 × 1 = 20 marks)
 * Section B: 5 Short-Answer (5 × 2 = 10 marks)
 * Section C: 6 Numerical / Short-Answer-II (6 × 3 = 18 marks)
 * Section D: 4 Long-Answer (4 × 5 = 20 marks)
 * Section E: 3 Case-Based (3 × 4 = 12 marks)
 * Total = 38 questions, 80 marks.
 */
export function buildStandard80MarkPlan(subject: string): PlannedQuestionSlot[] {
  const isQuantitative = subject === 'Math' || subject === 'Science';
  const sectionCType: EngineQuestionType = isQuantitative ? 'Numerical' : 'Short-Answer';
  const sectionCHeading = isQuantitative ? 'Short Answer / Numerical Questions' : 'Short Answer Questions (3 Marks)';
  const slots: PlannedQuestionSlot[] = [];

  for (let i = 0; i < 18; i += 1) slots.push({ type: 'MCQ', marks: 1, sectionCode: 'A', sectionHeading: 'Objective Questions' });
  for (let i = 0; i < 2; i += 1) slots.push({ type: 'Assertion-Reason', marks: 1, sectionCode: 'A', sectionHeading: 'Objective Questions' });
  for (let i = 0; i < 5; i += 1) slots.push({ type: 'Short-Answer', marks: 2, sectionCode: 'B', sectionHeading: 'Very Short Answer Questions' });
  for (let i = 0; i < 6; i += 1) slots.push({ type: sectionCType, marks: 3, sectionCode: 'C', sectionHeading: sectionCHeading });
  for (let i = 0; i < 4; i += 1) slots.push({ type: 'Long-Answer', marks: 5, sectionCode: 'D', sectionHeading: 'Long Answer Questions' });
  for (let i = 0; i < 3; i += 1) slots.push({ type: 'Case-Based', marks: 4, sectionCode: 'E', sectionHeading: 'Case-Based Questions' });

  return slots;
}

function typeBitCount(mask: number): number {
  let count = 0;
  for (let value = mask; value > 0; value >>= 1) count += value & 1;
  return count;
}

export function buildMarksPlanForTotal(
  totalMarks: number,
  selectedTypes: EngineQuestionType[] = [...ENGINE_QUESTION_TYPES],
): PlannedQuestionSlot[] {
  const cleanTypes = [...new Set(selectedTypes)];
  if (cleanTypes.length === 0) throw new Error('Select at least one question type.');
  if (totalMarks <= 0) throw new Error('Total marks must be positive.');

  const states: Array<Map<number, Array<{ type: EngineQuestionType; marks: number }>>> = Array.from(
    { length: totalMarks + 1 },
    () => new Map(),
  );
  states[0]?.set(0, []);

  for (let sum = 0; sum <= totalMarks; sum += 1) {
    const current = states[sum];
    if (!current) continue;
    for (const [mask, plan] of current.entries()) {
      for (let t = 0; t < cleanTypes.length; t += 1) {
        const type = cleanTypes[t];
        if (!type) continue;
        const marks = ENGINE_MARKS_BY_TYPE[type];
        const nextSum = sum + marks;
        if (nextSum > totalMarks) continue;
        const nextMask = mask | (1 << t);
        const nextPlan = [...plan, { type, marks }];
        const existing = states[nextSum]?.get(nextMask);
        if (!existing || nextPlan.length < existing.length) {
          states[nextSum]?.set(nextMask, nextPlan);
        }
      }
    }
  }

  const completed = states[totalMarks];
  if (!completed || completed.size === 0) {
    const denominations = cleanTypes.map((type) => `${type} (${ENGINE_MARKS_BY_TYPE[type]}m)`).join(', ');
    throw new Error(`Cannot make exactly ${totalMarks} marks from: ${denominations}.`);
  }

  let bestMask = -1;
  let bestPlan: Array<{ type: EngineQuestionType; marks: number }> | undefined;
  for (const [mask, plan] of completed.entries()) {
    if (
      bestPlan === undefined ||
      typeBitCount(mask) > typeBitCount(bestMask) ||
      (typeBitCount(mask) === typeBitCount(bestMask) && plan.length < bestPlan.length)
    ) {
      bestMask = mask;
      bestPlan = plan;
    }
  }
  if (!bestPlan) throw new Error(`Could not build a ${totalMarks}-mark blueprint.`);

  return bestPlan.map((item) => {
    const meta = sectionMetaForType(item.type);
    return { type: item.type, marks: item.marks, sectionCode: meta.code, sectionHeading: meta.heading };
  });
}

export function buildQuotaPlan(countByType: TypeQuota): PlannedQuestionSlot[] {
  const slots: PlannedQuestionSlot[] = [];
  for (const type of ENGINE_QUESTION_TYPES) {
    const count = countByType[type] ?? 0;
    if (count <= 0) continue;
    const meta = sectionMetaForType(type);
    const marks = ENGINE_MARKS_BY_TYPE[type];
    for (let i = 0; i < count; i += 1) {
      slots.push({ type, marks, sectionCode: meta.code, sectionHeading: meta.heading });
    }
  }
  if (slots.length > MAX_BANK_QUESTIONS) {
    throw new Error(`Requested ${slots.length} questions, which exceeds the limit of ${MAX_BANK_QUESTIONS}.`);
  }
  return slots;
}

export function verifySectionMarks(sections: AcademicArtifactSection[], expectedTotalMarks: number): boolean {
  let grandTotal = 0;
  for (const section of sections) {
    const sectionSum = section.questions.reduce((sum, question) => sum + question.marks, 0);
    if (sectionSum !== section.totalMarks) return false;
    grandTotal += sectionSum;
  }
  return grandTotal === expectedTotalMarks;
}

export function countSectionQuestions(sections: AcademicArtifactSection[]): number {
  return sections.reduce((total, section) => total + section.questions.length, 0);
}
