'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Activity, Award, BookOpenCheck, CalendarDays, Clock3, Eye, EyeOff, Flame, LockKeyhole, Sparkles, Target, Trophy } from 'lucide-react';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Reveal } from '@/components/ui/motion/Reveal';
import { useToast } from '@/components/ui/ToastProvider';

interface Metrics {
  activeDaysLast7: number;
  weeklyFocusMinutes: number;
  completedGoals: number;
  practiceAttempts: number;
  consistencyScore: number;
}

interface PreviousWeekMetrics {
  activeDaysLast7: number;
  weeklyFocusMinutes: number;
}

interface BoardEntry {
  alias: string;
  isCurrentUser: boolean;
  activeDaysLast7: number | null;
  weeklyFocusMinutes: number | null;
  completedGoals: number | null;
  practiceAttempts: number | null;
  consistencyScore: number;
}

interface Overview {
  me: {
    optedIn: boolean;
    alias: string;
    metrics: Metrics;
    previousWeekMetrics: PreviousWeekMetrics;
    personalTrendHint: string;
    rank: number | null;
    percentile: number | null;
  };
  cohortAverage: {
    activeDaysLast7: number | null;
    weeklyFocusMinutes: number | null;
    completedGoals: number | null;
    practiceAttempts: number | null;
    consistencyScore: number | null;
  };
  entries: BoardEntry[];
}

interface Preferences {
  alias: string;
  optIn: boolean;
  showStreak: boolean;
  showFocusHours: boolean;
  showGoals: boolean;
  showPractice: boolean;
}

const emptyPreferences: Preferences = {
  alias: '',
  optIn: false,
  showStreak: true,
  showFocusHours: true,
  showGoals: true,
  showPractice: true,
};

function formatFocus(minutes: number | null): string {
  if (minutes === null) return 'Hidden';
  const hours = minutes / 60;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)} hr`;
}

function metricText(value: number | null, unit = ''): string {
  return value === null ? 'Hidden' : `${value}${unit}`;
}

function toggleClasses(active: boolean): string {
  return `relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition ${active ? 'bg-indigo-600' : 'bg-slate-300'}`;
}

function MetricToggle({ label, detail, checked, disabled, onChange }: { label: string; detail: string; checked: boolean; disabled: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-indigo-50 bg-white/80 px-3 py-2.5">
      <span><span className="block text-sm font-semibold text-indigo-950">{label}</span><span className="block text-xs text-slate-500">{detail}</span></span>
      <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => onChange(!checked)} className={`${toggleClasses(checked)} disabled:opacity-50`}><span className={`h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-6' : 'translate-x-1'}`} /></button>
    </div>
  );
}

function ComparisonMetric({ label, icon: Icon, value, average, scale, format }: { label: string; icon: typeof Activity; value: number; average: number | null; scale: number; format: (number: number | null) => string }) {
  const target = Math.max(1, scale, value, average ?? 0);
  return (
    <div className="rounded-2xl border border-indigo-100 bg-white/85 p-4">
      <div className="flex items-start justify-between gap-3"><div className="flex items-center gap-2 text-sm font-semibold text-indigo-950"><span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-50 to-cyan-50 text-indigo-700"><Icon className="h-4 w-4" aria-hidden="true" /></span>{label}</div><span className="text-sm font-bold text-indigo-900">{format(value)}</span></div>
      <ProgressBar value={value} target={target} className="mt-3" />
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500"><span>Your week</span><span>Cohort average: {format(average)}</span></div>
      <div aria-hidden="true" className="mt-2 h-1.5 overflow-hidden rounded-full bg-cyan-100"><div className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-emerald-400" style={{ width: `${Math.min(100, Math.max(0, (average ?? 0) / target * 100))}%` }} /></div>
    </div>
  );
}

