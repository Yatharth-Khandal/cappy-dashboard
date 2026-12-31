'use client';

import { motion, useReducedMotion } from 'framer-motion';

export function GradientMesh() {
  const reduceMotion = useReducedMotion();

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <motion.div
        className="absolute -left-48 -top-48 h-[34rem] w-[34rem] rounded-full blur-[110px]"
        style={{ background: 'radial-gradient(circle, rgb(79 70 229 / 26%), rgb(124 58 237 / 12%) 42%, transparent 72%)' }}
        animate={reduceMotion ? {} : { x: [0, 50, -20, 0], y: [0, 30, 55, 0], scale: [1, 1.08, 0.96, 1] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -right-52 top-[14%] h-[38rem] w-[38rem] rounded-full blur-[120px]"
        style={{ background: 'radial-gradient(circle, rgb(6 182 212 / 22%), rgb(16 185 129 / 10%) 46%, transparent 72%)' }}
        animate={reduceMotion ? {} : { x: [0, -55, 12, 0], y: [0, 28, -35, 0], scale: [1, 0.94, 1.1, 1] }}
        transition={{ duration: 36, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute -bottom-64 left-[18%] h-[38rem] w-[42rem] rounded-full blur-[130px]"
        style={{ background: 'radial-gradient(circle, rgb(244 63 94 / 10%), rgb(245 158 11 / 12%) 40%, transparent 72%)' }}
        animate={reduceMotion ? {} : { x: [0, 40, -35, 0], y: [0, -32, -12, 0], scale: [1, 1.04, 0.94, 1] }}
        transition={{ duration: 32, repeat: Infinity, ease: 'easeInOut' }}
      />
    </div>
  );
}
