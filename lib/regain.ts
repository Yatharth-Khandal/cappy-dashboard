import 'server-only';

import { z } from 'zod';
import { parseStudentClassLevel } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getLearningMemorySummary } from '@/lib/learning-memory';
import type { ChapterMasteryItem, MisconceptionItem, ReviewScheduleItem } from '@/lib/learning-memory-types';
import {
  REGAIN_MODES,
  REGAIN_SOURCES,
  type RegainAction,
  type RegainCheckQuestion,
  type RegainEvaluation,
  type RegainLearningSessionSummary,
  type RegainLearningState,
  type RegainMessageMeta,
  type RegainMode,
  type RegainSnapshotSummary,
  type RegainSource,
} from '@/lib/regain-types';

export interface StudentAcademicSnapshot extends RegainSnapshotSummary {
  studentId: string;
  classLevel: number;
  board: string;
  subjects: Array<{ subject: string; accuracy: number; trend: string }>;
  upcomingExams: Array<{ subject: string; label: string; daysRemaining: number }>;
  completedSessions: number;
  chapterMasteries: ChapterMasteryItem[];
  dueReviews: ReviewScheduleItem[];
  recurringMisconceptions: MisconceptionItem[];
  recentAttempts: Array<{ subject: string; chapter: string; isCorrect: boolean; createdAt: string }>;
  unfinishedPrioritiesCount: number;
  weeklyStudyMinutes: number;
}

interface TeachingFlowStep {
  concept: string;
  example: string;
  question: RegainCheckQuestion;
  expectedConcepts: string[];
  solution: string;
  hints: [string, string, string];
  socraticPrompt: string;
  teachBackPrompt: string;
}

export interface TeachingTurnInput {
  snapshot: StudentAcademicSnapshot;
  mode: RegainMode;
  subject: string;
  chapter: string | null;
  message: string;
  action: RegainAction;
  currentStep: number;
  mastery: number;
  state: RegainLearningState | null;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
}

export interface TeachingTurn {
  reply: string;
  evaluation: RegainEvaluation;
  masteryDelta: number;
  nextStep: number;
  checkQuestion: RegainCheckQuestion | string | null;
  expectedConcepts: string[];
  sourceType: RegainSource;
  sourceRef: string | null;
  state: RegainLearningState;
  status: 'active' | 'completed';
  sourceMode: 'live-ai' | 'mentor-engine';
}

function parseStringArray(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) && parsed.every((item) => typeof item === 'string') ? parsed : [];
  } catch {
    return [];
  }
}

export function parseRegainLearningState(value: string | null): RegainLearningState | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as Partial<RegainLearningState>;
    return {
      attempts: Number.isInteger(parsed.attempts) ? Math.max(0, parsed.attempts as number) : 0,
      hintLevel: Number.isInteger(parsed.hintLevel) ? Math.min(3, Math.max(0, parsed.hintLevel as number)) : 0,
      quizIndex: Number.isInteger(parsed.quizIndex) ? Math.max(0, parsed.quizIndex as number) : 0,
      checkQuestion: parsed.checkQuestion ?? null,
      expectedConcepts: Array.isArray(parsed.expectedConcepts) ? parsed.expectedConcepts.filter((item): item is string => typeof item === 'string') : [],
      workedSolution: typeof parsed.workedSolution === 'string' ? parsed.workedSolution : '',
      conceptsPassed: Array.isArray(parsed.conceptsPassed) ? parsed.conceptsPassed.filter((item): item is string => typeof item === 'string') : [],
    };
  } catch {
    return null;
  }
}

export async function getStudentAcademicSnapshot(studentId: string): Promise<StudentAcademicSnapshot> {
  const db = getDb();
  const weekAgo = new Date(Date.now() - 7 * 86400000);
  const [student, progress, exams, sessions, unfinishedPrioritiesCount] = await Promise.all([
    db.student.findUnique({
      where: { id: studentId },
      select: {
        id: true,
        name: true,
        className: true,
        board: true,
        academicTarget: true,
        ambition: true,
        dailyStudyHours: true,
        strongestSubjectsJson: true,
        weakestSubjectsJson: true,
      },
    }),
    db.subjectProgress.findMany({ where: { studentId }, orderBy: { accuracy: 'desc' } }),
    db.exam.findMany({ where: { studentId, examDate: { gte: new Date() } }, orderBy: { examDate: 'asc' }, take: 3 }),
    db.studySession.findMany({ where: { studentId }, orderBy: { startedAt: 'desc' }, take: 20 }),
    db.priority.count({ where: { studentId, completed: false } }),
  ]);

  if (!student) throw new Error('Student was not found');
  const classLevel = parseStudentClassLevel(student.className);
  const [memory, recentAttemptRows] = await Promise.all([
    getLearningMemorySummary(studentId, classLevel),
    db.questionAttempt.findMany({
      where: { studentId, question: { classLevel } },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        isCorrect: true,
        createdAt: true,
        question: { select: { subject: true, chapter: true } },
      },
    }),
  ]);

  const now = Date.now();
  const upcomingExams = exams.map((exam) => ({
    subject: exam.subject,
    label: exam.label,
    daysRemaining: Math.max(0, Math.ceil((exam.examDate.getTime() - now) / 86400000)),
  }));
  const strongestSubjects = parseStringArray(student.strongestSubjectsJson);
  const weakestSubjects = parseStringArray(student.weakestSubjectsJson);
  const derivedStrongest = progress.slice(0, 2).map((item) => item.subject);
  const derivedWeakest = [...progress].reverse().slice(0, 2).map((item) => item.subject);
  const recentAccuracyValues = progress.map((item) => item.accuracy).filter(Number.isFinite);
  const weeklyStudyMinutes = sessions
    .filter((session) => session.startedAt >= weekAgo)
    .reduce((sum, session) => sum + session.durationMinutes, 0);

  return {
    studentId: student.id,
    studentName: student.name,
    className: student.className,
    classLevel,
    board: student.board,
    academicTarget: student.academicTarget,
    ambition: student.ambition,
    dailyStudyHours: student.dailyStudyHours,
    strongestSubjects: strongestSubjects.length > 0 ? strongestSubjects : derivedStrongest,
    weakestSubjects: weakestSubjects.length > 0 ? weakestSubjects : derivedWeakest,
    daysToNextExam: upcomingExams[0]?.daysRemaining ?? null,
    nextExamLabel: upcomingExams[0]?.label ?? null,
    nextExamSubject: upcomingExams[0]?.subject ?? null,
    recentAccuracy: recentAccuracyValues.length > 0
      ? Math.round(recentAccuracyValues.reduce((total, value) => total + value, 0) / recentAccuracyValues.length)
      : null,
    subjects: progress.map(({ subject, accuracy, trend }) => ({ subject, accuracy, trend })),
    upcomingExams,
    completedSessions: sessions.filter((session) => session.objectiveAchieved).length,
    chapterMasteries: memory.masteries,
    dueReviews: memory.dueReviews,
    recurringMisconceptions: memory.recurringMisconceptions,
    recentAttempts: recentAttemptRows.map((row) => ({
      subject: row.question.subject,
      chapter: row.question.chapter,
      isCorrect: row.isCorrect,
      createdAt: row.createdAt.toISOString(),
    })),
    unfinishedPrioritiesCount,
    weeklyStudyMinutes,
  };
}

