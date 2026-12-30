import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { IconAlertCircle, IconArrowBackUp, IconCircleCheck, IconInfoCircle, IconX } from '@tabler/icons-react';

export interface ToastItem {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'error';
  actionLabel?: string;
  onAction?: () => void;
  durationMs?: number;
}

interface ToastContextValue {
  showToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      const duration = toast.durationMs ?? (toast.onAction ? 5200 : 2800);
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      const timer = window.setTimeout(() => dismiss(id), duration);
      timersRef.current.set(id, timer);
    },
    [dismiss]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-5 right-5 left-5 sm:left-auto z-50 flex flex-col items-stretch sm:items-end gap-2.5"
      >
        {toasts.map((item) => {
          const Icon =
            item.tone === 'error'
              ? IconAlertCircle
              : item.tone === 'info'
              ? IconInfoCircle
              : IconCircleCheck;
          const iconColor =
            item.tone === 'error'
              ? 'text-[var(--color-error)]'
              : item.tone === 'info'
              ? 'text-[var(--color-primary)]'
              : 'text-[var(--color-success)]';

          return (
            <div
              key={item.id}
              role="status"
              className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-sm text-[var(--color-text)] shadow-[0_14px_34px_-12px_rgba(15,23,42,0.3)] animate-toast-in sm:min-w-[260px] max-w-sm"
            >
              <Icon size={20} stroke={1.75} className={`shrink-0 ${iconColor}`} aria-hidden="true" />
              <span className="flex-1 text-[13px] font-medium leading-snug">{item.message}</span>
              {item.onAction && item.actionLabel && (
                <button
                  type="button"
                  onClick={() => {
                    item.onAction?.();
                    dismiss(item.id);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-primary-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-tint)] transition-colors whitespace-nowrap shrink-0"
                >
                  <IconArrowBackUp size={16} stroke={1.75} aria-hidden="true" />
                  {item.actionLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)] transition-colors shrink-0"
              >
                <IconX size={16} stroke={1.75} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
