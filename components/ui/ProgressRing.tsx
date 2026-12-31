'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useId } from 'react';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { cn } from '@/lib/cn';

interface ProgressRingProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
  label?: string;
  gradient?: string;
}

export function ProgressRing({ value, size = 88, strokeWidth = 7, className, label = 'Progress', gradient = 'progress-ring-gradient' }: ProgressRingProps) {
  const reduceMotion = useReducedMotion();
  const percentage = Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0;
  const center = size / 2;
  const ringId = `progress-${useId().replace(/:/g, '')}-${gradient}`;
  const radius = Math.max(1, (size - strokeWidth) / 2);
  const circumference = 2 * Math.PI * radius;

  return (
    <div className={cn('relative shrink-0', className)} style={{ width: size, height: size }} role="progressbar" aria-label={label} aria-valuenow={percentage} aria-valuemin={0} aria-valuemax={100}>
      <svg viewBox={`0 0 ${size} ${size}`} className="h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={ringId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4f46e5" />
            <stop offset="52%" stopColor="#7c3aed" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
        <circle cx={center} cy={center} r={radius} fill="none" stroke="rgb(224 229 251)" strokeWidth={strokeWidth} />
        <motion.circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#${ringId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: circumference * (1 - percentage / 100) }}
          transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums text-ink">
        <AnimatedNumber value={Math.round(percentage)} /><span className="text-[0.65em]">%</span>
      </span>
    </div>
  );
}
