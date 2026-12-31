import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function Card({ className, children, ...props }: CardProps) {
  return (
    <div className={cn('rounded-3xl border border-white/75 bg-white/75 shadow-card backdrop-blur-xl', className)} {...props}>
      {children}
    </div>
  );
}
