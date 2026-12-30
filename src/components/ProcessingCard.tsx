import React from 'react';
import { IconFileText, IconPhoto, IconWritingSign } from '@tabler/icons-react';

interface ProcessingCardProps {
  kind: 'photo' | 'signature' | 'pdf';
  label: string;
  progress?: number; // 0..100
  detail?: string;
  compact?: boolean;
}

/**
 * Clean dashed-border processing card with live Electric Cyan progress bar and percentage.
 */
export function ProcessingCard({
  kind,
  label,
  progress,
  detail,
  compact = false,
}: ProcessingCardProps) {
  const pct =
    typeof progress === 'number' ? Math.max(0, Math.min(100, Math.round(progress))) : undefined;
  const Icon =
    kind === 'pdf' ? IconFileText : kind === 'signature' ? IconWritingSign : IconPhoto;
  const iconStyle =
    kind === 'pdf'
      ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
      : kind === 'signature'
      ? 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300'
      : 'bg-cyan-50 text-cyan-600 dark:bg-cyan-500/15 dark:text-cyan-300';

  const barEl = (heightClass: string, textClass: string) => (
    <div className={`relative ${heightClass} w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)] border border-[var(--color-border)]`}>
      <div
        className="charge-sweep relative h-full rounded-full bg-[#06B6D4] transition-[width] duration-200 ease-out"
        style={{ width: pct !== undefined ? `${Math.max(8, pct)}%` : '60%' }}
      />
      {pct !== undefined && (
        <span
          className={`absolute inset-0 flex items-center justify-center font-mono-spec ${textClass} font-bold ${
            pct >= 52 ? 'text-slate-950' : 'text-[var(--color-text)]'
          }`}
        >
          {pct}%
        </span>
      )}
    </div>
  );

  if (compact) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-4 text-center space-y-2.5"
      >
        <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)]">
          <span className={`inline-flex h-7 w-7 items-center justify-center rounded-md ${iconStyle}`}>
            <Icon size={16} stroke={1.75} aria-hidden="true" />
          </span>
        </div>

        <div className="mx-auto max-w-[220px] space-y-1.5">
          {barEl('h-5', 'text-[10px]')}
          <p className="text-[12px] font-semibold text-[var(--color-text)]">{label}</p>
          {detail && <p className="text-[11px] text-[var(--color-text-secondary)]">{detail}</p>}
        </div>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] px-5 py-8 text-center space-y-4"
    >
      <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-muted)]">
        <span className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${iconStyle}`}>
          <Icon size={22} stroke={1.75} aria-hidden="true" />
        </span>
      </div>

      <div className="mx-auto max-w-sm space-y-2">
        {barEl('h-6', 'text-[11px]')}
        <p className="text-sm font-semibold text-[var(--color-text)]">{label}</p>
        {detail && <p className="text-xs text-[var(--color-text-secondary)]">{detail}</p>}
      </div>
    </div>
  );
}
