'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Clock3, X } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { SpotlightCard } from '@/components/ui/motion/SpotlightCard';
import type { StudySession } from '@/lib/types';

type SessionFilter = 'all' | 'achieved' | 'missed';
type TimelineSession = Omit<StudySession, 'startedAt'> & { startedAtLabel: string };

interface SessionTimelineProps {
  sessions: TimelineSession[];
}

const filters: { id: SessionFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'achieved', label: 'Achieved' },
  { id: 'missed', label: 'Missed' },
];

export function SessionTimeline({ sessions }: SessionTimelineProps) {
  const [activeFilter, setActiveFilter] = useState<SessionFilter>('all');
  const filteredSessions = sessions.filter((session) => (
    activeFilter === 'all' || session.objectiveAchieved === (activeFilter === 'achieved')
  ));

  return (
    <section aria-label="Session history">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeading title="Session history" subtitle="Your study sessions, collected over time." />
        <div role="group" aria-label="Filter session history" className="inline-flex w-fit rounded-full border border-hairline bg-white p-1 shadow-sm">
          {filters.map((filter) => (
            <button
              key={filter.id}
              type="button"
              aria-pressed={activeFilter === filter.id}
              onClick={() => setActiveFilter(filter.id)}
              className={`relative rounded-full px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-1 sm:px-4 ${activeFilter === filter.id ? 'text-white' : 'text-stone hover:text-ink'}`}
            >
              {activeFilter === filter.id ? <motion.span layoutId="session-filter-pill" className="absolute inset-0 rounded-full bg-forest" transition={{ type: 'spring', stiffness: 420, damping: 34 }} /> : null}
              <span className="relative z-10">{filter.label}</span>
            </button>
          ))}
        </div>
      </div>

      {sessions.length === 0 ? (
        <EmptyState title="No sessions yet" description="Your completed focus sessions will appear here." className="mt-4 rounded-card border border-hairline bg-white" />
      ) : filteredSessions.length === 0 ? (
        <EmptyState
          title={activeFilter === 'achieved' ? 'No achieved sessions yet' : 'No missed sessions'}
          description={activeFilter === 'achieved' ? 'Sessions you mark as achieved will appear here.' : 'Every session is on track so far.'}
          className="mt-4 rounded-card border border-hairline bg-white"
        />
      ) : (
        <ol className="relative mt-5 grid gap-3 before:absolute before:bottom-5 before:left-[19px] before:top-5 before:w-px before:bg-hairline sm:gap-4">
          <AnimatePresence initial={false} mode="popLayout">
            {filteredSessions.map((session, index) => (
              <motion.li
                key={session.id}
                layout
                initial={{ opacity: 0, x: -18 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 16, height: 0, marginBottom: 0 }}
                transition={{ duration: 0.28, delay: Math.min(index * 0.035, 0.18), ease: [0.22, 1, 0.36, 1] }}
                className="relative flex min-w-0 items-start gap-3"
              >
                <span className={`relative z-10 mt-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-4 border-paper ${session.objectiveAchieved ? 'bg-forest text-white' : 'bg-amber-100 text-amber-900'}`}>
                  {session.objectiveAchieved ? <Check className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
                </span>
                <SpotlightCard className="min-w-0 flex-1 transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
                  <article className="min-w-0 p-4 sm:p-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-ink">{session.subject}</h3>
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${session.objectiveAchieved ? 'bg-emerald-50 text-forest' : 'bg-amber-50 text-amber-900'}`}>
                            {session.objectiveAchieved ? 'Achieved' : 'Missed'}
                          </span>
                        </div>
                        <p className="mt-2 break-words text-sm leading-relaxed text-stone">{session.objective}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1.5 text-sm text-stone">
                        <Clock3 className="h-4 w-4" aria-hidden="true" /> {session.durationMinutes} min
                      </span>
                    </div>
                    <p className="mt-3 text-xs text-stone">{session.startedAtLabel}</p>
                  </article>
                </SpotlightCard>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </section>
  );
}
