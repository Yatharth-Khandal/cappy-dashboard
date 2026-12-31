interface ProgressBarProps {
  value: number;
  target: number;
  className?: string;
}

export function ProgressBar({ value, target, className = '' }: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, value / Math.max(1, target) * 100));

  return (
    <div
      className={`h-2.5 w-full overflow-hidden rounded-full bg-indigo-100/80 ${className}`}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={`${Math.round(pct)}% complete`}
    >
      <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-violet-500 to-cyan-400 transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
    </div>
  );
}
