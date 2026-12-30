import React, { useMemo, useState } from 'react';
import { ToolLayout } from '../components/ToolLayout';
import { ErrorMessage } from '../components/ErrorMessage';
import { CountUpNumber } from '../components/CountUpNumber';
import { DatePickerField } from '../components/DatePickerField';
import { calculateAge, todayIsoDate } from '../utils/ageCalculator';

export function AgeCalculator() {
  const [dob, setDob] = useState('');
  const [cutoff, setCutoff] = useState(todayIsoDate());

  const evaluation = useMemo(() => {
    if (!dob) return null;
    return calculateAge(dob, cutoff);
  }, [dob, cutoff]);

  return (
    <ToolLayout
      breadcrumbLabel="Age Calculator"
      title="Age Calculator"
      description="Find exact age in years, months, and days between two dates."
    >
      <div className={`grid grid-cols-1 gap-5 ${evaluation ? 'lg:grid-cols-12' : 'max-w-md'}`}>
        <div className={evaluation ? 'lg:col-span-5' : ''}>
          <div className="raybeans-card p-5 space-y-4">
            <DatePickerField
              label="Date of birth"
              value={dob}
              max={cutoff || undefined}
              onChange={setDob}
            />

            <DatePickerField
              label="Cut-off date"
              value={cutoff}
              onChange={setCutoff}
            />

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setCutoff(todayIsoDate())}
                className="raybeans-btn-secondary px-3.5 text-xs h-9"
              >
                Use Today
              </button>
              <button
                type="button"
                onClick={() => {
                  setDob('');
                  setCutoff(todayIsoDate());
                }}
                className="text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-text)] px-2 py-2"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {evaluation && (
          <div className="lg:col-span-7">
            <div className="raybeans-card p-5 sm:p-6">
              {!evaluation.ok ? (
                <ErrorMessage title="Invalid date range" message={evaluation.error} />
              ) : (
                <div className="space-y-5 animate-spring-pop">
                  <div>
                    <p className="text-xs font-medium text-[var(--color-text-secondary)]">Exact age</p>
                    <div className="mt-2.5 grid grid-cols-3 gap-3">
                      <div className="rounded-lg bg-[var(--color-primary-soft)] border border-[var(--color-primary-tint)] p-3.5 text-center">
                        <p className="font-mono-spec text-3xl sm:text-4xl font-bold text-[var(--color-primary)]">
                          <CountUpNumber value={evaluation.result.years} />
                        </p>
                        <p className="mt-1 text-xs font-medium text-[var(--color-text-secondary)]">
                          {evaluation.result.years === 1 ? 'Year' : 'Years'}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] p-3.5 text-center">
                        <p className="font-mono-spec text-3xl sm:text-4xl font-bold text-[var(--color-text)]">
                          <CountUpNumber value={evaluation.result.months} />
                        </p>
                        <p className="mt-1 text-xs font-medium text-[var(--color-text-secondary)]">
                          {evaluation.result.months === 1 ? 'Month' : 'Months'}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[var(--color-bg)] border border-[var(--color-border)] p-3.5 text-center">
                        <p className="font-mono-spec text-3xl sm:text-4xl font-bold text-[var(--color-text)]">
                          <CountUpNumber value={evaluation.result.days} />
                        </p>
                        <p className="mt-1 text-xs font-medium text-[var(--color-text-secondary)]">
                          {evaluation.result.days === 1 ? 'Day' : 'Days'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-[var(--color-border)] pt-4 text-sm">
                    <div>
                      <p className="text-xs text-[var(--color-text-secondary)]">Total elapsed days</p>
                      <p className="mt-0.5 font-mono-spec font-semibold text-[var(--color-text)]">
                        <CountUpNumber
                          value={evaluation.result.totalDays}
                          format={(v) => `${v.toLocaleString()} days`}
                        />
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--color-text-secondary)]">Days until next birthday</p>
                      <p className="mt-0.5 font-mono-spec font-semibold text-[var(--color-text)]">
                        <CountUpNumber
                          value={evaluation.result.nextBirthdayDays}
                          format={(v) => `${v.toLocaleString()} days`}
                        />
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </ToolLayout>
  );
}
