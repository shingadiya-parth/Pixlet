import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { IconCheck, IconCopy, IconDownload, IconSearch, IconX } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { useToast } from '../components/Toast';
import {
  BRAND_ICONS,
  BRAND_ICON_CATEGORIES,
  buildBrandIconSvg,
  type BrandIconCategory,
  type BrandIconItem,
} from '../data/brandIcons';
import { exportSvgMarkup } from '../services/imageProcessor';
import { triggerBlobDownload } from '../utils/fileValidation';

const COLOR_SWATCHES = ['#4F46E5', '#06B6D4', '#0F172A', '#10B981', '#F59E0B', '#EF4444', '#FFFFFF'];
const BG_SWATCHES = ['transparent', '#EEF2FF', '#ECFEFF', '#0F172A', '#4F46E5', '#FFFFFF'];

export function LogoFinder() {
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<BrandIconCategory>('all');
  const [selected, setSelected] = useState<BrandIconItem>(BRAND_ICONS[0]);

  const [color, setColor] = useState('#4F46E5');
  const [bgColor, setBgColor] = useState('#EEF2FF');
  const [strokeWidth, setStrokeWidth] = useState(1.8);
  const [padding, setPadding] = useState(3);
  const [rounded, setRounded] = useState(6);
  const [size, setSize] = useState(512);
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return BRAND_ICONS.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const svgMarkup = useMemo(
    () =>
      buildBrandIconSvg(selected, {
        color,
        bgColor,
        strokeWidth,
        padding,
        rounded,
        size,
      }),
    [selected, color, bgColor, strokeWidth, padding, rounded, size]
  );

  const handleCopySvg = async () => {
    try {
      await navigator.clipboard.writeText(svgMarkup);
      setCopied(true);
      showToast({ message: `Copied ${selected.name} SVG code`, tone: 'success' });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast({ message: 'Could not copy SVG automatically.', tone: 'error' });
    }
  };

  const handleDownload = async (format: 'svg' | 'png') => {
    try {
      const blob = await exportSvgMarkup(svgMarkup, format, size);
      const filename = `${selected.id}-${size}.${format}`;
      triggerBlobDownload(blob, filename);
      showToast({ message: `Downloaded ${filename}`, tone: 'success' });
    } catch {
      showToast({ message: `Could not export ${format.toUpperCase()}. Please try again.`, tone: 'error' });
    }
  };

  return (
    <ToolLayout
      breadcrumbLabel="Logo & Icon Finder"
      title="Logo & Icon Finder"
      description="Search crisp vector brand marks and UI icons, customize colors and sizing, and export SVG or high-res PNG."
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_340px] items-start">
        {/* Left: Searchable Library */}
        <div className="raybeans-card min-w-0 w-full p-3.5 sm:p-4 space-y-4 overflow-hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <IconSearch
                size={16}
                stroke={1.75}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  const val = e.target.value;
                  setQuery(val);
                  if (val.trim()) setSearchParams({ q: val.trim() }, { replace: true });
                  else setSearchParams({}, { replace: true });
                }}
                placeholder="Search logos & icons (e.g. orbit, cloud, shop)…"
                aria-label="Search logos and icons"
                className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] pl-9 pr-8 text-sm text-[var(--color-text)] focus:border-[var(--color-primary)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSearchParams({}, { replace: true });
                  }}
                  aria-label="Clear icon search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
                >
                  <IconX size={14} stroke={1.75} />
                </button>
              )}
            </div>
          </div>

          <div className="-mx-0.5 flex max-w-full items-center gap-1.5 overflow-x-auto px-0.5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {BRAND_ICON_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--color-text-secondary)]">
              No logos or icons matched "{query}".
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 min-[380px]:grid-cols-3 sm:grid-cols-4 md:grid-cols-5">
              {filtered.map((item) => {
                const active = selected.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelected(item)}
                    aria-pressed={active}
                    className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border p-2.5 sm:p-3 text-center transition-all duration-150 hover:-translate-y-0.5 ${
                      active
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="28"
                      height="28"
                      fill={item.mode === 'fill' ? 'currentColor' : 'none'}
                      stroke={item.mode === 'fill' ? 'none' : 'currentColor'}
                      strokeWidth={1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      dangerouslySetInnerHTML={{ __html: item.body }}
                    />
                    <span className="w-full truncate text-[11px] font-medium text-[var(--color-text-secondary)]">
                      {item.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Live Customizer & Export */}
        <div className="raybeans-card min-w-0 w-full p-3.5 sm:p-4 space-y-4 overflow-hidden lg:sticky lg:top-20">
          <div className="flex items-center justify-between gap-2">
            <h2 className="truncate text-sm font-bold text-[var(--color-text)]">{selected.name}</h2>
            <span className="shrink-0 text-[11px] font-medium text-[var(--color-text-secondary)] capitalize">
              {selected.category}
            </span>
          </div>

          <div
            className="transparency-grid flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border)] p-4 [&>svg]:max-h-full [&>svg]:max-w-full"
            dangerouslySetInnerHTML={{
              __html: buildBrandIconSvg(selected, {
                color,
                bgColor,
                strokeWidth,
                padding,
                rounded,
                size: 132,
              }),
            }}
          />

          <div className="space-y-3">
            <div>
              <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                Icon Color
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {COLOR_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setColor(swatch)}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Icon color ${swatch}`}
                    className={`h-6 w-6 rounded-full border border-[var(--color-border-strong)] ${
                      color.toLowerCase() === swatch.toLowerCase()
                        ? 'ring-2 ring-[var(--color-primary)] ring-offset-1'
                        : ''
                    }`}
                  />
                ))}
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  aria-label="Custom icon color"
                  className="h-6 w-8 cursor-pointer rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                Background
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {BG_SWATCHES.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => setBgColor(swatch)}
                    aria-label={swatch === 'transparent' ? 'Transparent background' : `Background ${swatch}`}
                    style={swatch === 'transparent' ? undefined : { backgroundColor: swatch }}
                    className={`h-6 w-6 rounded-full border border-[var(--color-border-strong)] ${
                      swatch === 'transparent' ? 'transparency-grid' : ''
                    } ${
                      bgColor.toLowerCase() === swatch.toLowerCase()
                        ? 'ring-2 ring-[var(--color-primary)] ring-offset-1'
                        : ''
                    }`}
                  />
                ))}
              </div>
            </div>

            {selected.mode !== 'fill' && (
              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Stroke Width</span>
                  <span className="font-mono-spec">{strokeWidth.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={strokeWidth}
                  onChange={(e) => setStrokeWidth(Number(e.target.value))}
                  className="w-full"
                />
              </label>
            )}

            <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
              <label className="block min-w-0">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Padding</span>
                  <span className="font-mono-spec">{padding}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={6}
                  step={0.5}
                  value={padding}
                  onChange={(e) => setPadding(Number(e.target.value))}
                  className="block w-full min-w-0"
                />
              </label>

              <label className="block min-w-0">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Radius</span>
                  <span className="font-mono-spec">{rounded}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={12}
                  step={1}
                  value={rounded}
                  onChange={(e) => setRounded(Number(e.target.value))}
                  className="block w-full min-w-0"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                Export Size (px)
              </span>
              <select
                value={size}
                onChange={(e) => setSize(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono-spec text-xs text-[var(--color-text)]"
              >
                {[64, 128, 256, 512, 1024].map((px) => (
                  <option key={px} value={px}>
                    {px} × {px} px
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2">
              <button
                type="button"
                onClick={() => handleDownload('svg')}
                className="raybeans-btn-primary w-full !min-w-0 !h-10 !px-2.5 !text-xs"
              >
                <IconDownload size={15} stroke={1.75} className="shrink-0" />
                <span className="truncate">Download SVG</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('png')}
                className="raybeans-btn-secondary w-full !min-w-0 !h-10 !px-2.5 !text-xs"
              >
                <IconDownload size={15} stroke={1.75} className="shrink-0" />
                <span className="truncate">Download PNG</span>
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopySvg}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
            >
              {copied ? (
                <>
                  <IconCheck size={14} stroke={2.2} className="text-emerald-600" />
                  SVG Code Copied!
                </>
              ) : (
                <>
                  <IconCopy size={14} stroke={1.75} />
                  Copy Raw SVG
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </ToolLayout>
  );
}
