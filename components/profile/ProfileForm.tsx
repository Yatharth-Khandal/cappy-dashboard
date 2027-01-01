'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Clock3, GraduationCap, Sparkles, Target } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Reveal } from '@/components/ui/motion/Reveal';
import { useToast } from '@/components/ui/ToastProvider';

interface ProfileStudent {
  id: string;
  name: string;
  email: string | null;
  className: string;
  board: string;
  subjects: string[];
  strongestSubjects: string[];
  weakestSubjects: string[];
  dailyStudyHours: number | null;
  academicTarget: string | null;
  ambition: string | null;
  createdAt: Date;
}

const subjectOptions = ['Math', 'Science', 'English', 'Social Science', 'Hindi', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Computer Science', 'Sanskrit', 'Physical Education'];

function SubjectSelector({ title, description, options, selected, onToggle }: { title: string; description: string; options: string[]; selected: string[]; onToggle: (subject: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-bold text-indigo-950">{title}</legend>
      <p className="mt-1 text-xs text-slate-500">{description}</p>
      {options.length > 0 ? <div className="mt-3 flex flex-wrap gap-2">
        {options.map((subject) => {
          const active = selected.includes(subject);
          return <button key={subject} type="button" aria-pressed={active} onClick={() => onToggle(subject)} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${active ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm shadow-indigo-500/20' : 'border-indigo-100 bg-white text-indigo-900 hover:border-indigo-300 hover:bg-indigo-50'}`}>{active ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : null}{subject}</button>;
        })}
      </div> : <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-sm text-slate-500">Choose subjects above first.</p>}
    </fieldset>
  );
}

export function ProfileForm({ student }: { student: ProfileStudent }) {
  const router = useRouter();
  const notify = useToast();
  const [name, setName] = useState(student.name);
  const [className, setClassName] = useState(student.className);
  const [board, setBoard] = useState(student.board || 'CBSE');
  const [subjects, setSubjects] = useState(student.subjects);
  const [strongestSubjects, setStrongestSubjects] = useState(student.strongestSubjects);
  const [weakestSubjects, setWeakestSubjects] = useState(student.weakestSubjects);
  const [dailyStudyHours, setDailyStudyHours] = useState(student.dailyStudyHours ?? 4);
  const [academicTarget, setAcademicTarget] = useState(student.academicTarget ?? '');
  const [ambition, setAmbition] = useState(student.ambition ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function toggleSubject(subject: string): void {
    const next = subjects.includes(subject) ? subjects.filter((item) => item !== subject) : [...subjects, subject];
    setSubjects(next);
    setStrongestSubjects((selected) => selected.filter((item) => next.includes(item)));
    setWeakestSubjects((selected) => selected.filter((item) => next.includes(item)));
  }

  function toggleStrongest(subject: string): void {
    setStrongestSubjects((current) => current.includes(subject) ? current.filter((item) => item !== subject) : [...current, subject]);
  }

  function toggleWeakest(subject: string): void {
    setWeakestSubjects((current) => current.includes(subject) ? current.filter((item) => item !== subject) : [...current, subject]);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          className,
          board,
          subjects,
          strongestSubjects,
          weakestSubjects,
          dailyStudyHours,
          academicTarget: academicTarget.trim() || null,
          ambition: ambition.trim() || null,
        }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? 'Could not save your profile.');
      notify('Profile saved. Your study plan is up to date.', 'success');
      router.refresh();
    } catch (saveError) {
      const message = saveError instanceof Error ? saveError.message : 'Could not save your profile.';
      setError(message);
      notify(message, 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:px-6 sm:py-9 lg:gap-8 lg:px-8">
      <Reveal>
        <header className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-6 text-white shadow-2xl shadow-indigo-950/15 sm:p-8 lg:p-10">
          <div aria-hidden="true" className="absolute -right-12 -top-24 h-72 w-72 rounded-full bg-fuchsia-300/25 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white/90"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Your learning profile</p>
              <h1 className="mt-4 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl">Make your study plan yours.</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">A little context helps the dashboard and REGAIN make room for the goals that matter to you.</p>
            </div>
            <CappyMascot expression="proud" size={126} className="self-center drop-shadow-xl sm:self-auto" />
          </div>
        </header>
      </Reveal>

      <Reveal delay={0.05}>
        <form onSubmit={(event) => void saveProfile(event)} className="grid gap-6 rounded-[1.8rem] border border-white/80 bg-white/90 p-5 shadow-xl shadow-indigo-950/5 backdrop-blur-xl sm:p-7">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-bold text-indigo-950">Preferred display name
              <input value={name} onChange={(event) => setName(event.target.value)} required minLength={1} maxLength={100} autoComplete="name" className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-indigo-950">Email
              <input value={student.email ?? ''} disabled className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-500" />
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-indigo-950"><span className="inline-flex items-center gap-1.5"><GraduationCap className="h-4 w-4 text-indigo-600" aria-hidden="true" />Class</span>
              <select value={className} onChange={(event) => setClassName(event.target.value)} className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-semibold outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">{['9', '10', '11', '12'].map((level) => <option key={level} value={level}>Class {level}</option>)}</select>
              <span className="text-xs font-normal text-slate-500">Changing your class immediately updates the grade lock across Navbar, AI Teacher, Question Bank, and Sample Paper Generator.</span>
            </label>
            <label className="grid gap-1.5 text-sm font-bold text-indigo-950">Board
              <select value={board} onChange={(event) => setBoard(event.target.value)} className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-semibold outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"><option value="CBSE">CBSE</option></select>
            </label>
          </div>

          <div className="grid gap-5 border-t border-indigo-50 pt-5">
            <SubjectSelector title="Subjects" description="Choose the subjects you are studying this year." options={subjectOptions} selected={subjects} onToggle={toggleSubject} />
            <div className="grid gap-5 md:grid-cols-2">
              <SubjectSelector title="Strongest subjects" description="Where are you feeling confident?" options={subjects} selected={strongestSubjects} onToggle={toggleStrongest} />
              <SubjectSelector title="Subjects to work on" description="Where would you like more support?" options={subjects} selected={weakestSubjects} onToggle={toggleWeakest} />
            </div>
          </div>

          <div className="grid gap-4 border-t border-indigo-50 pt-5 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-bold text-indigo-950"><span className="inline-flex items-center gap-1.5"><Clock3 className="h-4 w-4 text-cyan-700" aria-hidden="true" />Daily study availability</span>
              <span className="flex min-h-11 items-center gap-3 rounded-xl border border-indigo-100 bg-white px-3"><input type="number" min={1} max={12} step={0.5} value={dailyStudyHours} onChange={(event) => setDailyStudyHours(Number(event.target.value))} className="w-full bg-transparent text-sm font-semibold outline-none" /><span className="shrink-0 text-xs font-medium text-slate-500">hours / day</span></span>
            </label>
            <label className="grid gap-2 text-sm font-bold text-indigo-950"><span className="inline-flex items-center gap-1.5"><Target className="h-4 w-4 text-violet-700" aria-hidden="true" />Academic target</span>
              <input value={academicTarget} onChange={(event) => setAcademicTarget(event.target.value)} maxLength={200} placeholder="Above 90% in Class 10" className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
            </label>
            <label className="grid gap-2 text-sm font-bold text-indigo-950 sm:col-span-2">Long-term ambition
              <input value={ambition} onChange={(event) => setAmbition(event.target.value)} maxLength={200} placeholder="Prepare for NDA" className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-medium outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100" />
            </label>
          </div>

          {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-800">{error}</p> : null}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-indigo-50 pt-5">
            <Link href="/" className="min-h-10 rounded-full px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-indigo-800">Skip for now</Link>
            <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 px-5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60">{saving ? 'Saving…' : 'Save profile'}<ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
          </div>
        </form>
      </Reveal>
    </div>
  );
}
