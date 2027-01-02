import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Breadcrumbs } from './Breadcrumbs';
import { AdSlot } from './AdSlot';
import { QuickToolFab } from './QuickToolFab';
import { ToolSeoContent } from './ToolSeoContent';
import { TOOL_LIST } from '../data/tools';

interface ToolResultAdContextValue {
  registerResultVisible: (visible: boolean) => void;
}

const ToolResultAdContext = createContext<ToolResultAdContextValue | null>(null);

/**
 * Marks the parent ToolLayout workspace as currently displaying a completed result,
 * so the full-width post-result AdSense slot appears cleanly below the tool card
 * (never crammed against Download buttons).
 */
export function useReportToolResult(isVisible: boolean) {
  const ctx = useContext(ToolResultAdContext);
  useEffect(() => {
    if (!ctx) return;
    ctx.registerResultVisible(isVisible);
    return () => {
      ctx.registerResultVisible(false);
    };
  }, [ctx, isVisible]);
}

interface ToolLayoutProps {
  breadcrumbLabel: string;
  title: string;
  description: string;
  shortAnswer?: string;
  seoSlug?: string;
  isAi?: boolean;
  children: React.ReactNode;
}

export function ToolLayout({
  breadcrumbLabel,
  title,
  description,
  shortAnswer,
  seoSlug,
  isAi = false,
  children,
}: ToolLayoutProps) {
  const { pathname } = useLocation();
  const toolSlug = pathname.replace(/^\/(tools|convert)\//, '').replace(/[^a-z0-9-]/gi, '');
  const [hasResult, setHasResult] = useState(false);

  const registerResultVisible = useCallback((visible: boolean) => {
    setHasResult(visible);
  }, []);

  useEffect(() => {
    setHasResult(false);
  }, [pathname]);

  return (
    <ToolResultAdContext.Provider value={{ registerResultVisible }}>
      <div className="mx-auto max-w-[1440px] px-3 pt-3 pb-20 sm:px-6 sm:py-6 lg:pb-10">
        <div className="flex items-start justify-center gap-5">
          {/* Desktop left ad-ready sidebar placeholder (collapses below xl) */}
          <AdSlot position="workspace-left" />

          <div className="min-w-0 flex-1 max-w-[1040px]">
            {/* Quick horizontal tool switcher strip */}
            <nav
              aria-label="Quick tool switcher"
              className="-mx-3 mb-3 flex items-center gap-1.5 overflow-x-auto px-3 pb-1.5 sm:mx-0 sm:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {TOOL_LIST.map((tool) => {
                const active =
                  pathname === tool.to ||
                  (tool.slug === 'smart-converter' && pathname.startsWith('/convert/'));
                return (
                  <Link
                    key={tool.to}
                    to={tool.to}
                    aria-current={active ? 'page' : undefined}
                    className={`shrink-0 rounded-lg border px-2.5 py-1 text-[12px] font-medium whitespace-nowrap transition-colors ${
                      active
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                    }`}
                  >
                    {tool.shortLabel}
                  </Link>
                );
              })}
            </nav>

            <Breadcrumbs
              items={[
                { label: 'Home', to: '/' },
                { label: 'Tools', to: '/#tools' },
                { label: breadcrumbLabel },
              ]}
            />

            {/* Top banner above H1 across upload, processing, and result states */}
            <AdSlot position="header-banner" className="mb-3.5" />

            <header className="mb-4 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1
                  style={toolSlug ? { viewTransitionName: `tool-title-${toolSlug}` } : undefined}
                  className="text-[26px] sm:text-[34px] font-bold leading-[1.12] tracking-tight text-[var(--color-text)]"
                >
                  {title}
                </h1>
                {isAi && (
                  <span className="text-[12px] font-semibold text-[var(--color-accent-text)]">
                    · Client-Side AI
                  </span>
                )}
              </div>
              <p className="mt-1.5 text-[14px] sm:text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
                {shortAnswer ?? description}
              </p>
            </header>

            <div className="space-y-4 sm:space-y-5">{children}</div>

            {/* Post-result ad space shown ONLY after processing finishes, safely below tool card */}
            {hasResult && <AdSlot position="after-result" className="mt-5 sm:mt-6" />}

            <ToolSeoContent pathname={seoSlug ?? pathname} />

            <AdSlot position="below-tool-results" className="mt-6 sm:mt-8" />
          </div>

          {/* Desktop right ad-ready sidebar placeholder (collapses below xl) */}
          <AdSlot position="workspace-right" />
        </div>

        <QuickToolFab />
      </div>
    </ToolResultAdContext.Provider>
  );
}
