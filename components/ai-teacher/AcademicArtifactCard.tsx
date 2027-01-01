'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpenCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Printer,
  ShieldCheck,
} from 'lucide-react';
import type {
  AcademicArtifactPayload,
  AcademicArtifactQuestion,
  CompactArtifactMeta,
} from '@/lib/academic-engine/types';

interface AcademicArtifactCardProps {
  artifact?: AcademicArtifactPayload;
  compact?: CompactArtifactMeta;
  compactHistoryMode?: boolean;
}

type GroupByMode = 'type' | 'difficulty' | 'chapter';

const SOURCE_LABELS: Record<string, { label: string; className: string }> = {
  PYQ: { label: 'Actual PYQ', className: 'border-rose-200 bg-rose-50 text-rose-800' },
  NCERT: { label: 'NCERT', className: 'border-cyan-200 bg-cyan-50 text-cyan-800' },
  EXEMPLAR: { label: 'Exemplar', className: 'border-violet-200 bg-violet-50 text-violet-800' },
  SAMPLE: { label: 'Sample Paper', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  GENERATED: { label: 'Generated CBSE-pattern', className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
};

const DIFFICULTY_STYLES: Record<string, string> = {
  Easy: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Medium: 'border-amber-200 bg-amber-50 text-amber-800',
  Hard: 'border-rose-200 bg-rose-50 text-rose-800',
};

const PREVIEW_QUESTION_LIMIT = 12;

function QuestionItemCard({
  question,
  sectionLabel,
  showAnswers,
}: {
  question: AcademicArtifactQuestion;
  sectionLabel: string;
  showAnswers: boolean;
}) {
  const sourceInfo = SOURCE_LABELS[question.sourceType] ?? {
    label: question.sourceType,
    className: 'border-slate-200 bg-slate-50 text-slate-700',
  };
  return (
    <article className="min-w-0 rounded-xl border border-slate-200/80 bg-white p-3 text-xs text-slate-900">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-indigo-950">Q{question.number}</span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
              {sectionLabel}
            </span>
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-800">
              {question.chapter}
            </span>
            <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${DIFFICULTY_STYLES[question.difficulty] ?? 'border-slate-200 bg-slate-50 text-slate-700'}`}>
              {question.difficulty}
            </span>
            <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${sourceInfo.className}`}>
              {sourceInfo.label}
            </span>
          </div>
          <p className="whitespace-pre-line break-words leading-relaxed text-slate-900">
            {question.questionText}
          </p>
          {question.options.length > 0 ? (
            <ol className="mt-2 grid gap-1 pl-4 text-[11px] text-slate-700 sm:grid-cols-2">
              {question.options.map((option) => (
                <li key={option} className="break-words">{option}</li>
              ))}
            </ol>
          ) : null}
          <p className="mt-1.5 break-words text-[10px] text-slate-500">{question.sourceRef}</p>
        </div>
        <span className="shrink-0 whitespace-nowrap font-bold text-slate-800">[{question.marks}]</span>
      </div>

      {showAnswers ? (
        <div className="mt-2.5 border-l-2 border-emerald-400 bg-emerald-50/50 py-1.5 pl-2.5 pr-2 text-[11px] leading-relaxed text-slate-800">
          <p className="break-words"><strong>Answer:</strong> {question.answerText}</p>
          <p className="mt-1 break-words"><strong>Marking scheme:</strong> {question.markingScheme}</p>
        </div>
      ) : null}

      {question.internalChoice ? (
        <div className="mt-2.5 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-2.5">
          <p className="text-center text-[10px] font-extrabold uppercase tracking-[0.2em] text-slate-500">OR</p>
          <div className="mt-1 flex items-start justify-between gap-2">
            <p className="min-w-0 flex-1 whitespace-pre-line break-words text-[11px] text-slate-800">
              <strong>Q{question.number} (Alternative).</strong> {question.internalChoice.questionText}
            </p>
            <span className="shrink-0 text-[11px] font-bold text-slate-700">[{question.internalChoice.marks}]</span>
          </div>
          {showAnswers ? (
            <div className="mt-1.5 border-l-2 border-cyan-400 pl-2 text-[10px] text-slate-700">
              <p className="break-words"><strong>Alt Answer:</strong> {question.internalChoice.answerText}</p>
              <p className="mt-0.5 break-words"><strong>Marking scheme:</strong> {question.internalChoice.markingScheme}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

export function AcademicArtifactCard({
  artifact,
  compact,
  compactHistoryMode = false,
}: AcademicArtifactCardProps) {
  const [showAnswers, setShowAnswers] = useState(false);
  const [expandedAll, setExpandedAll] = useState(false);
  const [groupBy, setGroupBy] = useState<GroupByMode>('type');
  const [copied, setCopied] = useState(false);

  const id = artifact?.id ?? compact?.id;
  const kind = artifact?.kind ?? compact?.kind ?? 'question_bank';
  const mode = artifact?.summary.mode ?? (kind === 'paper' ? 'paper' : 'question_bank');
  const title = artifact?.title ?? compact?.title ?? 'Generated Academic Set';
  const classLevel = artifact?.classLevel ?? compact?.classLevel ?? 10;
  const courseVariant = artifact?.summary.courseVariant;
  const subject = artifact?.subject ?? compact?.subject ?? 'Math';
  const difficulty = artifact?.difficulty ?? compact?.difficulty ?? 'Mixed';
  const totalMarks = artifact?.totalMarks ?? compact?.totalMarks ?? 0;
  const durationMinutes = artifact?.durationMinutes ?? compact?.durationMinutes ?? 0;
  const chapters = artifact?.chapters ?? compact?.chapters ?? [];
  const questionCount = artifact?.summary.actualCount ?? compact?.questionCount ?? 0;
  const retrievedCount = artifact?.summary.retrievedCount ?? compact?.retrievedCount ?? 0;
  const generatedCount = artifact?.summary.generatedCount ?? compact?.generatedCount ?? 0;
  const marksVerified = artifact?.summary.marksVerified ?? compact?.marksVerified ?? false;
  const countVerified = artifact?.summary.countVerified ?? compact?.countVerified ?? false;
  const sourceBreakdown = artifact?.summary.sourceBreakdown ?? compact?.sourceBreakdown ?? {};
  const warnings = artifact?.summary.warnings ?? compact?.warnings ?? [];
  const shortages = artifact?.summary.shortages ?? [];

  const isPaper = kind === 'paper';
  const verificationLabel = isPaper
    ? (marksVerified ? `Marks verified: ${totalMarks}/${totalMarks}` : `Marks mismatch`)
    : (countVerified ? `Count verified: ${questionCount}/${artifact?.summary.requestedCount ?? questionCount}` : `${questionCount} verified match${questionCount === 1 ? '' : 'es'}`);
  const isVerified = isPaper ? marksVerified : countVerified;

  const flatQuestions = useMemo(() => {
    if (!artifact) return [];
    return artifact.sections.flatMap((section) =>
      section.questions.map((question) => ({
        sectionCode: section.code,
        sectionHeading: section.heading,
        question,
      })),
    );
  }, [artifact]);

  const limitedQuestions = expandedAll ? flatQuestions : flatQuestions.slice(0, PREVIEW_QUESTION_LIMIT);
  const hasMoreQuestions = flatQuestions.length > PREVIEW_QUESTION_LIMIT;

  const groupedBank = useMemo(() => {
    if (isPaper) return [];
    const groups = new Map<string, typeof limitedQuestions>();
    for (const item of limitedQuestions) {
      const key = groupBy === 'type'
        ? item.question.type
        : groupBy === 'difficulty'
          ? item.question.difficulty
          : item.question.chapter;
      const list = groups.get(key) ?? [];
      list.push(item);
      groups.set(key, list);
    }
    return [...groups.entries()];
  }, [groupBy, isPaper, limitedQuestions]);

  async function handleCopySummary(): Promise<void> {
    const sourcesText = Object.entries(sourceBreakdown)
      .map(([k, v]) => `${v} ${SOURCE_LABELS[k]?.label ?? k}`)
      .join(', ') || 'None';
    const text = [
      title,
      `Class ${classLevel}${courseVariant ? ` ${courseVariant}` : ''} · ${subject} · ${difficulty}`,
      `Questions: ${questionCount} | Total Marks: ${totalMarks}${durationMinutes > 0 ? ` | Duration: ${durationMinutes} min` : ''}`,
      `Sources: ${sourcesText} (${retrievedCount} from bank, ${generatedCount} generated CBSE-pattern)`,
      chapters.length > 0 ? `Chapters: ${chapters.join(', ')}` : '',
      warnings.length > 0 ? `Note: ${warnings.join(' ')}` : '',
      id ? `Printable link: /question-bank/paper/${id}` : '',
    ].filter(Boolean).join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  // Compact saved-artifact card rendered on chat history reload
  if (compactHistoryMode) {
    return (
      <section
        aria-label={`Saved artifact: ${title}`}
        className="mt-3 min-w-0 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50/35 to-cyan-50/30 p-3.5 shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-indigo-800">
                {isPaper ? <FileText className="h-3 w-3" aria-hidden="true" /> : <BookOpenCheck className="h-3 w-3" aria-hidden="true" />}
                {isPaper ? 'Saved Paper' : mode === 'combine' ? 'Combined Bank' : 'Saved Question Bank'}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                Class {classLevel}{courseVariant ? ` ${courseVariant}` : ''} · {subject}
              </span>
              <span className="rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-800">
                {questionCount} Qs · {totalMarks} marks
              </span>
            </div>
            <h3 className="mt-1.5 break-words font-serif text-base font-semibold text-ink">{title}</h3>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
              isVerified ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {isVerified ? <ShieldCheck className="h-3 w-3" aria-hidden="true" /> : <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
            {verificationLabel}
          </span>
        </div>
        {id ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Link
              href={`/question-bank/paper/${id}`}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Open Printable View
            </Link>
            <button
              type="button"
              onClick={() => void handleCopySummary()}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
              {copied ? 'Copied' : 'Copy Summary'}
            </button>
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section
      aria-label={title}
      className="mt-3 min-w-0 overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50/35 to-cyan-50/30 shadow-sm"
    >
      <div className="border-b border-indigo-100 bg-white/95 px-3.5 py-3.5 sm:px-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-indigo-800">
                {isPaper ? <FileText className="h-3 w-3" aria-hidden="true" /> : <BookOpenCheck className="h-3 w-3" aria-hidden="true" />}
                {isPaper ? 'Practice Paper' : mode === 'combine' ? 'Combined Bank' : 'Question Bank'}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                Class {classLevel}{courseVariant ? ` · ${courseVariant}` : ''}
              </span>
              <span className="rounded-full border border-indigo-100 bg-indigo-50/70 px-2.5 py-0.5 text-[10px] font-semibold text-indigo-900">
                {subject} · {difficulty}
              </span>
              <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-[10px] font-semibold text-violet-800">
                {questionCount} Qs · {totalMarks} marks{durationMinutes > 0 ? ` · ${durationMinutes} min` : ''}
              </span>
            </div>
            <h3 className="mt-2 break-words font-serif text-lg font-semibold leading-snug text-ink">{title}</h3>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-bold ${
              isVerified
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {isVerified ? <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> : <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}
            {verificationLabel}
          </span>
        </div>

        {/* Honest practice notice */}
        <p role="note" className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11px] font-medium leading-relaxed text-amber-950">
          Generated practice material is not an official CBSE paper. AI-generated questions are never official PYQs.
        </p>

        {/* Source breakdown pills */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {Object.entries(sourceBreakdown).map(([key, count]) => {
            const info = SOURCE_LABELS[key] ?? { label: key, className: 'border-slate-200 bg-slate-50 text-slate-700' };
            return (
              <span key={key} className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${info.className}`}>
                {count} {info.label}
              </span>
            );
          })}
          {questionCount === 0 ? (
            <span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
              0 verified matches
            </span>
          ) : null}
        </div>

        {/* Chapter badges */}
        {chapters.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1">
            {chapters.slice(0, 6).map((ch) => (
              <span key={ch} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                {ch}
              </span>
            ))}
            {chapters.length > 6 ? (
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                +{chapters.length - 6} more
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Shortage / fallback warnings */}
        {(warnings.length > 0 || shortages.length > 0) ? (
          <div role="note" className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50/75 px-3 py-2 text-[11px] leading-relaxed text-rose-950">
            <span className="inline-flex items-start gap-1.5">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-700" aria-hidden="true" />
              <span>
                {shortages.length > 0
                  ? `${shortages.map((s) => `${s.label}: ${s.available}/${s.requested} verified (${s.filledWithGenerated} generated)`).join(' · ')}. `
                  : ''}
                {warnings.join(' ')}
              </span>
            </span>
          </div>
        ) : null}

        {/* Action controls */}
        <div className="mt-3 flex flex-wrap gap-2">
          {flatQuestions.length > 0 ? (
            <button
              type="button"
              onClick={() => setShowAnswers((open) => !open)}
              aria-expanded={showAnswers}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3 text-xs font-semibold text-violet-900 transition hover:bg-violet-100"
            >
              {showAnswers ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}
              {showAnswers ? 'Hide Answer Key & Marking Scheme' : 'Show Answer Key & Marking Scheme'}
            </button>
          ) : null}
          {id ? (
            <>
              <Link
                href={`/question-bank/paper/${id}`}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-50"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open Printable View
              </Link>
              <Link
                href={`/question-bank/paper/${id}?print=1`}
                className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:opacity-95"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print / Save as PDF
              </Link>
            </>
          ) : null}
          <button
            type="button"
            onClick={() => void handleCopySummary()}
            className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
            {copied ? 'Copied!' : 'Copy Summary'}
          </button>
        </div>
      </div>

      {/* Content body */}
      {artifact && flatQuestions.length > 0 ? (
        isPaper ? (
          <div className="grid gap-3.5 p-3.5 sm:p-4">
            <div className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] text-slate-700">
              <p className="font-bold uppercase tracking-[0.12em] text-slate-900">General Instructions</p>
              <ol className="mt-1.5 grid list-decimal gap-0.5 pl-4 leading-relaxed">
                <li>All questions are compulsory. Attempt either alternative where an internal choice (OR) is given.</li>
                <li>Marks are indicated in square brackets beside each question.</li>
                <li>Show all working steps and units clearly before checking the Answer Key.</li>
              </ol>
            </div>
            {artifact.sections.map((section) => {
              const visibleSectionQs = expandedAll
                ? section.questions
                : section.questions.filter((q) =>
                    limitedQuestions.some((item) => item.sectionCode === section.code && item.question.number === q.number),
                  );
              if (visibleSectionQs.length === 0) return null;
              return (
                <div key={section.code} className="grid gap-2">
                  <div className="flex flex-wrap items-end justify-between gap-2 border-b border-indigo-200/70 pb-1">
                    <h4 className="text-xs font-extrabold text-indigo-950">
                      Section {section.code}: {section.heading}
                    </h4>
                    <span className="text-[10px] font-bold text-slate-600">{section.totalMarks} marks</span>
                  </div>
                  <div className="grid gap-2">
                    {visibleSectionQs.map((q) => (
                      <QuestionItemCard
                        key={`${section.code}-${q.number}`}
                        question={q}
                        sectionLabel={`Sec ${section.code} · ${q.type}`}
                        showAnswers={showAnswers}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
            {hasMoreQuestions ? (
              <button
                type="button"
                onClick={() => setExpandedAll((open) => !open)}
                className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-50"
              >
                {expandedAll ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                {expandedAll ? 'Collapse preview' : `Show all ${flatQuestions.length} questions`}
              </button>
            ) : null}
          </div>
        ) : (
          <div className="grid gap-3 p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-slate-600">
                Showing {limitedQuestions.length} of {flatQuestions.length} questions
              </p>
              <div className="inline-flex rounded-full border border-indigo-100 bg-white p-0.5 text-[10px] font-semibold" role="group" aria-label="Group questions by">
                {(['type', 'difficulty', 'chapter'] as GroupByMode[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={groupBy === option}
                    onClick={() => setGroupBy(option)}
                    className={`rounded-full px-2.5 py-1 capitalize transition ${
                      groupBy === option ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-indigo-800'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
            {groupedBank.map(([groupLabel, items]) => (
              <div key={groupLabel} className="grid gap-2">
                <div className="flex items-center justify-between gap-2 border-b border-indigo-200/70 pb-1">
                  <h4 className="break-words text-xs font-extrabold text-indigo-950">{groupLabel}</h4>
                  <span className="shrink-0 text-[10px] font-bold text-slate-600">
                    {items.length} question{items.length === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="grid gap-2">
                  {items.map(({ sectionCode, question }) => (
                    <QuestionItemCard
                      key={`${sectionCode}-${question.number}`}
                      question={question}
                      sectionLabel={question.type}
                      showAnswers={showAnswers}
                    />
                  ))}
                </div>
              </div>
            ))}
            {hasMoreQuestions ? (
              <button
                type="button"
                onClick={() => setExpandedAll((open) => !open)}
                className="inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-3 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-50"
              >
                {expandedAll ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
                {expandedAll ? 'Collapse preview' : `Show all ${flatQuestions.length} questions`}
              </button>
            ) : null}
          </div>
        )
      ) : null}
    </section>
  );
}
