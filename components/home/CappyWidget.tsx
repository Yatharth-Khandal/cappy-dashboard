'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Flame, Sparkles } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Card } from '@/components/ui/Card';
import { ConfettiBurst } from '@/components/ui/motion/ConfettiBurst';
import { ProgressRing } from '@/components/ui/ProgressRing';
import type { CappyState } from '@/lib/types';

interface CappyWidgetProps {
  cappy: CappyState | null;
  className?: string;
}

export function CappyWidget({ cappy, className = '' }: CappyWidgetProps) {
  const [celebration, setCelebration] = useState(0);
  const [status, setStatus] = useState('');
  const lastCelebration = useRef(0);
  const statusTimeout = useRef<number | null>(null);

  useEffect(() => () => {
    if (statusTimeout.current !== null) window.clearTimeout(statusTimeout.current);
  }, []);

  if (cappy === null) return null;

  function celebrate() {
    const now = Date.now();
    if (now - lastCelebration.current < 1200) return;
    lastCelebration.current = now;
    setCelebration((current) => current + 1);
    setStatus('Cappy cheers you on! +5 XP');
    if (statusTimeout.current !== null) window.clearTimeout(statusTimeout.current);
    statusTimeout.current = window.setTimeout(() => setStatus(''), 1800);
  }

  const xpProgress = ((Math.max(0, cappy.xp) % 100) / 100) * 100;

  return (
    <Card className={`relative overflow-hidden border-emerald-100 bg-gradient-to-br from-emerald-50 to-lime-50 ${className}`}>
      <ConfettiBurst fire={celebration} />
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <div className="rounded-2xl">
          <CappyMascot expression="idle" interactive onPet={celebrate} />
        </div>
        <div className="min-w-0 flex-1 text-center sm:text-left">
          <p className="text-sm font-semibold uppercase tracking-wide text-emerald-800">Your study companion</p>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Cappy</h2>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-sm font-medium text-slate-700">
              <Sparkles className="h-4 w-4 text-amber-500" aria-hidden="true" /> Level {cappy.level} · {cappy.xp} XP
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-3 py-1 text-sm font-medium text-slate-700">
              <Flame className="h-4 w-4 text-orange-500" aria-hidden="true" /> {cappy.streak}-day streak
            </span>
          </div>
          <div className="mx-auto mt-3 flex max-w-sm items-center gap-2 sm:mx-0"><ProgressRing value={xpProgress} size={34} strokeWidth={4} label="XP toward next level" /><span className="text-xs font-medium text-emerald-900">Level progress · {Math.round(xpProgress)}/100 XP</span></div>
          <p className="mt-3 text-slate-700">{cappy.message}</p>
          <p className="mt-1 min-h-5 text-sm font-medium text-emerald-800" role="status" aria-live="polite">{status}</p>
          <Link href="/cappy" className="mt-2 inline-flex min-h-10 items-center gap-1 rounded-full bg-gradient-to-r from-emerald-700 to-cyan-700 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-emerald-700/15 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2">
            Visit Cappy <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </Card>
  );
}
