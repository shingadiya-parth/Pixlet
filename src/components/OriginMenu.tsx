import React, { useEffect, useId, useRef, useState } from 'react';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';

export interface OriginMenuOption {
  id: string;
  label: string;
  detail?: string;
}

interface OriginMenuProps {
  buttonLabel: string;
  options: OriginMenuOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  ariaLabel?: string;
}

/**
 * Origin-Aware Menu: Computes transform-origin dynamically from the exact
 * click point inside the trigger so the popover visibly expands from your click.
 */
export function OriginMenu({
  buttonLabel,
  options,
  selectedId,
  onSelect,
  ariaLabel = buttonLabel,
}: OriginMenuProps) {
  const menuId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [originX, setOriginX] = useState('24px');

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!wrapperRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!open && wrapperRef.current) {
      const rect = wrapperRef.current.getBoundingClientRect();
      const relX =
        e.clientX > 0 ? Math.max(12, Math.min(rect.width - 12, e.clientX - rect.left)) : rect.width / 2;
      setOriginX(`${Math.round(relX)}px`);
    }
    setOpen((prev) => !prev);
  };

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={ariaLabel}
        onClick={handleToggle}
        className="raybeans-btn-secondary h-9 px-3 text-[13px]"
      >
        <span>{buttonLabel}</span>
        <IconChevronDown
          size={16}
          stroke={1.75}
          aria-hidden="true"
          className={`text-[var(--color-text-secondary)] transition-transform duration-180 ${
            open ? 'rotate-180 text-[var(--color-primary)]' : ''
          }`}
        />
      </button>

      <div
        id={menuId}
        role="menu"
        aria-hidden={!open}
        style={{ transformOrigin: `${originX} top` }}
        className={`absolute left-0 z-30 mt-2 min-w-[240px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-[0_14px_32px_-12px_rgba(15,23,42,0.28)] transition-[transform,opacity] duration-180 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          open
            ? 'opacity-100 scale-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 scale-90 -translate-y-1 pointer-events-none'
        }`}
      >
        {options.map((option) => {
          const active = selectedId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="menuitemradio"
              aria-checked={active}
              tabIndex={open ? 0 : -1}
              onClick={() => {
                onSelect(option.id);
                setOpen(false);
                triggerRef.current?.focus();
              }}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[13px] transition-colors ${
                active
                  ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                  : 'text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
              }`}
            >
              <span className="truncate">{option.label}</span>
              <span className="flex items-center gap-2 shrink-0">
                {option.detail && (
                  <span className="font-mono-spec text-[12px] text-[var(--color-text-secondary)]">
                    {option.detail}
                  </span>
                )}
                {active && <IconCheck size={14} stroke={2} aria-hidden="true" />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
