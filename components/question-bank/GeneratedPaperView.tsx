'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, FileText, Printer, ShieldCheck } from 'lucide-react';
import { Reveal } from '@/components/ui/motion/Reveal';

interface PrintableQuestion {
  number: number;
  type: string;
  chapter: string;
  marks: number;
  difficulty: string;
  questionText: string;
  options: string[];
  sourceType: string;
  sourceRef: string;
  answerText: string;
  markingScheme: string;
  internalChoice?: Omit<PrintableQuestion, 'internalChoice'>;
}

interface PrintableSection {
  code: string;
  heading: string;
  totalMarks: number;
  questions: PrintableQuestion[];
}

export interface PrintablePaper {
  id: string;
  classLevel: number;
  subject: string;
  difficulty: string;
  chapters: string[];
  totalMarks: number;
  durationMinutes: number;
  createdAt: string;
  sections: PrintableSection[];
  kind?: 'paper' | 'question_bank' | 'combine';
  title?: string | null;
  warnings?: string[];
}

const sourceLabels: Record<string, string> = {
  PYQ: 'Actual PYQ · paraphrased',
  NCERT: 'NCERT-aligned',
  EXEMPLAR: 'NCERT Exemplar-aligned',
  SAMPLE: 'Sample-paper format',
  GENERATED: 'Generated CBSE-pattern',
};

function PaperQuestionBlock({ question, answerKey = false }: { question: PrintableQuestion; answerKey?: boolean }) {
  return (
    <article className={answerKey ? 'paper-answer-item' : 'paper-question'}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-900"><strong>Q{question.number}.</strong> {question.questionText}</p>
          {!answerKey && question.options.length > 0 ? <ol type="A" className="mt-2 grid gap-1 pl-8 text-sm text-slate-800 sm:grid-cols-2">{question.options.map((option) => <li key={option} className="pl-1">{option}</li>)}</ol> : null}
          {!answerKey ? <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.09em] text-slate-500">{sourceLabels[question.sourceType] ?? question.sourceType} · {question.chapter}<span className="normal-case tracking-normal font-normal"> · {question.sourceRef}</span></p> : null}
        </div>
        <span className="shrink-0 whitespace-nowrap text-sm font-bold text-slate-900">[{question.marks}]</span>
      </div>

      {answerKey ? <div className="mt-2 border-l-2 border-emerald-400 pl-3 text-sm leading-relaxed text-slate-800">
        <p><strong>Answer:</strong> {question.answerText}</p>
        <p className="mt-1"><strong>Marking scheme:</strong> {question.markingScheme}</p>
      </div> : null}

      {question.internalChoice ? <div className="paper-internal-choice my-3 rounded-xl border border-slate-300 px-3 py-2.5">
        <p className="mb-2 text-center text-xs font-extrabold uppercase tracking-[0.2em] text-slate-600">OR</p>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="whitespace-pre-line text-sm leading-relaxed text-slate-900"><strong>Q{question.number} (Alternative).</strong> {question.internalChoice.questionText}</p>
            {!answerKey && question.internalChoice.options.length > 0 ? <ol type="A" className="mt-2 grid gap-1 pl-8 text-sm text-slate-800 sm:grid-cols-2">{question.internalChoice.options.map((option) => <li key={option} className="pl-1">{option}</li>)}</ol> : null}
            {!answerKey ? <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.09em] text-slate-500">{sourceLabels[question.internalChoice.sourceType] ?? question.internalChoice.sourceType} · {question.internalChoice.chapter}<span className="normal-case tracking-normal font-normal"> · {question.internalChoice.sourceRef}</span></p> : null}
          </div>
          <span className="shrink-0 text-sm font-bold text-slate-900">[{question.internalChoice.marks}]</span>
        </div>
        {answerKey ? <div className="mt-2 border-l-2 border-cyan-400 pl-3 text-sm leading-relaxed text-slate-800"><p><strong>Alternative answer:</strong> {question.internalChoice.answerText}</p><p className="mt-1"><strong>Marking scheme:</strong> {question.internalChoice.markingScheme}</p></div> : null}
      </div> : null}
    </article>
  );
}

