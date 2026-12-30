import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  IconArrowRight,
  IconBolt,
  IconChevronDown,
  IconDeviceDesktop,
  IconLayersSubtract,
  IconMail,
  IconPhoto,
  IconSearch,
  IconShieldCheck,
  IconSparkles,
  IconX,
} from '@tabler/icons-react';
import { DIMENSION_PRESETS } from '../data/presets';
import { TOOL_CATEGORIES, TOOL_LIST, type ToolCategory } from '../data/tools';
import { BRAND_ICONS } from '../data/brandIcons';
import type { DimensionPreset } from '../types';
import { useGlobalSearch } from '../context/SearchContext';
import { ADS_ENABLED } from '../config/site';
import { AdSlot } from '../components/AdSlot';
import { navigateWithTransition } from '../utils/viewTransition';

const VALUE_PILLARS = [
  {
    title: 'Smart Dynamic Converter',
    description:
      'Switch between JPG, PNG, WebP, SVG, and PDF inside one fast workspace without digging through duplicate pages.',
    Icon: IconPhoto,
    iconBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-300',
    to: '/convert/jpg-to-png',
    cta: 'Open Converter',
  },
  {
    title: 'Client-Side AI & Batch ZIP',
    description:
      'Remove backgrounds, upscale photos 2× to 4×, extract text with OCR, or process up to 10 images into a single .ZIP file.',
    Icon: IconSparkles,
    iconBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    iconColor: 'text-cyan-600 dark:text-cyan-300',
    to: '/tools/background-remover',
    cta: 'Explore AI Tools',
  },
  {
    title: 'Private Local Processing',
    description:
      'Everything executes inside your own browser using HTML5 Canvas, JSZip, pdf-lib, and WebAssembly — files stay on your device.',
    Icon: IconShieldCheck,
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
    to: '/privacy-policy',
    cta: 'Read Privacy Promise',
  },
];

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Pick the exact tool',
    description:
      'Browse categories below, search from the top bar, or land straight on a tool page directly from Google Search.',
  },
  {
    step: '02',
    title: 'Drop, browse, or paste',
    description:
      'Upload from your device, paste from clipboard with Ctrl+V, or load an image URL — settings stay simple and clear.',
  },
  {
    step: '03',
    title: 'Compare & download',
    description:
      'Inspect before/after quality with the live slider, check real byte savings, and export cleanly in one click.',
  },
];

const USE_CASES = [
  {
    title: 'Website Speed',
    description: 'Convert heavy PNGs into lightweight WebP or compressed JPGs so pages load faster.',
    Icon: IconBolt,
    to: '/convert/jpg-to-webp',
    linkLabel: 'JPG to WebP',
  },
  {
    title: 'Email Attachments',
    description: 'Shrink photos and PDFs below the standard 25 MB email attachment limit with ease.',
    Icon: IconMail,
    to: '/tools/pdf-compressor',
    linkLabel: 'Compress PDF',
  },
  {
    title: 'Social Media & Print',
    description: 'Crop to Instagram Post, Story, YouTube Thumbnail, or passport sizes in px or cm.',
    Icon: IconDeviceDesktop,
    to: '/tools/photo-resizer',
    linkLabel: 'Resize & Crop',
  },
  {
    title: 'Bulk Workflows',
    description: 'Resize, convert, or target-KB compress up to 10 images at once into a single ZIP.',
    Icon: IconLayersSubtract,
    to: '/tools/batch-processor',
    linkLabel: 'Batch Processor',
  },
];

const FAQ_ITEMS = [
  {
    q: 'Are all image, AI, and PDF tools free to use?',
    a: 'Yes. Convert, compress, resize, watermark, batch process, remove backgrounds, upscale images, extract text with OCR, and download SVG logos without creating an account.',
  },
  {
    q: 'Do my photos get uploaded to a server?',
    a: 'No. Every tool runs directly inside your browser using HTML5 Canvas, JSZip, pdf-lib, and Tesseract WebAssembly so your files remain on your device.',
  },
  {
    q: 'How do I jump straight to a specific tool?',
    a: 'Use the search bar at the top, pick a category tab below, or search the exact tool name on Google to open that dedicated tool page with its uploader immediately ready.',
  },
];