export function generateProactiveRegainMessage(snapshot: StudentAcademicSnapshot): string {
  // 1) Due spaced-repetition reviews
  const firstDue = snapshot.dueReviews[0];
  if (firstDue) {
    const conceptPart = firstDue.concept ? ` (${firstDue.concept})` : '';
    const extra = snapshot.dueReviews.length > 1 ? ` You have ${snapshot.dueReviews.length} reviews due today.` : '';
    return `A quick spaced-repetition check is due for ${firstDue.subject}: ${firstDue.chapter}${conceptPart}.${extra} Let’s spend 10 minutes strengthening what you learned before moving on.`;
  }

  // 2) Recurring unresolved misconception
  const topMisconception = snapshot.recurringMisconceptions.find((item) => !item.resolved);
  if (topMisconception) {
    return `I noticed a recurring slip in ${topMisconception.subject} · ${topMisconception.chapter} around “${topMisconception.concept}” (${topMisconception.occurrences} time${topMisconception.occurrences === 1 ? '' : 's'}). Let’s clear that up calmly with one focused check.`;
  }

  // 3) Upcoming exam within 7 days
  const urgentExam = snapshot.upcomingExams.find((exam) => exam.daysRemaining <= 7);
  if (urgentExam) {
    const weakForExam = snapshot.chapterMasteries.find(
      (item) => item.subject === urgentExam.subject && (item.status === 'NEEDS_REVISION' || item.status === 'LEARNING'),
    );
    const chapterNote = weakForExam ? ` Start with ${weakForExam.chapter} (${weakForExam.masteryScore}% mastery).` : '';
    return `Your ${urgentExam.subject} ${urgentExam.label} is in ${urgentExam.daysRemaining} day${urgentExam.daysRemaining === 1 ? '' : 's'}.${chapterNote} Let’s focus on your weakest areas first.`;
  }

  // 4) Unfinished priorities / low weekly minutes / improved accuracy
  if (snapshot.unfinishedPrioritiesCount > 0) {
    return `You have ${snapshot.unfinishedPrioritiesCount} unfinished priorit${snapshot.unfinishedPrioritiesCount === 1 ? 'y' : 'ies'} waiting. Pick one small task and build momentum with REGAIN.`;
  }
  if (snapshot.weeklyStudyMinutes < 120) {
    return `You’ve logged ${snapshot.weeklyStudyMinutes} focused minutes this week. One steady 25-minute block today on ${snapshot.weakestSubjects[0] ?? 'a core chapter'} will move things forward.`;
  }
  const focusSubject = snapshot.weakestSubjects[0] ?? 'one subject';
  const accuracyNote = snapshot.recentAccuracy !== null ? ` Your recent average accuracy is ${snapshot.recentAccuracy}%.` : '';
  return `Steady consistency so far.${accuracyNote} Let’s sharpen ${focusSubject} one idea at a time with REGAIN.`;
}

export async function getRegainConversation(studentId: string): Promise<{
  messages: Array<{ id: string; role: 'user' | 'assistant'; content: string; createdAt: Date; meta: RegainMessageMeta | null }>;
  session: RegainLearningSessionSummary | null;
  latestSession: RegainLearningSessionSummary | null;
}> {
  const db = getDb();
  const [messages, session] = await Promise.all([
    db.chatMessage.findMany({ where: { studentId }, orderBy: { createdAt: 'desc' }, take: 40 }),
    db.learningSession.findFirst({ where: { studentId }, orderBy: { updatedAt: 'desc' } }),
  ]);

  const safeMessages = [...messages].reverse().map((message) => {
    let meta: RegainMessageMeta | null = null;
    if (message.metaJson) {
      try {
        meta = JSON.parse(message.metaJson) as RegainMessageMeta;
      } catch {
        meta = null;
      }
    }
    return {
      id: message.id,
      role: message.role === 'assistant' ? 'assistant' as const : 'user' as const,
      content: message.content,
      createdAt: message.createdAt,
      meta,
    };
  });

  if (!session || !REGAIN_MODES.includes(session.mode as RegainMode)) return { messages: safeMessages, session: null, latestSession: null };
  const latestSession: RegainLearningSessionSummary = {
      id: session.id,
      subject: session.subject,
      chapter: session.chapter,
      topic: session.topic,
      mode: session.mode as RegainMode,
      currentStep: session.currentStep,
      mastery: session.mastery,
      status: session.status === 'completed' ? 'completed' : 'active',
      state: parseRegainLearningState(session.stateJson),
      updatedAt: session.updatedAt.toISOString(),
    };
  return {
    messages: safeMessages,
    session: session.status === 'active' ? latestSession : null,
    latestSession,
  };
}

