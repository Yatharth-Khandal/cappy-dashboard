'use client';

import { useEffect, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { cn } from '@/lib/cn';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

export function TiltCard({ children, className, strength = 2.5 }: TiltCardProps) {
  const reduceMotion = useReducedMotion();
  const [coarsePointer, setCoarsePointer] = useState(true);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const rotateX = useSpring(targetX, { stiffness: 180, damping: 22, mass: 0.45 });
  const rotateY = useSpring(targetY, { stiffness: 180, damping: 22, mass: 0.45 });
  const enabled = !reduceMotion && !coarsePointer;

  useEffect(() => {
    const query = window.matchMedia('(pointer: coarse)');
    const update = () => setCoarsePointer(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!enabled) {
      targetX.set(0);
      targetY.set(0);
    }
  }, [enabled, targetX, targetY]);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>): void {
    if (!enabled || event.pointerType !== 'mouse') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const horizontal = (event.clientX - (bounds.left + bounds.width / 2)) / Math.max(1, bounds.width / 2);
    const vertical = (event.clientY - (bounds.top + bounds.height / 2)) / Math.max(1, bounds.height / 2);
    targetX.set(-vertical * strength);
    targetY.set(horizontal * strength);
    event.currentTarget.style.setProperty('--tilt-x', `${((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 100}%`);
    event.currentTarget.style.setProperty('--tilt-y', `${((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 100}%`);
  }

  function resetPosition(): void {
    targetX.set(0);
    targetY.set(0);
  }

  return (
    <div
      className={cn('group relative isolate [perspective:900px]', className)}
      style={{ '--tilt-x': '50%', '--tilt-y': '50%' } as CSSProperties}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPosition}
    >
      <motion.div className="relative z-0 h-full" style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}>
        {children}
      </motion.div>
      <div
        aria-hidden="true"
        className={cn('pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-200', enabled ? 'group-hover:opacity-100' : '')}
        style={{ background: 'radial-gradient(320px circle at var(--tilt-x) var(--tilt-y), rgba(47, 111, 82, 0.10), transparent 58%)' }}
      />
    </div>
  );
}
