'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { SpotlightCard } from '@/components/ui/motion/SpotlightCard';
import { MagneticButton } from '@/components/ui/motion/MagneticButton';

interface StartBuildingCTAProps {
  className?: string;
}

export function StartBuildingCTA({ className = '' }: StartBuildingCTAProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section className={className} aria-label="Start a focus session">
      <MagneticButton className="h-full">
        <motion.div className="h-full" whileHover={reduceMotion ? undefined : { y: -3 }} transition={{ duration: 0.2, ease: 'easeOut' }}>
          <SpotlightCard className="h-full border-forest bg-forest text-paper shadow-card">
            <div className="flex h-full min-h-[220px] flex-col justify-between gap-7 p-6 sm:p-7">
              <div>
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium text-paper/85">
                  <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" /> Make room for a good hour
                </div>
                <h2 className="font-serif text-3xl font-medium tracking-tight text-paper sm:text-4xl">Start Building</h2>
                <p className="mt-2 text-sm leading-relaxed text-paper/75 sm:text-base">Begin a focus session</p>
              </div>
              <Link href="/start-building" className="group/link inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-full bg-paper px-5 py-3 text-sm font-semibold text-forest transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-paper focus-visible:ring-offset-2 focus-visible:ring-offset-forest">
                Start a session
                <motion.span aria-hidden="true" animate={{ x: 0 }} whileHover={{ x: 3 }} transition={{ duration: 0.18 }} className="inline-flex group-hover/link:translate-x-0.5">
                  <ArrowRight className="h-4 w-4" />
                </motion.span>
              </Link>
            </div>
          </SpotlightCard>
        </motion.div>
      </MagneticButton>
    </section>
  );
}
