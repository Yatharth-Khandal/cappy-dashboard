import { Skeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <main className="min-h-screen bg-transparent" aria-busy="true" aria-label="Loading your dashboard">
      <nav className="border-b border-hairline bg-paper/90 px-4 py-3 sm:px-6" aria-hidden="true">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div className="flex items-center gap-2"><Skeleton className="h-8 w-8 rounded-full" /><Skeleton className="h-6 w-20" /></div>
          <div className="hidden gap-3 lg:flex"><Skeleton className="h-8 w-16 rounded-full" /><Skeleton className="h-8 w-20 rounded-full" /><Skeleton className="h-8 w-20 rounded-full" /></div>
          <Skeleton className="h-10 w-10 rounded-full lg:hidden" />
        </div>
      </nav>

      <div className="mx-auto grid max-w-6xl gap-9 px-4 py-8 sm:px-6 sm:py-10 lg:gap-12 lg:px-8 lg:py-14">
        <header className="flex flex-col gap-5 border-b border-hairline pb-7 sm:flex-row sm:items-end sm:justify-between" aria-hidden="true">
          <div className="grid gap-3"><Skeleton className="h-3 w-36" /><Skeleton className="h-11 w-72 max-w-full" /><Skeleton className="h-4 w-64 max-w-full" /></div>
          <div className="flex gap-2"><Skeleton className="h-7 w-20 rounded-full" /><Skeleton className="h-7 w-16 rounded-full" /></div>
        </header>

        <section className="grid gap-4 lg:grid-cols-12" aria-hidden="true">
          <Skeleton className="h-56 w-full rounded-card lg:col-span-7" />
          <Skeleton className="h-56 w-full rounded-card lg:col-span-5" />
        </section>

        <section className="grid gap-6 lg:grid-cols-12" aria-hidden="true">
          <div className="grid content-start gap-4 lg:col-span-7">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-20 w-full rounded-card" />
            <Skeleton className="h-20 w-full rounded-card" />
            <Skeleton className="h-20 w-full rounded-card" />
          </div>
          <div className="grid content-start gap-7 lg:col-span-5">
            <div className="grid gap-3"><Skeleton className="h-7 w-36" /><Skeleton className="h-24 w-full rounded-card" /><Skeleton className="h-24 w-full rounded-card" /></div>
            <div className="grid gap-3"><Skeleton className="h-7 w-40" /><Skeleton className="h-16 w-full rounded-card" /><Skeleton className="h-16 w-full rounded-card" /></div>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-12" aria-hidden="true">
          <div className="grid content-start gap-3 lg:col-span-7"><Skeleton className="h-8 w-44" /><Skeleton className="h-24 w-full rounded-card" /><Skeleton className="h-24 w-full rounded-card" /></div>
          <div className="grid content-start gap-5 lg:col-span-5"><Skeleton className="h-44 w-full rounded-card" /><Skeleton className="h-8 w-40" /><Skeleton className="h-24 w-full rounded-card" /></div>
        </section>
      </div>
    </main>
  );
}
