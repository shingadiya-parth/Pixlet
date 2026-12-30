import React, { useId, useState } from 'react';
import { IconChevronDown } from '@tabler/icons-react';

interface AdvancedSectionProps {
  label?: string;
  children: React.ReactNode;
}

/**
 * Compact collapsible panel for secondary tool options, closed by default.
 */
export function AdvancedSection({ label = 'Advanced settings', children }: AdvancedSectionProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="border-t border-[var(--color-border)] pt-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center justify-between py-1 text-left text-[13px] font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-primary)] transition-colors"
      >
        <span>{label}</span>
        <IconChevronDown
          size={16}
          stroke={1.75}
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-[var(--color-primary)]' : ''
          }`}
        />
      </button>
      <div id={panelId} className="accordion-grid" data-open={open ? 'true' : 'false'}>
        <div className="accordion-inner">
          <div className="pt-3 space-y-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
