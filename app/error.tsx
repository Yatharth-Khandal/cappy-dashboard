'use client';

import Link from 'next/link';
import { ArrowRight, RotateCw } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-transparent px-4 py-10">
      <Card className="w-full max-w-lg border-hairline p-6 text-center shadow-card sm:p-9">
        <CappyMascot expression="proud" size={144} className="mx-auto" />
        <p className="mt-3 text-xs font-semibold uppercase tracking-[0.18em] text-terracotta">A small detour</p>
        <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-ink sm:text-4xl">Let’s try that again</h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-stone">Cappy couldn’t bring this page together just now. You can retry, or head back to a fresh start.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button type="button" onClick={reset} className="min-h-11 gap-2">
            <RotateCw className="h-4 w-4" aria-hidden="true" /> Try again
          </Button>
          <Link href="/" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-hairline bg-white px-5 py-3 text-sm font-medium text-forest transition-colors hover:bg-paper-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2">
            Back to Home <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </Card>
    </main>
  );
}
