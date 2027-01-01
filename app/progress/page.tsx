export const dynamic = 'force-dynamic';

import { ArrowRight, BarChart3, BookOpenCheck, CalendarDays, Clock3, Trophy } from 'lucide-react';
import Link from 'next/link';
import { ExamList } from '@/components/home/ExamList';
import { Navbar } from '@/components/home/Navbar';
import { StudyConsistencyChart } from '@/components/progress/StudyConsistencyChart';
import { SubjectComparison } from '@/components/progress/SubjectComparison';
import { SubjectPerformance } from '@/components/progress/SubjectPerformance';
import { Badge } from '@/components/ui/Badge';
import { StatPill } from '@/components/ui/StatPill';
import { PageTransition } from '@/components/ui/motion/PageTransition';
import { Reveal } from '@/components/ui/motion/Reveal';
import { EmptyState } from '@/components/ui/EmptyState';
import { getHomepagePayload } from '@/lib/homepage';
import { getLearningMemorySummary } from '@/lib/learning-memory';
import { MASTERY_STATUS_LABELS, type MasteryStatus } from '@/lib/learning-memory-types';
import { getSessionsForStudent } from '@/lib/sessions';
import { getCurrentStudentId, parseStudentClassLevel } from '@/lib/auth';
import { redirect } from 'next/navigation';

