'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface ConfettiBurstProps {
  fire: boolean | number;
  onDone?: () => void;
}

const colors = ['#4f46e5', '#7c3aed', '#06b6d4', '#10b981', '#f59e0b', '#f43f5e'];

export function ConfettiBurst({ fire, onDone }: ConfettiBurstProps) {
  const reducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!fire) {
      setVisible(false);
      return;
    }
    if (reducedMotion) {
      setVisible(false);
      onDone?.();
      return;
    }
    setVisible(true);
    const timeoutId = window.setTimeout(() => {
      setVisible(false);
      onDone?.();
    }, 1400);
    return () => window.clearTimeout(timeoutId);
  }, [fire, onDone, reducedMotion]);

  if (!visible || reducedMotion) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {Array.from({ length: 32 }, (_, index) => {
        const angle = (index / 32) * Math.PI * 2;
        const distance = 90 + ((index * 37) % 180);
        const x = Math.cos(angle) * distance;
        const rise = Math.sin(angle) * distance - 95;
        return (
          <motion.span
            key={index}
            className="absolute left-1/2 top-1/2 block rounded-[2px]"
            style={{ width: 6 + (index % 3), height: 9 + (index % 4), backgroundColor: colors[index % colors.length] }}
            initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
            animate={{ x: [0, x * 0.62, x], y: [0, rise, rise + 180], rotate: [0, index % 2 === 0 ? 160 : -160, index % 2 === 0 ? 360 : -360], opacity: [1, 1, 0] }}
            transition={{ duration: 1.4, ease: 'easeOut', times: [0, 0.35, 1] }}
          />
        );
      })}
    </div>
  );
}
