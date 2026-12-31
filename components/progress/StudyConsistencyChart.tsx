'use client';

import { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/SectionHeading';

export interface StudyDayPoint {
  dayLabel: string;
  fullLabel: string;
  minutes: number;
}

interface StudyConsistencyChartProps {
  days: StudyDayPoint[];
}

const chartLeft = 48;
const chartStep = 100;
const chartBaseline = 218;
const chartHeight = 150;

export function StudyConsistencyChart({ days }: StudyConsistencyChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();
  const maxMinutes = Math.max(1, ...days.map((day) => day.minutes));
  const points = days.map((day, index) => {
    const x = chartLeft + index * chartStep + 24;
    const safeMinutes = Math.max(0, day.minutes);
    const y = chartBaseline - (safeMinutes / maxMinutes) * chartHeight;
    return { x, y: Math.min(chartBaseline, Math.max(chartBaseline - chartHeight, y)), day, safeMinutes };
  });
  const areaPath = points.length > 0
    ? `M ${points[0].x} ${chartBaseline} L ${points.map((point) => `${point.x} ${point.y}`).join(' L ')} L ${points[points.length - 1].x} ${chartBaseline} Z`
    : '';
  const selected = hoveredIndex === null ? null : days[hoveredIndex] ?? null;

  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <SectionHeading title="Study consistency" subtitle="Minutes of focused study across the last seven days." />
      <div className="relative mt-4" onMouseLeave={() => setHoveredIndex(null)}>
        {selected ? (
          <div className="pointer-events-none absolute right-2 top-1 z-10 rounded-xl border border-hairline bg-white px-3 py-2 shadow-card" role="status" aria-live="polite">
            <p className="text-xs font-medium text-stone">{selected.fullLabel}</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">{selected.minutes} {selected.minutes === 1 ? 'minute' : 'minutes'}</p>
          </div>
        ) : null}
        <svg viewBox="0 0 720 270" className="h-auto w-full overflow-visible" role="group" aria-label="Study minutes for the last seven days. Focus a bar to see its exact date and minutes.">
          <defs><linearGradient id="study-chart-gradient" x1="0" x2="1" y1="1" y2="0"><stop stopColor="#4f46e5" /><stop offset=".55" stopColor="#7c3aed" /><stop offset="1" stopColor="#06b6d4" /></linearGradient></defs>
          {[68, 143, chartBaseline].map((y) => (
            <line key={y} x1="30" x2="700" y1={y} y2={y} stroke="#e7e5df" strokeDasharray={y === chartBaseline ? undefined : '4 6'} />
          ))}
          <path d={areaPath} fill="#2f6f52" fillOpacity="0.08" />
          {points.length > 1 ? <polyline points={points.map((point) => `${point.x},${point.y}`).join(' ')} fill="none" stroke="#2f6f52" strokeOpacity="0.42" strokeWidth="2" strokeLinejoin="round" /> : null}
          {points.map((point, index) => {
            const barHeight = Math.max(3, (point.safeMinutes / maxMinutes) * chartHeight);
            const barY = chartBaseline - barHeight;
            return (
              <g key={`${point.day.fullLabel}-${index}`}>
                <motion.rect
                  x={point.x - 21}
                  width="42"
                  rx="8"
                  fill="url(#study-chart-gradient)"
                  fillOpacity={hoveredIndex === index ? 1 : 0.72}
                  initial={reduceMotion ? false : { opacity: 0, y: chartBaseline, height: 0 }}
                  animate={{ opacity: 1, y: barY, height: barHeight }}
                  transition={{ duration: reduceMotion ? 0 : 0.55, delay: reduceMotion ? 0 : index * 0.045, ease: 'easeOut' }}
                  role="img"
                  tabIndex={0}
                  aria-label={`${point.day.fullLabel}: ${point.day.minutes} ${point.day.minutes === 1 ? 'minute' : 'minutes'}`}
                  className="cursor-pointer outline-none focus-visible:stroke-amber-600 focus-visible:stroke-[3px]"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onFocus={() => setHoveredIndex(index)}
                  onBlur={() => setHoveredIndex(null)}
                />
                <text x={point.x} y="250" textAnchor="middle" className="fill-stone text-[13px] font-medium">{point.day.dayLabel}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 flex items-center justify-between text-xs text-stone">
        <span>0 minutes</span>
        <span>Peak day: {Math.max(0, ...days.map((day) => day.minutes))} min</span>
      </div>
    </Card>
  );
}
