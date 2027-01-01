export const dynamic = 'force-dynamic';

import { CappyWidget } from '@/components/home/CappyWidget';
import { DailyGoals } from '@/components/home/DailyGoals';
import { ExamList } from '@/components/home/ExamList';
import { GreetingHeader } from '@/components/home/GreetingHeader';
import { Navbar } from '@/components/home/Navbar';
import { PriorityList } from '@/components/home/PriorityList';
import { RecentSessions } from '@/components/home/RecentSessions';
import { RegainMessageCard } from '@/components/home/RegainMessageCard';
import { StartBuildingCTA } from '@/components/home/StartBuildingCTA';
import { SubjectProgressGrid } from '@/components/home/SubjectProgressGrid';
import { StudyHeroIllustration } from '@/components/home/StudyHeroIllustration';
import { PageTransition } from '@/components/ui/motion/PageTransition';
import { Reveal } from '@/components/ui/motion/Reveal';
import { getCurrentStudentId } from '@/lib/auth';
import { getHomepagePayload } from '@/lib/homepage';
import { generateProactiveRegainMessage, getStudentAcademicSnapshot } from '@/lib/regain';
import { redirect } from 'next/navigation';

export default async function HomePage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');
  const [payload, snapshot] = await Promise.all([
    getHomepagePayload(studentId),
    getStudentAcademicSnapshot(studentId),
  ]);
  const regainMessage = generateProactiveRegainMessage(snapshot);

  return (
    <PageTransition>
      <main className="min-h-screen bg-transparent">
        <Navbar studentName={payload.student.name} studentClass={payload.student.className} board={payload.student.board} xp={payload.cappy?.xp} streak={payload.cappy?.streak} />
        <div className="mx-auto grid max-w-6xl gap-9 px-4 py-8 sm:px-6 sm:py-10 lg:gap-12 lg:px-8 lg:py-14">
          <Reveal>
            <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              <GreetingHeader name={payload.student.name} classLabel={`Class ${payload.student.className}`} board={payload.student.board} className="border-0 pb-0" />
              <StudyHeroIllustration />
            </div>
          </Reveal>

          <section aria-label="A fresh start" className="grid gap-4 lg:grid-cols-12">
            <Reveal className="lg:col-span-7"><RegainMessageCard message={regainMessage} className="h-full" /></Reveal>
            <Reveal delay={0.06} className="lg:col-span-5"><StartBuildingCTA className="h-full" /></Reveal>
          </section>

          <section aria-label="Your study plan" className="grid gap-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-7"><PriorityList initialPriorities={payload.priorities} /></Reveal>
            <div className="grid content-start gap-7 lg:col-span-5">
              <Reveal delay={0.05}><DailyGoals goals={payload.goals} /></Reveal>
              <Reveal delay={0.1}><ExamList exams={payload.exams} /></Reveal>
            </div>
          </section>

          <section id="subject-progress" aria-label="Your learning progress" className="grid gap-6 lg:grid-cols-12">
            <Reveal className="lg:col-span-7"><RecentSessions sessions={payload.recentSessions} /></Reveal>
            <div className="grid content-start gap-6 lg:col-span-5">
              <Reveal delay={0.05}><CappyWidget cappy={payload.cappy} /></Reveal>
              <Reveal delay={0.1}><SubjectProgressGrid subjects={payload.subjects} /></Reveal>
            </div>
          </section>
        </div>
      </main>
    </PageTransition>
  );
}
