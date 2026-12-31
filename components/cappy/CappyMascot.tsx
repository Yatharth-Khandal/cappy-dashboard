'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { useEffect, useState } from 'react';

export type CappyExpression = 'idle' | 'focus' | 'break' | 'celebrate' | 'sleepy' | 'proud';

interface CappyMascotProps {
  expression?: CappyExpression;
  size?: number;
  className?: string;
  interactive?: boolean;
  onPet?: () => void;
}

export function CappyMascot({ expression = 'idle', size = 140, className = '', interactive = false, onPet }: CappyMascotProps) {
  const reducedMotion = useReducedMotion();
  const [blink, setBlink] = useState(false);
  const [clicked, setClicked] = useState(false);
  const [xpVisible, setXpVisible] = useState(false);
  const shownExpression = clicked ? 'celebrate' : expression;

  useEffect(() => {
    if (reducedMotion) return;
    const intervalId = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 130);
    }, 3600);
    return () => window.clearInterval(intervalId);
  }, [reducedMotion]);

  useEffect(() => {
    if (!clicked) return;
    setXpVisible(true);
    const timeoutId = window.setTimeout(() => {
      setClicked(false);
      setXpVisible(false);
    }, 1200);
    return () => window.clearTimeout(timeoutId);
  }, [clicked]);

  const animation = reducedMotion ? {} : {
    idle: { y: [0, -2, 0], scaleY: [1, 1.015, 1], transition: { duration: 2.8, ease: 'easeInOut' as const, repeat: Infinity } },
    focus: { y: [0, -2, 0], scaleY: [1, 1.015, 1], rotate: [0, -1, 0], transition: { duration: 2.8, ease: 'easeInOut' as const, repeat: Infinity } },
    break: { rotate: [-1, 1, -1], transition: { duration: 4, ease: 'easeInOut' as const, repeat: Infinity } },
    celebrate: { y: [0, -12, 0], transition: { duration: 0.55, ease: 'easeOut' as const, repeat: Infinity } },
    sleepy: { y: [0, -1, 0], transition: { duration: 3, ease: 'easeInOut' as const, repeat: Infinity } },
    proud: { y: [0, -2, 0], scaleY: [1, 1.015, 1], transition: { duration: 2.8, ease: 'easeInOut' as const, repeat: Infinity } },
  }[shownExpression];

  return (
    <div className={`relative inline-flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size * 0.82 }}>
      {shownExpression === 'proud' ? <motion.div aria-hidden="true" className="absolute inset-2 rounded-full bg-amber-200/60 blur-xl" animate={reducedMotion ? {} : { opacity: [0.35, 0.7, 0.35], scale: [0.95, 1.05, 0.95] }} transition={{ duration: 2.5, repeat: Infinity }} /> : null}
      <motion.svg role="img" aria-label={`Cappy the capybara, ${shownExpression}`} viewBox="0 0 180 145" className="relative z-10 h-full w-full overflow-visible" animate={animation}>
        <defs>
          <linearGradient id="cappy-body-shade" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#e6aa70" /><stop offset="100%" stopColor="#a8633d" /></linearGradient>
          <linearGradient id="cappy-face-shade" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stopColor="#e7ad79" /><stop offset="100%" stopColor="#bb754a" /></linearGradient>
        </defs>
        {shownExpression === 'celebrate' ? [0, 1, 2, 3].map((i) => <motion.path key={i} d="M0 -4 1.4 -1.4 4 0 1.4 1.4 0 4 -1.4 1.4 -4 0 -1.4 -1.4Z" fill={['#f4b942', '#e77a53', '#7ab58a', '#8da7d8'][i]} transform={`translate(${35 + i * 31} ${28 + (i % 2) * 16})`} initial={{ opacity: 0, scale: 0 }} animate={reducedMotion ? { opacity: 0.8 } : { opacity: [0, 1, 0], scale: [0.4, 1, 0.5], y: [8, -8, -18] }} transition={{ duration: 1.1, delay: i * 0.12, repeat: Infinity, repeatDelay: 0.15 }} />) : null}
        <ellipse cx="90" cy="132" rx="63" ry="8" fill="#dce8d7" />
        <ellipse cx="88" cy="91" rx="57" ry="37" fill="url(#cappy-body-shade)" />
        <ellipse cx="122" cy="76" rx="32" ry="29" fill="url(#cappy-face-shade)" />
        <ellipse cx="75" cy="78" rx="22" ry="11" fill="#f4c28d" opacity="0.2" />
        <ellipse cx="123" cy="57" rx="16" ry="8" fill="#ffdcb1" opacity="0.28" />
        <ellipse cx="103" cy="50" rx="8" ry="12" fill="#b9794b" /><ellipse cx="103" cy="50" rx="3.5" ry="6" fill="#8e5638" />
        <ellipse cx="131" cy="49" rx="8" ry="12" fill="#b9794b" /><ellipse cx="131" cy="49" rx="3.5" ry="6" fill="#8e5638" />
        <ellipse cx="148" cy="78" rx="12" ry="9" fill="#78513d" />
        {shownExpression === 'sleepy' || shownExpression === 'celebrate' ? (
          <g stroke="#352b27" strokeWidth="2.5" strokeLinecap="round"><path d="M111 70q5 5 10 0" /><path d="M130 70q5 5 10 0" /></g>
        ) : (
          <g fill="#352b27"><motion.ellipse cx="116" cy="70" rx="2.3" ry="3" animate={blink ? { scaleY: 0.12 } : { scaleY: 1 }} transition={{ duration: 0.08 }} /><motion.ellipse cx="136" cy="70" rx="2.3" ry="3" animate={blink ? { scaleY: 0.12 } : { scaleY: 1 }} transition={{ duration: 0.08 }} /></g>
        )}
        {shownExpression === 'focus' ? <g stroke="#574535" strokeWidth="2.5" strokeLinecap="round"><path d="m111 64 8-2" /><path d="m132 62 8 2" /></g> : null}
        <path d="M56 116v12m20-10v10m38-10v10m18-13v13" stroke="#8b5638" strokeWidth="8" strokeLinecap="round" />
        {shownExpression === 'focus' ? <g fill="none" stroke="#526675" strokeWidth="5"><path d="M101 78V64a22 22 0 0 1 44 0v14" /><rect x="98" y="72" width="8" height="17" rx="4" fill="#718796" /><rect x="140" y="72" width="8" height="17" rx="4" fill="#718796" /></g> : null}
        {shownExpression === 'break' ? <g><path d="M154 74q12-10 17 0" fill="none" stroke="#f7f0e5" strokeWidth="2" strokeLinecap="round" /><path d="M162 64q5-6 0-10m7 10q5-6 0-10" fill="none" stroke="#c7a77f" strokeWidth="2" strokeLinecap="round" /></g> : null}
        {shownExpression === 'sleepy' ? <motion.text x="145" y="36" fill="#64748b" fontSize="13" fontWeight="700" animate={reducedMotion ? {} : { opacity: [0.3, 1, 0.3], y: [0, -8, -15] }} transition={{ duration: 2, repeat: Infinity }}>Zzz</motion.text> : null}
        {shownExpression === 'proud' ? <path d="M105 86q14 8 27 0" fill="none" stroke="#754631" strokeWidth="2" strokeLinecap="round" /> : null}
      </motion.svg>
      {interactive ? <button type="button" aria-label="Pet Cappy for a +5 XP reaction" onClick={() => { setClicked(true); onPet?.(); }} className="absolute inset-0 z-20 cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600" /> : null}
      {xpVisible ? <motion.span className="absolute right-0 top-0 z-30 rounded-full bg-amber-400 px-2 py-1 text-xs font-bold text-amber-950 shadow" initial={{ opacity: 0, y: 5 }} animate={{ opacity: [0, 1, 1, 0], y: -20 }} transition={{ duration: 1.2 }}>+5 XP</motion.span> : null}
    </div>
  );
}
