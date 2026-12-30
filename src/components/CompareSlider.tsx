import React, { useRef, useState } from 'react';
import { IconArrowsHorizontal } from '@tabler/icons-react';

interface CompareSliderProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  aspectClass?: string;
}

/**
 * Tiny Tap #26: Tactile before/after comparison slider using GPU clip-path and transform.
 */
export function CompareSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Original',
  afterLabel = 'Cleaned',
  aspectClass = 'aspect-[3/1]',
}: CompareSliderProps) {
  const [percent, setPercent] = useState(50);
  const [dragging, setDragging] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const updateFromClientX = (clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0) return;
    const next = ((clientX - rect.left) / rect.width) * 100;
    setPercent(Math.max(4, Math.min(96, next)));
  };

  return (
    <div className="space-y-2">
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        className={`relative w-full ${aspectClass} min-h-[112px] overflow-hidden rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] select-none touch-none cursor-ew-resize`}
      >
        {/* After layer (full width underneath) */}
        <img
          src={afterSrc}
          alt={afterLabel}
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain bg-[var(--color-surface)]"
        />

        {/* Before layer clipped smoothly to slider position */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain bg-[var(--color-surface-muted)]"
          />
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute top-2 left-2 whitespace-nowrap rounded-md bg-[var(--color-surface)]/95 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text)] shadow-sm">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute top-2 right-2 whitespace-nowrap rounded-md bg-[var(--color-primary)]/95 px-2 py-0.5 text-[11px] font-semibold text-white shadow-sm">
          {afterLabel}
        </span>

        {/* Accessible range input */}
        <input
          type="range"
          min={0}
          max={100}
          value={Math.round(percent)}
          onChange={(e) => setPercent(Number(e.target.value))}
          aria-label="Compare original and cleaned signature"
          className="peer sr-only"
        />

        {/* Divider line + handle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[var(--color-primary)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--color-primary)]"
          style={{ left: `${percent}%`, transform: 'translateX(-50%)' }}
        >
          <div
            className={`absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-[var(--color-primary)] text-white shadow-sm transition-transform duration-150 ${
              dragging ? 'scale-110' : 'scale-100'
            }`}
          >
            <IconArrowsHorizontal size={16} stroke={1.75} aria-hidden="true" />
          </div>
        </div>
      </div>
      <p className="text-[11px] text-[var(--color-text-secondary)] flex items-center justify-between">
        <span>Drag handle to compare before &amp; after</span>
        <span className="font-mono-spec">{Math.round(percent)}%</span>
      </p>
    </div>
  );
}
