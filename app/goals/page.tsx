export const dynamic = 'force-dynamic';

import { Navbar } from '@/components/home/Navbar';
import { GoalList } from '@/components/goals/GoalList';
import { PageTransition } from '@/components/ui/motion/PageTransition';
import { Reveal } from '@/components/ui/motion/Reveal';
import { getCurrentStudentId } from '@/lib/auth';
import { getHomepagePayload } from '@/lib/homepage';
import { redirect } from 'next/navigation';

export default async function GoalsPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');
  const payload = await getHomepagePayload(studentId);

  return (
    <PageTransition>
      <main className="min-h-screen bg-transparent">
        <Navbar studentName={payload.student.name} studentClass={payload.student.className} board={payload.student.board} xp={payload.cappy?.xp} streak={payload.cappy?.streak} />
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:gap-10 lg:px-8 lg:py-14">
          <Reveal>
            <header className="border-b border-hairline pb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">Small steps, steady progress</p>
              <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h1 className="font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">My Goals</h1>
                  <p className="mt-2 text-base text-stone">Keep your focus close and celebrate each milestone.</p>
                </div>
                <span className="inline-flex w-fit rounded-full border border-hairline bg-white px-3 py-1.5 text-sm font-medium text-forest">
                  {payload.student.name} · Class {payload.student.className}
                </span>
              </div>
            </header>
          </Reveal>
          <GoalList initialGoals={payload.goals} />
        </div>
      </main>
    </PageTransition>
  );
}
