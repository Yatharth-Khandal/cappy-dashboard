'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ListTodo } from 'lucide-react';
import type { Priority } from '@/lib/types';
import { Card } from '@/components/ui/Card';
import { ConfettiBurst } from '@/components/ui/motion/ConfettiBurst';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { TiltCard } from '@/components/ui/motion/TiltCard';
import { useToast } from '@/components/ui/ToastProvider';
import { getSubjectTheme } from '@/lib/subjectTheme';

interface PriorityListProps {
  initialPriorities: Priority[];
}

export function PriorityList({ initialPriorities }: PriorityListProps) {
  const [priorities, setPriorities] = useState(initialPriorities);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [celebration, setCelebration] = useState(0);
  const reduceMotion = useReducedMotion();
  const notify = useToast();

  async function updatePriority(id: string, newValue: boolean): Promise<void> {
    const previousValue = !newValue;
    setPriorities((currentPriorities) => currentPriorities.map((priority) => (
      priority.id === id ? { ...priority, completed: newValue } : priority
    )));
    setError(null);
    setSavingId(id);

    try {
      const response = await fetch(`/api/priorities/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ completed: newValue }),
      });

      if (!response.ok) {
        setPriorities((currentPriorities) => currentPriorities.map((priority) => (
          priority.id === id ? { ...priority, completed: previousValue } : priority
        )));
        setError('Could not update that priority. Please try again.');
        notify('Could not save that priority.', 'error');
      } else {
        notify(newValue ? 'Priority marked complete.' : 'Priority reopened.', 'success');
        if (newValue) setCelebration((current) => current + 1);
      }
    } catch {
      setPriorities((currentPriorities) => currentPriorities.map((priority) => (
        priority.id === id ? { ...priority, completed: previousValue } : priority
      )));
      setError('Could not update that priority. Please try again.');
      notify('Could not save that priority.', 'error');
    } finally {
      setSavingId(null);
    }
  }

  const orderedPriorities = [...priorities].sort((first, second) => Number(first.completed) - Number(second.completed) || first.order - second.order);

  return (
    <section aria-label="Today's priorities">
      <ConfettiBurst fire={celebration} />
      <SectionHeading title="Today’s priorities" subtitle="Choose a small next step and keep moving." className="mb-4" />
      {priorities.length === 0 ? (
        <EmptyState title="No priorities for today" className="rounded-xl border border-hairline bg-white" />
      ) : (
        <div className="grid gap-3" aria-live="polite">
          <AnimatePresence initial={false}>
            {orderedPriorities.map((priority, index) => {
              const theme = getSubjectTheme(priority.subject);
              const SubjectIcon = theme.Icon;
              return (
              <motion.div
                key={priority.id}
                layout
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, scale: 0.98 }}
                transition={{ duration: reduceMotion ? 0 : 0.28, delay: reduceMotion ? 0 : Math.min(index * 0.035, 0.2) }}
              >
                <TiltCard className="h-full">
                <Card className={`relative flex min-h-[82px] items-center gap-3 overflow-hidden p-4 transition-colors duration-300 ${priority.completed ? 'bg-paper-muted/80' : 'hover:border-sage/30 hover:bg-white'}`}>
                  <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 bg-gradient-to-b ${theme.gradient}`} />
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={priority.completed}
                    aria-label={`Mark ${priority.chapter} as ${priority.completed ? 'incomplete' : 'complete'}`}
                    disabled={savingId === priority.id}
                    onClick={() => void updatePriority(priority.id, !priority.completed)}
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 ${priority.completed ? 'border-forest bg-forest text-white' : 'border-hairline bg-white text-transparent hover:border-sage'}`}
                  >
                    <motion.svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
                      <motion.path d="m4 10 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" initial={false} animate={{ pathLength: priority.completed ? 1 : 0 }} transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }} />
                    </motion.svg>
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`relative w-fit max-w-full break-words font-semibold transition-colors ${priority.completed ? 'text-stone' : 'text-ink'}`}>
                      {priority.chapter}
                      <motion.span aria-hidden="true" className="absolute left-0 top-1/2 h-px w-full origin-left bg-stone/70" initial={false} animate={{ scaleX: priority.completed ? 1 : 0 }} transition={{ duration: reduceMotion ? 0 : 0.28 }} />
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-stone">
                      <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${theme.background} ${theme.text}`}><SubjectIcon className="h-3.5 w-3.5" aria-hidden="true" />{priority.subject}</span>
                      <span aria-hidden="true">·</span> {priority.estimatedMinutes} min
                    </p>
                  </div>
                  {priority.completed ? <Check className="h-5 w-5 shrink-0 text-forest" aria-hidden="true" /> : <ListTodo className="h-5 w-5 shrink-0 text-stone/60" aria-hidden="true" />}
                </Card>
                </TiltCard>
              </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
      {error !== null ? <p className="mt-3 text-sm font-medium text-rose-700" role="alert">{error}</p> : null}
    </section>
  );
}
