'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronDown, Flame, Leaf, LogOut, Menu, Search, Sparkles, Trash2, UserRound, X } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';

interface NavbarProps {
  studentName: string;
  studentClass?: string;
  board?: string;
  xp?: number;
  streak?: number;
}

const navItems = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'ai-teacher', label: 'AI Teacher', href: '/ai-teacher' },
  { id: 'question-bank', label: 'Question Bank', href: '/question-bank' },
  { id: 'start-building', label: 'Start Building', href: '/start-building' },
  { id: 'my-progress', label: 'My Progress', href: '/progress' },
  { id: 'my-goals', label: 'My Goals', href: '/goals' },
  { id: 'cappy', label: 'Cappy', href: '/cappy' },
];

const drawerVariants = {
  closed: { opacity: 0, height: 0 },
  open: (reduceMotion: boolean) => ({
    opacity: 1,
    height: 'auto',
    transition: { duration: reduceMotion ? 0 : 0.24, when: 'beforeChildren', staggerChildren: reduceMotion ? 0 : 0.045 },
  }),
  exit: (reduceMotion: boolean) => ({ opacity: 0, height: 0, transition: { duration: reduceMotion ? 0 : 0.18 } }),
};

const linkVariants = {
  closed: { opacity: 0, y: -6 },
  open: (reduceMotion: boolean) => ({ opacity: 1, y: 0, transition: { duration: reduceMotion ? 0 : 0.2 } }),
};

