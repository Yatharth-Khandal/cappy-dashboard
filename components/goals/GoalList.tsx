'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Minus, Plus } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { ConfettiBurst } from '@/components/ui/motion/ConfettiBurst';
import { useToast } from '@/components/ui/ToastProvider';
import type { Goal } from '@/lib/types';

interface GoalListProps {
  initialGoals: Goal[];
}

function GoalProgressRing({ current, target }: { current: number; target: number }) {
  const reduceMotion = useReducedMotion();
  const safeTarget = Math.max(0, target);
  const percentage = safeTarget === 0 ? 0 : Math.min(100, Math.max(0, (current / safeTarget) * 100));
  const circumference = 2 * Math.PI * 38;

  return (
    <div className="relative h-24 w-24 shrink-0" role="progressbar" aria-label="Goal progress" aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
      <svg viewBox="0 0 96 96" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="48" cy="48" r="38" fill="none" stroke="#e7e5df" strokeWidth="7" />
        <motion.circle
          cx="48"
          cy="48"
          r="38"
          fill="none"
          stroke={percentage >= 100 && safeTarget > 0 ? '#1f4d3a' : '#2f6f52'}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: circumference * (1 - percentage / 100) }}
          transition={{ duration: reduceMotion ? 0 : 0.55, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-semibold tabular-nums text-ink">{Math.round(percentage)}%</span>
    </div>
  );
}

export function GoalList({ initialGoals }: GoalListProps) {
  const [goals, setGoals] = useState(initialGoals);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<{ id: string; message: string } | null>(null);
  const [celebration, setCelebration] = useState(0);
  const [celebratedIds, setCelebratedIds] = useState<string[]>([]);
  const reduceMotion = useReducedMotion();
  const notify = useToast();

  async function updateGoal(goal: Goal, amount: number): Promise<void> {
    if (savingId !== null) return;
    const previousCurrent = goal.current;
    const upperBound = Math.max(0, goal.target);
    const nextCurrent = Math.min(upperBound, Math.max(0, previousCurrent + amount));
    if (nextCurrent === previousCurrent) return;

    setGoals((currentGoals) => currentGoals.map((item) => (
      item.id === goal.id ? { ...item, current: nextCurrent } : item
    )));
    setSavingId(goal.id);
    setError(null);

    try {
      const response = await fetch(`/api/goals/${goal.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ current: nextCurrent }),
      });

      if (!response.ok) {
        setGoals((currentGoals) => currentGoals.map((item) => (
          item.id === goal.id ? { ...item, current: previousCurrent } : item
        )));
        setError({ id: goal.id, message: 'Could not update this goal. Please try again.' });
        notify('Could not save that goal update.', 'error');
        return;
      }

      notify('Goal progress updated.', 'success');

      if (upperBound > 0 && previousCurrent < upperBound && nextCurrent === upperBound) {
        setCelebratedIds((currentIds) => currentIds.includes(goal.id) ? currentIds : [...currentIds, goal.id]);
        setCelebration((current) => current + 1);
      } else if (nextCurrent < upperBound) {
        setCelebratedIds((currentIds) => currentIds.filter((id) => id !== goal.id));
      }
    } catch {
      setGoals((currentGoals) => currentGoals.map((item) => (
        item.id === goal.id ? { ...item, current: previousCurrent } : item
      )));
      setError({ id: goal.id, message: 'Could not update this goal. Please try again.' });
      notify('Could not save that goal update.', 'error');
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section aria-label="Your goals">
      <ConfettiBurst fire={celebration} />
      {goals.length === 0 ? (
        <EmptyState title="No goals yet" description="When you set a goal, it will show up here." className="rounded-card border border-hairline bg-white" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <AnimatePresence initial={false}>
            {goals.map((goal, index) => {
              const safeTarget = Math.max(0, goal.target);
              const complete = safeTarget > 0 && goal.current >= safeTarget;

              return (
                <motion.div
                  key={goal.id}
                  layout
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={{ duration: reduceMotion ? 0 : 0.3, delay: reduceMotion ? 0 : index * 0.04 }}
                >
                  <Card className={`h-full p-5 transition-colors sm:p-6 ${complete ? 'border-emerald-200 bg-emerald-50/30' : 'hover:border-sage/30'}`}>
                    <div className="flex items-start gap-4">
                      <GoalProgressRing current={goal.current} target={goal.target} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="break-words font-serif text-xl font-medium leading-snug text-ink">{goal.title}</h2>
                            <p className="mt-1 text-sm text-stone">{goal.period}</p>
                          </div>
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-paper-muted px-2.5 py-1 text-xs font-medium text-stone">
                            <AnimatedNumber value={goal.current} /> / <AnimatedNumber value={safeTarget} /> {goal.unit}
                          </span>
                        </div>
                        {celebratedIds.includes(goal.id) ? (
                          <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2">
                            <CappyMascot expression="celebrate" size={62} />
                            <p className="text-sm font-medium text-forest">Goal reached. Cappy is proud of you!</p>
                          </div>
                        ) : null}
                      </div>
                    </div>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-hairline/70 pt-4">
                      <p className="text-sm text-stone">{complete ? <span className="inline-flex items-center gap-1 font-medium text-forest"><Check className="h-4 w-4" aria-hidden="true" /> Complete</span> : 'Keep going, one step at a time.'}</p>
                      <div className="flex items-center gap-2" role="group" aria-label={`Update ${goal.title}`}>
                        <Button type="button" size="sm" variant="secondary" disabled={savingId !== null || goal.current <= 0} onClick={() => void updateGoal(goal, -1)} className="min-h-10 min-w-10 gap-1 px-3" aria-label={`Decrease ${goal.title} by 1`}>
                          <Minus className="h-4 w-4" aria-hidden="true" /> <span>-1</span>
                        </Button>
                        <Button type="button" size="sm" variant="secondary" disabled={savingId !== null || goal.current >= safeTarget} onClick={() => void updateGoal(goal, 1)} className="min-h-10 min-w-10 gap-1 px-3" aria-label={`Increase ${goal.title} by 1`}>
                          <Plus className="h-4 w-4" aria-hidden="true" /> <span>+1</span>
                        </Button>
                        <Button type="button" size="sm" variant="primary" disabled={savingId !== null || goal.current >= safeTarget} onClick={() => void updateGoal(goal, 5)} className="min-h-10 gap-1 px-3" aria-label={`Increase ${goal.title} by 5`}>
                          <Plus className="h-4 w-4" aria-hidden="true" /> <span>+5</span>
                        </Button>
                      </div>
                    </div>
                    {error?.id === goal.id ? <p className="mt-3 text-sm font-medium text-rose-700" role="alert">{error.message}</p> : null}
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
