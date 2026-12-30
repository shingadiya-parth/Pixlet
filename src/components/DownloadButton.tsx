import React, { useState } from 'react';
import { IconDownload, IconLoader2 } from '@tabler/icons-react';
import { useToast } from './Toast';
import { useMagnetic } from '../hooks/useMagnetic';

interface DownloadButtonProps {
  label?: string;
  savedLabel?: string;
  disabled?: boolean;
  onDownload: () => Promise<void> | void;
  className?: string;
}

interface RippleItem {
  id: number;
  x: number;
  y: number;
}

/**
 * Magnetic Button + Button-to-Progress:
 * Gently leans toward the cursor (label leans further for depth) and morphs
 * through three states: idle -> live progress fill -> confirmed checkmark.
 */
export function DownloadButton({
  label = 'Download File',
  savedLabel = 'Saved to Device',
  disabled = false,
  onDownload,
  className = '',
}: DownloadButtonProps) {
  const { showToast } = useToast();
  const magnetic = useMagnetic(4, 1.7);
  const [phase, setPhase] = useState<'idle' | 'working' | 'saved'>('idle');
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  const handleClick = async (e: React.MouseEvent<HTMLButtonElement>) => {
    if (disabled || phase === 'working') return;

    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now();
    setRipples((prev) => [
      ...prev.slice(-2),
      { id, x: e.clientX - rect.left, y: e.clientY - rect.top },
    ]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 550);

    setPhase('working');
    try {
      await onDownload();
      setPhase('saved');
      showToast({ message: `${savedLabel}.`, tone: 'success' });
      window.setTimeout(() => setPhase('idle'), 2300);
    } catch {
      setPhase('idle');
    }
  };

  const bgOverride = phase === 'saved' ? '!bg-[var(--color-success)] !shadow-none' : '';

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerMove={disabled ? undefined : magnetic.onPointerMove}
      onPointerLeave={magnetic.onPointerLeave}
      disabled={disabled || phase === 'working'}
      style={disabled ? undefined : magnetic.buttonStyle}
      className={`raybeans-btn-download px-4 text-sm h-[42px] ${bgOverride} ${className}`}
    >
      {/* Inline progress fill bar while working */}
      {phase === 'working' && (
        <span
          aria-hidden="true"
          className="charge-sweep absolute inset-0 bg-white/15 origin-left"
          style={{ transform: 'scaleX(0.72)', transition: 'transform 350ms ease-out' }}
        />
      )}

      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="ripple-dot w-24 h-24"
          style={{ left: ripple.x, top: ripple.y }}
          aria-hidden="true"
        />
      ))}

      <span className="relative z-10" style={disabled ? undefined : magnetic.labelStyle}>
        {phase === 'working' && (
          <>
            <IconLoader2 size={16} stroke={1.75} className="animate-spin" aria-hidden="true" />
            Preparing…
          </>
        )}
        {phase === 'saved' && (
          <>
            <svg
              width="18"
              height="18"
              viewBox="0 0 20 20"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <circle
                cx="10"
                cy="10"
                r="8"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="done-ring"
              />
              <path
                d="M6.5 10.2L8.9 12.6L13.8 7.6"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="done-check"
              />
            </svg>
            {savedLabel}
          </>
        )}
        {phase === 'idle' && (
          <>
            <IconDownload size={16} stroke={1.75} aria-hidden="true" />
            {label}
          </>
        )}
      </span>
    </button>
  );
}
