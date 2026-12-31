import Link from 'next/link';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';

interface RegainMessageCardProps {
  message: string;
  className?: string;
}

export function RegainMessageCard({ message, className = '' }: RegainMessageCardProps) {
  return (
    <Card id="regain" className={`relative flex flex-col justify-between gap-6 overflow-hidden border-hairline bg-white p-6 sm:p-8 ${className}`}>
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-terracotta via-amber-300 to-sage" />
      <div className="pl-2">
        <span className="inline-flex items-center gap-2 rounded-full bg-paper-muted px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-forest">
          <span className="h-1.5 w-1.5 rounded-full bg-terracotta" /> A note from REGAIN
        </span>
        <blockquote className="mt-5 max-w-2xl break-words font-serif text-2xl leading-snug text-ink sm:text-[1.8rem]">“{message}”</blockquote>
        <p className="mt-4 text-sm text-stone">A thoughtful reminder for the work ahead.</p>
      </div>
      <Link href="/ai-teacher" className="ml-2 inline-flex min-h-10 w-fit shrink-0 items-center gap-2 rounded-full border border-indigo-100 bg-gradient-to-r from-indigo-50 to-cyan-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:border-cyan-200 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">
        <Sparkles className="h-4 w-4" aria-hidden="true" /> Talk to REGAIN <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </Card>
  );
}
