'use client';

import { useEffect, useState, type PointerEvent, type ReactNode } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { cn } from '@/lib/cn';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

export function MagneticButton({ children, className, strength = 4 }: MagneticButtonProps) {
  const reduceMotion = useReducedMotion();
  const [coarsePointer, setCoarsePointer] = useState(true);
  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const x = useSpring(targetX, { stiffness: 180, damping: 18, mass: 0.35 });
  const y = useSpring(targetY, { stiffness: 180, damping: 18, mass: 0.35 });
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
    const offsetX = (event.clientX - (bounds.left + bounds.width / 2)) / Math.max(1, bounds.width / 2);
    const offsetY = (event.clientY - (bounds.top + bounds.height / 2)) / Math.max(1, bounds.height / 2);
    targetX.set(offsetX * strength);
    targetY.set(offsetY * strength);
  }

  function resetPosition(): void {
    targetX.set(0);
    targetY.set(0);
  }

  return (
    <motion.div className={cn('relative', className)} style={{ x, y }} onPointerMove={handlePointerMove} onPointerLeave={resetPosition}>
      {children}
    </motion.div>
  );
}
