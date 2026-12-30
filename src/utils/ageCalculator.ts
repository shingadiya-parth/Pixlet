import type { AgeResult } from '../types';

export interface ParsedDate {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

export function parseIsoDateStrict(value: string): ParsedDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isInteger(year) || year < 1900 || year > 9999) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  const maxDay = daysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > maxDay) return null;
  return { year, month, day };
}

function toUtcMs(d: ParsedDate): number {
  return Date.UTC(d.year, d.month - 1, d.day);
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export type AgeCalculationResponse =
  | { ok: true; result: AgeResult }
  | { ok: false; error: string };

export function calculateAge(dobIso: string, cutoffIso: string): AgeCalculationResponse {
  if (!dobIso.trim() || !cutoffIso.trim()) {
    return { ok: false, error: 'Please enter both a date of birth and a cut-off date.' };
  }

  const dob = parseIsoDateStrict(dobIso);
  if (!dob) {
    return { ok: false, error: 'Date of birth is invalid. Please pick a valid calendar date.' };
  }

  const cutoff = parseIsoDateStrict(cutoffIso);
  if (!cutoff) {
    return { ok: false, error: 'Cut-off date is invalid. Please pick a valid calendar date.' };
  }

  const dobMs = toUtcMs(dob);
  const cutoffMs = toUtcMs(cutoff);

  if (dobMs > cutoffMs) {
    return {
      ok: false,
      error: 'Date of birth cannot be after the cut-off date. Please choose an earlier birth date or later cut-off date.',
    };
  }

  let years = cutoff.year - dob.year;
  let months = cutoff.month - dob.month;
  let days = cutoff.day - dob.day;

  if (days < 0) {
    months -= 1;
    // Borrow days from the month preceding the cut-off date
    const prevMonth = cutoff.month === 1 ? 12 : cutoff.month - 1;
    const prevYear = cutoff.month === 1 ? cutoff.year - 1 : cutoff.year;
    days += daysInMonth(prevYear, prevMonth);
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  const totalDays = Math.round((cutoffMs - dobMs) / 86_400_000);

  // Days until next birthday relative to cut-off date
  let nextBdayYear = cutoff.year;
  const makeBirthday = (yr: number): ParsedDate => {
    const clampedDay = dob.month === 2 && dob.day === 29 && !isLeapYear(yr) ? 28 : dob.day;
    return { year: yr, month: dob.month, day: clampedDay };
  };
  let nextBday = makeBirthday(nextBdayYear);
  if (toUtcMs(nextBday) <= cutoffMs) {
    nextBdayYear += 1;
    nextBday = makeBirthday(nextBdayYear);
  }
  const nextBirthdayDays = Math.round((toUtcMs(nextBday) - cutoffMs) / 86_400_000);

  return {
    ok: true,
    result: {
      years,
      months,
      days,
      totalDays,
      nextBirthdayDays,
    },
  };
}
