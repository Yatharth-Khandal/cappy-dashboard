'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpenCheck, Check, CircleHelp, FileText, FilterX, Search, Sparkles, X } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Reveal } from '@/components/ui/motion/Reveal';
import { useToast } from '@/components/ui/ToastProvider';
import { getSubjectTheme } from '@/lib/subjectTheme';

export interface QuestionRecord {
  id: string;
  classLevel: number;
  subject: string;
  chapter: string;
  type: string;
  difficulty: string;
  sourceType: string;
  sourceRef: string;
  questionText: string;
  optionsJson: string | null;
  answerText: string;
  markingScheme: string | null;
  createdAt: string;
}

interface QuestionFilters {
  subjects: string[];
  chapters: string[];
  types: string[];
  difficulties: string[];
  sourceTypes: string[];
}

interface AttemptSummary {
  attempted: number;
  correct: number;
  accuracy: number;
}

interface QuestionBankClientProps {
  lockedClassLevel: number;
  initialQuestions: QuestionRecord[];
  initialFilters: QuestionFilters;
  initialSummary: AttemptSummary;
}

interface QuestionResponse {
  questions: QuestionRecord[];
  filters: QuestionFilters;
}

interface SavedResponse {
  answer: string;
  isCorrect: boolean;
}

const sourceInfo: Record<string, { label: string; description: string; color: string }> = {
  PYQ: { label: 'CBSE PYQ', description: 'A past board question, paraphrased with its paper reference shown.', color: 'border-rose-200 bg-rose-50 text-rose-800' },
  NCERT: { label: 'NCERT', description: 'Original practice wording aligned to the named NCERT text and chapter.', color: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  EXEMPLAR: { label: 'Exemplar', description: 'Practice aligned to the named NCERT Exemplar or chapter format.', color: 'border-violet-200 bg-violet-50 text-violet-800' },
  SAMPLE: { label: 'Sample Paper', description: 'Original practice prompt using the referenced CBSE sample-paper format.', color: 'border-amber-200 bg-amber-50 text-amber-800' },
  GENERATED: { label: 'Generated', description: 'Generated CBSE-pattern practice (not official PYQ).', color: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
};

const difficultyStyles: Record<string, string> = {
  Easy: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  Hard: 'border-rose-200 bg-rose-50 text-rose-800',
};

function parseOptions(optionsJson: string | null): string[] {
  if (!optionsJson) return [];
  try {
    const value: unknown = JSON.parse(optionsJson);
    return Array.isArray(value) && value.every((item) => typeof item === 'string') ? value : [];
  } catch {
    return [];
  }
}

function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-900/65">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="min-h-10 min-w-32 rounded-xl border border-indigo-100 bg-white/90 px-3 text-sm font-semibold normal-case tracking-normal text-indigo-950 shadow-sm outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200">
        <option value="">All {label.toLowerCase()}s</option>
        {options.map((option) => <option key={option} value={option}>{option}</option>)}
      </select>
    </label>
  );
}