function quadraticFlow(): TeachingFlowStep[] {
  return [
    {
      concept: 'A quadratic equation is written as ax² + bx + c = 0, where a is not zero. The coefficients are the signed numbers attached to each term.',
      example: 'For 2x² + 5x + 2 = 0, a = 2, b = 5, and c = 2.',
      question: { question: 'In 3x² − 7x + 2 = 0, what are a, b, and c?', options: ['a = 3, b = −7, c = 2', 'a = 3, b = 7, c = 2', 'a = −7, b = 3, c = 2'] },
      expectedConcepts: ['3', '-7', '2'],
      solution: 'Compare each term with ax² + bx + c = 0. The x² coefficient is 3, the x coefficient is −7, and the constant is 2. So a = 3, b = −7, c = 2. Marking: 1 mark each for the three correct signed coefficients.',
      hints: ['Start with the coefficient beside x².', 'The coefficient of x keeps its minus sign.', 'Read the three terms in order: x² term, x term, constant.'],
      socraticPrompt: 'Which term contains x², and what signed number is directly in front of it?',
      teachBackPrompt: 'Can you explain how you identify a, b, and c in ax² + bx + c = 0, using one example?',
    },
    {
      concept: 'Factorisation rewrites a quadratic as a product. For x² + bx + c, look for two numbers whose product is c and sum is b.',
      example: 'x² − 5x + 6 = 0 becomes (x − 2)(x − 3) = 0, since (−2)(−3) = 6 and (−2) + (−3) = −5.',
      question: { question: 'What are the roots of x² − 5x + 6 = 0?', options: ['2 and 3', '−2 and −3', '1 and 6'] },
      expectedConcepts: ['2', '3'],
      solution: 'Find two numbers with product 6 and sum −5: −2 and −3. Then (x − 2)(x − 3) = 0, so x = 2 or x = 3. Marking: 1 mark for factors and 1 mark for both roots.',
      hints: ['The two numbers must multiply to +6.', 'Because the middle coefficient is −5, both numbers are negative.', 'Try −2 and −3, then use the zero-product property.'],
      socraticPrompt: 'Which pair multiplies to 6 and adds to −5? What does each factor tell you about a root?',
      teachBackPrompt: 'Can you teach back how a factorised quadratic gives its roots, using x² − 5x + 6 as your example?',
    },
    {
      concept: 'The discriminant D = b² − 4ac tells the number of real roots: D > 0 gives two distinct roots, D = 0 gives equal roots, and D < 0 gives no real roots.',
      example: 'For x² + 4x + 4 = 0, D = 4² − 4(1)(4) = 0, so it has one repeated real root.',
      question: { question: 'What does D = 0 tell you about a quadratic’s real roots?', options: ['One repeated real root', 'Two distinct real roots', 'No real roots'] },
      expectedConcepts: ['repeated real root'],
      solution: 'Use D = b² − 4ac. When D = 0, the square-root term in the quadratic formula is zero, so both roots have the same value. Marking: 1 mark for identifying equal roots and 1 mark for connecting this to D = 0.',
      hints: ['Compare D = 0 with the three discriminant cases.', 'The square root of zero is zero.', 'Both signs in the quadratic formula produce the same value when D = 0.'],
      socraticPrompt: 'If the square-root part of the quadratic formula becomes zero, how many different root values remain?',
      teachBackPrompt: 'Can you explain the three discriminant cases in your own words: positive, zero, and negative?',
    },
  ];
}

function linearFlow(): TeachingFlowStep[] {
  return [
    {
      concept: 'A linear equation has the variable to power one. To solve it, use inverse operations on both sides so equality stays balanced.',
      example: 'For 2x + 3 = 11, subtract 3 from both sides to get 2x = 8, then divide both sides by 2.',
      question: { question: 'Solve 2x + 3 = 11.', options: ['x = 4', 'x = 7', 'x = 14'] },
      expectedConcepts: ['4'],
      solution: 'Subtract 3 from both sides: 2x = 8. Divide both sides by 2: x = 4. Check: 2(4) + 3 = 11. Marking: 1 mark for each inverse operation and 1 mark for the checked answer.',
      hints: ['Undo the +3 first.', 'After subtracting 3, divide the remaining equation by 2.', 'You should get 2x = 8 before the final division.'],
      socraticPrompt: 'What operation would undo the +3 while keeping the equation balanced?',
      teachBackPrompt: 'Can you explain how to solve 2x + 3 = 11 using inverse operations on both sides?',
    },
    {
      concept: 'For an equation ax + b = 0 with a ≠ 0, isolate x by moving b with the opposite operation, then divide by a.',
      example: '3x − 12 = 0 gives 3x = 12, so x = 4.',
      question: { question: 'What is x in 5x − 15 = 0?', options: ['3', '−3', '15'] },
      expectedConcepts: ['3'],
      solution: 'Add 15 to both sides: 5x = 15. Divide by 5: x = 3. Marking: 1 mark for isolating 5x and 1 mark for x = 3.',
      hints: ['Undo the subtraction of 15 first.', 'Then divide both sides by the coefficient of x.', '5x = 15, so what number multiplied by 5 gives 15?'],
      socraticPrompt: 'After adding 15 to both sides, what equation do you have?',
      teachBackPrompt: 'Can you teach back the two inverse operations used to solve 5x − 15 = 0?',
    },
    {
      concept: 'A solution should satisfy the original equation. Substitution is a quick way to verify it.',
      example: 'If x = 4 in 2x + 3 = 11, substitution gives 2(4) + 3 = 11.',
      question: { question: 'How can you check a proposed value for x?', options: ['Substitute it into the original equation', 'Change the sign of every term', 'Divide only the right side'] },
      expectedConcepts: ['substitute'],
      solution: 'Replace x in the original equation with the proposed value and simplify both sides. If both sides match, the value is a solution.',
      hints: ['Use the original equation, not a rearranged one.', 'Replace x with the proposed number.', 'Compare the simplified left and right sides.'],
      socraticPrompt: 'What could you replace x with to see whether both sides of the original equation match?',
      teachBackPrompt: 'Can you explain why substituting a proposed value back into the original equation is a useful check?',
    },
  ];
}

