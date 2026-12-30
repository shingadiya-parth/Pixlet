import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { IconCalendar, IconChevronLeft, IconChevronRight } from '@tabler/icons-react';

interface DatePickerFieldProps {
  label: string;
  value: string; // YYYY-MM-DD
  max?: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function parseIso(iso: string): { year: number; month: number; day: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  return { year, month, day };
}

function toIso(year: number, month: number, day: number): string {
  const mm = String(month + 1).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${year}-${mm}-${dd}`;
}

/**
 * Tiny Tap #24: Clean tactile calendar picker paired with an accessible native date input.
 * Typing or native mobile selection continues to work directly alongside the popover grid.
 */
export function DatePickerField({ label, value, max, onChange }: DatePickerFieldProps) {
  const inputId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const initialParsed = parseIso(value) ?? parseIso(max ?? '') ?? {
    year: new Date().getFullYear(),
    month: new Date().getMonth(),
    day: new Date().getDate(),
  };

  const [viewYear, setViewYear] = useState(initialParsed.year);
  const [viewMonth, setViewMonth] = useState(initialParsed.month);
  const [monthKey, setMonthKey] = useState(0);

  useEffect(() => {
    if (!open) return;
    const p = parseIso(value);
    if (p) {
      setViewYear(p.year);
      setViewMonth(p.month);
    }
    const onPointerDown = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, value]);

  const shiftMonth = (delta: number) => {
    let nextM = viewMonth + delta;
    let nextY = viewYear;
    if (nextM < 0) {
      nextM = 11;
      nextY -= 1;
    } else if (nextM > 11) {
      nextM = 0;
      nextY += 1;
    }
    setViewYear(nextY);
    setViewMonth(nextM);
    setMonthKey((k) => k + 1);
  };

  const days = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push({ day: null, iso: null });
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({ day: d, iso: toIso(viewYear, viewMonth, d) });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const yearOptions = useMemo(() => {
    const endYear = new Date().getFullYear() + 5;
    const years: number[] = [];
    for (let y = endYear; y >= 1900; y -= 1) years.push(y);
    return years;
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      <label htmlFor={inputId} className="block text-sm font-medium text-[var(--color-text)]">
        {label}
      </label>
      <div className="mt-1.5 flex items-center gap-2">
        <input
          id={inputId}
          type="date"
          value={value}
          max={max}
          onChange={(e) => onChange(e.target.value)}
          className="flex-1 min-w-0 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2.5 text-sm font-mono-spec text-[var(--color-text)]"
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={`Open calendar for ${label}`}
          className={`inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg border transition-colors ${
            open
              ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
              : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
          }`}
        >
          <IconCalendar size={18} stroke={1.75} aria-hidden="true" />
        </button>
      </div>

      {open && (
        <div
          role="dialog"
          aria-label={`${label} calendar`}
          style={{ transformOrigin: 'top right' }}
          className="animate-spring-pop absolute right-0 z-30 mt-2 w-[276px] max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.28)]"
        >
          <div className="mb-2.5 flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]"
            >
              <IconChevronLeft size={16} stroke={1.75} aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1">
              <select
                value={viewMonth}
                onChange={(e) => {
                  setViewMonth(Number(e.target.value));
                  setMonthKey((k) => k + 1);
                }}
                aria-label="Select month"
                className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-1 text-xs font-semibold text-[var(--color-text)]"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m.slice(0, 3)}
                  </option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(e) => {
                  setViewYear(Number(e.target.value));
                  setMonthKey((k) => k + 1);
                }}
                aria-label="Select year"
                className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-1 font-mono-spec text-xs font-semibold text-[var(--color-text)]"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]"
            >
              <IconChevronRight size={16} stroke={1.75} aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] font-medium text-[var(--color-text-secondary)] mb-1">
            {WEEKDAYS.map((wd) => (
              <span key={wd} className="py-1">
                {wd}
              </span>
            ))}
          </div>

          <div
            key={monthKey}
            className="grid grid-cols-7 gap-0.5 animate-[raybeans-stagger-in_160ms_ease_both]"
          >
            {days.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <span key={`empty-${idx}`} className="h-8 w-8" />;
              }
              const selected = cell.iso === value;
              const disabled = Boolean(max && cell.iso > max);
              return (
                <button
                  key={cell.iso}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onChange(cell.iso!);
                    setOpen(false);
                  }}
                  aria-pressed={selected}
                  className={`h-8 w-full rounded-lg font-mono-spec text-xs transition-all duration-120 ${
                    selected
                      ? 'bg-[var(--color-primary)] text-white font-semibold scale-105'
                      : disabled
                      ? 'text-slate-300 cursor-not-allowed'
                      : 'text-[var(--color-text)] hover:bg-[var(--color-primary-soft)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
