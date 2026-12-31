'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Toast, type ToastMessage, type ToastVariant } from '@/components/ui/Toast';

interface ToastContextValue {
  notify: (message: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timerIds = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const sequence = useRef(0);

  const dismiss = useCallback((id: string) => {
    const timerId = timerIds.current.get(id);
    if (timerId !== undefined) clearTimeout(timerId);
    timerIds.current.delete(id);
    setToasts((currentToasts) => currentToasts.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((message: string, variant: ToastVariant = 'info') => {
    const id = `toast-${Date.now()}-${sequence.current + 1}`;
    sequence.current += 1;
    setToasts((currentToasts) => [...currentToasts, { id, message, variant }].slice(-4));
    timerIds.current.set(id, setTimeout(() => dismiss(id), 3600));
  }, [dismiss]);

  useEffect(() => () => {
    timerIds.current.forEach((timerId) => clearTimeout(timerId));
    timerIds.current.clear();
  }, []);

  const contextValue = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div role="region" aria-label="Notifications" className="pointer-events-none fixed bottom-4 right-4 z-[90] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 sm:bottom-6 sm:right-6">
        <AnimatePresence initial={false} mode="sync">
          {toasts.map((toast) => <Toast key={toast.id} toast={toast} onDismiss={dismiss} />)}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue['notify'] {
  const context = useContext(ToastContext);
  if (context === null) throw new Error('useToast must be used inside ToastProvider');
  return context.notify;
}
