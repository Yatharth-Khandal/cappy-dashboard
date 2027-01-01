export const dynamic = 'force-dynamic';

import { CappyPlayground } from '@/components/cappy/CappyPlayground';
import { Navbar } from '@/components/home/Navbar';
import { PageTransition } from '@/components/ui/motion/PageTransition';
import { Reveal } from '@/components/ui/motion/Reveal';
import { getCurrentStudentId } from '@/lib/auth';
import { getHomepagePayload } from '@/lib/homepage';
import { redirect } from 'next/navigation';

export default async function CappyPage() {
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
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sage">Your study companion</p>
              <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">A little time with Cappy</h1>
              <p className="mt-3 max-w-2xl text-base leading-relaxed text-stone">Pick a mood and a place to make this corner feel like yours.</p>
            </header>
          </Reveal>
          <CappyPlayground initialCappy={payload.cappy} studentId={studentId} />
        </div>
      </main>
    </PageTransition>
  );
}