function chemicalFlow(): TeachingFlowStep[] {
  return [
    {
      concept: 'A chemical equation represents reactants changing into products. Reactants are written on the left, products on the right, and the arrow means “forms”.',
      example: 'In 2H₂ + O₂ → 2H₂O, hydrogen and oxygen are reactants; water is the product.',
      question: { question: 'In 2H₂ + O₂ → 2H₂O, which substance is the product?', options: ['H₂O', 'H₂', 'O₂'] },
      expectedConcepts: ['h2o'],
      solution: 'The product is on the right side of the arrow. Here that is H₂O, water. Marking: 1 mark for identifying the right-hand substance.',
      hints: ['Look to the right of the arrow.', 'There is one substance on that side.', 'The formula on the right is H₂O.'],
      socraticPrompt: 'Which formula is written on the right side of the arrow?',
      teachBackPrompt: 'Can you explain how the arrow separates reactants from products in a chemical equation?',
    },
    {
      concept: 'A balanced equation has the same number of each type of atom on both sides. Change coefficients in front of formulas, not the small subscripts in a formula.',
      example: 'H₂ + O₂ → H₂O balances as 2H₂ + O₂ → 2H₂O.',
      question: { question: 'Which coefficients balance H₂ + O₂ → H₂O?', options: ['2, 1, 2', '1, 1, 1', '1, 2, 1'] },
      expectedConcepts: ['2 1 2'],
      solution: 'Use coefficients 2, 1, 2: 2H₂ + O₂ → 2H₂O. Both sides then contain four hydrogen atoms and two oxygen atoms. Marking: 1 mark for coefficients and 1 mark for checking atom counts.',
      hints: ['Start by balancing oxygen with O₂.', 'Put 2 before H₂O to make two oxygen atoms on the right.', 'Now put 2 before H₂ to match the four hydrogen atoms.'],
      socraticPrompt: 'How many oxygen atoms are on the left, and what coefficient would give the same number on the right?',
      teachBackPrompt: 'Can you teach back why balancing uses coefficients and why formula subscripts must stay unchanged?',
    },
    {
      concept: 'A combination reaction forms one product from two or more reactants. A decomposition reaction breaks one compound into simpler substances.',
      example: 'A + B → AB is a combination pattern; AB → A + B is a decomposition pattern.',
      question: { question: 'What type of reaction follows AB → A + B?', options: ['Decomposition', 'Combination', 'Displacement'] },
      expectedConcepts: ['decomposition'],
      solution: 'One compound, AB, splits into simpler substances A and B, so the pattern is decomposition. Marking: 1 mark for naming it and 1 mark for describing the split.',
      hints: ['Notice whether the number of substances increases or decreases.', 'One compound is splitting into two products.', 'A compound breaking apart is decomposition.'],
      socraticPrompt: 'Does one compound form, or does one compound split into simpler products?',
      teachBackPrompt: 'Can you explain the difference between combination and decomposition using the two patterns shown?',
    },
  ];
}

function electricityFlow(): TeachingFlowStep[] {
  return [
    {
      concept: 'Ohm’s law relates potential difference V, current I, and resistance R: V = IR, when physical conditions remain constant.',
      example: 'If V = 12 V and R = 4 Ω, then I = V/R = 3 A.',
      question: { question: 'A 12 V potential difference is across a 4 Ω resistor. What current flows?', options: ['3 A', '8 A', '48 A'] },
      expectedConcepts: ['3'],
      solution: 'From V = IR, rearrange to I = V/R. Substitute 12 V and 4 Ω: I = 12/4 = 3 A. Marking: 1 mark for the relation and 1 mark for the answer with unit.',
      hints: ['You need current, so rearrange V = IR for I.', 'Divide potential difference by resistance.', 'Calculate 12 ÷ 4 and keep the unit ampere.'],
      socraticPrompt: 'Which rearrangement of V = IR gives current, and what is 12 divided by 4?',
      teachBackPrompt: 'Can you teach back how Ohm’s law helps find current when voltage and resistance are known?',
    },
    {
      concept: 'In a series circuit, the same current passes through each component. In a parallel circuit, each branch has the same potential difference across it.',
      example: 'Two lamps in series share the supply potential difference; two lamps in parallel each connect across the supply.',
      question: { question: 'Which quantity is the same across branches of an ideal parallel circuit?', options: ['Potential difference', 'Current in every branch', 'Resistance in every branch'] },
      expectedConcepts: ['potential difference'],
      solution: 'Each parallel branch is connected between the same two points, so the potential difference across each branch is the same.',
      hints: ['Parallel components share the same two connection points.', 'Think of the voltage across each branch.', 'The common quantity is potential difference.'],
      socraticPrompt: 'What quantity is measured between the same two connection points for every parallel branch?',
      teachBackPrompt: 'Can you explain one key difference between series and parallel circuits?',
    },
    {
      concept: 'Electrical power is the rate of electrical energy transfer. For a component, P = VI; power is measured in watts.',
      example: 'A device operating at 6 V with 2 A current transfers energy at P = 6 × 2 = 12 W.',
      question: { question: 'A device has 6 V across it and carries 2 A. What is its power?', options: ['12 W', '3 W', '8 W'] },
      expectedConcepts: ['12'],
      solution: 'Use P = VI. Substituting gives P = 6 × 2 = 12 W. Marking: 1 mark for the formula and 1 mark for the correct value and unit.',
      hints: ['Use the power relation that includes voltage and current.', 'Multiply 6 by 2.', 'The answer is measured in watts.'],
      socraticPrompt: 'Which formula combines voltage and current to give power?',
      teachBackPrompt: 'Can you explain how voltage and current determine electrical power?',
    },
  ];
}

function generalFlow(subject: string, chapter: string | null): TeachingFlowStep[] {
  const topic = chapter?.trim() || `${subject} revision`;
  return [
    {
      concept: `Let’s learn ${topic} by naming its central idea, then connecting it to an example. Keep the explanation tied to the Class 9–12 CBSE/NCERT level and tell me what part is unclear.`,
      example: `A useful first move is to define ${topic} in one sentence, then identify one key term or relationship.`,
      question: { question: `What is one key idea or term you already connect with ${topic}?` },
      expectedConcepts: [topic.toLowerCase()],
      solution: `Start by defining ${topic} in your own words and identifying its main rule, event, or relationship. Then support it with a relevant example from your class notes or NCERT chapter.`,
      hints: ['Start with a definition or main rule.', 'Choose one key term from the chapter.', 'Connect that term to a simple example from your notes.'],
      socraticPrompt: `What is the first key term, rule, or event you would use to explain ${topic}?`,
      teachBackPrompt: `Can you explain ${topic} in two or three sentences, using one key term from your chapter?`,
    },
    {
      concept: `A strong CBSE answer about ${topic} makes a clear point and supports it with a relevant reason, step, or example.`,
      example: `Use the pattern: main point → why it is true → a specific example from the chapter.`,
      question: { question: `What evidence or example would support one point about ${topic}?` },
      expectedConcepts: ['example'],
      solution: `State one accurate point, explain why it is true, and connect it to a specific example from the chapter. Avoid adding an unsupported date, quotation, or claim.`,
      hints: ['Choose one point rather than listing many.', 'Ask what detail from the chapter supports it.', 'Give the detail and explain how it supports your point.'],
      socraticPrompt: `What detail from the chapter would make your explanation of ${topic} more convincing?`,
      teachBackPrompt: `Can you teach back one point about ${topic}, then give an example that supports it?`,
    },
    {
      concept: 'Before finishing, check whether the response answers the exact question and uses accurate subject vocabulary.',
      example: 'A final check can be: did I answer the command word, include the key idea, and support it?',
      question: { question: 'What is one check you can use before submitting an answer?' },
      expectedConcepts: ['answer', 'key idea'],
      solution: 'Check that the answer responds to the command word, includes the key idea, and gives the requested support or working.',
      hints: ['Look back at the command word.', 'Check whether the key idea is present.', 'Confirm you included any requested evidence or working.'],
      socraticPrompt: 'Which part of the question tells you what kind of answer to write?',
      teachBackPrompt: 'Can you explain how you would check a short answer on this topic before submitting it?',
    },
  ];
}

