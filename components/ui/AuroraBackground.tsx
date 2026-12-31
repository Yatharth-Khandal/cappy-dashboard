'use client';

import { motion, useReducedMotion } from 'framer-motion';

const orbs = [
  { className: '-left-56 -top-60 h-[38rem] w-[38rem]', color: 'rgba(79, 70, 229, 0.24)', duration: 34, x: [0, 56, -18, 0], y: [0, 36, 58, 0] },
  { className: '-right-56 top-[12%] h-[42rem] w-[42rem]', color: 'rgba(6, 182, 212, 0.2)', duration: 39, x: [0, -58, 16, 0], y: [0, 34, -38, 0] },
  { className: 'bottom-[-24rem] left-[12%] h-[40rem] w-[46rem]', color: 'rgba(16, 185, 129, 0.13)', duration: 36, x: [0, 46, -36, 0], y: [0, -34, -14, 0] },
  { className: 'right-[20%] top-[42%] h-[30rem] w-[30rem]', color: 'rgba(244, 63, 94, 0.09)', duration: 42, x: [0, -34, 25, 0], y: [0, 30, 4, 0] },
];

export function AuroraBackground() {
  const reduceMotion = useReducedMotion();

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="mesh-grid absolute inset-0 opacity-60" />
      {orbs.map((orb, index) => (
        <motion.div
          key={orb.className}
          className={`absolute rounded-full blur-[115px] ${orb.className}`}
          style={{ background: `radial-gradient(circle, ${orb.color}, transparent 68%)` }}
          animate={reduceMotion ? undefined : { x: orb.x, y: orb.y, scale: [1, index % 2 === 0 ? 1.07 : 0.95, 1] }}
          transition={{ duration: orb.duration, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}
