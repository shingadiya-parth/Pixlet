import React, { useEffect, useRef, useState } from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  className?: string;
}

/**
 * Toggle Squash: Switch knob slides across with a subtle rubbery
 * horizontal squash-and-stretch before settling cleanly back into a circle.
 */
export function ToggleSwitch({ checked, onChange, label, className = '' }: ToggleSwitchProps) {
  const [stretching, setStretching] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleToggle = () => {
    setStretching(true);
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setStretching(false), 180);
    onChange(!checked);
  };

  return (
    <label
      className={`flex items-center justify-between gap-3 rounded-lg bg-[var(--color-surface-muted)] px-3.5 py-2.5 text-[13px] font-medium text-[var(--color-text)] cursor-pointer select-none ${className}`}
    >
      <span>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={handleToggle}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 ${
          checked
            ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
            : 'border-[var(--color-border-strong)] bg-[var(--color-surface)]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-4 w-4 rounded-full shadow-sm transition-[transform,background-color] duration-220 ease-[cubic-bezier(0.22,1.2,0.36,1)] ${
            checked ? 'bg-white' : 'bg-[var(--color-text-secondary)]'
          }`}
          style={{
            transformOrigin: checked ? 'right center' : 'left center',
            transform: `translateX(${checked ? 22 : 3}px) scaleX(${stretching ? 1.32 : 1}) scaleY(${
              stretching ? 0.84 : 1
            })`,
          }}
        />
      </button>
    </label>
  );
}