function getTeachingFlow(subject: string, chapter: string | null): TeachingFlowStep[] {
  const topic = `${subject} ${chapter ?? ''}`.toLowerCase();
  if (/quadratic|polynomial|roots|discriminant/.test(topic)) return quadraticFlow();
  if (/linear equation|linear equations|equation in one variable/.test(topic)) return linearFlow();
  if (/chemical reaction|chemical reactions|balancing equation/.test(topic)) return chemicalFlow();
  if (/electricity|ohm|circuit|current|resistance/.test(topic)) return electricityFlow();
  return generalFlow(subject, chapter);
}

function normalizeAnswer(value: string): string {
  return value.toLowerCase()
    .replace(/[₀-₉]/g, (digit) => String('₀₁₂₃₄₅₆₇₈₉'.indexOf(digit)))
    .replace(/[−–]/g, '-')
    .replace(/\bnegative\s+(\d+(?:\.\d+)?)/g, '-$1')
    .replace(/\bminus\s+(\d+(?:\.\d+)?)/g, '-$1')
    .replace(/[^a-z\d.+-]+/g, ' ')
    .trim();
}

function conceptMatched(answer: string, concept: string): boolean {
  const normalizedAnswer = normalizeAnswer(answer);
  const normalizedConcept = normalizeAnswer(concept);
  if (normalizedConcept.length === 0) return false;
  const numericConcept = normalizedConcept.match(/^-?\d+(?:\.\d+)?$/);
  if (numericConcept) {
    const escaped = numericConcept[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const before = numericConcept[0].startsWith('-') ? '(?:^|[^\\d])' : '(?:^|[^\\d-])';
    return new RegExp(`${before}${escaped}(?!\\d)`).test(normalizedAnswer);
  }
  if (normalizedAnswer.includes(normalizedConcept)) return true;
  const meaningfulWords = normalizedConcept.split(' ').filter((word) => word.length > 2 && !['the', 'and', 'for', 'with'].includes(word));
  return meaningfulWords.length > 0 && meaningfulWords.every((word) => normalizedAnswer.includes(word));
}

function evaluateAnswer(answer: string, expectedConcepts: string[]): RegainEvaluation {
  if (expectedConcepts.length === 0) return answer.trim().length > 0 ? 'partial' : 'incorrect';
  const matches = expectedConcepts.filter((concept) => conceptMatched(answer, concept)).length;
  if (matches === expectedConcepts.length) return 'correct';
  return matches > 0 ? 'partial' : 'incorrect';
}

function emptyLearningState(): RegainLearningState {
  return { attempts: 0, hintLevel: 0, quizIndex: 0, checkQuestion: null, expectedConcepts: [], workedSolution: '', conceptsPassed: [] };
}

function questionText(question: RegainCheckQuestion | string | null): string {
  if (typeof question === 'string') return question;
  return question?.question ?? '';
}

function finishReply(reply: string, question: RegainCheckQuestion | string | null): string {
  const trimmed = reply.trim();
  if (trimmed.endsWith('?')) return trimmed;
  const prompt = questionText(question);
  return prompt ? `${trimmed}\n\n${prompt}` : `${trimmed}\n\nWhat would you like to try next?`;
}

function makeState(step: TeachingFlowStep, previous: RegainLearningState, additions: Partial<RegainLearningState> = {}): RegainLearningState {
  return {
    ...previous,
    attempts: 0,
    hintLevel: 0,
    checkQuestion: step.question,
    expectedConcepts: step.expectedConcepts,
    workedSolution: step.solution,
    ...additions,
  };
}

function startModeTurn(input: TeachingTurnInput, step: TeachingFlowStep, previous: RegainLearningState): TeachingTurn {
  const activeChapter = input.chapter?.trim() ?? '';
  const chapterMastery = input.snapshot.chapterMasteries.find(
    (item) => item.subject === input.subject && item.chapter.toLowerCase() === activeChapter.toLowerCase(),
  );
  const topicMisconception = input.snapshot.recurringMisconceptions.find(
    (item) => !item.resolved && item.subject === input.subject && item.chapter.toLowerCase() === activeChapter.toLowerCase(),
  );
  const needsSimpler = chapterMastery?.status === 'LEARNING' || chapterMastery?.status === 'NEEDS_REVISION';
  const isProficient = chapterMastery?.status === 'PROFICIENT';

  const memoryPrefix = topicMisconception
    ? `Quick note before we begin: earlier we spotted a slip on “${topicMisconception.concept}” (${topicMisconception.description}). Let’s address that first.\n\n`
    : needsSimpler
      ? 'We’ll keep this step extra small and clear before building up.\n\n'
      : isProficient
        ? 'You’re already strong on this chapter, so let’s test it at a sharper exam level.\n\n'
        : '';

  let reply = '';
  let checkQuestion: RegainCheckQuestion | string = step.question;
  if (input.mode === 'socratic') {
    reply = `${memoryPrefix}Let’s reason it out together. ${step.socraticPrompt}`;
    checkQuestion = { question: step.socraticPrompt };
  } else if (input.mode === 'step_by_step') {
    reply = `${memoryPrefix}Step ${input.currentStep + 1}: ${needsSimpler ? step.concept.split('. ')[0] + '.' : step.concept}\n\nMicro-example: ${step.example}\n\nQuick check: ${step.question.question}`;
  } else if (input.mode === 'hint_ladder') {
    reply = `${memoryPrefix}We’ll use hints before a full solution. Start with this: ${step.hints[0]} What would you try?`;
  } else if (input.mode === 'quick_quiz') {
    reply = `${memoryPrefix}Quick Quiz · Question ${Math.min(3, previous.quizIndex + 1)} of 3\n\n${step.question.question}`;
  } else {
    reply = `${memoryPrefix}Teach-back time. Explain it in your own words; I’ll check for the key idea and help tighten any gap. ${step.teachBackPrompt}`;
    checkQuestion = { question: step.teachBackPrompt };
  }
  const expectedConcepts = input.mode === 'socratic' ? step.expectedConcepts.slice(0, 1) : step.expectedConcepts;
  const state = makeState(step, previous, { quizIndex: previous.quizIndex, expectedConcepts });
  return {
    reply: finishReply(reply, checkQuestion),
    evaluation: 'question',
    masteryDelta: 0,
    nextStep: input.currentStep,
    checkQuestion,
    expectedConcepts,
    sourceType: 'Generated CBSE-pattern',
    sourceRef: null,
    state,
    status: 'active',
    sourceMode: 'mentor-engine',
  };
}

function buildFallbackTurn(input: TeachingTurnInput): TeachingTurn {
  const flow = getTeachingFlow(input.subject, input.chapter);
  const previous = input.action === 'reset' ? emptyLearningState() : input.state ?? emptyLearningState();
  const currentStep = input.action === 'reset' ? 0 : Math.min(input.currentStep, flow.length - 1);
  const step = flow[currentStep] ?? flow[0];
  const baseline: Omit<TeachingTurn, 'reply' | 'evaluation' | 'masteryDelta' | 'nextStep' | 'checkQuestion' | 'expectedConcepts' | 'state' | 'status'> = {
    sourceType: 'Generated CBSE-pattern',
    sourceRef: null,
    sourceMode: 'mentor-engine',
  };

  if (input.action === 'reset') {
    const initial = startModeTurn({ ...input, currentStep: 0, mastery: 35 }, flow[0], emptyLearningState());
    return { ...initial, reply: finishReply('Topic reset. We’ll rebuild from the first idea.', initial.checkQuestion), masteryDelta: 0, nextStep: 0, status: 'active', ...baseline };
  }

  if (!previous.checkQuestion || input.action === 'check_question') {
    return { ...startModeTurn(input, step, previous), ...baseline };
  }

  if (input.action === 'show_solution') {
    const reply = `Here is the reasoning and a marking breakdown:\n\n${previous.workedSolution || step.solution}\n\nTry the check question again when you are ready.`;
    const nextQuestion = previous.checkQuestion ?? step.question;
    return {
      ...baseline,
      reply: finishReply(reply, nextQuestion),
      evaluation: 'question',
      masteryDelta: 0,
      nextStep: currentStep,
      checkQuestion: nextQuestion,
      expectedConcepts: previous.expectedConcepts,
      state: { ...previous, checkQuestion: nextQuestion, attempts: 0, hintLevel: 0 },
      status: 'active',
    };
  }

  if (input.action === 'hint') {
    const nextHintLevel = Math.min(3, previous.hintLevel + 1);
    const hint = step.hints[nextHintLevel - 1];
    const reply = `Hint ${nextHintLevel}: ${hint}`;
    return {
      ...baseline,
      reply: finishReply(reply, previous.checkQuestion),
      evaluation: 'question',
      masteryDelta: 0,
      nextStep: currentStep,
      checkQuestion: previous.checkQuestion,
      expectedConcepts: previous.expectedConcepts,
      state: { ...previous, hintLevel: nextHintLevel },
      status: 'active',
    };
  }

  if (input.action === 'simpler') {
    const simplerQuestion = { question: `In one short phrase, what is the main idea in this step about ${input.chapter ?? input.subject}?` };
    const reply = `Let’s make it smaller. ${step.concept.split('. ')[0]}. We only need one piece first: ${step.hints[0]}`;
    return {
      ...baseline,
      reply: finishReply(reply, simplerQuestion),
      evaluation: 'question',
      masteryDelta: 0,
      nextStep: currentStep,
      checkQuestion: simplerQuestion,
      expectedConcepts: step.expectedConcepts.slice(0, 1),
      state: { ...previous, checkQuestion: simplerQuestion, expectedConcepts: step.expectedConcepts.slice(0, 1), attempts: 0 },
      status: 'active',
    };
  }

  const evaluation = evaluateAnswer(input.message, previous.expectedConcepts);
  const attempts = previous.attempts + (evaluation === 'incorrect' ? 1 : 0);
  if (evaluation !== 'correct') {
    const partial = evaluation === 'partial';
    if (input.mode === 'hint_ladder' && evaluation === 'incorrect' && attempts >= 3) {
      const reply = `You have made three honest attempts, so here is the full reasoning and marking breakdown:\n\n${previous.workedSolution || step.solution}\n\nTry the check question again when you are ready.`;
      return {
        ...baseline,
        reply: finishReply(reply, previous.checkQuestion),
        evaluation,
        masteryDelta: 0,
        nextStep: currentStep,
        checkQuestion: previous.checkQuestion,
        expectedConcepts: previous.expectedConcepts,
        state: { ...previous, attempts: 0, hintLevel: 0 },
        status: 'active',
      };
    }
    const hintIndex = Math.min(2, Math.max(0, previous.hintLevel));
    const reply = partial
      ? `You have one useful piece right. The part to tighten is: ${step.hints[Math.min(1, hintIndex)]}`
      : `Not quite yet. Let’s isolate one step calmly: ${step.hints[Math.min(2, hintIndex)]}`;
    return {
      ...baseline,
      reply: finishReply(reply, previous.checkQuestion),
      evaluation,
      masteryDelta: partial ? 3 : 0,
      nextStep: currentStep,
      checkQuestion: previous.checkQuestion,
      expectedConcepts: previous.expectedConcepts,
      state: { ...previous, attempts, hintLevel: previous.hintLevel },
      status: 'active',
    };
  }

  const masteryDelta = input.mode === 'quick_quiz' ? 12 : input.mode === 'teach_back' ? 15 : 10;
  const nextStep = currentStep + 1;
  const quizFinished = input.mode === 'quick_quiz' && nextStep >= 3;
  const teachBackFinished = input.mode === 'teach_back';
  const flowFinished = nextStep >= flow.length;
  const completed = input.mastery + masteryDelta >= 85 || quizFinished || teachBackFinished || flowFinished;
  const praise = 'Correct. You connected the key idea.';

  if (completed) {
    const nextQuestion = { question: 'Would you like to review this topic again or choose another one?' };
    return {
      ...baseline,
      reply: finishReply(`${praise} Your understanding has moved forward. We can return for another short revision when you’re ready.`, nextQuestion),
      evaluation: 'correct',
      masteryDelta,
      nextStep,
      checkQuestion: nextQuestion,
      expectedConcepts: [],
      state: { ...previous, attempts: 0, hintLevel: 0, quizIndex: input.mode === 'quick_quiz' ? nextStep : previous.quizIndex, checkQuestion: nextQuestion, expectedConcepts: [], conceptsPassed: [...previous.conceptsPassed, ...previous.expectedConcepts] },
      status: 'completed',
    };
  }

  const nextFlowStep = flow[nextStep];
  const nextTurn = startModeTurn({ ...input, currentStep: nextStep }, nextFlowStep, { ...previous, attempts: 0, hintLevel: 0, quizIndex: input.mode === 'quick_quiz' ? nextStep : previous.quizIndex });
  return {
    ...baseline,
    ...nextTurn,
    reply: finishReply(`${praise}\n\n${nextTurn.reply}`, nextTurn.checkQuestion),
    evaluation: 'correct',
    masteryDelta,
    nextStep,
    state: { ...nextTurn.state, conceptsPassed: [...previous.conceptsPassed, ...previous.expectedConcepts] },
    status: 'active',
  };
}

const liveTurnSchema = z.object({
  reply: z.string().min(1),
  evaluation: z.enum(['correct', 'partial', 'incorrect', 'question']),
  masteryDelta: z.number(),
  nextStep: z.number().int().min(0),
  checkQuestion: z.union([
    z.string(),
    z.object({ question: z.string().min(1), options: z.array(z.string()).optional() }),
  ]).nullable().optional(),
  expectedConcepts: z.array(z.string()).optional(),
  sourceType: z.enum(REGAIN_SOURCES).optional(),
  sourceRef: z.string().nullable().optional(),
});

function promptFor(input: TeachingTurnInput): string {
  const modeInstructions: Record<RegainMode, string> = {
    socratic: 'Ask guiding questions to help the student reason. Never dump a full solution immediately.',
    step_by_step: 'Teach one small concept chunk, include one worked micro-example, ask one quick check, and wait for the response before moving on.',
    hint_ladder: 'Give Hint 1, then Hint 2, then Hint 3. Give the full solution and marking scheme only when asked or after three incorrect attempts.',
    quick_quiz: 'Run exactly three adaptive CBSE-pattern active-recall questions, one at a time. Clearly label generated questions as Generated CBSE-pattern.',
    teach_back: 'Use the Feynman technique: ask the student to explain in their own words, then identify gaps and strengthen their explanation.',
  };
  const snapshot = input.snapshot;
  const activeChapter = input.chapter?.trim() ?? '';
  const chapterMastery = snapshot.chapterMasteries.find(
    (item) => item.subject === input.subject && item.chapter.toLowerCase() === activeChapter.toLowerCase(),
  );
  const topicMisconceptions = snapshot.recurringMisconceptions.filter(
    (item) => !item.resolved && item.subject === input.subject && (!activeChapter || item.chapter.toLowerCase() === activeChapter.toLowerCase()),
  );
  const adaptiveGuidance = [
    chapterMastery ? `Chapter mastery: status=${chapterMastery.status}; score=${chapterMastery.masteryScore}%; attempts=${chapterMastery.attemptsCount}.` : 'Chapter mastery: NOT_STARTED.',
    chapterMastery?.status === 'LEARNING' || chapterMastery?.status === 'NEEDS_REVISION'
      ? 'Adaptive rule: student is still building foundations on this topic. Use simpler language, smaller steps, and concrete micro-examples.'
      : chapterMastery?.status === 'PROFICIENT'
        ? 'Adaptive rule: student is PROFICIENT on this topic. Increase difficulty and ask a sharper CBSE board-level check question.'
        : 'Adaptive rule: match steady CBSE board-level pacing.',
    topicMisconceptions.length > 0
      ? `Recurring unresolved misconception(s) to address FIRST before advancing: ${topicMisconceptions.map((m) => `${m.concept} (${m.description}, seen ${m.occurrences}x)`).join('; ')}.`
      : 'No recurring unresolved misconceptions recorded on this chapter yet.',
  ].join(' ');
  return [
    'You are REGAIN, a learning-based pedagogical AI teacher for a CBSE student. Be honest, encouraging, disciplined, realistic, supportive, and occasionally strict about reasoning; never humiliate or manipulate the student. Do not use excessive cheerfulness.',
    `Student snapshot: name=${snapshot.studentName}; class=${snapshot.className}; board=${snapshot.board}; target=${snapshot.academicTarget ?? 'not set'}; ambition=${snapshot.ambition ?? 'not set'}; daily study availability=${snapshot.dailyStudyHours === null ? 'not recorded' : `${snapshot.dailyStudyHours} hours`}; strongest subjects=${snapshot.strongestSubjects.join(', ') || 'not recorded'}; weakest subjects=${snapshot.weakestSubjects.join(', ') || 'not recorded'}; recent accuracy=${snapshot.recentAccuracy === null ? 'not recorded' : `${snapshot.recentAccuracy}%`}; next exam=${snapshot.nextExamSubject ?? 'none recorded'} ${snapshot.nextExamLabel ?? ''}; days remaining=${snapshot.daysToNextExam ?? 'unknown'}; due reviews=${snapshot.dueReviews.length}.`,
    `Current learning session: mode=${input.mode}; subject=${input.subject}; chapter=${input.chapter ?? 'not specified'}; mastery=${input.mastery}; step=${input.currentStep}.`,
    adaptiveGuidance,
    `Pending check state: question=${input.state?.checkQuestion?.question ?? 'none yet'}; expected concepts=${input.state?.expectedConcepts.join(', ') ?? 'not set'}; incorrect attempts=${input.state?.attempts ?? 0}; hint level=${input.state?.hintLevel ?? 0}; quiz question index=${input.state?.quizIndex ?? 0}.`,
    `Pedagogical mode rule: ${modeInstructions[input.mode]}`,
    'Ground academic content only in CBSE/NCERT Class 9–12 concepts. Never invent official CBSE question numbers, years, source documents, or PYQ status. When a question is generated, sourceType must be Generated CBSE-pattern. Use Actual PYQ only when an exact verified source is present in context.',
    'Keep the complete reply to about 100–160 words maximum. Every teaching turn must end with a Socratic question, check question, or clear choice prompt. If the student asks for the full answer, show the missing reasoning steps and a marking scheme breakdown before concluding.',
    'Return only valid JSON with this shape: {"reply":"...","evaluation":"correct|partial|incorrect|question","masteryDelta":0,"nextStep":0,"checkQuestion":{"question":"...","options":["..."]},"expectedConcepts":["..."],"sourceType":"Actual PYQ|NCERT|Exemplar|Sample|Generated CBSE-pattern","sourceRef":null}. Do not add markdown fences.',
  ].join('\n\n');
}

export interface StructuredJsonProviderOptions {
  maxTokens?: number;
  timeoutMs?: number;
  temperature?: number;
}

export function hasLiveAiProvider(): boolean {
  return Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);
}

