'use client';

import { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';

interface GreetingHeaderProps {
  name: string;
  className?: string;
  board: string;
  classLabel?: string;
}

export function GreetingHeader({ name, className, board, classLabel }: GreetingHeaderProps) {
  const [mounted, setMounted] = useState(false);
  const [greeting, setGreeting] = useState('Welcome back');
  const [dateString, setDateString] = useState('');

  useEffect(() => {
    const currentDate = new Date();
    const hour = currentDate.getHours();
    const timeGreeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const formattedDate = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(currentDate);
    setGreeting(timeGreeting);
    setDateString(formattedDate);
    setMounted(true);
  }, []);

  return (
    <header className={cn('flex flex-col gap-5 border-b border-hairline pb-7 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div>
        <p className="min-h-5 text-xs font-semibold uppercase tracking-[0.18em] text-sage"><span>{mounted ? dateString : 'Your learning dashboard'}</span></p>
        <h1 className="mt-2 font-serif text-4xl font-normal tracking-tight text-ink sm:text-5xl">{greeting}, {name}</h1>
        <p className="mt-2 max-w-xl text-base leading-relaxed text-stone">A little progress, made with intention.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {classLabel ? <Badge variant="default" className="border border-hairline bg-white/75 text-forest">{classLabel}</Badge> : null}
        <Badge variant="default" className="border border-hairline bg-white/75 text-stone">{board}</Badge>
      </div>
    </header>
  );
}
