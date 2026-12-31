'use client';

import { useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/cn';

interface VisualCardProps {
  children: ReactNode;
  className?: string;
  surfaceClassName?: string;
  gradient?: string;
  glow?: boolean;
}

export function VisualCard({ children, className, surfaceClassName, gradient = 'from-indigo-400/80 via-cyan-300/70 to-rose-300/70', glow = true }: VisualCardProps) {
  const reduceMotion = useReducedMotion();
  const [pointer, setPointer] = useState({ x: 50, y: 50 });

  function updatePointer(event: PointerEvent<HTMLDivElement>): void {
    if (event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setPointer({
      x: ((event.clientX - bounds.left) / Math.max(bounds.width, 1)) * 100,
      y: ((event.clientY - bounds.top) / Math.max(bounds.height, 1)) * 100,
    });
  }

  const spotlightStyle = { '--spot-x': `${pointer.x}%`, '--spot-y': `${pointer.y}%` } as CSSProperties;

  return (
    <motion.div
      className={cn('group relative rounded-3xl p-px', glow && 'shadow-lg shadow-indigo-500/10', className)}
      style={spotlightStyle}
      onPointerMove={updatePointer}
      whileHover={reduceMotion ? undefined : { y: -3, scale: 1.005 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
    >
      <div aria-hidden="true" className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${gradient}`} />
      <div className={cn('relative h-full overflow-hidden rounded-[calc(1.5rem-1px)] border border-white/75 bg-white/75 backdrop-blur-2xl', surfaceClassName)}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100" style={{ background: 'radial-gradient(360px circle at var(--spot-x) var(--spot-y), rgb(255 255 255 / 68%), transparent 54%)' }} />
        <div className="relative z-10 h-full">{children}</div>
      </div>
    </motion.div>
  );
}