export function LeaderboardClient() {
  const notify = useToast();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [preferences, setPreferences] = useState<Preferences>(emptyPreferences);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (): Promise<void> => {
    try {
      const [boardResponse, profileResponse] = await Promise.all([
        fetch('/api/leaderboard', { cache: 'no-store' }),
        fetch('/api/leaderboard/profile', { cache: 'no-store' }),
      ]);
      const boardPayload = await boardResponse.json() as Overview & { error?: string };
      const profilePayload = await profileResponse.json() as { profile?: Preferences; error?: string };
      if (!boardResponse.ok || !profileResponse.ok || !boardPayload.me || !profilePayload.profile) {
        throw new Error(boardPayload.error ?? profilePayload.error ?? 'Could not load the comparison board.');
      }
      setOverview(boardPayload);
      setPreferences(profilePayload.profile);
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load the comparison board.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function savePreferences(next: Preferences): Promise<void> {
    const previous = preferences;
    setPreferences(next);
    setSaving(true);
    setError('');
    try {
      const response = await fetch('/api/leaderboard/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      const payload = await response.json() as { profile?: Preferences; error?: string };
      if (!response.ok || !payload.profile) throw new Error(payload.error ?? 'Could not save preferences.');
      setPreferences(payload.profile);
      const boardResponse = await fetch('/api/leaderboard', { cache: 'no-store' });
      const boardPayload = await boardResponse.json() as Overview & { error?: string };
      if (boardResponse.ok && boardPayload.me) setOverview(boardPayload);
      notify(payload.profile.optIn ? 'Your anonymous board settings are saved.' : 'You are hidden from the anonymous board.', 'success');
    } catch (saveError) {
      setPreferences(previous);
      const message = saveError instanceof Error ? saveError.message : 'Could not save preferences.';
      setError(message);
      notify(message, 'error');
    } finally {
      setSaving(false);
    }
  }

  function handleSave(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void savePreferences(preferences);
  }

  function updatePreference(key: keyof Preferences, value: boolean): void {
    void savePreferences({ ...preferences, [key]: value });
  }

  const metricRows = useMemo(() => {
    if (!overview) return [];
    return [
      { label: 'Active days', icon: CalendarDays, value: overview.me.metrics.activeDaysLast7, average: overview.cohortAverage.activeDaysLast7, scale: 7, format: (number: number | null) => metricText(number, ' days') },
      { label: 'Focus time', icon: Clock3, value: overview.me.metrics.weeklyFocusMinutes, average: overview.cohortAverage.weeklyFocusMinutes, scale: 600, format: formatFocus },
      { label: 'Goals completed', icon: Target, value: overview.me.metrics.completedGoals, average: overview.cohortAverage.completedGoals, scale: 4, format: (number: number | null) => metricText(number) },
      { label: 'Practice attempts', icon: BookOpenCheck, value: overview.me.metrics.practiceAttempts, average: overview.cohortAverage.practiceAttempts, scale: 40, format: (number: number | null) => metricText(number) },
    ];
  }, [overview]);

  return (
    <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 sm:py-9 lg:gap-8 lg:px-8">
      <Reveal>
        <header className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-6 text-white shadow-2xl shadow-indigo-950/15 sm:p-8 lg:p-10">
          <div aria-hidden="true" className="absolute -right-10 -top-24 h-72 w-72 rounded-full bg-fuchsia-300/25 blur-3xl" />
          <p className="relative inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em]"><Trophy className="h-3.5 w-3.5" aria-hidden="true" /> Gentle comparison</p>
          <h1 className="relative mt-4 font-serif text-4xl font-medium tracking-tight text-white sm:text-5xl">Consistency grows quietly.</h1>
          <p className="relative mt-3 max-w-3xl text-sm leading-relaxed text-white/85 sm:text-base">Comparison is optional and anonymous. Ranked by study consistency, focus time, goals, and practice - never marks alone.</p>
          <div className="relative mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90"><LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />You control whether you appear and which metrics others can see.</div>
        </header>
      </Reveal>

      {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">{error}</p> : null}
      {loading || !overview ? <div className="rounded-2xl border border-white/80 bg-white/85 p-8 text-center text-sm font-medium text-slate-600">Loading your study comparison...</div> : <>
        <section className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(18rem,0.85fr)]">
          <Reveal delay={0.04}>
            <section className="rounded-[1.7rem] border border-white/80 bg-white/88 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">Your actual activity</p><h2 className="mt-1 font-serif text-2xl font-semibold text-indigo-950">Personal stats</h2><p className="mt-1 text-sm text-slate-500">A small nudge from your own weekly rhythm.</p></div>
                <div className="flex h-16 w-16 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/20"><span className="text-xl font-bold tabular-nums">{overview.me.metrics.consistencyScore}</span><span className="text-[9px] font-bold uppercase tracking-wide text-white/80">score</span></div>
              </div>
              {overview.me.optedIn && overview.me.rank !== null ? <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-900"><Award className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />Rank {overview.me.rank} of {overview.entries.length} - {overview.me.percentile}th percentile</p> : <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700"><EyeOff className="h-3.5 w-3.5" aria-hidden="true" />Your metrics stay private while opted out.</p>}
              <div className="mt-5 grid gap-3 sm:grid-cols-2">{metricRows.map((row) => <ComparisonMetric key={row.label} {...row} />)}</div>
            </section>
          </Reveal>

          <Reveal delay={0.08}>
            <form onSubmit={handleSave} className="grid gap-4 rounded-[1.7rem] border border-white/80 bg-gradient-to-br from-white/95 via-indigo-50/80 to-cyan-50/80 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-6">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">Your choice</p><h2 className="mt-1 font-serif text-2xl font-semibold text-indigo-950">Anonymous board settings</h2></div>
              <div className="flex items-center justify-between gap-4 rounded-2xl border border-indigo-100 bg-white p-4">
                <span><span className="block text-sm font-bold text-indigo-950">Appear on anonymous leaderboard</span><span className="mt-1 block text-xs leading-relaxed text-slate-500">Off by default. You can leave or change visibility any time.</span></span>
                <button type="button" role="switch" aria-checked={preferences.optIn} aria-label="Appear on anonymous leaderboard" disabled={saving} onClick={() => updatePreference('optIn', !preferences.optIn)} className={`${toggleClasses(preferences.optIn)} ${saving ? 'opacity-50' : ''}`}><span className={`h-5 w-5 rounded-full bg-white shadow transition ${preferences.optIn ? 'translate-x-6' : 'translate-x-1'}`} /></button>
              </div>
              <label className="grid gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">Anonymous alias
                <input value={preferences.alias} onChange={(event) => setPreferences((current) => ({ ...current, alias: event.target.value }))} minLength={2} maxLength={24} required disabled={saving} placeholder="Calm Capy 42" className="min-h-11 rounded-xl border border-indigo-100 bg-white px-3 text-sm font-semibold normal-case tracking-normal text-indigo-950 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60" />
              </label>
              <div className="grid gap-2">
                <MetricToggle label="Show active days" detail="Your study days in the last 7 days" checked={preferences.showStreak} disabled={saving} onChange={(value) => updatePreference('showStreak', value)} />
                <MetricToggle label="Show focus hours" detail="Weekly focus time from saved sessions" checked={preferences.showFocusHours} disabled={saving} onChange={(value) => updatePreference('showFocusHours', value)} />
                <MetricToggle label="Show completed goals" detail="Goals where progress reached the target" checked={preferences.showGoals} disabled={saving} onChange={(value) => updatePreference('showGoals', value)} />
                <MetricToggle label="Show practice count" detail="Saved question attempts, not marks" checked={preferences.showPractice} disabled={saving} onChange={(value) => updatePreference('showPractice', value)} />
              </div>
              <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 px-4 text-sm font-bold text-white shadow-md shadow-indigo-500/20 disabled:opacity-60"><Sparkles className="h-4 w-4" aria-hidden="true" />{saving ? 'Saving...' : 'Save alias and settings'}</button>
            </form>
          </Reveal>
        </section>

        <section className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(18rem,0.8fr)]">
          <Reveal delay={0.04}>
            <section className="rounded-[1.7rem] border border-white/80 bg-white/88 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-6">
              <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">Opt-in peers only</p><h2 className="mt-1 font-serif text-2xl font-semibold text-indigo-950">Anonymous consistency board</h2></div><span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800">{overview.entries.length} learners</span></div>
              {overview.entries.length > 0 ? <ol className="mt-4 grid gap-3">{overview.entries.map((entry, index) => <li key={`${entry.alias}-${index}`} className={`rounded-2xl border p-4 transition ${entry.isCurrentUser ? 'border-violet-300 bg-gradient-to-r from-violet-50 to-cyan-50 shadow-md shadow-violet-950/5' : 'border-indigo-100 bg-white/85'}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-bold ${index === 0 ? 'bg-gradient-to-br from-amber-300 to-orange-400 text-amber-950' : 'bg-indigo-50 text-indigo-800'}`}>{index === 0 ? <Trophy className="h-4 w-4" aria-label="Top consistency score" /> : index + 1}</span><div className="min-w-0"><p className="truncate font-bold text-indigo-950">{entry.alias}{entry.isCurrentUser ? <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-violet-800">You</span> : null}</p><p className="mt-0.5 text-xs text-slate-500">Consistency score {entry.consistencyScore}/100</p></div></div>
                  <div className="min-w-24 text-right"><span className="text-2xl font-bold tabular-nums text-indigo-800">{entry.consistencyScore}</span><span className="ml-1 text-xs font-semibold text-slate-500">pts</span></div>
                </div>
                <ProgressBar value={entry.consistencyScore} target={100} className="mt-3" />
                <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  <div className="rounded-xl bg-indigo-50/70 px-2.5 py-2"><span className="block text-slate-500">Active days</span><span className="mt-0.5 block font-bold text-indigo-900">{metricText(entry.activeDaysLast7, ' / 7')}</span></div>
                  <div className="rounded-xl bg-cyan-50/70 px-2.5 py-2"><span className="block text-slate-500">Focus</span><span className="mt-0.5 block font-bold text-cyan-900">{formatFocus(entry.weeklyFocusMinutes)}</span></div>
                  <div className="rounded-xl bg-emerald-50/70 px-2.5 py-2"><span className="block text-slate-500">Goals</span><span className="mt-0.5 block font-bold text-emerald-900">{metricText(entry.completedGoals)}</span></div>
                  <div className="rounded-xl bg-amber-50/70 px-2.5 py-2"><span className="block text-slate-500">Practice</span><span className="mt-0.5 block font-bold text-amber-900">{metricText(entry.practiceAttempts)}</span></div>
                </div>
              </li>)}</ol> : <div className="mt-5 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/50 p-6 text-center"><Eye className="mx-auto h-7 w-7 text-indigo-500" aria-hidden="true" /><p className="mt-2 font-semibold text-indigo-950">No one has opted in yet.</p><p className="mt-1 text-sm text-slate-600">Your progress remains private until you choose to join.</p></div>}
              {!preferences.optIn ? <p className="mt-4 rounded-xl bg-slate-50 px-3 py-2.5 text-xs leading-relaxed text-slate-600">You can see the opt-in cohort while keeping your own alias and stats private. Turn on the switch whenever you want to join.</p> : null}
            </section>
          </Reveal>

          <Reveal delay={0.08}>
            <section className="grid content-start gap-4 rounded-[1.7rem] border border-white/80 bg-gradient-to-br from-emerald-50/85 via-white to-cyan-50/80 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-6">
              <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">A kinder benchmark</p><h2 className="mt-1 font-serif text-2xl font-semibold text-indigo-950">Compare with yourself</h2></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white bg-white/90 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Last 7 days</p><p className="mt-2 font-serif text-2xl font-semibold text-indigo-950">{formatFocus(overview.me.metrics.weeklyFocusMinutes)}</p><p className="mt-1 text-xs text-slate-600">{overview.me.metrics.activeDaysLast7} active days</p></div>
                <div className="rounded-2xl border border-white bg-white/90 p-4"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Previous 7 days</p><p className="mt-2 font-serif text-2xl font-semibold text-cyan-900">{formatFocus(overview.me.previousWeekMetrics.weeklyFocusMinutes)}</p><p className="mt-1 text-xs text-slate-600">{overview.me.previousWeekMetrics.activeDaysLast7} active days</p></div>
              </div>
              <p className="rounded-2xl border border-emerald-100 bg-white/85 p-4 text-sm leading-relaxed text-slate-700">{overview.me.personalTrendHint}</p>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800"><Flame className="h-4 w-4" aria-hidden="true" />Steady effort matters more than a perfect streak.</div>
            </section>
          </Reveal>
        </section>
      </>}
    </div>
  );
}
