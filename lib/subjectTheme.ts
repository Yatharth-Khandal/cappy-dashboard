import {
  BookOpen,
  FlaskConical,
  Languages,
  Landmark,
  Sigma,
  type LucideIcon,
} from 'lucide-react';

export interface SubjectTheme {
  Icon: LucideIcon;
  gradient: string;
  text: string;
  background: string;
  border: string;
  glow: string;
  bar: string;
  color: string;
}

const themes: Record<string, SubjectTheme> = {
  math: {
    Icon: Sigma,
    gradient: 'from-indigo-500 via-violet-500 to-fuchsia-500',
    text: 'text-indigo-700',
    background: 'bg-indigo-50',
    border: 'border-indigo-200',
    glow: 'shadow-indigo-500/15',
    bar: 'from-indigo-600 via-violet-500 to-fuchsia-400',
    color: '#4f46e5',
  },
  science: {
    Icon: FlaskConical,
    gradient: 'from-cyan-500 via-sky-500 to-blue-500',
    text: 'text-cyan-800',
    background: 'bg-cyan-50',
    border: 'border-cyan-200',
    glow: 'shadow-cyan-500/15',
    bar: 'from-cyan-500 via-sky-500 to-blue-500',
    color: '#06b6d4',
  },
  english: {
    Icon: BookOpen,
    gradient: 'from-rose-500 via-pink-500 to-orange-400',
    text: 'text-rose-700',
    background: 'bg-rose-50',
    border: 'border-rose-200',
    glow: 'shadow-rose-500/15',
    bar: 'from-rose-500 via-pink-500 to-orange-400',
    color: '#f43f5e',
  },
  'social science': {
    Icon: Landmark,
    gradient: 'from-amber-400 via-orange-500 to-rose-500',
    text: 'text-amber-800',
    background: 'bg-amber-50',
    border: 'border-amber-200',
    glow: 'shadow-amber-500/15',
    bar: 'from-amber-400 via-orange-500 to-rose-500',
    color: '#f59e0b',
  },
  hindi: {
    Icon: Languages,
    gradient: 'from-emerald-400 via-teal-500 to-cyan-500',
    text: 'text-emerald-800',
    background: 'bg-emerald-50',
    border: 'border-emerald-200',
    glow: 'shadow-emerald-500/15',
    bar: 'from-emerald-400 via-teal-500 to-cyan-500',
    color: '#10b981',
  },
};

const fallbackTheme = themes.math;

export function getSubjectTheme(subject: string): SubjectTheme {
  const key = subject.trim().toLocaleLowerCase();
  return themes[key] ?? fallbackTheme;
}