export function GeneratedPaperView({
  paper,
  marksVerified,
  autoPrint = false,
}: {
  paper: PrintablePaper;
  marksVerified: boolean;
  autoPrint?: boolean;
}) {
  const [showAnswers, setShowAnswers] = useState(false);
  const isQuestionBank = paper.kind === 'question_bank' || paper.kind === 'combine';
  const headingLabel = paper.kind === 'combine'
    ? 'Combined Question Bank'
    : paper.kind === 'question_bank'
      ? 'Question Bank'
      : 'Sample Paper';
  const totalQuestions = paper.sections.reduce((sum, section) => sum + section.questions.length, 0);

  useEffect(() => {
    if (!autoPrint) return;
    const timer = window.setTimeout(() => window.print(), 300);
    return () => window.clearTimeout(timer);
  }, [autoPrint]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-5 sm:px-6 sm:py-8">
      <div className="paper-screen-controls mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link href="/question-bank" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-indigo-100 bg-white/85 px-4 text-sm font-semibold text-indigo-800 shadow-sm transition hover:bg-indigo-50"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Question Bank</Link>
        <div className="flex flex-wrap gap-2">
          <Link href="/question-bank/generate-paper" className="inline-flex min-h-10 items-center gap-2 rounded-full border border-indigo-100 bg-white/85 px-4 text-sm font-semibold text-indigo-800 shadow-sm transition hover:bg-indigo-50"><FileText className="h-4 w-4" aria-hidden="true" />Generate another</Link>
          <button type="button" onClick={() => setShowAnswers((visible) => !visible)} aria-expanded={showAnswers} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-violet-200 bg-violet-50 px-4 text-sm font-semibold text-violet-900 transition hover:bg-violet-100">{showAnswers ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}{showAnswers ? 'Hide Answer Key' : 'Show Answer Key'}</button>
          <button type="button" onClick={() => window.print()} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:shadow-lg"><Printer className="h-4 w-4" aria-hidden="true" />Print / Save as PDF</button>
        </div>
      </div>

      <Reveal>
        <article className="paper-sheet rounded-2xl border border-white bg-white px-5 py-7 shadow-xl shadow-indigo-950/10 sm:px-10 sm:py-10">
          <header className="border-b-2 border-slate-900 pb-5 text-center">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-indigo-700">CBSE-Pattern Practice · Not an Official Paper</p>
            <h1 className="mt-2 font-serif text-3xl font-bold text-slate-950 sm:text-4xl">{headingLabel}</h1>
            <p className="mt-2 text-xl font-semibold text-slate-900">{paper.title || paper.subject}</p>
            <div className={`mt-5 grid gap-2 border-y border-slate-300 py-3 text-sm text-slate-900 ${paper.durationMinutes > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
              <p><strong>Class:</strong> {paper.classLevel}</p>
              <p><strong>{isQuestionBank ? 'Questions:' : 'Maximum Marks:'}</strong> {isQuestionBank ? totalQuestions : paper.totalMarks}</p>
              {paper.durationMinutes > 0 ? <p><strong>Time Allowed:</strong> {paper.durationMinutes} minutes</p> : null}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-600">Generated CBSE-pattern practice material. It is not an official CBSE paper, and generated questions are not official PYQs.</p>
          </header>

          {paper.warnings && paper.warnings.length > 0 ? (
            <div role="note" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-950">
              <span className="inline-flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                <span>{paper.warnings.join(' ')}</span>
              </span>
            </div>
          ) : null}

          <section className="mt-5 rounded-xl border border-slate-300 px-4 py-3.5">
            <h2 className="text-sm font-extrabold uppercase tracking-[0.12em] text-slate-950">General Instructions</h2>
            <ol className="mt-2 grid gap-1 pl-5 text-xs leading-relaxed text-slate-800 sm:text-sm">
              <li>All questions are compulsory. Where an internal choice is provided, attempt either option.</li>
              <li>Marks are shown in square brackets beside each question.</li>
              <li>Show your working and include units where they are relevant.</li>
              <li>Use the answer key only after completing the paper.</li>
            </ol>
          </section>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
            <p><strong>Chapters:</strong> {paper.chapters.join(' · ')}</p>
            <p className={marksVerified ? 'inline-flex items-center gap-1 font-bold text-emerald-700' : 'font-bold text-rose-700'}>{marksVerified ? <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> : null}{marksVerified ? `Marks verified: ${paper.totalMarks}/${paper.totalMarks}` : 'Marks total mismatch'}</p>
          </div>

          <div className="mt-5 grid gap-5">
            {paper.sections.map((section) => <section key={section.code} className="paper-section">
              <div className="mb-3 flex items-end justify-between gap-3 border-b border-slate-300 pb-2">
                <h2 className="text-base font-extrabold text-slate-950">Section {section.code}: {section.heading}</h2>
                <span className="whitespace-nowrap text-xs font-bold text-slate-700">{section.totalMarks} marks</span>
              </div>
              <div className="grid gap-3">{section.questions.map((question) => <PaperQuestionBlock key={`${section.code}-${question.number}`} question={question} />)}</div>
            </section>)}
          </div>
        </article>
      </Reveal>

      {showAnswers ? <section className="paper-answer-key paper-sheet mt-6 rounded-2xl border border-white bg-white px-5 py-7 shadow-xl shadow-indigo-950/10 sm:px-10 sm:py-10">
        <header className="border-b-2 border-emerald-700 pb-4">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">Separate reference section</p>
          <h2 className="mt-2 font-serif text-3xl font-bold text-slate-950">Answer Key &amp; Marking Scheme</h2>
          <p className="mt-2 text-sm text-slate-600">{paper.subject} · Class {paper.classLevel} · {paper.totalMarks} marks</p>
        </header>
        <div className="mt-5 grid gap-5">{paper.sections.map((section) => <section key={`answers-${section.code}`} className="paper-section">
          <h3 className="mb-3 border-b border-slate-200 pb-2 text-base font-extrabold text-slate-950">Section {section.code}: {section.heading}</h3>
          <div className="grid gap-4">{section.questions.map((question) => <PaperQuestionBlock key={`answer-${section.code}-${question.number}`} question={question} answerKey />)}</div>
        </section>)}</div>
      </section> : null}
    </div>
  );
}
