import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { Reveal } from '@/components/ui/motion/Reveal';
import type { Exam } from '@/lib/types';
import { getSubjectTheme } from '@/lib/subjectTheme';

interface ExamListProps {
  exams: Exam[];
  className?: string;
}

export function ExamList({ exams, className = '' }: ExamListProps) {
  return (
    <section className={className}>
      <SectionHeading title="Upcoming exams" subtitle="A little planning goes a long way." />
      {exams.length === 0 ? (
        <EmptyState title="No upcoming exams" description="Your next milestones will show up here." className="mt-3 rounded-card border border-hairline bg-white" />
      ) : (
        <div className="mt-3 grid gap-3">
          {exams.map((exam, index) => {
            const theme = getSubjectTheme(exam.subject);
            const SubjectIcon = theme.Icon;
            const days = Math.max(0, exam.daysRemaining);
            return (
            <Reveal key={exam.id} delay={index * 0.045}>
            <Card className="flex items-center gap-3 p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sage/30 hover:shadow-md">
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${theme.gradient} text-white shadow-lg ${theme.glow}`}>
                <SubjectIcon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{exam.subject}</p>
                <p className="truncate text-sm text-stone">{exam.label}</p>
              </div>
              <p className={`shrink-0 rounded-2xl px-2.5 py-1.5 text-center text-xs font-bold ${days === 0 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                {days === 0 ? 'TODAY' : <><AnimatedNumber value={days} /> days</>}
              </p>
            </Card>
            </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
