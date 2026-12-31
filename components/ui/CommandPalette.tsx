'use client';

import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';

type PaletteItem = {
  id: string;
  label: string;
  href: string;
  group: 'Navigate' | 'Quick actions';
  keywords: string;
};

const paletteItems: PaletteItem[] = [
  { id: 'home', label: 'Home', href: '/', group: 'Navigate', keywords: 'dashboard start' },
  { id: 'start-building', label: 'Start Building', href: '/start-building', group: 'Navigate', keywords: 'focus timer study' },
  { id: 'progress', label: 'My Progress', href: '/progress', group: 'Navigate', keywords: 'accuracy subjects chapters' },
  { id: 'leaderboard', label: 'Anonymous Consistency Board', href: '/leaderboard', group: 'Navigate', keywords: 'optional anonymous compare focus habits consistency' },
  { id: 'goals', label: 'My Goals', href: '/goals', group: 'Navigate', keywords: 'targets progress' },
  { id: 'cappy', label: 'Cappy', href: '/cappy', group: 'Navigate', keywords: 'mascot pet companion' },
  { id: 'focus-25', label: 'Start 25m Focus', href: '/start-building', group: 'Quick actions', keywords: 'pomodoro timer study' },
  { id: 'weak-subjects', label: 'View Weak Subjects', href: '/progress', group: 'Quick actions', keywords: 'accuracy improve progress' },
  { id: 'pet-cappy', label: 'Pet Cappy', href: '/cappy', group: 'Quick actions', keywords: 'mascot companion celebrate' },
];

const OPEN_EVENT = 'open-command-palette';

export function CommandPalette() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return paletteItems;
    return paletteItems.filter((item) => `${item.label} ${item.group} ${item.keywords}`.toLocaleLowerCase().includes(normalizedQuery));
  }, [query]);

  useEffect(() => {
    function rememberFocusAndOpen(): void {
      if (!isOpen && document.activeElement instanceof HTMLElement) {
        previousFocusRef.current = document.activeElement;
      }
      setIsOpen(true);
    }

    function handleGlobalKeydown(event: KeyboardEvent): void {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        rememberFocusAndOpen();
        return;
      }
      if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        setIsOpen(false);
        window.requestAnimationFrame(() => previousFocusRef.current?.focus());
      }
    }

    window.addEventListener(OPEN_EVENT, rememberFocusAndOpen);
    document.addEventListener('keydown', handleGlobalKeydown);
    return () => {
      window.removeEventListener(OPEN_EVENT, rememberFocusAndOpen);
      document.removeEventListener('keydown', handleGlobalKeydown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    const frameId = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => window.cancelAnimationFrame(frameId);
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  function closePalette(): void {
    setIsOpen(false);
    window.requestAnimationFrame(() => previousFocusRef.current?.focus());
  }

  function chooseItem(item: PaletteItem | undefined): void {
    if (!item) return;
    closePalette();
    router.push(item.href);
  }

  function handleDialogKeydown(event: ReactKeyboardEvent<HTMLDivElement>): void {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      inputRef.current?.focus();
      setActiveIndex((current) => filteredItems.length === 0 ? 0 : (current + 1) % filteredItems.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      inputRef.current?.focus();
      setActiveIndex((current) => filteredItems.length === 0 ? 0 : (current - 1 + filteredItems.length) % filteredItems.length);
    } else if (event.key === 'Enter' && event.target === inputRef.current) {
      event.preventDefault();
      chooseItem(filteredItems[activeIndex]);
    } else if (event.key === 'Tab') {
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>('input:not([disabled]), button:not([disabled])');
      if (!focusable?.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="command-palette-overlay"
          className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-ink/35 px-4 pb-8 pt-[12vh] backdrop-blur-[2px] sm:pt-[16vh]"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.16 }}
          onMouseDown={(event) => { if (event.target === event.currentTarget) closePalette(); }}
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="command-palette-title"
            aria-describedby="command-palette-description"
            onKeyDown={handleDialogKeydown}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-hairline bg-paper shadow-2xl"
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
          >
            <div className="flex items-center gap-3 border-b border-hairline px-4">
              <Search className="h-5 w-5 shrink-0 text-stone" aria-hidden="true" />
              <label htmlFor="command-palette-search" className="sr-only">Search pages and actions</label>
              <input
                ref={inputRef}
                id="command-palette-search"
                role="combobox"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search pages and actions…"
                aria-expanded="true"
                aria-controls="command-palette-results"
                aria-activedescendant={filteredItems[activeIndex] ? `command-item-${filteredItems[activeIndex].id}` : undefined}
                className="h-14 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-stone/70"
              />
              <button type="button" onClick={closePalette} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-stone hover:bg-paper-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" aria-label="Close command palette">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p id="command-palette-description" className="sr-only">Use the arrow keys to move through results, Enter to open one, and Escape to close.</p>
            <div id="command-palette-results" role="listbox" aria-label="Command palette results" className="max-h-[min(60vh,28rem)] overflow-y-auto p-2">
              {filteredItems.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-stone">No matching pages or actions.</p>
              ) : (
                (['Navigate', 'Quick actions'] as const).map((group) => {
                  const groupItems = filteredItems.filter((item) => item.group === group);
                  if (groupItems.length === 0) return null;
                  return (
                    <div key={group} role="group" aria-label={group} className="py-1">
                      <p aria-hidden="true" className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-stone">{group}</p>
                      {groupItems.map((item) => {
                        const index = filteredItems.findIndex((filteredItem) => filteredItem.id === item.id);
                        const active = index === activeIndex;
                        return (
                          <button
                            key={item.id}
                            id={`command-item-${item.id}`}
                            type="button"
                            role="option"
                            aria-selected={active}
                            onFocus={() => setActiveIndex(index)}
                            onMouseEnter={() => setActiveIndex(index)}
                            onClick={() => chooseItem(item)}
                            className={`flex min-h-11 w-full items-center justify-between gap-4 rounded-xl px-3 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage ${active ? 'bg-emerald-50 text-forest' : 'text-ink hover:bg-paper-muted'}`}
                          >
                            <span>{item.label}</span>
                            <ArrowRight className={`h-4 w-4 shrink-0 ${active ? 'opacity-100' : 'opacity-30'}`} aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  );
                })
              )}
            </div>
            <div className="flex items-center justify-between border-t border-hairline bg-white/60 px-4 py-2.5 text-[11px] text-stone">
              <span>Navigate with ↑ ↓ · Select with Enter</span>
              <span className="inline-flex items-center gap-1"><kbd className="rounded border border-hairline bg-white px-1.5 py-0.5 font-sans">Esc</kbd> to close</span>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
