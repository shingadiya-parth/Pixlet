import React, { useRef, useState } from 'react';
import { IconTrash } from '@tabler/icons-react';

interface SwipeToRemoveItemProps {
  onRemove: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}

const SWIPE_THRESHOLD = 92;
const MAX_DRAG = 132;

/**
 * Tiny Tap #4: Swipe-away list item wrapper.
 * Swiping left reveals a red Remove cue underneath and removes on release past threshold.
 * Uses touch-action: pan-y so vertical page scrolling stays smooth.
 */
export function SwipeToRemoveItem({
  onRemove,
  disabled = false,
  children,
}: SwipeToRemoveItemProps) {
  const [offsetX, setOffsetX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [removing, setRemoving] = useState(false);
  const startRef = useRef<{ x: number; y: number; locked: 'x' | 'y' | null } | null>(null);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (disabled || removing || e.touches.length !== 1) return;
    startRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      locked: null,
    };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!startRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - startRef.current.x;
    const dy = e.touches[0].clientY - startRef.current.y;

    if (startRef.current.locked === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      startRef.current.locked = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }

    if (startRef.current.locked !== 'x') return;
    if (dx >= 0) {
      setOffsetX(0);
      return;
    }
    setDragging(true);
    setOffsetX(Math.max(-MAX_DRAG, dx));
  };

  const handleTouchEnd = () => {
    if (!startRef.current) return;
    startRef.current = null;
    setDragging(false);

    if (offsetX <= -SWIPE_THRESHOLD) {
      setRemoving(true);
      setOffsetX(-320);
      window.setTimeout(onRemove, 180);
    } else {
      setOffsetX(0);
    }
  };

  const revealOpacity = Math.min(1, Math.abs(offsetX) / 56);
  const armed = offsetX <= -SWIPE_THRESHOLD;

  return (
    <div className="relative overflow-hidden rounded-xl">
      {/* Underlying remove action revealed on swipe left */}
      <div
        aria-hidden="true"
        style={{ opacity: revealOpacity }}
        className={`absolute inset-0 flex items-center justify-end pr-5 rounded-xl transition-colors duration-150 ${
          armed ? 'bg-[#dc2626] text-white' : 'bg-[var(--color-error-soft)] text-[var(--color-error)]'
        }`}
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
          <IconTrash size={18} stroke={1.75} />
          <span>{armed ? 'Release to remove' : 'Remove'}</span>
        </span>
      </div>

      {/* Foreground item */}
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{
          transform: `translate3d(${offsetX}px, 0, 0)`,
          opacity: removing ? 0 : 1,
          transition: dragging
            ? 'none'
            : 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
          touchAction: 'pan-y',
        }}
      >
        {children}
      </div>
    </div>
  );
}