export default async function ProgressPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const [payload, sessions] = await Promise.all([
    getHomepagePayload(studentId),
    getSessionsForStudent(studentId),
  ]);
  const studentClassLevel = parseStudentClassLevel(payload.student.className);
  const learningMemory = await getLearningMemorySummary(studentId, studentClassLevel);

  const subjects = payload.subjects;
  const averageAccuracy = subjects.length > 0
    ? Math.round(subjects.reduce((total, subject) => total + subject.accuracy, 0) / subjects.length)
    : 0;
  const totalChaptersCompleted = subjects.reduce((total, subject) => total + subject.chaptersCompleted, 0);
  const totalChapters = subjects.reduce((total, subject) => total + subject.chaptersTotal, 0);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const studyDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(startOfToday);
    date.setDate(startOfToday.getDate() - 6 + index);
    const nextDay = new Date(date);
    nextDay.setDate(date.getDate() + 1);
    const minutes = sessions
      .filter((session) => session.startedAt >= date && session.startedAt < nextDay)
      .reduce((total, session) => total + session.durationMinutes, 0);

    return {
      dayLabel: new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date),
      fullLabel: new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(date),
      minutes,
    };
  });
  const weeklyStudyMinutes = studyDays.reduce((total, day) => total + day.minutes, 0);
  const upcomingExams = payload.exams.filter((exam) => exam.examDate >= startOfToday);

  const overview = [
    { label: 'Accuracy', value: averageAccuracy, suffix: '%', detail: 'Average by subject', Icon: BarChart3, accent: 'indigo' as const },
    { label: 'Chapters', value: totalChaptersCompleted, suffix: '', detail: `of ${totalChapters} total`, Icon: BookOpenCheck, accent: 'cyan' as const },
    { label: 'Study', value: weeklyStudyMinutes, suffix: '', detail: 'minutes this week', Icon: Clock3, accent: 'emerald' as const },
    { label: 'Exams', value: upcomingExams.length, suffix: '', detail: 'coming up', Icon: CalendarDays, accent: 'amber' as const },
  ];

  return (
    <PageTransition>
      <main className="min-h-screen bg-transparent">
        <Navbar studentName={payload.student.name} studentClass={payload.student.className} board={payload.student.board} xp={payload.cappy?.xp} streak={payload.cappy?.streak} />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:gap-10 lg:px-8 lg:py-14">
          <Reveal>
            <header className="border-b border-hairline pb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">Your learning, over time</p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">My Progress</h1>
                  <p className="mt-2 text-base text-stone">A clear view of the work you have put in.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge className="border border-hairline bg-white text-forest">{payload.student.name}</Badge>
                  <Badge className="border border-hairline bg-white text-stone">Class {payload.student.className}</Badge>
                </div>
              </div>
            </header>
          </Reveal>

          <section aria-label="Progress overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {overview.map(({ label, value, suffix, detail, Icon, accent }, index) => (
              <Reveal key={label} delay={index * 0.045}>
                <StatPill icon={Icon} value={value} suffix={suffix} label={label} detail={detail} accent={accent} className="transition duration-200 hover:-translate-y-0.5" />
              </Reveal>
            ))}
          </section>

          <Reveal delay={0.04}>
            <Link href="/leaderboard" className="group flex flex-col gap-4 rounded-[1.6rem] border border-white/80 bg-gradient-to-r from-violet-50 via-white to-cyan-50 p-5 shadow-lg shadow-indigo-950/5 transition hover:-translate-y-0.5 hover:shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-center gap-4"><span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-md shadow-violet-500/20"><Trophy className="h-5 w-5" aria-hidden="true" /></span><span><span className="block font-serif text-xl font-semibold text-indigo-950">Anonymous Consistency Board</span><span className="mt-1 block text-sm text-slate-600">Compare study habits by choice, with privacy controls and no marks ranking.</span></span></div>
              <span className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-semibold text-white transition group-hover:bg-indigo-800">See the board<ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </Link>
          </Reveal>

          <section aria-label="Study and subject performance" className="grid gap-6 xl:grid-cols-12">
            <Reveal className="min-w-0 xl:col-span-7"><StudyConsistencyChart days={studyDays} /></Reveal>
            <Reveal delay={0.06} className="min-w-0 xl:col-span-5"><SubjectPerformance subjects={subjects} /></Reveal>
          </section>

          <section aria-label="Subject strengths and upcoming exams" className="grid gap-7 xl:grid-cols-12">
            <Reveal className="min-w-0 xl:col-span-7"><SubjectComparison subjects={subjects} /></Reveal>
            <Reveal delay={0.06} className="min-w-0 xl:col-span-5"><ExamList exams={upcomingExams} className="h-full" /></Reveal>
          </section>

          <Reveal delay={0.08}>
            <section aria-label="Chapter mastery and spaced repetition" className="rounded-[1.8rem] border border-white/80 bg-white/85 p-5 shadow-lg shadow-indigo-950/5 backdrop-blur-xl sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-700">REGAIN learning memory · Class {studentClassLevel}</p>
                  <h2 className="mt-1 font-serif text-2xl font-medium text-ink">Chapter Mastery &amp; Spaced Repetition</h2>
                </div>
                <Link href="/ai-teacher" className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 text-xs font-semibold text-indigo-900 transition hover:bg-indigo-100">
                  Review with REGAIN <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div>
                  <h3 className="text-sm font-bold text-ink">Mastery by status</h3>
                  {learningMemory.masteries.length === 0 ? (
                    <EmptyState
                      icon={BookOpenCheck}
                      title="No chapters evaluated yet"
                      description="Answer check questions in REGAIN or practice in Question Bank to build your mastery map."
                      className="mt-3 rounded-2xl border border-dashed border-indigo-200 bg-indigo-50/40 px-4"
                    />
                  ) : (
                    <div className="mt-3 grid gap-3">
                      {(['NEEDS_REVISION', 'LEARNING', 'DEVELOPING', 'PROFICIENT'] as MasteryStatus[]).map((status) => {
                        const items = learningMemory.byStatus[status];
                        if (items.length === 0) return null;
                        const pillTone = status === 'PROFICIENT'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : status === 'DEVELOPING'
                            ? 'border-cyan-200 bg-cyan-50 text-cyan-800'
                            : status === 'LEARNING'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-rose-200 bg-rose-50 text-rose-800';
                        return (
                          <div key={status} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${pillTone}`}>
                                {MASTERY_STATUS_LABELS[status]}
                              </span>
                              <span className="text-xs font-semibold text-slate-600">{items.length} chapter{items.length === 1 ? '' : 's'}</span>
                            </div>
                            <ul className="mt-2 grid gap-1.5 text-xs text-slate-800">
                              {items.map((item) => (
                                <li key={item.id} className="flex items-center justify-between gap-2">
                                  <span className="truncate font-medium">{item.subject} · {item.chapter}</span>
                                  <span className="shrink-0 font-bold text-indigo-950">{item.masteryScore}%</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="grid content-start gap-4">
                  <div>
                    <h3 className="text-sm font-bold text-ink">Due spaced-repetition reviews ({learningMemory.dueReviewCount})</h3>
                    {learningMemory.dueReviews.length === 0 ? (
                      <EmptyState
                        icon={Clock3}
                        title="No reviews due right now"
                        description="Chapters you practice will automatically be scheduled here at 1d, 3d, 7d, 14d, and 30d intervals."
                        className="mt-3 rounded-2xl border border-dashed border-cyan-200 bg-cyan-50/40 px-4"
                      />
                    ) : (
                      <ul className="mt-3 grid gap-2">
                        {learningMemory.dueReviews.map((review) => (
                          <li key={review.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2.5 text-xs">
                            <div className="min-w-0">
                              <p className="truncate font-bold text-ink">{review.subject} · {review.chapter}</p>
                              <p className="mt-0.5 text-slate-600">
                                {review.concept ? `${review.concept} · ` : ''}Interval {review.intervalDays}d · Reps {review.repetitions}
                              </p>
                            </div>
                            <Link href="/ai-teacher" className="shrink-0 rounded-full bg-white px-3 py-1 font-semibold text-amber-900 shadow-sm hover:bg-amber-100">
                              Practice
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {learningMemory.recurringMisconceptions.length > 0 ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
                      <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-rose-800">Recurring misconceptions to clear</h3>
                      <ul className="mt-2 grid gap-1.5 text-xs text-rose-950">
                        {learningMemory.recurringMisconceptions.slice(0, 4).map((item) => (
                          <li key={item.id}>
                            <strong>{item.subject} · {item.chapter} — {item.concept}</strong> ({item.occurrences}x): {item.description}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </div>
            </section>
          </Reveal>
        </div>
      </main>
    </PageTransition>
  );
}
