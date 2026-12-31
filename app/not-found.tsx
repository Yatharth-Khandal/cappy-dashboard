import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Card } from '@/components/ui/Card';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-transparent px-4 py-10">
      <Card className="w-full max-w-lg border-hairline p-6 text-center shadow-card sm:p-9">
        <CappyMascot expression="sleepy" size={144} className="mx-auto" />
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-sage">404 · Not quite here</p>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">This page wandered off</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-stone">Cappy couldn’t find the page you were looking for. Let’s take you back to your dashboard.</p>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2">
          Back to Home <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Card>
    </main>
  );
}
