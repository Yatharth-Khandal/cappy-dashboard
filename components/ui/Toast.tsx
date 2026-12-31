'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  variant: ToastVariant;
}

interface ToastProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  const reduceMotion = useReducedMotion();
  const Icon = toast.variant === 'success' ? CheckCircle2 : toast.variant === 'error' ? XCircle : Info;
  const tone = toast.variant === 'success' ? 'text-forest' : toast.variant === 'error' ? 'text-rose-700' : 'text-sky-800';

  return (
    <motion.div
      layout
      initial={reduceMotion ? false : { opacity: 0, x: 24, y: 4 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={reduceMotion ? undefined : { opacity: 0, x: 16, scale: 0.98 }}
      transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
      role={toast.variant === 'error' ? 'alert' : 'status'}
      className="pointer-events-auto flex items-start gap-3 rounded-2xl border border-hairline bg-white px-4 py-3 shadow-xl"
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${tone}`} aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm font-medium leading-relaxed text-ink">{toast.message}</p>
      <button type="button" onClick={() => onDismiss(toast.id)} className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone transition-colors hover:bg-paper-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage" aria-label="Dismiss notification">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </motion.div>
  );
}
