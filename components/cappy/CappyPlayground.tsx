'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { GraduationCap, Headphones, Leaf, Library, Moon, NotebookPen } from 'lucide-react';
import { CappyMascot, type CappyExpression } from '@/components/cappy/CappyMascot';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfettiBurst } from '@/components/ui/motion/ConfettiBurst';
import { AnimatedNumber } from '@/components/ui/motion/AnimatedNumber';
import { ProgressRing } from '@/components/ui/ProgressRing';
import { Reveal } from '@/components/ui/motion/Reveal';
import type { CappyState } from '@/lib/types';

interface CappyPlaygroundProps {
  initialCappy: CappyState | null;
  studentId: string;
}

type Environment = 'meadow' | 'desk' | 'night' | 'library';
type Accessory = 'none' | 'headphones' | 'graduation';

const expressions: { id: CappyExpression; label: string; description: string }[] = [
  { id: 'idle', label: 'Idle', description: 'Taking it easy' },
  { id: 'focus', label: 'Focus', description: 'Ready to work' },
  { id: 'break', label: 'Break', description: 'A quiet pause' },
  { id: 'celebrate', label: 'Celebrate', description: 'A little win' },
  { id: 'sleepy', label: 'Sleepy', description: 'Winding down' },
  { id: 'proud', label: 'Proud', description: 'Feeling good' },
];

const environments: { id: Environment; label: string; description: string; Icon: typeof Leaf; color: string; text: string }[] = [
  { id: 'meadow', label: 'Meadow', description: 'Soft and sunny', Icon: Leaf, color: '#edf5e9', text: 'text-forest' },
  { id: 'desk', label: 'Study desk', description: 'A calm workspace', Icon: NotebookPen, color: '#fbf1df', text: 'text-amber-950' },
  { id: 'library', label: 'Library', description: 'A bright book nook', Icon: Library, color: '#f1edff', text: 'text-indigo-950' },
  { id: 'night', label: 'Night', description: 'Quiet evening sky', Icon: Moon, color: '#25354b', text: 'text-white' },
];

const accessories: { id: Accessory; label: string; Icon: typeof Headphones }[] = [
  { id: 'none', label: 'No accessory', Icon: Leaf },
  { id: 'headphones', label: 'Headphones', Icon: Headphones },
  { id: 'graduation', label: 'Graduation cap', Icon: GraduationCap },
];

function isExpression(value: string): value is CappyExpression {
  return expressions.some((expression) => expression.id === value);
}

function isEnvironment(value: string): value is Environment {
  return environments.some((environment) => environment.id === value);
}