export function Navbar({ studentName, studentClass, board = 'CBSE', xp = 240, streak = 7 }: NavbarProps) {
  const gradeLabel = studentClass ? `Class ${studentClass.replace(/^class\s*/i, '')} · ${board}` : null;
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [accountActionPending, setAccountActionPending] = useState(false);

  function isActive(href: string | null): boolean {
    return href !== null && pathname === href;
  }

  function openCommandPalette(): void {
    window.dispatchEvent(new Event('open-command-palette'));
  }

  async function logout(): Promise<void> {
    setAccountActionPending(true);
    setAccountError('');
    try {
      const response = await fetch('/api/auth/logout', { method: 'POST' });
      if (!response.ok) throw new Error('Logout failed');
      router.push('/login');
      router.refresh();
    } catch {
      setAccountError('Could not log out. Please try again.');
    } finally {
      setAccountActionPending(false);
    }
  }

  async function deleteAccount(): Promise<void> {
    setAccountActionPending(true);
    setAccountError('');
    try {
      const response = await fetch('/api/auth/account', { method: 'DELETE' });
      if (!response.ok) throw new Error('Account deletion failed');
      router.push('/login');
      router.refresh();
    } catch {
      setAccountError('Could not delete your account. Please try again.');
    } finally {
      setAccountActionPending(false);
    }
  }

  return (
    <>
    <nav className="sticky top-0 z-40 border-b border-white/70 bg-white/78 shadow-sm shadow-indigo-950/5 backdrop-blur-2xl" aria-label="Main navigation">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="inline-flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-lg shadow-indigo-500/25">
            <Leaf className="h-[18px] w-[18px]" aria-hidden="true" />
          </span>
          <span className="bg-gradient-to-r from-indigo-700 via-violet-600 to-cyan-600 bg-clip-text font-serif text-2xl font-semibold leading-none text-transparent">Cappy</span>
        </Link>

        <div className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => item.href === null ? (
            <span key={item.id} aria-disabled="true" title="Coming soon" className="cursor-not-allowed rounded-full px-2.5 py-2 text-xs font-semibold text-stone/50 xl:px-3 xl:text-sm">{item.label}</span>
          ) : (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive(item.href) ? 'page' : undefined}
                className={cn(
                'relative rounded-full px-2.5 py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 xl:px-3 xl:text-sm',
                item.id === 'start-building'
                  ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-md shadow-indigo-500/20 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/25'
                  : isActive(item.href) ? 'text-white' : 'text-stone hover:bg-white/80 hover:text-ink',
              )}
            >
              {isActive(item.href) ? <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 shadow-md shadow-indigo-500/20" transition={{ duration: reduceMotion ? 0 : 0.28 }} /> : null}
              <span className="relative z-10">{item.label}</span>
            </Link>
          ))}
        </div>

        <div className="hidden shrink-0 items-center gap-3 lg:flex">
          <button type="button" onClick={openCommandPalette} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3 text-xs font-medium text-indigo-900 transition-colors hover:border-cyan-200 hover:bg-cyan-50/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2" aria-label="Search pages and actions (Ctrl K)">
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Search</span>
            <kbd className="rounded border border-indigo-100 bg-indigo-50 px-1.5 py-0.5 font-sans text-[10px]">Ctrl K</kbd>
          </button>
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-100 bg-gradient-to-r from-indigo-50 via-white to-amber-50 px-3 py-1.5 text-xs font-bold text-indigo-950 shadow-sm">
            <span className="inline-flex items-center gap-1"><Sparkles className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" />{xp} XP</span>
            <span className="h-4 w-px bg-indigo-100" aria-hidden="true" />
            <span className="inline-flex items-center gap-1"><Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />{streak} day</span>
          </div>
          <button type="button" onClick={() => { setAccountError(''); setAccountMenuOpen((open) => !open); }} aria-haspopup="menu" aria-expanded={accountMenuOpen} className="inline-flex min-h-10 items-center gap-2 rounded-full px-2 transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
            <Avatar name={studentName} size="sm" className="bg-sage/10 text-forest" />
            <span className="flex flex-col items-start leading-tight">
              <span className="max-w-24 truncate text-sm font-medium text-ink">{studentName}</span>
              {gradeLabel ? <span className="whitespace-nowrap text-[10px] font-bold text-indigo-700">{gradeLabel}</span> : null}
            </span>
            <ChevronDown className={`h-4 w-4 text-stone transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <div className="ml-auto flex items-center gap-2 lg:hidden">
          <button type="button" onClick={openCommandPalette} className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-700 transition-colors hover:bg-cyan-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2" aria-label="Search pages and actions (Ctrl K)">
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="inline-flex items-center gap-1 rounded-full border border-violet-100 bg-gradient-to-r from-indigo-50 to-violet-50 px-2.5 py-1.5 text-xs font-bold text-indigo-800">
            <Sparkles className="h-3.5 w-3.5 text-violet-600" aria-hidden="true" /> {xp} XP
          </span>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-indigo-700 transition-colors hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {menuOpen ? (
          <motion.div
            id="mobile-navigation-menu"
            key="mobile-navigation-menu"
            custom={reduceMotion}
            variants={drawerVariants}
            initial="closed"
            animate="open"
            exit="exit"
            className="overflow-hidden border-t border-indigo-100 bg-white/95 px-4 shadow-xl shadow-indigo-950/5 backdrop-blur-xl lg:hidden"
          >
            <div className="mx-auto grid max-w-7xl gap-1 py-3 sm:px-2">
              {navItems.map((item) => item.href === null ? (
                <motion.span key={item.id} custom={reduceMotion} variants={linkVariants} aria-disabled="true" title="Coming soon" className="block cursor-not-allowed rounded-xl px-3 py-2.5 text-sm font-semibold text-stone/50">{item.label}</motion.span>
              ) : (
                <motion.div key={item.id} custom={reduceMotion} variants={linkVariants}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? 'page' : undefined}
                    className={cn(
                      'block rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500',
                      item.id === 'start-building' ? 'bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500 text-white shadow-md shadow-indigo-500/20' : isActive(item.href) ? 'relative text-white' : 'text-stone hover:bg-cyan-50 hover:text-indigo-900',
                    )}
                    onClick={() => setMenuOpen(false)}
                  >
                    {isActive(item.href) ? <motion.span layoutId="mobile-nav-pill" className="absolute inset-0 -z-0 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-cyan-500" transition={{ duration: reduceMotion ? 0 : 0.25 }} /> : null}
                    <span className="relative z-10">{item.label}</span>
                  </Link>
                </motion.div>
              ))}
              <div className="mt-2 flex items-center justify-between border-t border-hairline px-3 pt-3">
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => { setAccountError(''); setAccountMenuOpen((open) => !open); }} aria-haspopup="menu" aria-expanded={accountMenuOpen} className="inline-flex min-h-10 items-center gap-2 rounded-full px-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500">
                    <Avatar name={studentName} size="sm" className="bg-sage/10 text-forest" />
                    <span className="flex flex-col leading-tight">
                      <span className="text-sm font-medium text-ink">{studentName}</span>
                      {gradeLabel ? <span className="text-[10px] font-bold text-indigo-700">{gradeLabel}</span> : null}
                    </span>
                    <ChevronDown className={`h-4 w-4 text-stone transition-transform ${accountMenuOpen ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800"><Flame className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />{streak} day streak</span>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {accountMenuOpen ? (
        <div role="menu" aria-label="Account actions" className="absolute right-4 top-[calc(100%+0.5rem)] z-50 w-56 rounded-2xl border border-indigo-100 bg-white p-2 shadow-xl shadow-indigo-950/15 sm:right-6 lg:right-8">
          <div className="border-b border-hairline px-3 py-2">
            <p className="text-xs text-stone">Signed in as</p>
            <p className="truncate text-sm font-semibold text-ink">{studentName}</p>
          </div>
          <Link href="/profile" role="menuitem" onClick={() => setAccountMenuOpen(false)} className="mt-1 flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-medium text-indigo-900 transition hover:bg-indigo-50">
            <UserRound className="h-4 w-4" aria-hidden="true" /> Profile &amp; Goals
          </Link>
          <button type="button" role="menuitem" disabled={accountActionPending} onClick={() => void logout()} className="mt-1 flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-medium text-indigo-900 transition hover:bg-indigo-50 disabled:opacity-50">
            <LogOut className="h-4 w-4" aria-hidden="true" /> Log out
          </button>
          <button type="button" role="menuitem" disabled={accountActionPending} onClick={() => { setAccountMenuOpen(false); setConfirmDelete(true); setAccountError(''); }} className="flex min-h-10 w-full items-center gap-2 rounded-xl px-3 text-left text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-50">
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete account
          </button>
          {accountError ? <p role="alert" className="px-3 py-2 text-xs font-medium text-rose-700">{accountError}</p> : null}
        </div>
      ) : null}
    </nav>
    {confirmDelete ? (
      <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm" role="presentation">
        <div role="dialog" aria-modal="true" aria-labelledby="delete-account-title" aria-describedby="delete-account-description" className="w-full max-w-md rounded-3xl border border-white/80 bg-white p-6 shadow-2xl shadow-slate-950/20 sm:p-7">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-700"><Trash2 className="h-5 w-5" aria-hidden="true" /></div>
          <h2 id="delete-account-title" className="mt-4 font-serif text-2xl font-medium text-ink">Delete your account?</h2>
          <p id="delete-account-description" className="mt-2 text-sm leading-relaxed text-stone">Your study profile and saved dashboard data will be deleted. This action cannot be undone.</p>
          {accountError ? <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-medium text-rose-800">{accountError}</p> : null}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" disabled={accountActionPending} onClick={() => { setConfirmDelete(false); setAccountError(''); }} className="min-h-10 rounded-full border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            <button type="button" disabled={accountActionPending} onClick={() => void deleteAccount()} className="min-h-10 rounded-full bg-rose-600 px-4 text-sm font-semibold text-white shadow-sm hover:bg-rose-700 disabled:cursor-wait disabled:opacity-60">{accountActionPending ? 'Deleting...' : 'Delete account'}</button>
          </div>
        </div>
      </div>
    ) : null}
    </>
  );
}