export function Home() {
  const navigate = useNavigate();
  const { globalQuery, setGlobalQuery, clearGlobalQuery } = useGlobalSearch();
  const [category, setCategory] = useState<ToolCategory>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  const handlePresetClick = (preset: DimensionPreset) => {
    const dest =
      preset.category === 'signature' ? '/tools/signature-cleaner' : '/tools/photo-resizer';
    navigate(`${dest}?preset=${encodeURIComponent(preset.id)}`);
  };

  const handleToolClick = (to: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    navigateWithTransition(navigate, to);
  };

  const filteredTools = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    return TOOL_LIST.filter((tool) => {
      const catMatch = category === 'all' || tool.category === category;
      if (!catMatch) return false;
      if (!q) return true;
      return (
        tool.label.toLowerCase().includes(q) ||
        tool.shortLabel.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords.toLowerCase().includes(q)
      );
    });
  }, [category, globalQuery]);

  const previewLogos = useMemo(() => BRAND_ICONS.slice(0, 8), []);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-10 space-y-14">
      {/* 1. Informative SaaS Hero Split (no forced uploader or drawn white image) */}
      <section className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
        <div className={`space-y-5 ${ADS_ENABLED ? 'lg:col-span-7' : 'lg:col-span-10'}`}>
          <h1 className="text-[34px] sm:text-[46px] lg:text-[52px] font-bold leading-[1.07] tracking-tight text-[var(--color-text)]">
            All-in-one image, AI &amp; brand studio in your browser
          </h1>
          <p className="max-w-xl text-[16px] sm:text-[17px] leading-relaxed text-[var(--color-text-secondary)]">
            Raybeans brings together fast image conversion, exact KB compression, resizing, watermarking, batch ZIP exports, client-side AI editing, PDF utilities, and customizable SVG logos — with every file processed locally on your device.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#tools"
              className="raybeans-btn-primary !h-11 !px-6 text-[15px]"
            >
              Explore All Tools
              <IconArrowRight size={17} stroke={2} aria-hidden="true" />
            </a>
            <Link
              to="/convert/jpg-to-png"
              className="raybeans-btn-secondary !h-11 !px-5 text-[15px]"
            >
              Open Converter
            </Link>
          </div>

          <p className="text-[13px] text-[var(--color-text-secondary)]">
            Free to use · No sign-up required · Files stay on your device
          </p>
        </div>

        {ADS_ENABLED && (
          <div className="lg:col-span-5">
            <AdSlot position="home-hero-rectangle" />
          </div>
        )}
      </section>

      {/* Non-intrusive Header Banner Ad Slot (hidden on mobile) */}
      <AdSlot position="header-banner" />

      {/* 2. Categorized Tool Hub Section */}
      <section id="tools" className="scroll-mt-20 space-y-5">
        <div className="max-w-2xl space-y-1">
          <h2 className="text-[24px] sm:text-[28px] font-bold text-[var(--color-text)]">
            Choose a tool to open its workspace
          </h2>
          <p className="text-[14px] sm:text-[15px] text-[var(--color-text-secondary)]">
            Every tool has its own dedicated page with an instant uploader, simple controls, before/after comparison, and full guide.
          </p>
        </div>

        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div
            role="tablist"
            aria-label="Filter tools by category"
            className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {TOOL_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(cat.id)}
                  className={`shrink-0 rounded-xl border px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-xs'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-64">
            <IconSearch
              size={16}
              stroke={1.75}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
            />
            <input
              type="search"
              value={globalQuery}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Filter tools…"
              aria-label="Filter tools"
              className="h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] pl-9 pr-8 text-[13px] text-[var(--color-text)] focus:border-[var(--color-primary)] focus:outline-none"
            />
            {globalQuery && (
              <button
                type="button"
                onClick={() => clearGlobalQuery()}
                aria-label="Clear filter"
                className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
              >
                <IconX size={14} stroke={1.75} />
              </button>
            )}
          </div>
        </div>

        {filteredTools.length === 0 ? (
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center text-sm text-[var(--color-text-secondary)]">
            No tools matched "{globalQuery}". Try searching for convert, compress, watermark, batch, or AI.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {filteredTools.map(({ to, slug, shortLabel, description, Icon, iconBg, iconColor, isAi }, idx) => (
              <Link
                key={to}
                to={to}
                onClick={handleToolClick(to)}
                style={{ '--stagger-delay': `${Math.min(idx, 10) * 28}ms` } as React.CSSProperties}
                className="stagger-item group flex items-start gap-3.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)] transition-all duration-150 hover:-translate-y-1 hover:border-[#4F46E5] hover:shadow-[var(--shadow-card-hover)]"
              >
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}
                >
                  <Icon size={22} stroke={1.75} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      style={{ viewTransitionName: `tool-title-${slug}` }}
                      className="truncate text-[15px] font-semibold text-[var(--color-text)] group-hover:text-[var(--color-primary)] transition-colors"
                    >
                      {shortLabel}
                    </span>
                    {isAi && (
                      <span className="shrink-0 text-[11px] font-bold text-[#06B6D4]">
                        AI
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[13px] leading-snug text-[var(--color-text-secondary)]">
                    {description}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 3. Platform Highlights (Value Pillars) */}
      <section className="space-y-5">
        <div className="max-w-2xl space-y-1">
          <h2 className="text-[22px] sm:text-[26px] font-bold text-[var(--color-text)]">
            Built for speed, privacy, and everyday image work
          </h2>
          <p className="text-[14px] sm:text-[15px] text-[var(--color-text-secondary)]">
            Focused browser utilities designed around clean workflows rather than heavy editors or pop-ups.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {VALUE_PILLARS.map(({ title, description, Icon, iconBg, iconColor, to, cta }) => (
            <div
              key={title}
              className="flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6"
            >
              <div className="space-y-3">
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${iconBg} ${iconColor}`}>
                  <Icon size={22} stroke={1.75} aria-hidden="true" />
                </span>
                <h3 className="text-[17px] font-bold text-[var(--color-text)]">{title}</h3>
                <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                  {description}
                </p>
              </div>
              <Link
                to={to}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-primary)] hover:underline"
              >
                {cta}
                <IconArrowRight size={15} stroke={2} aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 4. How It Works (3 Clear Editorial Steps) */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-8 space-y-6">
        <div className="max-w-xl space-y-1">
          <h2 className="text-[22px] sm:text-[26px] font-bold text-[var(--color-text)]">
            How Raybeans works
          </h2>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Three straightforward steps from raw file to download-ready result.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS.map((item) => (
            <div key={item.step} className="space-y-2 border-t border-[var(--color-border)] pt-4 md:border-t-0 md:pt-0">
              <span className="font-mono-spec text-xs font-bold text-[var(--color-primary)]">
                {item.step}.
              </span>
              <h3 className="text-[16px] font-bold text-[var(--color-text)]">{item.title}</h3>
              <p className="text-[14px] leading-relaxed text-[var(--color-text-secondary)]">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Mid-page Ad Placeholder */}
      <AdSlot position="home-between-sections" />

      {/* 5. Logo & Brand Assets Preview Strip */}
      <section className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--color-text)]">
              Logo &amp; Brand Assets
            </h2>
            <p className="text-sm text-[var(--color-text-secondary)]">
              Search 46 vector brand marks and UI icons, customize colors and stroke, and export SVG or PNG.
            </p>
          </div>
          <Link
            to="/tools/logo-finder"
            className="raybeans-btn-primary !h-9 !px-4 text-xs"
          >
            Browse All Assets
            <IconArrowRight size={14} stroke={2} />
          </Link>
        </div>

        <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
          {previewLogos.map((icon) => (
            <Link
              key={icon.id}
              to={`/tools/logo-finder?q=${encodeURIComponent(icon.name)}`}
              className="flex min-w-0 flex-col items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5 sm:p-3 text-[var(--color-text)] transition-all hover:-translate-y-0.5 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            >
              <svg
                viewBox="0 0 24 24"
                width="26"
                height="26"
                fill={icon.mode === 'fill' ? 'currentColor' : 'none'}
                stroke={icon.mode === 'fill' ? 'none' : 'currentColor'}
                strokeWidth={1.75}
                strokeLinecap="round"
                strokeLinejoin="round"
                dangerouslySetInnerHTML={{ __html: icon.body }}
              />
              <span className="w-full truncate text-center text-[10px] font-medium text-[var(--color-text-secondary)]">
                {icon.name}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* 6. Real Use Cases + Popular Size Presets */}
      <section className="space-y-5">
        <div className="max-w-2xl space-y-1">
          <h2 className="text-[22px] sm:text-[26px] font-bold text-[var(--color-text)]">
            Common workflows
          </h2>
          <p className="text-[14px] text-[var(--color-text-secondary)]">
            Jump directly to the right workspace for your task.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {USE_CASES.map(({ title, description, Icon, to, linkLabel }) => (
            <Link
              key={title}
              to={to}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--color-primary)]"
            >
              <div className="space-y-2">
                <Icon size={20} stroke={1.75} className="text-[var(--color-primary)]" aria-hidden="true" />
                <h3 className="text-[15px] font-bold text-[var(--color-text)]">{title}</h3>
                <p className="text-[13px] leading-snug text-[var(--color-text-secondary)]">
                  {description}
                </p>
              </div>
              <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-primary)]">
                {linkLabel}
                <IconArrowRight size={13} stroke={2} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section id="presets" className="scroll-mt-20 space-y-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            Popular Size Presets
          </h2>
          <span className="text-[13px] text-[var(--color-text-secondary)]">
            Sample starting dimensions — edit px or cm anytime.
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {DIMENSION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handlePresetClick(preset)}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-[13px] text-[var(--color-text)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
            >
              <span className="font-medium">{preset.name}</span>
              <span className="font-mono-spec text-[12px] text-[var(--color-text-secondary)]">
                {preset.width}×{preset.height}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* 7. FAQ Accordion */}
      <section id="faq">
        <h2 className="text-lg font-bold text-[var(--color-text)] mb-3">
          Frequently Asked Questions
        </h2>
        <div className="divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 sm:px-5">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openFaq === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-semibold text-[var(--color-text)] hover:text-[var(--color-primary)] transition-colors"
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
                    <p className="pb-4 pr-6 text-[14px] text-[var(--color-text-secondary)]">
                      {item.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