async function providerText(url: string, init: RequestInit, timeoutMs = 12000): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    if (!response.ok) return null;
    return await response.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function parseJsonText(value: string): unknown {
  const trimmed = value.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(trimmed) as unknown;
}

export async function callStructuredJsonProvider(
  systemPrompt: string,
  messages: Array<{ role: 'user' | 'assistant'; content: string }>,
  options: StructuredJsonProviderOptions = {},
): Promise<unknown | null> {
  const maxTokens = options.maxTokens ?? 1000;
  const timeoutMs = options.timeoutMs ?? 12000;
  const temperature = options.temperature ?? 0.2;
  const openAiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  const anthropicKey = process.env.ANTHROPIC_API_KEY;

  if (openAiKey) {
    const body = await providerText('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${openAiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? 'gpt-5.5',
        messages: [{ role: 'system', content: systemPrompt }, ...messages],
        response_format: { type: 'json_object' },
        max_completion_tokens: maxTokens,
      }),
    }, timeoutMs);
    if (body) {
      try {
        const response = JSON.parse(body) as { choices?: Array<{ message?: { content?: string | null } }> };
        const content = response.choices?.[0]?.message?.content;
        if (content) return parseJsonText(content);
      } catch {
        return null;
      }
    }
    return null;
  }

  if (geminiKey) {
    const body = await providerText(`https://generativelanguage.googleapis.com/v1beta/models/${process.env.GEMINI_MODEL ?? 'gemini-3.8-flash'}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': geminiKey, 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: messages.map((item) => ({ role: item.role === 'assistant' ? 'model' : 'user', parts: [{ text: item.content }] })),
        generationConfig: { responseMimeType: 'application/json', temperature, maxOutputTokens: maxTokens },
      }),
    }, timeoutMs);
    if (body) {
      try {
        const response = JSON.parse(body) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const content = response.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('');
        if (content) return parseJsonText(content);
      } catch {
        return null;
      }
    }
    return null;
  }

  if (anthropicKey) {
    const body = await providerText('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL ?? 'claude-haiku-5-5',
        max_tokens: maxTokens,
        system: systemPrompt,
        messages,
      }),
    }, timeoutMs);
    if (body) {
      try {
        const response = JSON.parse(body) as { content?: Array<{ type?: string; text?: string }> };
        const content = response.content?.find((item) => item.type === 'text')?.text;
        if (content) return parseJsonText(content);
      } catch {
        return null;
      }
    }
  }
  return null;
}

function extractLiveTurn(value: unknown): z.infer<typeof liveTurnSchema> | null {
  const parsed = liveTurnSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

async function callLiveProvider(input: TeachingTurnInput): Promise<ReturnType<typeof extractLiveTurn> | null> {
  const raw = await callStructuredJsonProvider(promptFor(input), input.history.slice(-12), {
    maxTokens: 1000,
    timeoutMs: 12000,
    temperature: 0.2,
  });
  return raw === null ? null : extractLiveTurn(raw);
}

function normalizeLiveTurn(input: TeachingTurnInput, output: NonNullable<ReturnType<typeof extractLiveTurn>>): TeachingTurn {
  const evaluation = output.evaluation;
  const masteryDelta = evaluation === 'correct'
    ? Math.min(15, Math.max(8, Math.round(output.masteryDelta)))
    : evaluation === 'partial' ? 3 : evaluation === 'incorrect' ? Math.min(2, Math.max(0, Math.round(output.masteryDelta))) : 0;
  const checkQuestion = output.checkQuestion ?? { question: 'What is one part of that idea you can explain in your own words?' };
  const safeSourceType: RegainSource = 'Generated CBSE-pattern';
  let reply = output.reply.replace(/\b(?:actual PYQ|past[- ]year question|previous[- ]year question|official CBSE question|taken from (?:the )?NCERT)\b/gi, 'generated CBSE-pattern question');
  reply = finishReply(reply, checkQuestion);
  const words = reply.split(/\s+/);
  if (words.length > 160) {
    reply = finishReply(words.slice(0, 150).join(' '), checkQuestion);
  }
  const nextStep = evaluation === 'correct' ? Math.max(input.currentStep + 1, output.nextStep) : input.currentStep;
  const nextQuizIndex = input.mode === 'quick_quiz' && evaluation === 'correct' ? (input.state?.quizIndex ?? 0) + 1 : input.state?.quizIndex ?? 0;
  const completed = input.mastery + masteryDelta >= 85 || (input.mode === 'teach_back' && evaluation === 'correct') || (input.mode === 'quick_quiz' && nextQuizIndex >= 3);
  const questionState = typeof checkQuestion === 'string'
    ? { question: checkQuestion }
    : checkQuestion;
  return {
    reply,
    evaluation,
    masteryDelta,
    nextStep,
    checkQuestion,
    expectedConcepts: output.expectedConcepts ?? [],
    sourceType: safeSourceType,
    sourceRef: null,
    state: {
      ...(input.state ?? emptyLearningState()),
      attempts: evaluation === 'incorrect' ? (input.state?.attempts ?? 0) + 1 : 0,
      checkQuestion: questionState,
      expectedConcepts: output.expectedConcepts ?? input.state?.expectedConcepts ?? [],
      workedSolution: input.state?.workedSolution ?? '',
      quizIndex: nextQuizIndex,
    },
    status: completed ? 'completed' : 'active',
    sourceMode: 'live-ai',
  };
}

export async function generateTeachingTurn(input: TeachingTurnInput): Promise<TeachingTurn> {
  if (input.action === 'reset') return buildFallbackTurn(input);
  const liveTurn = await callLiveProvider(input);
  if (liveTurn) return normalizeLiveTurn(input, liveTurn);
  return buildFallbackTurn(input);
}
