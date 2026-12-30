import { ADS_ENABLED } from '../config/site';

export type AdSlotPosition =
  | 'header-banner'
  | 'home-hero-rectangle'
  | 'workspace-left'
  | 'workspace-right'
  | 'after-result'
  | 'below-tool-results'
  | 'home-between-sections'
  | 'desktop-sidebar';

interface AdSlotProps {
  position: AdSlotPosition;
  className?: string;
}

const SLOT_META: Record<AdSlotPosition, { label: string; sizeHint: string; wrapperClass: string }> = {
  'header-banner': {
    label: 'Ad Space · Top Banner',
    sizeHint: '320×50 / 728×90',
    wrapperClass: 'flex min-h-[56px] md:min-h-[90px] w-full flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2',
  },
  'home-hero-rectangle': {
    label: 'Ad Space · Home Hero',
    sizeHint: '336×280 / Responsive',
    wrapperClass: 'flex min-h-[200px] sm:min-h-[250px] lg:min-h-[280px] w-full flex-col items-center justify-center gap-1',
  },
  'workspace-left': {
    label: 'Ad Space · Sidebar',
    sizeHint: '160×600',
    wrapperClass: 'hidden xl:flex w-[148px] min-h-[360px] shrink-0 flex-col items-center justify-center sticky top-20 self-start gap-1',
  },
  'workspace-right': {
    label: 'Ad Space · Sidebar',
    sizeHint: '160×600',
    wrapperClass: 'hidden xl:flex w-[148px] min-h-[360px] shrink-0 flex-col items-center justify-center sticky top-20 self-start gap-1',
  },
  'after-result': {
    label: 'Ad Space · Post-Result',
    sizeHint: '300×250 / Responsive',
    wrapperClass: 'flex min-h-[90px] w-full flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2',
  },
  'below-tool-results': {
    label: 'Ad Space · Below Guide',
    sizeHint: 'Responsive',
    wrapperClass: 'flex min-h-[90px] w-full flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2',
  },
  'home-between-sections': {
    label: 'Ad Space · Mid Banner',
    sizeHint: '320×100 / 728×90',
    wrapperClass: 'flex min-h-[76px] md:min-h-[90px] w-full flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2',
  },
  'desktop-sidebar': {
    label: 'Ad Space · Sidebar',
    sizeHint: '160×600',
    wrapperClass: 'hidden xl:flex w-[148px] min-h-[360px] shrink-0 flex-col items-center justify-center gap-1',
  },
};

/**
 * Clean, empty AdSense-ready reserved slot (no decorative artwork or fake ads).
 * Matches the reference tool-site pattern: stable top banner, empty hero rectangle,
 * post-result unit safely separated from the Download button, and below-guide unit.
 */
export function AdSlot({ position, className = '' }: AdSlotProps) {
  if (!ADS_ENABLED) {
    return null;
  }

  const meta = SLOT_META[position];

  return (
    <aside
      aria-label="Advertisement space"
      data-ad-slot={position}
      className={`rounded-2xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-muted)]/35 px-4 py-3 text-center ${meta.wrapperClass} ${className}`}
    >
      <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
        {meta.label}
      </span>
      <span className="font-mono-spec text-[10px] text-[var(--color-text-secondary)]/75">
        {meta.sizeHint}
      </span>
    </aside>
  );
}
