import { ArrowDown, ArrowUp, MoveRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { Reveal } from '@/components/ui/motion/Reveal';
import { TiltCard } from '@/components/ui/motion/TiltCard';
import type { SubjectProgress } from '@/lib/types';
import { getSubjectTheme } from '@/lib/subjectTheme';

interface SubjectProgressGridProps {
  subjects: SubjectProgress[];
  className?: string;
}

export function SubjectProgressGrid({ subjects, className = '' }: SubjectProgressGridProps) {
  return (
    <section className={className}>
      <SectionHeading title="Subject progress" subtitle="Keep an eye on your learning momentum." />
      {subjects.length === 0 ? (
        <EmptyState title="No subjects tracked" description="Subject progress appears as you build your study rhythm." className="mt-3 rounded-card border border-hairline bg-white" />
      ) : (
        <div className="mt-3 grid gap-3">
          {subjects.map((subject, index) => {
            const theme = getSubjectTheme(subject.subject);
            const SubjectIcon = theme.Icon;
            const TrendIcon = subject.trend === 'up' ? ArrowUp : subject.trend === 'down' ? ArrowDown : MoveRight;
            const trendLabel = subject.trend === 'up' ? 'Improving' : subject.trend === 'down' ? 'Declining' : 'Steady';
            const trendColor = subject.trend === 'up' ? 'text-forest bg-emerald-50' : subject.trend === 'down' ? 'text-amber-900 bg-amber-50' : 'text-stone bg-paper-muted';

            return (
              <Reveal key={subject.id} delay={index * 0.045}>
              <TiltCard className="h-full">
              <Card className={`relative overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sage/30 hover:shadow-md ${theme.glow}`}>
                <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${theme.gradient}`} />
                <div className="flex items-center justify-between gap-3">
                  <h3 className="flex min-w-0 items-center gap-2 font-medium text-ink"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.background} ${theme.text}`}><SubjectIcon className="h-4 w-4" aria-hidden="true" /></span>{subject.subject}</h3>
                  <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${trendColor}`}>
                    <TrendIcon className="h-4 w-4" aria-hidden="true" /> {trendLabel}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between text-sm text-stone">
                  <span>Chapters</span>
                  <span><AnimatedNumber value={subject.chaptersCompleted} /> / <AnimatedNumber value={subject.chaptersTotal} /></span>
                </div>
                <ProgressBar value={subject.chaptersCompleted} target={subject.chaptersTotal} className="mt-2" />
                <p className="mt-3 text-sm text-stone">Accuracy <span className="font-semibold text-ink"><AnimatedNumber value={subject.accuracy} />%</span></p>
              </Card>
              </TiltCard>
              </Reveal>
            );
          })}
        </div>
      )}
    </section>
  );
}
