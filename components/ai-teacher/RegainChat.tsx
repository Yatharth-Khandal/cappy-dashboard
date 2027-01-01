'use client';

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, BookOpen, Check, CircleHelp, Clock3, FileText, Layers, Lightbulb, Lock, RotateCcw, Sparkles, WandSparkles } from 'lucide-react';
import { AcademicArtifactCard } from '@/components/ai-teacher/AcademicArtifactCard';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressRing } from '@/components/ui/ProgressRing';
import type { AcademicArtifactPayload, CompactArtifactMeta } from '@/lib/academic-engine/types';
import {
  MASTERY_STATUS_LABELS,
  type ActiveChapterMemory,
  type MasteryStatus,
  type ReviewScheduleItem,
} from '@/lib/learning-memory-types';
import type {
  RegainAction,
  RegainChatMessage,
  RegainCheckQuestion,
  RegainLearningSessionSummary,
  RegainMode,
  RegainMessageMeta,
  RegainSnapshotSummary,
} from '@/lib/regain-types';

const MASTERY_PILL_STYLES: Record<MasteryStatus, string> = {
  NOT_STARTED: 'border-slate-200 bg-slate-50 text-slate-700',
  LEARNING: 'border-amber-200 bg-amber-50 text-amber-900',
  DEVELOPING: 'border-cyan-200 bg-cyan-50 text-cyan-900',
  PROFICIENT: 'border-emerald-200 bg-emerald-50 text-emerald-900',
  NEEDS_REVISION: 'border-rose-200 bg-rose-50 text-rose-900',
};

interface RegainChatProps {
  initialMessages: RegainChatMessage[];
  initialSession: RegainLearningSessionSummary | null;
  initialChapterMemory?: ActiveChapterMemory;
  initialDueReviews?: ReviewScheduleItem[];
  snapshotSummary: RegainSnapshotSummary;
  classLevel: number;
  board: string;
}

interface TurnResponse {
  reply: string;
  mode: RegainMode;
  mastery: number;
  currentStep: number;
  masteryDelta: number;
  evaluation: 'correct' | 'partial' | 'incorrect' | 'question';
  checkQuestion: RegainCheckQuestion | string | null;
  sourceType: RegainMessageMeta['sourceType'];
  sourceRef: string | null;
  sourceMode: 'live-ai' | 'mentor-engine';
  artifactId?: string;
  artifactSummary?: CompactArtifactMeta;
  artifact?: AcademicArtifactPayload;
  gradeLockedRefusal?: boolean;
  chapterMemory?: ActiveChapterMemory;
  dueReviews?: ReviewScheduleItem[];
  snapshotSummary: RegainSnapshotSummary;
  error?: string;
}

const modes: Array<{ id: RegainMode; label: string; note: string }> = [
  { id: 'socratic', label: 'Socratic', note: 'Guided questions' },
  { id: 'step_by_step', label: 'Step-by-step', note: 'Small lesson chunks' },
  { id: 'hint_ladder', label: 'Hint ladder', note: 'Hints before solutions' },
  { id: 'quick_quiz', label: 'Quick quiz', note: 'Three recall checks' },
  { id: 'teach_back', label: 'Teach-back', note: 'Explain in your words' },
];

const subjects = ['Math', 'Science', 'English', 'Social Science', 'Hindi'];

const starterPrompts: Array<{ label: string; message: string; mode: RegainMode; subject: string; chapter: string; icon: typeof BookOpen }> = [
  { label: 'Quadratic Equations · step by step', message: 'Teach me Quadratic Equations step by step.', mode: 'step_by_step', subject: 'Math', chapter: 'Quadratic Equations', icon: BookOpen },
  { label: 'Chemical Reactions · quick quiz', message: 'Quiz me on Chemical Reactions.', mode: 'quick_quiz', subject: 'Science', chapter: 'Chemical Reactions', icon: CircleHelp },
  { label: 'A numerical · Socratic tutor', message: 'Socratic tutor: help me solve a numerical.', mode: 'socratic', subject: 'Math', chapter: 'Linear Equations', icon: Sparkles },
  { label: 'Nationalism · teach-back', message: 'I’ll explain Nationalism in India—check my answer.', mode: 'teach_back', subject: 'Social Science', chapter: 'Nationalism in India', icon: WandSparkles },
];

