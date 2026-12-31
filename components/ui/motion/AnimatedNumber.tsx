'use client';

import { animate, useMotionValue, useMotionValueEvent, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';

interface AnimatedNumberProps {
  value: number;
  className?: string;
}

export function AnimatedNumber({ value, className }: AnimatedNumberProps) {
  const motionValue = useMotionValue(value);
  const [displayValue, setDisplayValue] = useState(Math.round(value));
  const reduceMotion = useReducedMotion();

  useMotionValueEvent(motionValue, 'change', (latestValue) => {
    setDisplayValue(Math.round(latestValue));
  });

  useEffect(() => {
    if (reduceMotion) {
      motionValue.set(value);
      setDisplayValue(Math.round(value));
      return;
    }
    const animation = animate(motionValue, value, { duration: 0.65, ease: 'easeOut' });
    return () => animation.stop();
  }, [motionValue, reduceMotion, value]);

  return <span className={cn(className)}>{new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(displayValue)}</span>;
}