import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { Reveal } from '@/components/ui/motion/Reveal';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { SectionHeading } from '@/components/ui/SectionHeading';
import Link from 'next/link';
import type { SubjectProgress } from '@/lib/types';

interface SubjectComparisonProps {
  subjects: SubjectProgress[];
}

function SubjectGroup({ title, items, strong }: { title: string; items: SubjectProgress[]; strong: boolean }) {
  const Icon = strong ? ArrowUpRight : ArrowDownRight;
  return (
    <Card className="h-full p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <span className={`flex h-9 w-9 items-center justify-center rounded-full ${strong ? 'bg-emerald-50 text-forest' : 'bg-amber-50 text-amber-900'}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <h3 className="font-serif text-xl font-medium tracking-tight text-ink">{title}</h3>
      </div>
      {items.length === 0 ? (
        <EmptyState title="No subjects to compare" className="mt-2 py-7" />
      ) : (
        <ul className="mt-4 grid gap-3">
          {items.map((subject, index) => (
            <li key={subject.id}>
            <Reveal delay={index * 0.05}>
              <div className="flex items-center justify-between gap-3 border-b border-hairline/70 pb-3 last:border-0 last:pb-0">
                <span className="min-w-0 break-words text-sm font-medium text-ink">{subject.subject}</span>
                <span className={`shrink-0 text-sm font-semibold ${strong ? 'text-forest' : 'text-amber-900'}`}><AnimatedNumber value={subject.accuracy} />%</span>
              </div>
            </Reveal>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 ? <Link href={strong ? '/progress' : '/start-building'} className={`mt-4 inline-flex min-h-10 items-center rounded-full px-4 py-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${strong ? 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100' : 'bg-amber-50 text-amber-900 hover:bg-amber-100'}`}>{strong ? 'View progress' : 'Practice now'} <span aria-hidden="true" className="ml-1">↗</span></Link> : null}
    </Card>
  );
}

export function SubjectComparison({ subjects }: SubjectComparisonProps) {
  const byAccuracy = [...subjects].sort((a, b) => a.accuracy - b.accuracy || a.subject.localeCompare(b.subject));
  const weakest = byAccuracy.slice(0, 2);
  const strongest = [...byAccuracy].reverse().slice(0, 2);

  return (
    <section aria-label="Strong and weak subjects" className="grid gap-4 sm:grid-cols-2">
      <div>
        <SectionHeading title="Where to focus" subtitle="A couple of subjects to give extra attention." className="mb-3" />
        <SubjectGroup title="Build confidence" items={weakest} strong={false} />
      </div>
      <div>
        <SectionHeading title="What’s going well" subtitle="Your strongest accuracy right now." className="mb-3" />
        <SubjectGroup title="Keep it up" items={strongest} strong />
      </div>
    </section>
  );
}
