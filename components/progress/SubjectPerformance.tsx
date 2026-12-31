import { ArrowDownRight, ArrowUpRight, MoveRight } from 'lucide-react';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { Reveal } from '@/components/ui/motion/Reveal';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { SectionHeading } from '@/components/ui/SectionHeading';
import type { SubjectProgress } from '@/lib/types';
import { getSubjectTheme } from '@/lib/subjectTheme';

interface SubjectPerformanceProps {
  subjects: SubjectProgress[];
}

function AccuracyRing({ accuracy, color }: { accuracy: number; color: string }) {
  const safeAccuracy = Math.min(100, Math.max(0, accuracy));
  const circumference = 2 * Math.PI * 25;
  return (
    <div className="relative h-16 w-16 shrink-0" role="progressbar" aria-label="Subject accuracy" aria-valuenow={safeAccuracy} aria-valuemin={0} aria-valuemax={100}>
      <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="32" cy="32" r="25" fill="none" stroke="#e7e5df" strokeWidth="5" />
        <circle cx="32" cy="32" r="25" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={circumference * (1 - safeAccuracy / 100)} className="transition-[stroke-dashoffset] duration-700 ease-out" />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold text-ink"><AnimatedNumber value={safeAccuracy} />%</span>
    </div>
  );
}

export function SubjectPerformance({ subjects }: SubjectPerformanceProps) {
  return (
    <section aria-label="Subject-wise performance">
      <SectionHeading title="Subject performance" subtitle="Accuracy and chapter progress at a glance." />
      {subjects.length === 0 ? (
        <EmptyState title="No subject data yet" description="Subject performance will appear here as you study." className="mt-4 rounded-card border border-hairline bg-white" />
      ) : (
        <div className="mt-4 grid gap-3">
          {subjects.map((subject, index) => {
            const theme = getSubjectTheme(subject.subject);
            const SubjectIcon = theme.Icon;
            const isUp = subject.trend === 'up';
            const isDown = subject.trend === 'down';
            const TrendIcon = isUp ? ArrowUpRight : isDown ? ArrowDownRight : MoveRight;
            const trendLabel = isUp ? 'Improving' : isDown ? 'Needs attention' : 'Steady';
            const trendClass = isUp ? 'bg-emerald-50 text-forest' : isDown ? 'bg-amber-50 text-amber-900' : 'bg-paper-muted text-stone';

            return (
              <Reveal key={subject.id} delay={index * 0.04}>
                <Card className={`relative overflow-hidden p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sage/30 hover:shadow-md sm:p-5 ${theme.glow}`}>
                  <span aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${theme.gradient}`} />
                  <div className="flex items-center gap-3">
                    <div className="relative"><AccuracyRing accuracy={subject.accuracy} color={theme.color} /><span className={`absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white ${theme.background} ${theme.text}`}><SubjectIcon className="h-3 w-3" aria-hidden="true" /></span></div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="break-words font-semibold text-ink">{subject.subject}</h3>
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${trendClass}`}>
                          <TrendIcon className="h-3.5 w-3.5" aria-hidden="true" /> {trendLabel}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-stone">{subject.chaptersCompleted} of {subject.chaptersTotal} chapters</p>
                      <ProgressBar value={subject.chaptersCompleted} target={subject.chaptersTotal} className="mt-2" />
                    </div>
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
