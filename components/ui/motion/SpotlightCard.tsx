'use client';

import type { CSSProperties, PointerEvent, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
}

export function SpotlightCard({ children, className }: SpotlightCardProps) {
  function updatePointer(event: PointerEvent<HTMLDivElement>): void {
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 100;
    const y = ((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 100;
    event.currentTarget.style.setProperty('--mx', `${x}%`);
    event.currentTarget.style.setProperty('--my', `${y}%`);
  }

  return (
    <div
      className={cn('group relative isolate overflow-hidden rounded-3xl border border-white/75 bg-white/75 shadow-card backdrop-blur-xl', className)}
      style={{ '--mx': '50%', '--my': '50%' } as CSSProperties}
      onPointerMove={updatePointer}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: 'radial-gradient(420px circle at var(--mx) var(--my), rgba(47, 111, 82, 0.09), transparent 48%)' }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
