'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, useReducedMotion } from 'framer-motion';
import { Coffee, Pause, Play, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { CappyMascot, type CappyExpression } from '@/components/cappy/CappyMascot';
import { ConfettiBurst } from '@/components/ui/motion/ConfettiBurst';
import { useToast } from '@/components/ui/ToastProvider';
import { getSubjectTheme } from '@/lib/subjectTheme';

const subjects = ['Math', 'Science', 'English', 'Social Science', 'Hindi'] as const;
type Subject = (typeof subjects)[number];
type TimerMode = 'pomodoro' | 'focus' | 'custom';
type TimerPhase = 'idle' | 'running' | 'paused' | 'break' | 'finished';

const SAVED_SESSION_MESSAGE_KEY = 'cappy-saved-session-message';

const modeMinutes: Record<Exclude<TimerMode, 'custom'>, number> = {
  pomodoro: 25,
  focus: 50,
};

function formatTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

const ringCircumference = 2 * Math.PI * 104;

interface CircularCountdownProps {
  remainingSeconds: number;
  totalSeconds: number;
  tone: 'focus' | 'break' | 'idle' | 'celebrate';
  subject: Subject;
}

function CircularCountdown({ remainingSeconds, totalSeconds, tone, subject }: CircularCountdownProps) {
  const reduceMotion = useReducedMotion();
  const subjectTheme = getSubjectTheme(subject);
  const progress = Math.min(1, Math.max(0, remainingSeconds / Math.max(1, totalSeconds)));
  const stroke = tone === 'break' ? '#f59e0b' : tone === 'celebrate' ? '#10b981' : subjectTheme.color;

  return (
    <div className="relative h-64 w-64 sm:h-72 sm:w-72" aria-hidden="true">
      <svg viewBox="0 0 240 240" className="h-full w-full overflow-visible">
        <circle cx="120" cy="120" r="104" fill="none" stroke="#e7e5df" strokeWidth="9" />
        <circle cx="120" cy="120" r="96" fill="none" stroke={stroke} strokeWidth="1" opacity="0.1" />
        <motion.circle
          cx="120"
          cy="120"
          r="104"
          fill="none"
          stroke={stroke}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${ringCircumference} ${ringCircumference}`}
          initial={false}
          animate={{ strokeDashoffset: ringCircumference * (1 - progress) }}
          transition={{ duration: reduceMotion ? 0 : 0.55, ease: 'easeOut' }}
          transform="rotate(-90 120 120)"
        />
      </svg>
    </div>
  );
}

export function StudyTimer() {
  const router = useRouter();
  const notify = useToast();
  const reduceMotion = useReducedMotion();
  const [subject, setSubject] = useState<Subject>('Math');
  const [objective, setObjective] = useState('');
  const [timerMode, setTimerMode] = useState<TimerMode>('pomodoro');
  const [customMinutes, setCustomMinutes] = useState(25);
  const [workMinutes, setWorkMinutes] = useState(25);
  const [totalSeconds, setTotalSeconds] = useState(25 * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState<TimerPhase>('idle');
  const [isBreakTimer, setIsBreakTimer] = useState(false);
  const [breakMinutes, setBreakMinutes] = useState<5 | 10>(5);
  const [pendingDurationMinutes, setPendingDurationMinutes] = useState(25);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [celebration, setCelebration] = useState(0);

  useEffect(() => {
    try {
      const savedMessage = window.sessionStorage.getItem(SAVED_SESSION_MESSAGE_KEY);
      if (savedMessage !== null) {
        window.sessionStorage.removeItem(SAVED_SESSION_MESSAGE_KEY);
        setSaveMessage(savedMessage);
      }
    } catch {
      setSaveMessage(null);
    }
  }, []);

  useEffect(() => {
    if (!isRunning) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setRemainingSeconds((currentSeconds) => Math.max(0, currentSeconds - 1));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning || remainingSeconds > 0) {
      return;
    }

    setIsRunning(false);
    if (isBreakTimer) {
      const nextWorkSeconds = workMinutes * 60;
      setIsBreakTimer(false);
      setTotalSeconds(nextWorkSeconds);
      setRemainingSeconds(nextWorkSeconds);
      setPhase('idle');
      setNotice('Break complete. Ready when you are.');
    } else {
      setPhase('finished');
      setPendingDurationMinutes(workMinutes);
    }
  }, [isBreakTimer, isRunning, remainingSeconds, workMinutes]);

  const isLocked = isRunning || phase === 'paused' || phase === 'finished' || isSaving;
  const elapsedSeconds = Math.max(0, totalSeconds - remainingSeconds);
  const isCelebrating = phase === 'finished' && saveMessage !== null;
  const visualTone: CircularCountdownProps['tone'] = isCelebrating ? 'celebrate' : isBreakTimer ? 'break' : isRunning || phase === 'paused' ? 'focus' : 'idle';
  const cappyExpression: CappyExpression = isCelebrating ? 'celebrate' : isBreakTimer ? 'break' : isRunning || phase === 'paused' ? 'focus' : 'idle';
  const companionMessage = isCelebrating
    ? 'That was a solid stretch of learning.'
    : isBreakTimer
      ? 'Take a breath. You have earned a quiet pause.'
      : isRunning || phase === 'paused'
        ? 'I’m here while you find your focus.'
        : 'Ready when you are. We can start small.';
  const ambientColor = visualTone === 'break'
    ? '#fbf4e8'
    : visualTone === 'focus'
      ? '#f1f6f1'
      : visualTone === 'celebrate'
        ? '#f9f1e9'
        : '#f8f7f3';

  function clearSavedSessionMessage(): void {
    try {
      window.sessionStorage.removeItem(SAVED_SESSION_MESSAGE_KEY);
    } catch {
      return;
    }
  }

  function updateWorkDuration(minutes: number): void {
    const nextSeconds = minutes * 60;
    setWorkMinutes(minutes);
    setTotalSeconds(nextSeconds);
    setRemainingSeconds(nextSeconds);
    setIsBreakTimer(false);
    setPhase('idle');
    setNotice(null);
  }

  function chooseMode(nextMode: TimerMode): void {
    if (isLocked) {
      return;
    }
    setTimerMode(nextMode);
    if (nextMode === 'custom') {
      updateWorkDuration(customMinutes);
    } else {
      updateWorkDuration(modeMinutes[nextMode]);
    }
    setError(null);
    setSaveMessage(null);
    clearSavedSessionMessage();
  }

  function handleCustomMinutesChange(value: number): void {
    if (!Number.isFinite(value)) {
      return;
    }
    const nextMinutes = Math.min(180, Math.max(1, Math.trunc(value)));
    setCustomMinutes(nextMinutes);
    if (timerMode === 'custom' && !isLocked) {
      updateWorkDuration(nextMinutes);
    }
  }

  function startSession(): void {
    if (objective.trim().length === 0) {
      setError('Enter a chapter or objective before starting.');
      return;
    }
    setIsBreakTimer(false);
    setTotalSeconds(workMinutes * 60);
    setRemainingSeconds(workMinutes * 60);
    setPendingDurationMinutes(workMinutes);
    setPhase('running');
    setIsRunning(true);
    setError(null);
    setSaveMessage(null);
    clearSavedSessionMessage();
    setNotice(null);
  }

  function pauseOrResume(): void {
    if (isRunning) {
      setIsRunning(false);
      setPhase('paused');
      return;
    }
    if (phase === 'paused') {
      setPhase(isBreakTimer ? 'break' : 'running');
      setIsRunning(true);
    }
  }

  function resetTimer(): void {
    setIsRunning(false);
    setIsBreakTimer(false);
    setPhase('idle');
    setTotalSeconds(workMinutes * 60);
    setRemainingSeconds(workMinutes * 60);
    setPendingDurationMinutes(workMinutes);
    setError(null);
    setSaveMessage(null);
    clearSavedSessionMessage();
    setNotice(null);
  }

  function startBreak(): void {
    if (isRunning || phase === 'paused' || phase === 'finished' || isSaving) {
      return;
    }
    const breakSeconds = breakMinutes * 60;
    setIsBreakTimer(true);
    setTotalSeconds(breakSeconds);
    setRemainingSeconds(breakSeconds);
    setPhase('break');
    setIsRunning(true);
    setError(null);
    setNotice(null);
  }

  function endAndSaveEarly(): void {
    const elapsedMinutes = Math.max(1, Math.ceil(elapsedSeconds / 60));
    setIsRunning(false);
    setIsBreakTimer(false);
    setPendingDurationMinutes(elapsedMinutes);
    setPhase('finished');
    setError(null);
    setSaveMessage(null);
    clearSavedSessionMessage();
  }

  async function saveSession(objectiveAchieved: boolean): Promise<void> {
    setIsSaving(true);
    setError(null);
    try {
      const response = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          objective: objective.trim(),
          durationMinutes: pendingDurationMinutes,
          objectiveAchieved,
        }),
      });
      if (!response.ok) {
        setError('Could not save the session. Please try again.');
        notify('Could not save the study session.', 'error');
        return;
      }
      const message = 'Session saved. It now appears in your history.';
      try {
        window.sessionStorage.setItem(SAVED_SESSION_MESSAGE_KEY, message);
      } catch {
        setSaveMessage(message);
      }
      setSaveMessage(message);
      notify('Study session saved.', 'success');
      setCelebration((current) => current + 1);
      router.refresh();
    } catch {
      setError('Could not save the session. Please try again.');
      notify('Could not save the study session.', 'error');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="overflow-hidden border-hairline bg-white p-0 shadow-card">
      <ConfettiBurst fire={celebration} />
      <motion.div className="p-5 sm:p-7" animate={{ backgroundColor: ambientColor }} transition={{ duration: reduceMotion ? 0 : 0.85, ease: 'easeInOut' }}>
      <SectionHeading title="Focus timer" subtitle="Set an objective, then give it your attention." />

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Subject
          <span className="sr-only">Choose a subject</span>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Choose a subject">
            {subjects.map((subjectOption) => {
              const theme = getSubjectTheme(subjectOption);
              const SubjectIcon = theme.Icon;
              return (
                <button key={subjectOption} type="button" disabled={isLocked} aria-pressed={subject === subjectOption} onClick={() => setSubject(subjectOption)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${subject === subjectOption ? `border-transparent bg-gradient-to-r ${theme.gradient} text-white shadow-md` : 'border-hairline bg-white text-stone hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-800'}`}>
                  <SubjectIcon className="h-4 w-4" aria-hidden="true" />{subjectOption}
                </button>
              );
            })}
          </div>
        </label>
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Chapter or objective
          <input
            type="text"
            value={objective}
            disabled={isLocked}
            onChange={(event) => setObjective(event.target.value)}
            placeholder="e.g. Solve quadratic equation practice"
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:bg-slate-100"
          />
        </label>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-slate-700">Timer mode</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button type="button" size="sm" variant={timerMode === 'pomodoro' ? 'primary' : 'secondary'} disabled={isLocked} aria-pressed={timerMode === 'pomodoro'} onClick={() => chooseMode('pomodoro')}>Pomodoro 25/5</Button>
          <Button type="button" size="sm" variant={timerMode === 'focus' ? 'primary' : 'secondary'} disabled={isLocked} aria-pressed={timerMode === 'focus'} onClick={() => chooseMode('focus')}>Focus 50/10</Button>
          <Button type="button" size="sm" variant={timerMode === 'custom' ? 'primary' : 'secondary'} disabled={isLocked} aria-pressed={timerMode === 'custom'} onClick={() => chooseMode('custom')}>Custom</Button>
        </div>
        {timerMode === 'custom' ? (
          <label className="mt-3 inline-flex items-center gap-2 text-sm text-slate-700">
            Custom minutes
            <input
              type="number"
              min={1}
              max={180}
              step={1}
              value={customMinutes}
              disabled={isLocked}
              onChange={(event) => handleCustomMinutesChange(event.currentTarget.valueAsNumber)}
              className="min-h-10 w-24 rounded-lg border border-slate-300 bg-white px-3 py-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:bg-slate-100"
            />
          </label>
        ) : null}
      </div>

      <div className="mt-6 grid items-center gap-5 rounded-3xl border border-white/80 bg-white/65 p-4 sm:p-6 lg:grid-cols-[minmax(270px,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
        <div className="flex min-w-0 flex-col items-center">
          <div className="relative">
            <CircularCountdown remainingSeconds={remainingSeconds} totalSeconds={totalSeconds} tone={visualTone} subject={subject} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone">
                {isBreakTimer ? 'Break timer' : phase === 'paused' ? 'Paused' : phase === 'finished' ? 'Session complete' : 'Focus time'}
              </p>
              <p className="mt-2 font-mono text-5xl font-bold tabular-nums tracking-tight text-ink sm:text-6xl" aria-live="polite">
                {formatTime(remainingSeconds)}
              </p>
              {isRunning ? <span className="mt-1 text-xs font-medium text-stone">One minute at a time</span> : null}
            </div>
          </div>
          <div className="-mt-1 flex max-w-sm items-center gap-2 rounded-2xl border border-hairline/80 bg-white/75 px-3 py-2">
            <CappyMascot expression={cappyExpression} size={76} />
            <p className="text-sm leading-relaxed text-stone">{companionMessage}</p>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-hairline/80 bg-white/85 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium text-ink">{isBreakTimer ? 'A little reset' : 'Your focus session'}</p>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${isBreakTimer ? 'bg-amber-100 text-amber-900' : phase === 'running' ? 'bg-emerald-100 text-emerald-900' : 'bg-paper-muted text-stone'}`}>
              {isBreakTimer ? 'Break' : phase === 'running' ? 'In progress' : phase === 'paused' ? 'Paused' : 'Ready'}
            </span>
          </div>
          <ProgressBar value={elapsedSeconds} target={totalSeconds} className="mt-4" />
          <div className="mt-5 flex flex-wrap justify-center gap-2 lg:justify-start">
            {isRunning ? (
              <Button type="button" onClick={pauseOrResume} className="gap-2"><Pause className="h-4 w-4" aria-hidden="true" /> Pause</Button>
            ) : phase === 'paused' ? (
              <Button type="button" onClick={pauseOrResume} className="gap-2"><Play className="h-4 w-4" aria-hidden="true" /> Resume</Button>
            ) : (
              <Button type="button" disabled={phase === 'finished' || isSaving} onClick={startSession} className="gap-2"><Play className="h-4 w-4" aria-hidden="true" /> Start</Button>
            )}
            <Button type="button" variant="secondary" disabled={isSaving} onClick={resetTimer} className="gap-2"><RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset</Button>
            {(phase === 'running' || phase === 'paused') && !isBreakTimer ? (
              <Button type="button" variant="secondary" disabled={isSaving} onClick={endAndSaveEarly}>End &amp; Save Early</Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-medium text-slate-800">Take a break</p>
          <p className="mt-1 text-sm text-slate-500">A short reset, with no session saved.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" size="sm" variant={breakMinutes === 5 ? 'primary' : 'secondary'} disabled={isLocked} aria-pressed={breakMinutes === 5} onClick={() => setBreakMinutes(5)}>5 minutes</Button>
          <Button type="button" size="sm" variant={breakMinutes === 10 ? 'primary' : 'secondary'} disabled={isLocked} aria-pressed={breakMinutes === 10} onClick={() => setBreakMinutes(10)}>10 minutes</Button>
          <Button type="button" size="sm" variant="ghost" disabled={isLocked} onClick={startBreak} className="gap-1"><Coffee className="h-4 w-4" aria-hidden="true" /> Start break</Button>
        </div>
      </div>

      {phase === 'finished' ? (
        <div className="mt-5 rounded-xl border border-indigo-200 bg-white p-5" aria-live="polite">
          <h3 className="font-semibold text-slate-900">Did you achieve your objective?</h3>
          <p className="mt-1 text-sm text-slate-600">{subject} · {objective || 'Focus session'} · {pendingDurationMinutes} min</p>
          {saveMessage !== null ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-xl bg-emerald-50 p-4 text-center sm:flex-row sm:text-left">
              <CappyMascot expression="celebrate" size={100} />
              <p className="font-medium text-emerald-800">Nice work showing up for your learning. Your session is saved!</p>
            </div>
          ) : null}
          {saveMessage === null ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button type="button" variant="primary" disabled={isSaving} onClick={() => void saveSession(true)}>Yes</Button>
              <Button type="button" variant="secondary" disabled={isSaving} onClick={() => void saveSession(false)}>No</Button>
            </div>
          ) : null}
        </div>
      ) : null}
      {saveMessage !== null ? <p className="mt-3 text-sm font-medium text-emerald-700" role="status">{saveMessage}</p> : null}
      {error !== null ? <p className="mt-3 text-sm font-medium text-rose-700" role="alert">{error}</p> : null}
      {notice !== null ? <p className="mt-3 text-sm text-slate-600" role="status">{notice}</p> : null}
      </motion.div>
    </Card>
  );
}