function QuestionCard({
  question,
  response,
  saving,
  onSubmit,
}: {
  question: QuestionRecord;
  response?: SavedResponse;
  saving: boolean;
  onSubmit: (questionId: string, selectedAnswer: string | undefined, isCorrect: boolean) => void;
}) {
  const [answerOpen, setAnswerOpen] = useState(false);
  const [subjectiveAnswer, setSubjectiveAnswer] = useState('');
  const theme = getSubjectTheme(question.subject);
  const SubjectIcon = theme.Icon;
  const options = parseOptions(question.optionsJson);
  const objective = question.type === 'MCQ' || question.type === 'Assertion-Reason';
  const source = sourceInfo[question.sourceType] ?? sourceInfo.GENERATED;

  return (
    <article className={`overflow-hidden rounded-[1.7rem] border border-white/80 bg-white/90 shadow-lg ${theme.glow} backdrop-blur-xl`}>
      <div className={`h-1.5 bg-gradient-to-r ${theme.bar}`} />
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <Badge className={`inline-flex items-center gap-1.5 border ${theme.border} ${theme.background} ${theme.text}`}><SubjectIcon className="h-3.5 w-3.5" aria-hidden="true" />{question.subject}</Badge>
          <Badge className={`border ${source.color}`} title={source.description}>{source.label}</Badge>
          <Badge className={`border ${difficultyStyles[question.difficulty] ?? 'border-slate-200 bg-slate-50 text-slate-700'}`}>{question.difficulty}</Badge>
          <Badge className="border border-indigo-100 bg-indigo-50 text-indigo-800">{question.type}</Badge>
          <Badge className="border border-slate-200 bg-white text-slate-600">Class {question.classLevel}</Badge>
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.14em] text-slate-500">{question.chapter}</p>
        <h2 className="mt-2 whitespace-pre-line text-base font-semibold leading-relaxed text-ink sm:text-lg">{question.questionText}</h2>
        <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500" title={source.description}>
          <CircleHelp className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />{question.sourceRef}
        </p>

        {objective && options.length > 0 ? (
          <div className="mt-5 grid gap-2 sm:grid-cols-2">
            {options.map((option) => {
              const chosen = response?.answer === option;
              const correctOption = response !== undefined && option === question.answerText;
              const className = correctOption
                ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                : chosen && response?.isCorrect === false
                  ? 'border-rose-300 bg-rose-50 text-rose-900'
                  : 'border-indigo-100 bg-white text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/70';
              return (
                <button key={option} type="button" disabled={response !== undefined || saving} onClick={() => onSubmit(question.id, option, option === question.answerText)} className={`flex min-h-12 items-start gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition disabled:cursor-default ${className}`}>
                  {correctOption ? <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : chosen && response?.isCorrect === false ? <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> : null}
                  <span>{option}</span>
                </button>
              );
            })}
          </div>
        ) : null}

        {response ? (
          <p role="status" className={`mt-3 text-sm font-semibold ${response.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
            {objective ? (response.isCorrect ? 'Correct answer — nicely done.' : 'Not quite. Review the answer below and try another question.') : (response.isCorrect ? 'Marked as reviewed.' : 'Added to your revision list.')}
          </p>
        ) : null}

        {!objective ? (
          <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 sm:p-4">
            <label htmlFor={`answer-${question.id}`} className="text-xs font-bold uppercase tracking-[0.12em] text-slate-500">Your answer <span className="normal-case tracking-normal font-medium">(optional)</span></label>
            <textarea id={`answer-${question.id}`} value={subjectiveAnswer} onChange={(event) => setSubjectiveAnswer(event.target.value)} rows={2} placeholder="Write a few notes before checking the marking scheme…" className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-100" />
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setAnswerOpen((open) => !open)} aria-expanded={answerOpen} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 text-sm font-semibold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100">
            <BookOpenCheck className="h-4 w-4" aria-hidden="true" />{answerOpen ? 'Hide Answer & Marking Scheme' : objective ? 'Show Answer & Marking Scheme' : 'Reveal Marking Scheme'}
          </button>
          {!objective && answerOpen ? (
            <>
              <button type="button" disabled={saving || response !== undefined} onClick={() => onSubmit(question.id, subjectiveAnswer || undefined, true)} className="min-h-10 rounded-full bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50">Mark as Reviewed</button>
              <button type="button" disabled={saving || response !== undefined} onClick={() => onSubmit(question.id, subjectiveAnswer || undefined, false)} className="min-h-10 rounded-full border border-amber-200 bg-amber-50 px-4 text-sm font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50">Need Revision</button>
            </>
          ) : null}
          {saving ? <span className="text-xs font-medium text-slate-500" role="status">Saving…</span> : null}
        </div>

        {answerOpen ? (
          <div className="mt-4 rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/90 to-cyan-50/70 p-4 sm:p-5">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-800">Answer</p>
            <p className="mt-1 whitespace-pre-line text-sm font-semibold leading-relaxed text-emerald-950">{question.answerText}</p>
            {question.markingScheme ? <><p className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-cyan-800">Marking scheme</p><p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-slate-700">{question.markingScheme}</p></> : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function QuestionBankClient({ lockedClassLevel, initialQuestions, initialFilters, initialSummary }: QuestionBankClientProps) {
  const notify = useToast();
  const [questions, setQuestions] = useState(initialQuestions);
  const [filters, setFilters] = useState(initialFilters);
  const [summary, setSummary] = useState(initialSummary);
  const [values, setValues] = useState({ subject: '', type: '', difficulty: '', sourceType: '', search: '' });
  const [responses, setResponses] = useState<Record<string, SavedResponse>>({});
  const [savingIds, setSavingIds] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      const params = new URLSearchParams();
      Object.entries(values).forEach(([key, value]) => { if (value.trim()) params.set(key, value.trim()); });
      setLoading(true);
      setLoadError('');
      try {
        const response = await fetch(`/api/questions${params.size ? `?${params.toString()}` : ''}`, { signal: controller.signal, cache: 'no-store' });
        const payload = await response.json() as QuestionResponse | { error?: string };
        if (!response.ok || !('questions' in payload)) throw new Error('error' in payload ? payload.error : 'Failed to load questions');
        setQuestions(payload.questions);
        setFilters(payload.filters);
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        setLoadError(error instanceof Error ? error.message : 'Failed to load questions');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, values.search ? 220 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [values]);

  async function saveAttempt(questionId: string, selectedAnswer: string | undefined, isCorrect: boolean): Promise<void> {
    if (savingIds[questionId] || responses[questionId] !== undefined) return;
    setResponses((current) => ({ ...current, [questionId]: { answer: selectedAnswer ?? '', isCorrect } }));
    setSavingIds((current) => ({ ...current, [questionId]: true }));
    try {
      const response = await fetch('/api/questions/attempt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionId, ...(selectedAnswer === undefined ? {} : { selectedAnswer }), isCorrect }),
      });
      const payload = await response.json() as { error?: string; summary?: AttemptSummary };
      if (!response.ok || !payload.summary) throw new Error(payload.error ?? 'Could not save your attempt');
      setSummary(payload.summary);
      notify(isCorrect ? 'Attempt saved — correct answer!' : 'Attempt saved. Take another look at the marking scheme.', isCorrect ? 'success' : 'info');
    } catch (error) {
      setResponses((current) => {
        const next = { ...current };
        delete next[questionId];
        return next;
      });
      notify(error instanceof Error ? error.message : 'Could not save your attempt', 'error');
    } finally {
      setSavingIds((current) => {
        const next = { ...current };
        delete next[questionId];
        return next;
      });
    }
  }

  function clearFilters(): void {
    setValues({ subject: '', type: '', difficulty: '', sourceType: '', search: '' });
  }

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-9 lg:gap-8 lg:px-8 lg:py-11">
      <Reveal>
        <header className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-6 text-white shadow-2xl shadow-indigo-950/15 sm:p-8 lg:p-10">
          <div aria-hidden="true" className="absolute -right-10 -top-24 h-72 w-72 rounded-full bg-fuchsia-300/25 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-24 left-1/3 h-60 w-60 rounded-full bg-cyan-200/20 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white/90"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Practice studio</p>
              <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight sm:text-5xl">Question Bank</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">Choose a subject, try a question, and use the marking notes to plan your next revision.</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link href="/question-bank/generate-paper" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/30 bg-white px-5 text-sm font-bold text-indigo-800 shadow-lg shadow-indigo-950/15 transition hover:-translate-y-0.5 hover:bg-cyan-50"><FileText className="h-4 w-4" aria-hidden="true" />Generate Sample Paper</Link>
                <Link href="/ai-teacher" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-4 text-xs font-semibold text-white/95 backdrop-blur transition hover:bg-white/20">Or ask REGAIN in natural language →</Link>
              </div>
            </div>
            <CappyMascot expression="focus" size={136} className="self-center drop-shadow-xl sm:self-auto" />
          </div>
          <div className="relative z-10 mt-6 grid max-w-2xl grid-cols-3 gap-2 sm:gap-3">
            <div className="rounded-2xl border border-white/15 bg-white/10 px-3 py-3 backdrop-blur sm:px-4"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/70 sm:text-xs">Attempted</p><p className="mt-1 font-display text-2xl font-bold">{summary.attempted}</p></div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-3 py-3 backdrop-blur sm:px-4"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/70 sm:text-xs">Correct / reviewed</p><p className="mt-1 font-display text-2xl font-bold">{summary.correct}</p></div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-3 py-3 backdrop-blur sm:px-4"><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/70 sm:text-xs">Accuracy</p><p className="mt-1 font-display text-2xl font-bold">{summary.accuracy}%</p></div>
          </div>
        </header>
      </Reveal>

      <Reveal delay={0.04}>
        <section aria-label="Question filters" className="rounded-[1.6rem] border border-white/80 bg-white/85 p-4 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <FilterSelect label="Subject" value={values.subject} options={filters.subjects} onChange={(subject) => setValues((current) => ({ ...current, subject }))} />
              <FilterSelect label="Type" value={values.type} options={filters.types} onChange={(type) => setValues((current) => ({ ...current, type }))} />
              <FilterSelect label="Difficulty" value={values.difficulty} options={filters.difficulties} onChange={(difficulty) => setValues((current) => ({ ...current, difficulty }))} />
              <FilterSelect label="Source" value={values.sourceType} options={filters.sourceTypes} onChange={(sourceType) => setValues((current) => ({ ...current, sourceType }))} />
              <div className="grid gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-900/65">Class (Locked)
                <select value={String(lockedClassLevel)} disabled aria-label={`Class locked to Class ${lockedClassLevel}`} className="min-h-10 cursor-not-allowed rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 text-sm font-semibold normal-case tracking-normal text-indigo-950 opacity-90">
                  <option value={String(lockedClassLevel)}>Class {lockedClassLevel}</option>
                </select>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row xl:pb-0.5">
              <label className="relative min-w-52 flex-1 sm:min-w-64">
                <span className="sr-only">Search questions</span><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-500" aria-hidden="true" />
                <input value={values.search} onChange={(event) => setValues((current) => ({ ...current, search: event.target.value }))} placeholder="Search topics or questions" className="min-h-10 w-full rounded-xl border border-indigo-100 bg-white pl-9 pr-3 text-sm text-indigo-950 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200" />
              </label>
              <button type="button" onClick={clearFilters} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800"><FilterX className="h-4 w-4" aria-hidden="true" />Clear filters</button>
            </div>
          </div>
          <details className="mt-4 border-t border-indigo-50 pt-3">
            <summary className="cursor-pointer list-none text-xs font-bold text-indigo-900 marker:hidden"><span className="inline-flex items-center gap-1.5"><CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />What do the source labels mean?</span></summary>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(sourceInfo).map(([key, source]) => <p key={key} className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${source.color}`}><strong>{source.label}:</strong> {source.description}</p>)}
            </div>
          </details>
        </section>
      </Reveal>

      <section aria-label="Practice questions">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-semibold text-indigo-950">{loading ? 'Finding questions…' : `${questions.length} question${questions.length === 1 ? '' : 's'}`}</p>
            <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">Showing Class {lockedClassLevel} questions only</span>
            <Link href="/profile" className="text-xs font-medium text-indigo-700 underline underline-offset-2 hover:text-violet-700">Update class</Link>
          </div>
          {loadError ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-sm font-medium text-rose-800">{loadError}</p> : null}
        </div>
        {questions.length > 0 ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {questions.map((question, index) => <Reveal key={question.id} delay={Math.min(index % 4, 3) * 0.035}><QuestionCard question={question} response={responses[question.id]} saving={savingIds[question.id] === true} onSubmit={(questionId, selectedAnswer, isCorrect) => void saveAttempt(questionId, selectedAnswer, isCorrect)} /></Reveal>)}
          </div>
        ) : (
          <div className="rounded-[1.6rem] border border-white/80 bg-white/85 px-5 shadow-lg shadow-indigo-950/5"><EmptyState icon={BookOpenCheck} title="No questions match those filters" description="Clear a filter or try a broader search to see more practice questions." /><button type="button" onClick={clearFilters} className="mx-auto mb-6 inline-flex min-h-10 items-center gap-2 rounded-full bg-indigo-600 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:bg-indigo-700"><FilterX className="h-4 w-4" aria-hidden="true" />Clear filters</button></div>
        )}
      </section>
    </div>
  );
}