export function CappyPlayground({ initialCappy, studentId }: CappyPlaygroundProps) {
  const reduceMotion = useReducedMotion();
  const [expression, setExpression] = useState<CappyExpression>(() => (
    initialCappy?.expression && isExpression(initialCappy.expression) ? initialCappy.expression : 'idle'
  ));
  const [environment, setEnvironment] = useState<Environment>(() => (
    initialCappy?.environment && isEnvironment(initialCappy.environment) ? initialCappy.environment : 'meadow'
  ));
  const [accessory, setAccessory] = useState<Accessory>('none');
  const [isPetted, setIsPetted] = useState(false);
  const [celebration, setCelebration] = useState(0);
  const [status, setStatus] = useState('');
  const lastPetAt = useRef(0);
  const cappy = initialCappy ?? {
    studentId, level: 1, xp: 0, streak: 0,
    expression: 'idle', environment: 'meadow', message: 'Cappy is here whenever you need a calm moment.',
  };
  const xp = Math.max(0, cappy.xp);
  const xpIntoLevel = xp % 100;
  const currentExpression = isPetted ? 'celebrate' : expression;
  const selectedEnvironment = environments.find((item) => item.id === environment) ?? environments[0];
  const selectedAccessory = accessories.find((item) => item.id === accessory);

  useEffect(() => {
    if (!isPetted) return;
    const timeoutId = window.setTimeout(() => setIsPetted(false), 1400);
    return () => window.clearTimeout(timeoutId);
  }, [isPetted]);

  useEffect(() => {
    if (!status) return;
    const timeoutId = window.setTimeout(() => setStatus(''), 1800);
    return () => window.clearTimeout(timeoutId);
  }, [status]);

  function petCappy(): void {
    const now = Date.now();
    if (now - lastPetAt.current < 1400) return;
    lastPetAt.current = now;
    setIsPetted(true);
    setCelebration((current) => current + 1);
    setStatus('Cappy is happy to see you.');
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
      <Reveal>
        <Card className="overflow-hidden border-hairline p-0">
          <ConfettiBurst fire={celebration} />
          <motion.div
            className={`relative flex min-h-[390px] flex-col items-center justify-center overflow-hidden px-5 py-8 sm:min-h-[440px] sm:px-8 ${selectedEnvironment.text}`}
            animate={{ backgroundColor: selectedEnvironment.color }}
            transition={{ duration: reduceMotion ? 0 : 0.55, ease: 'easeInOut' }}
          >
            {environment === 'meadow' ? <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 left-1/2 h-40 w-[120%] -translate-x-1/2 rounded-[50%] bg-emerald-200/45" /> : null}
            {environment === 'desk' ? <div aria-hidden="true" className="pointer-events-none absolute bottom-12 left-[8%] right-[8%] h-1 rounded-full bg-amber-800/20" /> : null}
            {environment === 'library' ? <div aria-hidden="true" className="pointer-events-none absolute inset-x-[12%] bottom-12 flex h-20 items-end gap-2 rounded-t-2xl border-b-[7px] border-indigo-900/15 px-3"><span className="h-12 w-5 rounded-t-md bg-rose-300/70" /><span className="h-16 w-6 rounded-t-md bg-cyan-300/70" /><span className="h-14 w-5 rounded-t-md bg-amber-300/80" /><span className="h-10 w-7 rounded-t-md bg-violet-300/75" /></div> : null}
            {environment === 'night' ? <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-70"><span className="absolute left-[15%] top-[18%] h-1 w-1 rounded-full bg-white" /><span className="absolute right-[19%] top-[24%] h-1.5 w-1.5 rounded-full bg-amber-200" /><span className="absolute right-[30%] top-[12%] h-1 w-1 rounded-full bg-white" /><span className="absolute left-[29%] top-[31%] h-1 w-1 rounded-full bg-white" /></div> : null}
            <p className="relative z-10 mb-3 text-xs font-semibold uppercase tracking-[0.18em] opacity-75">{selectedEnvironment.label}</p>
            <div className="relative z-10">
              <CappyMascot expression={currentExpression} size={250} interactive onPet={petCappy} />
              {selectedAccessory && accessory !== 'none' ? (
                <span className="absolute right-0 top-3 inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/90 px-3 py-1.5 text-xs font-semibold text-forest shadow-sm">
                  <selectedAccessory.Icon className="h-4 w-4" aria-hidden="true" /> {selectedAccessory.label}
                </span>
              ) : null}
            </div>
            <p className="relative z-10 mt-2 max-w-sm text-center text-sm opacity-80">{cappy.message || 'Cappy is here whenever you need a calm moment.'}</p>
            <p className="relative z-10 mt-2 min-h-5 text-sm font-medium" role="status" aria-live="polite">{status}</p>
            <Button type="button" onClick={petCappy} className="relative z-10 mt-2 min-h-11 gap-2 bg-forest text-white hover:bg-sage focus-visible:ring-forest">
              <Leaf className="h-4 w-4" aria-hidden="true" /> Pet Cappy
            </Button>
          </motion.div>
        </Card>
      </Reveal>

      <div className="grid content-start gap-5">
        <Reveal delay={0.05}>
          <Card className="p-5 sm:p-6">
            <div className="flex items-center gap-4">
              <ProgressRing value={xpIntoLevel} size={80} strokeWidth={6} label="XP toward next level" gradient="cappy-xp" />
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.15em] text-stone">Cappy’s progress</p>
                <h2 className="mt-1 font-serif text-2xl text-ink">Level <AnimatedNumber value={Math.max(1, cappy.level)} /></h2>
                <p className="mt-1 text-sm text-stone"><AnimatedNumber value={xp} /> total XP · {xpIntoLevel}/100 to next level</p>
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3">
              <span className="text-sm font-medium text-amber-950">Study streak</span>
              <span className="rounded-full bg-white px-3 py-1 text-sm font-semibold text-amber-900">{cappy.streak} {cappy.streak === 1 ? 'day' : 'days'}</span>
            </div>
          </Card>
        </Reveal>

        <Reveal delay={0.1}>
          <Card className="p-5 sm:p-6">
            <h2 className="font-serif text-xl font-medium tracking-tight text-ink">Choose an expression</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-2">
              {expressions.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={expression === item.id}
                  onClick={() => setExpression(item.id)}
                  className={`rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 ${expression === item.id ? 'border-forest bg-emerald-50 text-forest' : 'border-hairline bg-white text-ink hover:border-sage/40 hover:bg-paper-muted'}`}
                >
                  <span className="block text-sm font-semibold">{item.label}</span>
                  <span className="mt-0.5 block text-xs text-stone">{item.description}</span>
                </button>
              ))}
            </div>
          </Card>
        </Reveal>

        <Reveal delay={0.15}>
          <Card className="p-5 sm:p-6">
            <h2 className="font-serif text-xl font-medium tracking-tight text-ink">Pick a place</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-2">
              {environments.map(({ id, label, description, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={environment === id}
                  onClick={() => setEnvironment(id)}
                  className={`min-w-0 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 ${environment === id ? 'border-forest bg-emerald-50 text-forest' : 'border-hairline bg-white text-ink hover:border-sage/40'}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="mt-2 block break-words text-xs font-semibold">{label}</span>
                  <span className="mt-0.5 hidden text-[11px] text-stone sm:block">{description}</span>
                </button>
              ))}
            </div>
          </Card>
        </Reveal>

        <Reveal delay={0.2}>
          <Card className="p-5 sm:p-6">
            <h2 className="font-serif text-xl font-medium tracking-tight text-ink">Add an accessory</h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {accessories.map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={accessory === id}
                  onClick={() => setAccessory(id)}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage focus-visible:ring-offset-2 ${accessory === id ? 'border-forest bg-emerald-50 text-forest' : 'border-hairline bg-white text-stone hover:border-sage/40'}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="text-[11px] font-medium">{label}</span>
                </button>
              ))}
            </div>
          </Card>
        </Reveal>
      </div>
    </div>
  );
}
