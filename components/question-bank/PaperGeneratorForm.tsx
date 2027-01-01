'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertTriangle, ArrowRight, Check, Clock3, FileText, LoaderCircle, Trash2 } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Reveal } from '@/components/ui/motion/Reveal';
import { useToast } from '@/components/ui/ToastProvider';

export interface PaperCatalogItem {
  classLevel: number;
  subject: string;
  chapter: string;
}

export interface SavedPaperSummary {
  id: string;
  classLevel: number;
  subject: string;
  difficulty: string;
  chapters: string[];
  totalMarks: number;
  durationMinutes: number;
  createdAt: string;
}

const questionTypeOptions = [
  { value: 'MCQ', label: 'Multiple Choice', detail: '1 mark each' },
  { value: 'Assertion-Reason', label: 'Assertion–Reason', detail: '1 mark each' },
  { value: 'Short-Answer', label: 'Short Answer', detail: '2 marks each' },
  { value: 'Numerical', label: 'Numerical', detail: '3 marks each' },
  { value: 'Long-Answer', label: 'Long Answer', detail: '5 marks each' },
  { value: 'Case-Based', label: 'Case Based', detail: '4 marks each' },
] as const;

type QuestionType = typeof questionTypeOptions[number]['value'];

function sameItems(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

export function PaperGeneratorForm({
  lockedClassLevel,
  catalog,
  savedPapers,
}: {
  lockedClassLevel: number;
  catalog: PaperCatalogItem[];
  savedPapers: SavedPaperSummary[];
}) {
  const router = useRouter();
  const notify = useToast();
  const classLevel = lockedClassLevel;
  const subjects = useMemo(() => [...new Set(catalog.filter((item) => item.classLevel === classLevel).map((item) => item.subject))].sort((a, b) => a.localeCompare(b)), [catalog, classLevel]);
  const [subject, setSubject] = useState(subjects.includes('Math') ? 'Math' : subjects[0] ?? '');
  const chapterOptions = useMemo(() => [...new Set(catalog.filter((item) => item.classLevel === classLevel && item.subject === subject).map((item) => item.chapter))].sort((a, b) => a.localeCompare(b)), [catalog, classLevel, subject]);
  const [chapters, setChapters] = useState<string[]>(() => {
    const first = catalog.find((item) => item.classLevel === classLevel && item.subject === 'Math')?.chapter ?? catalog[0]?.chapter;
    return first ? [first] : [];
  });
  const [difficulty, setDifficulty] = useState<'Easy' | 'Medium' | 'Hard' | 'Mixed'>('Mixed');
  const [totalMarks, setTotalMarks] = useState(40);
  const [durationMinutes, setDurationMinutes] = useState(90);
  const [questionTypes, setQuestionTypes] = useState<QuestionType[]>(questionTypeOptions.map((option) => option.value));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (subjects.length > 0 && !subjects.includes(subject)) setSubject(subjects[0] ?? '');
  }, [subject, subjects]);

  useEffect(() => {
    setChapters((current) => {
      const retained = current.filter((chapter) => chapterOptions.includes(chapter));
      const next = retained.length > 0 ? retained : chapterOptions[0] ? [chapterOptions[0]] : [];
      return sameItems(current, next) ? current : next;
    });
  }, [chapterOptions]);

  function toggleChapter(chapter: string): void {
    setChapters((current) => current.includes(chapter) ? current.filter((item) => item !== chapter) : [...current, chapter]);
  }

  function toggleType(type: QuestionType): void {
    setQuestionTypes((current) => current.includes(type) ? current.filter((item) => item !== type) : [...current, type]);
  }

  async function createPaper(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError('');
    if (chapters.length === 0) {
      setError('Choose at least one chapter.');
      return;
    }
    if (questionTypes.length === 0) {
      setError('Choose at least one question type.');
      return;
    }
    setPending(true);
    try {
      const response = await fetch('/api/sample-papers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ classLevel, subject, difficulty, chapters, totalMarks, durationMinutes, questionTypes }),
      });
      const payload = await response.json() as { id?: string; error?: string };
      if (!response.ok || !payload.id) throw new Error(payload.error ?? 'Could not generate the sample paper.');
      router.push(`/question-bank/paper/${payload.id}`);
      router.refresh();
    } catch (createError) {
      const message = createError instanceof Error ? createError.message : 'Could not generate the sample paper.';
      setError(message);
      notify(message, 'error');
    } finally {
      setPending(false);
    }
  }

  async function deletePaper(id: string): Promise<void> {
    if (!window.confirm('Delete this saved practice paper?')) return;
    try {
      const response = await fetch(`/api/sample-papers/${id}`, { method: 'DELETE' });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Could not delete the paper.');
      notify('Saved paper deleted.', 'success');
      router.refresh();
    } catch (deleteError) {
      notify(deleteError instanceof Error ? deleteError.message : 'Could not delete the paper.', 'error');
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-9 lg:gap-8 lg:px-8">
      <Reveal>
        <header className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-6 text-white shadow-2xl shadow-indigo-950/15 sm:p-8 lg:p-10">
          <div aria-hidden="true" className="absolute -right-12 -top-24 h-72 w-72 rounded-full bg-fuchsia-300/25 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white/90"><FileText className="h-3.5 w-3.5" aria-hidden="true" /> Paper studio</p>
              <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl">Build a practice paper</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">Shape a timed revision set from your chapters, then print the exam view and keep its marking scheme separate.</p>
            </div>
            <CappyMascot expression="focus" size={130} className="self-center drop-shadow-xl sm:self-auto" />
          </div>
        </header>
      </Reveal>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(16rem,0.7fr)]">
        <Reveal delay={0.04}>
          <form onSubmit={(event) => void createPaper(event)} className="grid gap-6 rounded-[1.8rem] border border-white/80 bg-white/90 p-5 shadow-xl shadow-indigo-950/5 backdrop-blur-xl sm:p-7">
            <div className="rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-rose-50 px-4 py-3.5 text-sm font-semibold leading-relaxed text-amber-950" role="note">
              <span className="inline-flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" /><span>This is a generated CBSE-pattern practice paper, not an official CBSE paper.</span></span>
            </div>

            <div className="grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="paper-class" className="text-sm font-bold text-indigo-950">Class</label>
                <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">Class {lockedClassLevel} locked</span>
              </div>
              <select id="paper-class" value={String(lockedClassLevel)} disabled className="min-h-11 cursor-not-allowed rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 text-sm font-semibold text-indigo-950 opacity-90">
                <option value={String(lockedClassLevel)}>Class {lockedClassLevel} · CBSE</option>
              </select>
              <p className="text-xs text-slate-500">Papers are scoped to your registered class. <Link href="/profile" className="font-semibold text-indigo-700 underline underline-offset-2 hover:text-violet-700">Change in Profile</Link></p>
            </div>

            <fieldset className="grid gap-2">
              <legend className="text-sm font-bold text-indigo-950">Subject</legend>
              <div className="flex flex-wrap gap-2">
                {subjects.map((item) => <button key={item} type="button" aria-pressed={subject === item} onClick={() => setSubject(item)} className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition ${subject === item ? 'border-indigo-600 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20' : 'border-indigo-100 bg-white text-indigo-800 hover:border-indigo-300 hover:bg-indigo-50'}`}>{item}</button>)}
              </div>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="text-sm font-bold text-indigo-950">Chapters <span className="font-medium text-slate-500">(choose one or more)</span></legend>
              {chapterOptions.length > 0 ? <div className="grid gap-2 sm:grid-cols-2">
                {chapterOptions.map((chapter) => {
                  const checked = chapters.includes(chapter);
                  return <label key={chapter} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-sm font-medium transition ${checked ? 'border-cyan-300 bg-cyan-50 text-cyan-950' : 'border-slate-200 bg-white text-slate-700 hover:border-cyan-200'}`}>
                    <input type="checkbox" checked={checked} onChange={() => toggleChapter(chapter)} className="h-4 w-4 accent-cyan-600" />{checked ? <Check className="h-3.5 w-3.5 text-cyan-700" aria-hidden="true" /> : null}<span>{chapter}</span>
                  </label>;
                })}
              </div> : <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">No question-bank chapters are available for this class and subject yet.</p>}
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-bold text-indigo-950">Difficulty
                <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as typeof difficulty)} className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-semibold outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
                  <option>Mixed</option><option>Easy</option><option>Medium</option><option>Hard</option>
                </select>
              </label>
              <label className="grid gap-2 text-sm font-bold text-indigo-950">Duration
                <select value={durationMinutes} onChange={(event) => setDurationMinutes(Number(event.target.value))} className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-semibold outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
                  {[45, 90, 120, 180].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes</option>)}
                </select>
              </label>
            </div>

            <fieldset className="grid gap-2">
              <legend className="text-sm font-bold text-indigo-950">Total marks</legend>
              <div className="flex flex-wrap items-center gap-2">
                {[20, 40, 80].map((marks) => <button key={marks} type="button" aria-pressed={totalMarks === marks} onClick={() => setTotalMarks(marks)} className={`min-h-10 rounded-full border px-4 text-sm font-bold transition ${totalMarks === marks ? 'border-violet-600 bg-violet-600 text-white shadow-md shadow-violet-500/15' : 'border-violet-100 bg-white text-violet-800 hover:bg-violet-50'}`}>{marks} marks</button>)}
                <label className="ml-auto flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold uppercase tracking-wide text-slate-500">Custom
                  <input type="number" min={20} max={80} step={1} value={totalMarks} onChange={(event) => setTotalMarks(Number(event.target.value))} className="w-16 border-0 bg-transparent text-right text-sm font-bold text-indigo-950 outline-none" aria-label="Custom total marks, 20 to 80" />
                </label>
              </div>
              <p className="text-xs leading-relaxed text-slate-500">Question marks are balanced to total exactly {totalMarks}. Some combinations of question types and marks may be impossible.</p>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="text-sm font-bold text-indigo-950">Question types</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {questionTypeOptions.map((option) => {
                  const checked = questionTypes.includes(option.value);
                  return <label key={option.value} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition ${checked ? 'border-indigo-200 bg-indigo-50/80' : 'border-slate-200 bg-white hover:border-indigo-100'}`}>
                    <span className="flex items-center gap-2.5"><input type="checkbox" checked={checked} onChange={() => toggleType(option.value)} className="h-4 w-4 accent-indigo-600" /><span className="text-sm font-semibold text-indigo-950">{option.label}</span></span>
                    <span className="text-[11px] font-medium text-slate-500">{option.detail}</span>
                  </label>;
                })}
              </div>
            </fieldset>

            {error ? <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-semibold text-rose-800" role="alert">{error}</p> : null}
            <button type="submit" disabled={pending || chapterOptions.length === 0} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 px-5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:shadow-xl disabled:cursor-wait disabled:opacity-65">
              {pending ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="h-4 w-4" aria-hidden="true" />}{pending ? 'Building your paper…' : 'Generate Sample Paper'}<ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </Reveal>

        <Reveal delay={0.1}>
          <aside className="rounded-[1.8rem] border border-white/80 bg-white/85 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">Your library</p><h2 className="mt-1 font-serif text-2xl font-semibold">Saved papers</h2></div>
              <FileText className="h-6 w-6 text-cyan-600" aria-hidden="true" />
            </div>
            {savedPapers.length > 0 ? <div className="mt-4 grid gap-2">
              {savedPapers.map((paper) => <div key={paper.id} className="flex items-center justify-between gap-2 rounded-xl border border-indigo-50 bg-gradient-to-r from-indigo-50/70 to-white px-3 py-2.5">
                <Link href={`/question-bank/paper/${paper.id}`} className="min-w-0 flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                  <span className="block truncate text-sm font-bold text-indigo-950">Class {paper.classLevel} {paper.subject} · {paper.totalMarks} marks</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{paper.difficulty} · {new Date(paper.createdAt).toLocaleDateString()}</span>
                </Link>
                <button type="button" onClick={() => void deletePaper(paper.id)} aria-label={`Delete ${paper.subject} paper`} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-rose-50 hover:text-rose-700"><Trash2 className="h-4 w-4" aria-hidden="true" /></button>
              </div>)}
            </div> : <div className="mt-5 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 p-5 text-center"><Clock3 className="mx-auto h-6 w-6 text-indigo-400" aria-hidden="true" /><p className="mt-2 text-sm font-semibold text-indigo-950">No papers saved yet</p><p className="mt-1 text-xs leading-relaxed text-slate-500">Generated papers will stay here for your next revision session.</p></div>}
            <Link href="/question-bank" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full border border-indigo-100 bg-white px-4 text-sm font-semibold text-indigo-800 transition hover:bg-indigo-50">Back to Question Bank<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
          </aside>
        </Reveal>
      </div>
    </div>
  );
}
