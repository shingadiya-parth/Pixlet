import { describe, expect, it } from 'vitest';
import { calculateAge, daysInMonth, isLeapYear, parseIsoDateStrict } from '../utils/ageCalculator';

describe('ageCalculator', () => {
  it('identifies leap years accurately', () => {
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
  });

  it('returns correct days per month', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2025, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 1)).toBe(31);
  });

  it('rejects invalid calendar dates like Feb 29 on non-leap year', () => {
    expect(parseIsoDateStrict('2025-02-29')).toBeNull();
    expect(parseIsoDateStrict('2024-02-29')).toEqual({ year: 2024, month: 2, day: 29 });
  });

  it('calculates exact age across month boundaries and leap years', () => {
    const res = calculateAge('2000-02-29', '2026-03-01');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.result.years).toBe(26);
      expect(res.result.months).toBe(0);
      expect(res.result.days).toBe(0);
    }

    const nextDay = calculateAge('2000-02-29', '2026-03-02');
    expect(nextDay.ok).toBe(true);
    if (nextDay.ok) {
      expect(nextDay.result.years).toBe(26);
      expect(nextDay.result.months).toBe(0);
      expect(nextDay.result.days).toBe(1);
    }
  });

  it('rejects future birth dates after cut-off date', () => {
    const res = calculateAge('2030-01-01', '2026-12-30');
    expect(res.ok).toBe(false);
  });

  it('handles same-day birth and cut-off date as zero', () => {
    const res = calculateAge('2026-12-30', '2026-12-30');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.result.years).toBe(0);
      expect(res.result.months).toBe(0);
      expect(res.result.days).toBe(0);
      expect(res.result.totalDays).toBe(0);
    }
  });
});
