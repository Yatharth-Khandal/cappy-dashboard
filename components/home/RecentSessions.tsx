import { Check, Clock3, X } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { Reveal } from '@/components/ui/motion/Reveal';
import type { StudySession } from '@/lib/types';
import { getSubjectTheme } from '@/lib/subjectTheme';

interface RecentSessionsProps {
  sessions: StudySession[];
  className?: string;
}

export function RecentSessions({ sessions, className = '' }: RecentSessionsProps) {
  return (
    <section className={className}>
      <SectionHeading title="Recent sessions" subtitle="Your latest focused moments." />
      {sessions.length === 0 ? (
        <EmptyState title="No sessions yet" description="Your focused moments will collect here." className="mt-3 rounded-card border border-hairline bg-white" />
      ) : (
        <div className="mt-3 grid gap-3">
          {sessions.slice(0, 4).map((session, index) => {
            const theme = getSubjectTheme(session.subject);
            const SubjectIcon = theme.Icon;
            return (
            <Reveal key={session.id} delay={index * 0.045}>
            <Card className="flex items-start gap-3 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sage/30 hover:shadow-md">
              <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${theme.gradient} text-white`}>
                <SubjectIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-medium text-ink">{session.subject}</h3>
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${session.objectiveAchieved ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {session.objectiveAchieved ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <X className="h-3.5 w-3.5" aria-hidden="true" />}
                    {session.objectiveAchieved ? 'Achieved' : 'Retry'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-sm text-stone">
                    <Clock3 className="h-4 w-4" aria-hidden="true" /> <AnimatedNumber value={session.durationMinutes} /> min
                  </span>
                </div>
                <p className="mt-1 break-words text-sm leading-relaxed text-stone">{session.objective}</p>
              </div>
            </Card>
            </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
