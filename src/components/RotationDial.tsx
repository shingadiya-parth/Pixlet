import React, { useRef, useState } from 'react';

interface RotationDialProps {
  value: number; // 0..359
  onChange: (angle: number) => void;
}

/**
 * Tiny Tap #10: Tactile circular rotation dial knob with 0..359° feedback.
 */
export function RotationDial({ value, onChange }: RotationDialProps) {
  const dialRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const updateAngle = (clientX: number, clientY: number) => {
    const el = dialRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rad = Math.atan2(clientY - cy, clientX - cx);
    let deg = Math.round((rad * 180) / Math.PI + 90);
    if (deg < 0) deg += 360;
    deg = deg % 360;

    // Gentle magnetic snap near 0/90/180/270°
    for (const snap of [0, 90, 180, 270, 360]) {
      if (Math.abs(deg - snap) <= 4) {
        deg = snap % 360;
        break;
      }
    }
    onChange(deg);
  };

  return (
    <div className="flex items-center gap-3">
      <div
        ref={dialRef}
        role="slider"
        tabIndex={0}
        aria-label="Rotation angle dial"
        aria-valuemin={0}
        aria-valuemax={359}
        aria-valuenow={value}
        aria-valuetext={`${value} degrees`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateAngle(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (dragging) updateAngle(e.clientX, e.clientY);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
            e.preventDefault();
            onChange((value + 5) % 360);
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
            e.preventDefault();
            onChange((value - 5 + 360) % 360);
          }
        }}
        className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border bg-[var(--color-bg)] select-none touch-none cursor-grab active:cursor-grabbing transition-shadow ${
          dragging
            ? 'border-[var(--color-primary)] shadow-[0_0_0_4px_var(--color-primary-soft)]'
            : 'border-[var(--color-border-strong)] hover:border-[var(--color-primary)]'
        }`}
      >
        {/* Cardinal tick marks */}
        {[0, 90, 180, 270].map((tick) => (
          <span
            key={tick}
            aria-hidden="true"
            className="absolute h-1.5 w-0.5 rounded-full bg-[var(--color-border-strong)]"
            style={{
              transform: `rotate(${tick}deg) translateY(-19px)`,
            }}
          />
        ))}
        {/* Rotating knob needle */}
        <span
          aria-hidden="true"
          className="absolute inset-1.5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] shadow-sm flex items-start justify-center pt-1"
          style={{
            transform: `rotate(${value}deg)`,
            transition: dragging ? 'none' : 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <span className="h-2.5 w-1 rounded-full bg-[var(--color-primary)]" />
        </span>
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--color-text-secondary)]">Angle dial</p>
        <p className="font-mono-spec text-sm font-semibold text-[var(--color-text)]">{value}°</p>
      </div>
    </div>
  );
}
