import type { LucideIcon } from 'lucide-react';
import { VisualCard } from '@/components/ui/VisualCard';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { cn } from '@/lib/cn';

type StatAccent = 'indigo' | 'cyan' | 'emerald' | 'amber' | 'rose';

interface StatPillProps {
  icon: LucideIcon;
  value: number;
  suffix?: string;
  label: string;
  detail?: string;
  accent?: StatAccent;
  className?: string;
}

const accents: Record<StatAccent, string> = {
  indigo: 'from-indigo-600 to-violet-600 shadow-indigo-500/20',
  cyan: 'from-cyan-500 to-indigo-500 shadow-cyan-500/20',
  emerald: 'from-emerald-500 to-cyan-500 shadow-emerald-500/20',
  amber: 'from-amber-400 to-rose-500 shadow-amber-500/20',
  rose: 'from-rose-500 to-violet-600 shadow-rose-500/20',
};

export function StatPill({ icon: Icon, value, suffix = '', label, detail, accent = 'indigo', className }: StatPillProps) {
  return (
    <VisualCard className={cn('h-full', className)} surfaceClassName="flex h-full items-center gap-3 rounded-[calc(1.5rem-1px)] p-4 sm:gap-4 sm:p-5">
      <span className={cn('flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg', accents[accent])}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block truncate font-serif text-3xl font-medium leading-none tracking-tight text-ink sm:text-4xl"><AnimatedNumber value={value} />{suffix}</span>
        <span className="mt-1 block text-sm font-bold text-indigo-950">{label}</span>
        {detail ? <span className="mt-0.5 block truncate text-xs text-stone">{detail}</span> : null}
      </span>
    </VisualCard>
  );
}
