export const dynamic = 'force-dynamic';

import { Navbar } from '@/components/home/Navbar';
import Link from 'next/link';
import { SessionTimeline } from '@/components/start-building/SessionTimeline';
import { StudyTimer } from '@/components/start-building/StudyTimer';
import { ArrowRight, CalendarDays, CheckCircle2, Clock3, UsersRound } from 'lucide-react';
import { StatPill } from '@/components/ui/StatPill';
import { PageTransition } from '@/components/ui/motion/PageTransition';
import { Reveal } from '@/components/ui/motion/Reveal';
import { getProductivitySummary, getSessionsForStudent } from '@/lib/sessions';
import { getCurrentStudentId } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { redirect } from 'next/navigation';

export default async function StartBuildingPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const student = await getDb().student.findUnique({ where: { id: studentId }, select: { name: true, className: true, board: true } });
  if (!student) redirect('/login');

  const [sessions, summary] = await Promise.all([
    getSessionsForStudent(studentId),
    getProductivitySummary(studentId),
  ]);

  const stats = [
    { id: 'today-minutes', label: 'Today', detail: 'minutes focused', value: summary.todayMinutes, Icon: Clock3, accent: 'indigo' as const },
    { id: 'week-minutes', label: 'This week', detail: 'minutes focused', value: summary.weekMinutes, Icon: CalendarDays, accent: 'cyan' as const },
    { id: 'completed-sessions', label: 'Sessions', detail: 'completed', value: summary.completedCount, Icon: CheckCircle2, accent: 'emerald' as const },
  ];

  return (
    <PageTransition>
      <main className="min-h-screen bg-transparent">
        <Navbar studentName={student.name} studentClass={student.className} board={student.board} />
        <div className="mx-auto grid max-w-6xl gap-9 px-4 py-8 sm:px-6 sm:py-10 lg:gap-11 lg:px-8 lg:py-14">
          <Reveal>
            <header className="border-b border-hairline pb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">Your study space</p>
              <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">Start Building</h1>
              <p className="mt-3 max-w-xl text-base leading-relaxed text-stone">Give one useful thing your full attention. The rest can wait.</p>
            </header>
          </Reveal>

          <section aria-label="Productivity summary" className="grid gap-4 md:grid-cols-3">
            {stats.map(({ id, label, detail, value, Icon, accent }, index) => (
              <Reveal key={id} delay={index * 0.04}>
                <StatPill icon={Icon} value={value} label={label} detail={detail} accent={accent} className="transition duration-200 hover:-translate-y-0.5" />
              </Reveal>
            ))}
          </section>

          <Reveal delay={0.08}>
            <Link href="/study-rooms" className="group flex flex-col gap-4 rounded-[1.7rem] border border-white/80 bg-gradient-to-r from-cyan-50 via-white to-violet-50 p-5 shadow-lg shadow-indigo-950/5 transition hover:-translate-y-0.5 hover:shadow-xl sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 text-white shadow-md shadow-cyan-500/20"><UsersRound className="h-5 w-5" aria-hidden="true" /></span>
                <span><span className="block font-serif text-xl font-semibold text-indigo-950">Study Rooms</span><span className="mt-1 block text-sm text-slate-600">Focus alongside classmates and see who is studying live.</span></span>
              </div>
              <span className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-indigo-700 px-4 text-sm font-semibold text-white transition group-hover:bg-indigo-800">Find a room<ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
            </Link>
          </Reveal>

          <Reveal delay={0.12}>
            <section id="timer-section" aria-label="Focus timer" className="scroll-mt-24">
              <StudyTimer />
            </section>
          </Reveal>

          <Reveal delay={0.18}>
            <SessionTimeline sessions={sessions.map(({ startedAt, ...session }) => ({
              ...session,
              startedAtLabel: new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(startedAt),
            }))} />
          </Reveal>
        </div>
      </main>
    </PageTransition>
  );
}
