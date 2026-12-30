import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { IconArrowRight, IconBulb, IconChevronDown, IconShieldCheck } from '@tabler/icons-react';
import { getToolBySlug } from '../data/tools';
import { getRouteMeta } from '../utils/seo';

interface ToolSeoContentProps {
  pathname: string;
}

/**
 * Rich below-the-fold content for direct Google Search tool landing pages:
 * 3-step How To guide, practical tips, privacy guarantee, related tool links,
 * and FAQ accordion synced 1:1 with the route's FAQPage JSON-LD schema.
 */
export function ToolSeoContent({ pathname }: ToolSeoContentProps) {
  const meta = getRouteMeta(pathname);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const hasContent =
    (meta.steps && meta.steps.length > 0) ||
    (meta.tips && meta.tips.length > 0) ||
    (meta.related && meta.related.length > 0) ||
    (meta.faqs && meta.faqs.length > 0);

  if (!hasContent) return null;

  const relatedTools = (meta.related ?? [])
    .map((slug) => getToolBySlug(slug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item));

  return (
    <div className="mt-10 space-y-6 border-t border-[var(--color-border)] pt-8">
      {/* Intro summary for search visitors */}
      {meta.summary && (
        <section className="max-w-3xl space-y-1.5">
          <h2 className="text-[19px] font-bold text-[var(--color-text)]">
            About {meta.breadcrumbLabel}
          </h2>
          <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
            {meta.summary}
          </p>
        </section>
      )}

      {/* How to use + Helpful tips */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {meta.steps && meta.steps.length > 0 && (
          <section className="raybeans-card p-5 md:col-span-7">
            <h2 className="text-[15px] font-bold text-[var(--color-text)] mb-3.5">
              How to use {meta.breadcrumbLabel}
            </h2>
            <ol className="space-y-3">
              {meta.steps.map((step, idx) => (
                <li key={step} className="flex items-start gap-3 text-[14px] text-[var(--color-text-secondary)]">
                  <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-soft)] font-mono-spec text-[11px] font-bold text-[var(--color-primary)]">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {meta.tips && meta.tips.length > 0 && (
          <section className="raybeans-card p-5 md:col-span-5">
            <h2 className="flex items-center gap-1.5 text-[15px] font-bold text-[var(--color-text)] mb-3.5">
              <IconBulb size={16} stroke={1.75} className="text-[#F59E0B]" aria-hidden="true" />
              Helpful tips
            </h2>
            <ul className="space-y-2.5 text-[14px] text-[var(--color-text-secondary)]">
              {meta.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" aria-hidden="true" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {/* Trust & local privacy bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-[13px] text-[var(--color-text-secondary)]">
        <span className="inline-flex items-center gap-2 font-medium text-[var(--color-text)]">
          <IconShieldCheck size={18} stroke={1.75} className="text-[#10B981]" aria-hidden="true" />
          Processed privately in your browser — files never leave your device.
        </span>
        <Link
          to="/#tools"
          className="inline-flex items-center gap-1 font-semibold text-[var(--color-primary)] hover:underline whitespace-nowrap"
        >
          Explore all tools
          <IconArrowRight size={14} stroke={2} aria-hidden="true" />
        </Link>
      </div>

      {/* Related tools for easy switching & internal SEO linking */}
      {relatedTools.length > 0 && (
        <section>
          <h2 className="text-[15px] font-bold text-[var(--color-text)] mb-2.5">
            More tools you may need
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {relatedTools.map(({ to, shortLabel, description, Icon, iconBg, iconColor }) => (
              <Link
                key={to}
                to={to}
                className="raybeans-card group flex flex-col gap-1.5 p-3.5 transition-all hover:-translate-y-0.5 hover:border-[var(--color-primary)]"
              >
                <div className="flex items-center gap-2">
                  <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${iconBg} ${iconColor}`}>
                    <Icon size={17} stroke={1.75} aria-hidden="true" />
                  </span>
                  <span className="truncate text-[13px] font-semibold text-[var(--color-text)] group-hover:text-[var(--color-primary)]">
                    {shortLabel}
                  </span>
                </div>
                <span className="text-[11px] leading-snug text-[var(--color-text-secondary)] line-clamp-2">
                  {description}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Tool FAQ accordion */}
      {meta.faqs && meta.faqs.length > 0 && (
        <section>
          <h2 className="text-[15px] font-bold text-[var(--color-text)] mb-2.5">
            Frequently asked questions
          </h2>
          <div className="raybeans-card divide-y divide-[var(--color-border)] px-4">
            {meta.faqs.map((item, idx) => {
              const isOpen = openFaq === idx;
              const panelId = `tool-faq-${idx}`;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    className="flex w-full items-center justify-between gap-4 py-3.5 text-left text-[14px] font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)] transition-colors"
                  >
                    <span>{item.q}</span>
                    <IconChevronDown
                      size={16}
                      stroke={1.75}
                      aria-hidden="true"
                      className={`shrink-0 text-[var(--color-text-secondary)] transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-[var(--color-primary)]' : ''
                      }`}
                    />
                  </button>
                  <div id={panelId} className="accordion-grid" data-open={isOpen ? 'true' : 'false'}>
                    <div className="accordion-inner">
                      <p className="pb-3.5 pr-6 text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
                        {item.a}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
