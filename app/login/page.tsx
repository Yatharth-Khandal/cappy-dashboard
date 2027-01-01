'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { CappyMascot } from '@/components/cappy/CappyMascot';

interface AuthResponse {
  error?: string;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function login(credentials: { email: string; password: string }): Promise<void> {
    setIsSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });
      const result = await response.json() as AuthResponse;
      if (!response.ok) {
        setError(result.error ?? 'We could not sign you in. Please try again.');
        return;
      }
      router.push('/');
      router.refresh();
    } catch {
      setError('Could not connect. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void login({ email, password });
  }

  return (
    <main className="relative z-10 flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/75 shadow-2xl shadow-indigo-950/10 backdrop-blur-xl lg:grid-cols-[1.02fr_0.98fr]"
      >
        <section className="relative hidden min-h-[650px] flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-10 text-white lg:flex">
          <div aria-hidden="true" className="absolute -right-20 top-20 h-72 w-72 rounded-full bg-cyan-300/30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-20 -left-12 h-72 w-72 rounded-full bg-rose-300/20 blur-3xl" />
          <Link href="/" className="relative z-10 inline-flex w-fit items-center gap-2 rounded-xl font-serif text-3xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15"><BookOpen className="h-5 w-5" aria-hidden="true" /></span>
            Cappy
          </Link>
          <div className="relative z-10 flex flex-col items-center text-center">
            <CappyMascot expression="proud" size={230} />
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur-sm"><Sparkles className="h-4 w-4" aria-hidden="true" /> Your steady study companion</p>
            <h1 className="mt-5 max-w-md font-serif text-4xl font-medium leading-tight">A calmer way to keep moving forward.</h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">Pick up where you are, make a small plan, and let each focused moment add up.</p>
          </div>
          <p className="relative z-10 text-xs text-white/65">A little progress is still progress.</p>
        </section>

        <section className="flex min-h-[620px] flex-col justify-center p-6 sm:p-10 lg:p-12">
          <Link href="/" className="mb-8 inline-flex w-fit items-center gap-2 font-serif text-2xl font-semibold text-indigo-800 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white"><BookOpen className="h-4 w-4" aria-hidden="true" /></span>
            Cappy
          </Link>
          <div className="mb-7 flex items-center gap-3 lg:hidden">
            <CappyMascot expression="idle" size={74} />
            <p className="max-w-xs text-sm leading-relaxed text-stone">Your study space is ready when you are.</p>
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Welcome back</p>
          <h2 className="mt-2 font-serif text-4xl font-medium tracking-tight text-ink">Let’s get focused.</h2>
          <p className="mt-2 text-sm text-stone">Sign in to pick up your study rhythm.</p>

          <form onSubmit={handleSubmit} className="mt-7 grid gap-4">
            <label className="grid gap-1.5 text-sm font-semibold text-ink">
              Email
              <input
                type="email"
                name="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="min-h-12 rounded-xl border border-slate-200 bg-white/90 px-4 text-base font-normal text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-ink">
              Password
              <input
                type="password"
                name="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="min-h-12 rounded-xl border border-slate-200 bg-white/90 px-4 text-base font-normal text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
              />
            </label>
            {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-800">{error}</p> : null}
            <button type="submit" disabled={isSubmitting} className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 px-5 font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-65">
              {isSubmitting ? 'Signing in…' : 'Sign in'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3 text-xs font-medium uppercase tracking-[0.16em] text-slate-400"><span className="h-px flex-1 bg-slate-200" /> or <span className="h-px flex-1 bg-slate-200" /></div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void login({ email: 'aarav@demo.com', password: 'password123' })}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-violet-50 to-cyan-50 px-4 text-sm font-semibold text-indigo-900 transition hover:border-indigo-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4 text-violet-600" aria-hidden="true" /> Try Demo Student (Aarav — Class 10 · CBSE)
          </button>
          <p className="mt-6 text-center text-sm text-stone">New to Cappy? <Link href="/register" className="font-semibold text-indigo-700 underline decoration-indigo-300 underline-offset-4 hover:text-violet-700">Create an account</Link></p>
        </section>
      </motion.div>
    </main>
  );
}
