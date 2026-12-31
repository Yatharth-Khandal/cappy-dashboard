import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { Reveal } from '@/components/ui/motion/Reveal';
import type { Goal } from '@/lib/types';

interface DailyGoalsProps {
  goals: Goal[];
  className?: string;
}

export function DailyGoals({ goals, className = '' }: DailyGoalsProps) {
  return (
    <section className={className}>
      <SectionHeading title="Your goals" subtitle="Small steps add up." />
      {goals.length === 0 ? (
        <EmptyState title="No goals set" description="Set a small target to give today a little shape." className="mt-3 rounded-card border border-hairline bg-white" />
      ) : (
        <div className="mt-3 grid gap-3">
          {goals.map((goal, index) => (
            <Reveal key={goal.id} delay={index * 0.045}>
            <Card className="h-full p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sage/30 hover:shadow-md">
              <div className="flex items-center gap-4">
                <ProgressRing value={goal.target <= 0 ? 0 : goal.current / goal.target * 100} size={62} strokeWidth={5} label={`${goal.title} progress`} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-medium text-ink">{goal.title}</h3>
                  <p className="mt-1 text-sm text-stone"><AnimatedNumber value={goal.current} /> / <AnimatedNumber value={goal.target} /> {goal.unit}</p>
                  <span className="mt-2 inline-flex rounded-full bg-paper-muted px-2.5 py-1 text-xs font-medium text-stone">{goal.period}</span>
                </div>
              </div>
            </Card>
            </Reveal>
          ))}
        </div>
      )}
    </section>
  );
}
