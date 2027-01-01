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

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [className, setClassName] = useState('10');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setIsSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, className, board: 'CBSE' }),
      });
      const result = await response.json() as AuthResponse;
      if (!response.ok) {
        setError(result.error ?? 'We could not create your account. Please try again.');
        return;
      }
      router.push('/profile');
      router.refresh();
    } catch {
      setError('Could not connect. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="relative z-10 flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6 lg:px-8">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="grid w-full max-w-5xl overflow-hidden rounded-[2rem] border border-white/80 bg-white/75 shadow-2xl shadow-indigo-950/10 backdrop-blur-xl lg:grid-cols-[1.02fr_0.98fr]"
      >
        <section className="relative hidden min-h-[680px] flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-violet-600 to-cyan-500 p-10 text-white lg:flex">
          <div aria-hidden="true" className="absolute -right-20 top-20 h-72 w-72 rounded-full bg-cyan-300/30 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-20 -left-12 h-72 w-72 rounded-full bg-rose-300/20 blur-3xl" />
          <Link href="/" className="relative z-10 inline-flex w-fit items-center gap-2 rounded-xl font-serif text-3xl font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/15"><BookOpen className="h-5 w-5" aria-hidden="true" /></span>
            Cappy
          </Link>
          <div className="relative z-10 flex flex-col items-center text-center">
            <CappyMascot expression="celebrate" size={230} />
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-sm font-semibold backdrop-blur-sm"><Sparkles className="h-4 w-4" aria-hidden="true" /> Make your study space yours</p>
            <h1 className="mt-5 max-w-md font-serif text-4xl font-medium leading-tight">Build a rhythm that works for you.</h1>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">Set a gentle pace, track your learning, and celebrate the small wins along the way.</p>
          </div>
          <p className="relative z-10 text-xs text-white/65">Your next chapter starts with one small step.</p>
        </section>

        <section className="flex min-h-[680px] flex-col justify-center p-6 sm:p-10 lg:p-12">
          <Link href="/" className="mb-7 inline-flex w-fit items-center gap-2 font-serif text-2xl font-semibold text-indigo-800 lg:hidden">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white"><BookOpen className="h-4 w-4" aria-hidden="true" /></span>
            Cappy
          </Link>
          <div className="mb-6 flex items-center gap-3 lg:hidden">
            <CappyMascot expression="proud" size={74} />
            <p className="max-w-xs text-sm leading-relaxed text-stone">A comfy little study corner, made just for you.</p>
          </div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-600">Get started</p>
          <h2 className="mt-2 font-serif text-4xl font-medium tracking-tight text-ink">Create your space.</h2>
          <p className="mt-2 text-sm text-stone">A few details and you’re ready to go.</p>

          <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 grid gap-3.5">
            <label className="grid gap-1.5 text-sm font-semibold text-ink">
              Name
              <input type="text" name="name" autoComplete="name" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" className="min-h-11 rounded-xl border border-slate-200 bg-white/90 px-4 text-base font-normal text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-ink">
              Email
              <input type="email" name="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="min-h-11 rounded-xl border border-slate-200 bg-white/90 px-4 text-base font-normal text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" />
            </label>
            <label className="grid gap-1.5 text-sm font-semibold text-ink">
              Password
              <input type="password" name="password" autoComplete="new-password" required minLength={6} maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 6 characters" className="min-h-11 rounded-xl border border-slate-200 bg-white/90 px-4 text-base font-normal text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1.5 text-sm font-semibold text-ink">
                Class
                <select name="className" value={className} onChange={(event) => setClassName(event.target.value)} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-base text-slate-900 shadow-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100">
                  {['9', '10', '11', '12'].map((classOption) => <option key={classOption} value={classOption}>Class {classOption}</option>)}
                </select>
              </label>
              <label className="grid gap-1.5 text-sm font-semibold text-ink">
                Board
                <select name="board" value="CBSE" disabled className="min-h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-base text-slate-700 shadow-sm">
                  <option value="CBSE">CBSE</option>
                </select>
              </label>
            </div>
            <p className="text-xs text-slate-500">Your AI Teacher, Question Bank, and Sample Papers will be locked to this class.</p>
            {error ? <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-800">{error}</p> : null}
            <button type="submit" disabled={isSubmitting} className="mt-1 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 px-5 font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:-translate-y-0.5 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-65">
              {isSubmitting ? 'Creating account…' : 'Create account'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
          <p className="mt-5 text-center text-sm text-stone">Already have an account? <Link href="/login" className="font-semibold text-indigo-700 underline decoration-indigo-300 underline-offset-4 hover:text-violet-700">Sign in</Link></p>
        </section>
      </motion.div>
    </main>
  );
}
