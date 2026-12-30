import React, { useEffect, useRef, useState } from 'react';
import { IconTrash } from '@tabler/icons-react';

interface HoldToConfirmButtonProps {
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  disabled?: boolean;
  onConfirm: () => void;
  className?: string;
}

/**
 * Tiny Tap #6: Press-and-hold destructive action button.
 * Fills a smooth GPU-composited progress bar; releasing early cancels cleanly.
 */
export function HoldToConfirmButton({
  label,
  holdingLabel = 'Keep holding…',
  durationMs = 900,
  disabled = false,
  onConfirm,
  className = '',
}: HoldToConfirmButtonProps) {
  const [holding, setHolding] = useState(false);
  const timerRef = useRef<number | null>(null);

  const cancel = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setHolding(false);
  };

  const start = () => {
    if (disabled || holding) return;
    setHolding(true);
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setHolding(false);
      onConfirm();
    }, durationMs);
  };

  useEffect(() => cancel, []);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          cancel();
        }
      }}
      aria-label={`${label}. Hold to confirm.`}
      className={`relative overflow-hidden inline-flex items-center gap-1.5 rounded-lg border bg-[var(--color-surface)] px-3 h-9 text-xs font-semibold text-[var(--color-error)] select-none touch-none transition-[transform,border-color] duration-150 active:scale-[0.97] disabled:opacity-40 ${
        holding ? 'border-[var(--color-error)]' : 'border-[#f5c0c0] hover:border-[var(--color-error)]'
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0 bg-[var(--color-error-soft)] origin-left"
        style={{
          transform: holding ? 'scaleX(1)' : 'scaleX(0)',
          transition: holding
            ? `transform ${durationMs}ms linear`
            : 'transform 340ms cubic-bezier(0.32, 0, 0.2, 1)',
        }}
      />
      <IconTrash size={16} stroke={1.75} className="relative z-10 shrink-0" aria-hidden="true" />
      <span className="relative z-10 whitespace-nowrap">
        {holding ? holdingLabel : label}
      </span>
    </button>
  );
}