function getQuestion(meta: RegainMessageMeta | null | undefined): RegainCheckQuestion | null {
  if (!meta?.checkQuestion) return null;
  if (typeof meta.checkQuestion === 'string') return { question: meta.checkQuestion };
  return meta.checkQuestion;
}

function formatTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(date);
}

export function RegainChat({
  initialMessages,
  initialSession,
  initialChapterMemory,
  initialDueReviews = [],
  snapshotSummary: initialSnapshot,
  classLevel,
  board,
}: RegainChatProps) {
  const [messages, setMessages] = useState(initialMessages);
  const [liveArtifactMessageIds, setLiveArtifactMessageIds] = useState<Record<string, boolean>>({});
  const [chapterMemory, setChapterMemory] = useState<ActiveChapterMemory>(
    initialChapterMemory ?? {
      status: 'NOT_STARTED',
      masteryScore: 0,
      attemptsCount: 0,
      correctCount: 0,
      dueReviewCount: initialDueReviews.length,
      misconceptions: [],
    },
  );
  const [dueReviews, setDueReviews] = useState<ReviewScheduleItem[]>(initialDueReviews);
  const [mounted, setMounted] = useState(false);
  const [mode, setMode] = useState<RegainMode>(initialSession?.mode ?? 'step_by_step');
  const [subject, setSubject] = useState(initialSession?.subject ?? 'Math');
  const [chapter, setChapter] = useState(initialSession?.chapter ?? 'Quadratic Equations');
  const [mastery, setMastery] = useState(initialSession?.mastery ?? 35);
  const [currentStep, setCurrentStep] = useState(initialSession?.currentStep ?? 0);
  const [snapshot, setSnapshot] = useState(initialSnapshot);
  const [sourceMode, setSourceMode] = useState<'live-ai' | 'mentor-engine'>('mentor-engine');
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const reduceMotion = useReducedMotion();

  const academicPrompts = useMemo(
    () => [
      {
        label: `Class ${classLevel} Math Std 80m paper`,
        message: `Generate a difficult Class ${classLevel} Mathematics Standard 80-mark paper`,
        icon: FileText,
      },
      {
        label: 'Ch 3 Exemplar & PYQ bank',
        message: 'Make a question bank from Chapter 3 including NCERT Exemplar and PYQs',
        icon: BookOpen,
      },
      {
        label: 'Combine 5 chapters',
        message: 'Combine all questions from these 5 chapters',
        icon: Layers,
      },
      {
        label: '100 Qs: 30 MCQ / 20 AR / 50 desc',
        message: 'Generate 100 questions: 30 MCQs, 20 Assertion-Reason and 50 descriptive',
        icon: Sparkles,
      },
      {
        label: 'Hard PYQs · last 5 years',
        message: 'Create a question bank of only difficult questions from the last 5 years of CBSE papers',
        icon: CircleHelp,
      },
    ],
    [classLevel],
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const latestAssistant = useMemo(() => [...messages].reverse().find((message) => message.role === 'assistant') ?? null, [messages]);
  const latestQuestion = getQuestion(latestAssistant?.meta);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'end' });
  }, [messages, isSending, reduceMotion]);

  async function sendMessage(
    rawMessage: string,
    action: RegainAction = 'normal',
    overrides?: { mode: RegainMode; subject: string; chapter: string },
  ): Promise<void> {
    const message = rawMessage.trim();
    if (!message || isSending) return;
    const selected = overrides ?? { mode, subject, chapter };
    const optimisticId = `optimistic-${Date.now()}`;
    const optimistic: RegainChatMessage = {
      id: optimisticId,
      role: 'user',
      content: message,
      createdAt: new Date().toISOString(),
      meta: { mode: selected.mode, subject: selected.subject, chapter: selected.chapter, action },
    };
    setMessages((current) => [...current, optimistic]);
    setInput('');
    setIsSending(true);
    setError('');
    setMode(selected.mode);
    setSubject(selected.subject);
    setChapter(selected.chapter);

    try {
      const response = await fetch('/api/ai-teacher/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, action, ...selected }),
      });
      const result = await response.json() as TurnResponse;
      if (!response.ok) throw new Error(result.error ?? 'REGAIN could not answer right now.');
      const assistantMessageId = `assistant-${Date.now()}`;
      const assistantMessage: RegainChatMessage = {
        id: assistantMessageId,
        role: 'assistant',
        content: result.reply,
        createdAt: new Date().toISOString(),
        meta: {
          mode: result.mode,
          subject: selected.subject,
          chapter: selected.chapter,
          step: result.currentStep,
          checkQuestion: result.checkQuestion,
          masteryDelta: result.masteryDelta,
          sourceType: result.sourceType,
          sourceRef: result.sourceRef,
          evaluation: result.evaluation,
          ...(result.gradeLockedRefusal ? { gradeLockedRefusal: true } : {}),
          ...(result.artifact ? { kind: 'artifact' as const, artifactId: result.artifactId, artifactSummary: result.artifactSummary, artifact: result.artifact } : {}),
        },
      };
      if (result.artifact) {
        setLiveArtifactMessageIds((current) => ({ ...current, [assistantMessageId]: true }));
      }
      setMessages((current) => [...current.filter((item) => item.id !== optimisticId), { ...optimistic, id: `user-${Date.now()}` }, assistantMessage]);
      setMastery(result.mastery);
      setCurrentStep(result.currentStep);
      setSnapshot(result.snapshotSummary);
      setSourceMode(result.sourceMode);
      if (result.chapterMemory) setChapterMemory(result.chapterMemory);
      if (result.dueReviews) setDueReviews(result.dueReviews);
    } catch (requestError) {
      setMessages((current) => current.filter((item) => item.id !== optimisticId));
      setInput(message);
      setError(requestError instanceof Error ? requestError.message : 'REGAIN could not answer right now.');
    } finally {
      setIsSending(false);
      inputRef.current?.focus();
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void sendMessage(input);
  }

  function startPrompt(prompt: (typeof starterPrompts)[number]): void {
    void sendMessage(prompt.message, 'normal', { mode: prompt.mode, subject: prompt.subject, chapter: prompt.chapter });
  }

  const activeMode = modes.find((item) => item.id === mode) ?? modes[1];

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
      <Card className="min-w-0 overflow-hidden border-hairline bg-white/85 p-0 shadow-xl shadow-indigo-950/5">
        <div className="border-b border-hairline bg-gradient-to-r from-indigo-50 via-white to-cyan-50 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-md shadow-indigo-500/20"><Sparkles className="h-5 w-5" aria-hidden="true" /></span>
              <div>
                <h2 className="font-serif text-xl font-medium text-ink">REGAIN tutor</h2>
                <p className="text-xs text-stone">{activeMode.note} · {subject}{chapter ? ` · ${chapter}` : ''} · {sourceMode === 'live-ai' ? 'Live AI' : 'Mentor engine'}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-900">
                <Lock className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                Grade lock: Class {classLevel} · {board} only
              </span>
              <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-bold ${MASTERY_PILL_STYLES[chapterMemory.status]}`}>
                {MASTERY_STATUS_LABELS[chapterMemory.status]}
              </span>
              {dueReviews.length > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-bold text-rose-800">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
                  {dueReviews.length} review{dueReviews.length === 1 ? '' : 's'} due
                </span>
              ) : null}
              <div className="flex items-center gap-2 rounded-full border border-indigo-100 bg-white/90 px-3 py-1.5 text-xs font-semibold text-indigo-900">
                <span className="h-2 w-2 rounded-full bg-emerald-500" /> {initialSession?.status === 'completed' ? 'Ready for revision' : 'Learning session'}
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose a learning mode">
            {modes.map((item) => (
              <button key={item.id} type="button" disabled={isSending} aria-pressed={mode === item.id} title={item.note} onClick={() => setMode(item.id)} className={`min-h-9 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 ${mode === item.id ? 'border-transparent bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-sm' : 'border-indigo-100 bg-white text-indigo-900 hover:border-cyan-200 hover:bg-cyan-50'}`}>
                {item.label}
              </button>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-[150px_minmax(0,1fr)]">
            <label className="grid gap-1 text-xs font-semibold text-stone">
              Subject
              <select value={subject} disabled={isSending} onChange={(event) => setSubject(event.target.value)} className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-ink outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60">
                {subjects.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-semibold text-stone">
              Chapter or topic
              <input value={chapter} disabled={isSending} onChange={(event) => setChapter(event.target.value)} maxLength={200} placeholder="Choose a chapter or topic" className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-ink outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:opacity-60" />
            </label>
          </div>
        </div>

        <div className="max-h-[min(58vh,620px)] min-h-[340px] overflow-y-auto bg-gradient-to-b from-white/80 to-indigo-50/25 px-4 py-5 sm:px-6" aria-label="REGAIN conversation" aria-live="polite">
          {messages.length === 0 ? (
            <EmptyState title="Start with one idea" description="Choose a mode and topic, then use a starter or ask your first question." icon={BookOpen} className="mt-5 rounded-2xl border border-dashed border-indigo-200 bg-white/60 px-4" />
          ) : (
            <div className="grid gap-4">
              <AnimatePresence initial={false}>
                {messages.map((message) => {
                  const assistant = message.role === 'assistant';
                  const isGradeRefusal = assistant && Boolean(message.meta?.gradeLockedRefusal);
                  const isLiveArtifact = assistant && Boolean(liveArtifactMessageIds[message.id]) && Boolean(message.meta?.artifact);
                  return (
                    <motion.div key={message.id} initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduceMotion ? 0 : 0.22 }} className={`flex items-end gap-2.5 ${assistant ? 'justify-start' : 'justify-end'}`}>
                      {assistant ? <CappyMascot expression="focus" size={42} className="mb-1 shrink-0" /> : null}
                      <div className={`min-w-0 max-w-[90%] rounded-2xl px-4 py-3 shadow-sm sm:max-w-[85%] ${assistant ? (isGradeRefusal ? 'rounded-bl-md border border-amber-300 bg-amber-50 text-amber-950' : 'rounded-bl-md border border-indigo-100 bg-white text-ink') : 'rounded-br-md bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-700 text-white'}`}>
                        {isGradeRefusal ? (
                          <div className="flex flex-col gap-2">
                            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-800">
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Grade lock active
                            </p>
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.content}</p>
                            <Link href="/profile" className="w-fit rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-semibold text-amber-900 transition hover:bg-amber-100">
                              Update class in Profile
                            </Link>
                          </div>
                        ) : (
                          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{message.content}</p>
                        )}
                        {assistant && (message.meta?.artifact || message.meta?.artifactSummary) ? (
                          <AcademicArtifactCard
                            artifact={message.meta.artifact}
                            compact={message.meta.artifactSummary}
                            compactHistoryMode={!isLiveArtifact}
                          />
                        ) : null}
                        <div className={`mt-2 flex flex-wrap items-center gap-2 text-[10px] ${assistant ? (isGradeRefusal ? 'text-amber-800/80' : 'text-slate-500') : 'text-white/70'}`}>
                          <span>{assistant ? 'REGAIN' : snapshot.studentName}</span>
                          {mounted ? <><span aria-hidden="true">·</span><time dateTime={message.createdAt}>{formatTime(message.createdAt)}</time></> : null}
                          {assistant && message.meta?.sourceType && !isGradeRefusal ? <span className="rounded-full border border-indigo-100 bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-800">{message.meta.sourceType}</span> : null}
                          {assistant && message.meta?.sourceRef ? <span className="break-all">Source: {message.meta.sourceRef}</span> : null}
                        </div>
                        {assistant && message.meta?.sourceType === 'Generated CBSE-pattern' && !isGradeRefusal ? <p className="mt-1 text-[10px] text-slate-500">Generated for practice; this is not an official CBSE paper question.</p> : null}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {isSending ? <div className="flex items-end gap-2.5"><CappyMascot expression="focus" size={42} /><div className="rounded-2xl rounded-bl-md border border-indigo-100 bg-white px-4 py-3 text-sm text-stone"><span className="animate-pulse">REGAIN is thinking through the next step…</span></div></div> : null}
              <div ref={endRef} />
            </div>
          )}
          {latestQuestion && latestQuestion.options && latestAssistant ? (
            <div className="ml-12 mt-3 max-w-[80%] rounded-2xl border border-cyan-200 bg-gradient-to-br from-cyan-50 to-white p-4">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-800">Check question</p>
              <p className="mt-1 text-sm font-semibold text-ink">{latestQuestion.question}</p>
              <div className="mt-3 grid gap-2">
                {latestQuestion.options.map((option) => <button key={option} type="button" disabled={isSending} onClick={() => void sendMessage(option)} className="min-h-10 rounded-xl border border-cyan-100 bg-white px-3 py-2 text-left text-sm text-ink transition hover:border-cyan-300 hover:bg-cyan-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 disabled:opacity-50">{option}</button>)}
              </div>
            </div>
          ) : null}
        </div>

        <div className="border-t border-hairline bg-white/85 px-4 py-4 sm:px-6">
          <div className="mb-3 flex flex-wrap gap-2" aria-label="Tutoring actions">
            <button type="button" disabled={isSending} onClick={() => void sendMessage('Please give me the next hint.', 'hint')} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-50"><Lightbulb className="h-3.5 w-3.5" aria-hidden="true" /> Give me a hint</button>
            <button type="button" disabled={isSending} onClick={() => void sendMessage('Ask me a check question.', 'check_question')} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-3 text-xs font-semibold text-cyan-900 transition hover:bg-cyan-100 disabled:opacity-50"><CircleHelp className="h-3.5 w-3.5" aria-hidden="true" /> Ask me a check question</button>
            <button type="button" disabled={isSending} onClick={() => void sendMessage('Please explain that more simply.', 'simpler')} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-900 transition hover:bg-violet-100 disabled:opacity-50"><Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Explain simpler</button>
            <button type="button" disabled={isSending} onClick={() => void sendMessage('Show solution and marking scheme.', 'show_solution')} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-3 text-xs font-semibold text-rose-900 transition hover:bg-rose-100 disabled:opacity-50"><Check className="h-3.5 w-3.5" aria-hidden="true" /> Show marking scheme / solution</button>
            <button type="button" disabled={isSending} onClick={() => void sendMessage('Reset this topic.', 'reset')} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"><RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset topic</button>
          </div>
          <div className="mb-3 grid gap-2 sm:grid-cols-2">
            {starterPrompts.map((prompt) => <button key={prompt.label} type="button" disabled={isSending} onClick={() => startPrompt(prompt)} className="flex min-h-10 items-center gap-2 rounded-xl border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-left text-xs font-semibold text-indigo-900 transition hover:border-cyan-200 hover:bg-cyan-50 disabled:opacity-50"><prompt.icon className="h-4 w-4 shrink-0 text-violet-600" aria-hidden="true" />{prompt.label}</button>)}
          </div>
          <div className="mb-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-indigo-700">Academic engine quick prompts · Class {classLevel}</p>
            <div className="flex flex-wrap gap-1.5">
              {academicPrompts.map((prompt) => (
                <button
                  key={prompt.label}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(prompt.message, 'normal')}
                  className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-cyan-200 bg-gradient-to-r from-white to-cyan-50/80 px-3 py-1 text-[11px] font-semibold text-cyan-950 transition hover:border-indigo-300 hover:bg-indigo-50 disabled:opacity-50"
                >
                  <prompt.icon className="h-3.5 w-3.5 shrink-0 text-cyan-700" aria-hidden="true" />
                  <span>{prompt.label}</span>
                </button>
              ))}
            </div>
          </div>
          <form onSubmit={handleSubmit} className="flex items-end gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-inner shadow-slate-100 focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-50">
            <label htmlFor="regain-message" className="sr-only">Your answer or question</label>
            <textarea ref={inputRef} id="regain-message" value={input} disabled={isSending} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void sendMessage(input); } }} rows={2} maxLength={4000} placeholder="Answer the check question or ask about the topic…" className="max-h-36 min-h-11 flex-1 resize-y border-0 bg-transparent px-2 py-2 text-sm text-ink outline-none placeholder:text-slate-400 disabled:opacity-60" />
            <button type="submit" disabled={isSending || input.trim().length === 0} aria-label="Send message" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-md shadow-indigo-500/20 transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"><ArrowUp className="h-5 w-5" aria-hidden="true" /></button>
          </form>
          {error ? <p role="alert" className="mt-2 text-sm font-medium text-rose-700">{error}</p> : null}
          <p className="mt-2 text-[11px] text-slate-500">Press Enter to send · Shift+Enter for a new line</p>
        </div>
      </Card>

      <aside className="grid gap-4 xl:sticky xl:top-24">
        <Card className="flex items-center gap-4 border-indigo-100 bg-gradient-to-br from-white to-indigo-50/70 p-5">
          <ProgressRing value={mastery} size={82} strokeWidth={7} label="Learning mastery" gradient="regain-mastery" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.15em] text-indigo-700">Mastery</p>
            <p className="mt-1 font-serif text-xl font-medium text-ink">{MASTERY_STATUS_LABELS[chapterMemory.status]}</p>
            <p className="mt-1 text-xs text-stone">Step {currentStep + 1} · Class {snapshot.className}</p>
          </div>
        </Card>
        {dueReviews.length > 0 ? (
          <Card className="border-amber-200 bg-gradient-to-br from-amber-50/80 to-white p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-amber-800">
                <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> Today&apos;s recommended review
              </p>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                {dueReviews.length} due
              </span>
            </div>
            <div className="mt-3 grid gap-2">
              {dueReviews.slice(0, 3).map((review) => (
                <button
                  key={review.id}
                  type="button"
                  disabled={isSending}
                  onClick={() =>
                    void sendMessage(
                      `Quiz me to review ${review.chapter}${review.concept ? ` (${review.concept})` : ''}.`,
                      'normal',
                      { mode: 'quick_quiz', subject: review.subject, chapter: review.chapter },
                    )
                  }
                  className="rounded-xl border border-amber-200/80 bg-white px-3 py-2.5 text-left transition hover:border-amber-400 hover:bg-amber-50 disabled:opacity-50"
                >
                  <p className="text-xs font-bold text-ink">{review.subject} · {review.chapter}</p>
                  <p className="mt-0.5 text-[11px] text-stone">
                    {review.concept ? `${review.concept} · ` : ''}Interval {review.intervalDays}d
                  </p>
                </button>
              ))}
            </div>
          </Card>
        ) : null}
        {chapterMemory.misconceptions.length > 0 ? (
          <Card className="border-rose-200 bg-rose-50/60 p-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-rose-800">Watch out for</p>
            <ul className="mt-2 grid gap-1.5 text-xs text-rose-950">
              {chapterMemory.misconceptions.map((item) => (
                <li key={item.id} className="leading-snug">
                  <strong>{item.concept}:</strong> {item.description}
                </li>
              ))}
            </ul>
          </Card>
        ) : null}
        <Card className="border-hairline p-5">
          <h3 className="font-serif text-lg font-medium text-ink">Your learning context</h3>
          <dl className="mt-4 grid gap-3 text-sm">
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Target</dt><dd className="mt-0.5 text-ink">{snapshot.academicTarget ?? 'Not set yet'}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Long-term ambition</dt><dd className="mt-0.5 text-ink">{snapshot.ambition ?? 'Not set yet'}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Daily availability</dt><dd className="mt-0.5 text-ink">{snapshot.dailyStudyHours === null ? 'Not set yet' : `${snapshot.dailyStudyHours} hours`}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Focus subjects</dt><dd className="mt-0.5 text-ink">{snapshot.weakestSubjects.join(', ') || 'No subject data yet'}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Next exam</dt><dd className="mt-0.5 text-ink">{snapshot.daysToNextExam === null ? 'No upcoming exam saved' : `${snapshot.nextExamSubject} in ${snapshot.daysToNextExam} day${snapshot.daysToNextExam === 1 ? '' : 's'}`}</dd></div>
            <div><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recent accuracy</dt><dd className="mt-0.5 text-ink">{snapshot.recentAccuracy === null ? 'No progress data yet' : `${snapshot.recentAccuracy}% across tracked subjects`}</dd></div>
          </dl>
        </Card>
        <Card className="border-cyan-100 bg-gradient-to-br from-cyan-50/70 to-white p-5">
          <div className="flex items-center gap-3"><CappyMascot expression="proud" size={70} /><div><p className="font-serif text-lg font-medium text-ink">A good learning loop</p><p className="text-xs text-stone">Try · explain · check · improve</p></div></div>
          <p className="mt-3 text-sm leading-relaxed text-stone">REGAIN waits for your thinking, gives targeted hints, and keeps practice questions clearly labelled as generated when they are not from a verified paper.</p>
        </Card>
      </aside>
    </div>
  );
}
