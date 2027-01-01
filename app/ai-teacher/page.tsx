export const dynamic = 'force-dynamic';

import { CalendarDays, GraduationCap, Target } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Navbar } from '@/components/home/Navbar';
import { RegainChat } from '@/components/ai-teacher/RegainChat';
import { Badge } from '@/components/ui/Badge';
import { PageTransition } from '@/components/ui/motion/PageTransition';
import { Reveal } from '@/components/ui/motion/Reveal';
import { getCurrentStudentId, parseStudentClassLevel } from '@/lib/auth';
import { getRegainConversation, getStudentAcademicSnapshot } from '@/lib/regain';
import { hydrateArtifactsByIds } from '@/lib/academic-engine/generator';
import { getActiveChapterMemory } from '@/lib/learning-memory';
import { redirect } from 'next/navigation';

export default async function AiTeacherPage() {
  const studentId = await getCurrentStudentId();
  if (!studentId) redirect('/login');

  const [snapshot, conversation] = await Promise.all([
    getStudentAcademicSnapshot(studentId),
    getRegainConversation(studentId),
  ]);
  const studentClassLevel = parseStudentClassLevel(snapshot.className);
  const initialSubject = conversation.latestSession?.subject ?? 'Math';
  const initialChapter = conversation.latestSession?.chapter ?? 'Quadratic Equations';
  const artifactIds = conversation.messages
    .map((message) => message.meta?.artifactId)
    .filter((id): id is string => typeof id === 'string' && id.length > 0);
  const [artifacts, initialChapterMemory] = await Promise.all([
    hydrateArtifactsByIds(studentId, artifactIds, studentClassLevel),
    getActiveChapterMemory(studentId, studentClassLevel, initialSubject, initialChapter),
  ]);
  const initialMessages = conversation.messages.map((message) => {
    const artifactId = message.meta?.artifactId;
    const artifact = artifactId ? artifacts.get(artifactId) : undefined;
    return {
      ...message,
      createdAt: message.createdAt.toISOString(),
      meta: artifact && message.meta ? { ...message.meta, artifact } : message.meta,
    };
  });

  return (
    <PageTransition>
      <main className="min-h-screen bg-transparent">
        <Navbar studentName={snapshot.studentName} studentClass={String(studentClassLevel)} board={snapshot.board} />
        <div className="mx-auto grid max-w-6xl gap-7 px-4 py-7 sm:px-6 sm:py-9 lg:gap-9 lg:px-8 lg:py-12">
          <Reveal>
            <header className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-6 text-white shadow-xl shadow-indigo-950/10 sm:p-8 lg:p-10">
              <div aria-hidden="true" className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-cyan-200/25 blur-3xl" />
              <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="max-w-3xl">
                  <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-white/90">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" /> REGAIN · Learning studio
                  </p>
                  <h1 className="mt-4 font-serif text-4xl font-medium leading-tight tracking-tight sm:text-5xl">Learn it, then explain it.</h1>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">A focused CBSE tutor that asks, checks, and adapts. We’ll work through one idea at a time instead of skipping straight to an answer.</p>
                </div>
                <CappyMascot expression="focus" size={150} className="self-center drop-shadow-lg sm:self-auto" />
              </div>
              <div className="relative z-10 mt-6 flex flex-wrap gap-2">
                <Badge className="inline-flex items-center gap-1.5 border border-white/25 bg-white/15 text-white"><GraduationCap className="h-3.5 w-3.5" aria-hidden="true" /> Class {snapshot.className} · {snapshot.board}</Badge>
                {snapshot.academicTarget ? <Badge className="inline-flex items-center gap-1.5 border border-white/25 bg-white/15 text-white"><Target className="h-3.5 w-3.5" aria-hidden="true" /> {snapshot.academicTarget}</Badge> : null}
                {snapshot.weakestSubjects.length > 0 ? <Badge className="border border-white/25 bg-white/15 text-white">Focus: {snapshot.weakestSubjects.slice(0, 3).join(', ')}</Badge> : null}
                {snapshot.daysToNextExam !== null ? <Badge className="inline-flex items-center gap-1.5 border border-white/25 bg-white/15 text-white"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> {snapshot.nextExamSubject} exam in {snapshot.daysToNextExam} day{snapshot.daysToNextExam === 1 ? '' : 's'}</Badge> : null}
              </div>
            </header>
          </Reveal>

          <RegainChat
            initialMessages={initialMessages}
            initialSession={conversation.latestSession}
            initialChapterMemory={initialChapterMemory}
            initialDueReviews={snapshot.dueReviews}
            classLevel={studentClassLevel}
            board={snapshot.board}
            snapshotSummary={{
              studentName: snapshot.studentName,
              className: snapshot.className,
              academicTarget: snapshot.academicTarget,
              ambition: snapshot.ambition,
              dailyStudyHours: snapshot.dailyStudyHours,
              strongestSubjects: snapshot.strongestSubjects,
              weakestSubjects: snapshot.weakestSubjects,
              daysToNextExam: snapshot.daysToNextExam,
              nextExamLabel: snapshot.nextExamLabel,
              nextExamSubject: snapshot.nextExamSubject,
              recentAccuracy: snapshot.recentAccuracy,
            }}
          />
        </div>
      </main>
    </PageTransition>
  );
}
