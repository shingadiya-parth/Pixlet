import React from 'react';
import { Link } from 'react-router-dom';
import {
  IconAlertTriangle,
  IconArrowRight,
  IconCheck,
  IconColumns,
  IconEye,
  IconFileText,
  IconLoader2,
  IconRefresh,
} from '@tabler/icons-react';
import { formatBytes } from '../utils/fileValidation';
import { DownloadButton } from './DownloadButton';
import { useReportToolResult } from './ToolLayout';

interface OutputResultCardProps {
  tone: 'success' | 'warning';
  heading: string;
  filename: string;
  kind: 'image' | 'pdf';
  thumbnailUrl?: string;
  originalDims?: { width: number; height: number };
  outputDims?: { width: number; height: number };
  originalBytes?: number;
  outputBytes: number;
  extraMeta?: string;
  warningText?: string;
  showEmailFit?: boolean;
  compareLabel?: string;
  onCompare?: () => void;
  previewLabel?: string;
  onPreview?: () => void;
  downloadLabel: string;
  savedLabel?: string;
  downloadDisabled?: boolean;
  onDownload: () => Promise<void> | void;
  resetLabel: string;
  onReset: () => void;
  /** Compact mode sits cleanly beside a small left-side preview without scrolling. */
  compact?: boolean;
  /** Shows a subtle inline updating indicator without replacing the card or shifting layout. */
  isUpdating?: boolean;
  /** Show quick convert bar to other formats after processing */
  showQuickConvert?: boolean;
  /** Optional handler to convert directly inside the same workspace */
  onQuickConvert?: (format: 'jpeg' | 'png' | 'webp' | 'pdf') => void;
}

const EMAIL_LIMIT_BYTES = 25 * 1024 * 1024; // 25 MB

const QUICK_CONVERT_LINKS: Array<{ format: 'jpeg' | 'png' | 'webp' | 'pdf'; label: string; to: string }> = [
  { format: 'jpeg', label: 'JPG', to: '/convert/png-to-jpg' },
  { format: 'png', label: 'PNG', to: '/convert/jpg-to-png' },
  { format: 'webp', label: 'WebP', to: '/convert/jpg-to-webp' },
  { format: 'pdf', label: 'PDF', to: '/convert/image-to-pdf' },
];

/**
 * Step 4 high-visibility result card with before/after stats, Compare/Preview,
 * Indigo primary Download button, "Process Another File", and Quick Convert bar.
 * Reports visibility to ToolLayout so the post-result ad space renders safely below.
 */
export function OutputResultCard({
  tone,
  heading,
  filename,
  kind,
  thumbnailUrl,
  originalDims,
  outputDims,
  originalBytes,
  outputBytes,
  extraMeta,
  warningText,
  showEmailFit = false,
  compareLabel = 'Compare',
  onCompare,
  previewLabel = 'Preview',
  onPreview,
  downloadLabel,
  savedLabel = 'Saved',
  downloadDisabled = false,
  onDownload,
  resetLabel,
  onReset,
  compact = false,
  isUpdating = false,
  showQuickConvert = true,
  onQuickConvert,
}: OutputResultCardProps) {
  useReportToolResult(true);
  const isSuccess = tone === 'success';
  const savedBytes = originalBytes !== undefined ? originalBytes - outputBytes : 0;
  const savedPct =
    originalBytes && originalBytes > 0 && savedBytes > 0
      ? Math.round((savedBytes / originalBytes) * 100)
      : 0;
  const grewBytes = originalBytes !== undefined && outputBytes > originalBytes;
  const fitsEmail = outputBytes <= EMAIL_LIMIT_BYTES;
  const emailBarPct = Math.min(100, Math.max(2, (outputBytes / EMAIL_LIMIT_BYTES) * 100));

  const frameClass = isSuccess
    ? 'bg-emerald-50/70 border-emerald-300 dark:bg-emerald-500/10 dark:border-emerald-500/40'
    : 'bg-amber-50/70 border-amber-300 dark:bg-amber-500/10 dark:border-amber-500/40';

  const statusTextClass = isSuccess
    ? 'text-emerald-700 dark:text-emerald-300'
    : 'text-amber-700 dark:text-amber-300';
  const checkBgClass = isSuccess
    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
    : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300';

  const renderQuickConvertBar = () => {
    if (!showQuickConvert || kind !== 'image') return null;
    return (
      <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-[var(--color-text-secondary)]">
        <span className="font-medium mr-0.5">Quick convert:</span>
        {QUICK_CONVERT_LINKS.map((item) =>
          onQuickConvert ? (
            <button
              key={item.format}
              type="button"
              onClick={() => onQuickConvert(item.format)}
              className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
            >
              {item.label}
            </button>
          ) : (
            <Link
              key={item.format}
              to={item.to}
              className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
            >
              {item.label}
            </Link>
          )
        )}
      </div>
    );
  };

  if (compact) {
    const hasSecondary = Boolean(onCompare || onPreview);
    return (
      <div
        className={`flex h-full flex-col justify-between gap-2.5 rounded-xl border-2 border-dashed p-3 sm:p-3.5 ${frameClass}`}
      >
        <div className="min-w-0 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${checkBgClass}`}>
                {isSuccess ? (
                  <IconCheck size={12} stroke={2.4} aria-hidden="true" />
                ) : (
                  <IconAlertTriangle size={12} stroke={2.2} aria-hidden="true" />
                )}
              </span>
              <span className="truncate text-[13px] font-bold text-[var(--color-text)]">
                {heading}
              </span>
            </div>
            {isUpdating && (
              <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[var(--color-accent-text)]">
                <IconLoader2 size={12} stroke={2.2} className="animate-spin" aria-hidden="true" />
                <span className="hidden sm:inline">Updating</span>
              </span>
            )}
          </div>

          <p className="truncate text-[12px] font-semibold text-[var(--color-text)]" title={filename}>
            {filename}
          </p>

          <div className="space-y-0.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 font-mono-spec text-[11px] leading-snug">
            {originalDims && outputDims && (
              <p className="flex flex-wrap items-center gap-x-1">
                <span className="text-[var(--color-text-secondary)]">
                  {originalDims.width}×{originalDims.height}
                </span>
                <IconArrowRight size={11} stroke={2} className="text-[var(--color-text-secondary)]" aria-hidden="true" />
                <span className={`font-semibold ${statusTextClass}`}>
                  {outputDims.width}×{outputDims.height} px
                </span>
              </p>
            )}
            {!originalDims && outputDims && (
              <p className="font-semibold text-[var(--color-text)]">
                {outputDims.width} × {outputDims.height} px
              </p>
            )}
            <p className="flex flex-wrap items-center gap-x-1">
              {originalBytes !== undefined && (
                <>
                  <span className="text-[var(--color-text-secondary)]">
                    {formatBytes(originalBytes)}
                  </span>
                  <IconArrowRight size={11} stroke={2} className="text-[var(--color-text-secondary)]" aria-hidden="true" />
                </>
              )}
              <span className={`font-semibold ${grewBytes ? 'text-[var(--color-warning-text)]' : statusTextClass}`}>
                {formatBytes(outputBytes)}
              </span>
              {savedBytes > 0 && savedPct > 0 && (
                <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                  (-{savedPct}%)
                </span>
              )}
              {grewBytes && (
                <span className="font-sans text-[10px] font-medium text-[var(--color-warning-text)]">
                  Larger
                </span>
              )}
            </p>
            {extraMeta && (
              <p className="font-sans text-[11px] text-[var(--color-text-secondary)] truncate">
                {extraMeta}
              </p>
            )}
          </div>

          {showEmailFit && (
            <div className="space-y-1">
              <p className="text-[11px] text-[var(--color-text-secondary)]">
                {fitsEmail ? 'Fits 25 MB email limit' : 'Over 25 MB email limit'}
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    fitsEmail ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                  }`}
                  style={{ width: `${emailBarPct}%` }}
                />
              </div>
            </div>
          )}

          {warningText && (
            <p className="rounded-lg border border-amber-300/70 bg-amber-100/70 dark:bg-amber-500/15 px-2.5 py-1.5 text-[11px] leading-snug text-amber-800 dark:text-amber-200">
              {warningText}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <DownloadButton
            label={downloadLabel}
            savedLabel={savedLabel}
            disabled={downloadDisabled}
            onDownload={onDownload}
            className="w-full !h-[40px] !px-3 !text-[13px]"
          />

          <div className={`grid gap-1.5 ${hasSecondary ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {onCompare && (
              <button
                type="button"
                onClick={onCompare}
                className="inline-flex h-[34px] min-w-0 items-center justify-center gap-1 rounded-lg border border-[var(--color-primary)] bg-[var(--color-surface)] px-2 text-[12px] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors"
              >
                <IconColumns size={14} stroke={1.75} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{compareLabel}</span>
              </button>
            )}
            {onPreview && (
              <button
                type="button"
                onClick={onPreview}
                className="inline-flex h-[34px] min-w-0 items-center justify-center gap-1 rounded-lg border border-[var(--color-primary)] bg-[var(--color-surface)] px-2 text-[12px] font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors"
              >
                <IconEye size={14} stroke={1.75} className="shrink-0" aria-hidden="true" />
                <span className="truncate">{previewLabel}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-[34px] min-w-0 items-center justify-center gap-1 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2 text-[12px] font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors"
            >
              <IconRefresh size={14} stroke={1.75} className="shrink-0" aria-hidden="true" />
              <span className="truncate">{resetLabel}</span>
            </button>
          </div>

          {renderQuickConvertBar()}
        </div>
      </div>
    );
  }

  return (
    <div className={`animate-spring-pop rounded-2xl border-2 border-dashed p-3.5 sm:p-4 space-y-3 ${frameClass}`}>
      {(heading || showEmailFit) && (
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${checkBgClass}`}>
                {isSuccess ? (
                  <IconCheck size={14} stroke={2.25} aria-hidden="true" />
                ) : (
                  <IconAlertTriangle size={14} stroke={2} aria-hidden="true" />
                )}
              </span>
              <h3 className="text-[15px] font-bold text-[var(--color-text)]">{heading}</h3>
            </div>
            {isUpdating && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-accent-text)]">
                <IconLoader2 size={14} stroke={2} className="animate-spin" aria-hidden="true" />
                Updating…
              </span>
            )}
          </div>

          {showEmailFit && (
            <div className="space-y-1.5">
              <p className="text-xs text-[var(--color-text-secondary)]">
                {fitsEmail ? (
                  <>
                    Fits in a standard email attachment (<span className="font-mono-spec font-semibold text-[var(--color-text)]">25 MB</span> limit)
                  </>
                ) : (
                  <>
                    Above standard <span className="font-mono-spec font-semibold text-[var(--color-warning-text)]">25 MB</span> email limit
                  </>
                )}
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-muted)]">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${
                    fitsEmail ? 'bg-[#10B981]' : 'bg-[#F59E0B]'
                  }`}
                  style={{ width: `${emailBarPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3.5">
        <div className="flex items-start gap-3">
          {kind === 'image' && thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={filename}
              loading="lazy"
              decoding="async"
              className="h-14 w-14 shrink-0 rounded-lg border border-[var(--color-border)] object-contain bg-[var(--color-bg)]"
            />
          ) : (
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-[var(--color-primary)] border border-indigo-200 dark:border-indigo-500/30">
              <IconFileText size={24} stroke={1.75} aria-hidden="true" />
            </span>
          )}

          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate text-sm font-bold text-[var(--color-text)]" title={filename}>
              {filename}
            </p>

            {originalDims && outputDims && (
              <p className="flex flex-wrap items-center gap-1.5 text-xs font-mono-spec">
                <span className="text-[var(--color-text-secondary)]">
                  {originalDims.width}×{originalDims.height} px
                </span>
                <IconArrowRight size={13} stroke={2} className="text-[var(--color-text-secondary)]" aria-hidden="true" />
                <span className={`font-semibold ${statusTextClass}`}>
                  {outputDims.width}×{outputDims.height} px
                </span>
              </p>
            )}

            {!originalDims && outputDims && (
              <p className="text-xs font-mono-spec font-semibold text-[var(--color-text)]">
                {outputDims.width} × {outputDims.height} px
              </p>
            )}

            <p className="flex flex-wrap items-center gap-1.5 text-xs font-mono-spec">
              {originalBytes !== undefined && (
                <>
                  <span className="text-[var(--color-text-secondary)]">
                    {formatBytes(originalBytes)}
                  </span>
                  <IconArrowRight size={13} stroke={2} className="text-[var(--color-text-secondary)]" aria-hidden="true" />
                </>
              )}
              <span className={`font-semibold ${grewBytes ? 'text-[var(--color-warning-text)]' : statusTextClass}`}>
                {formatBytes(outputBytes)}
              </span>
              {savedBytes > 0 && savedPct > 0 && (
                <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                  · Saved {formatBytes(savedBytes)} ({savedPct}%)
                </span>
              )}
              {grewBytes && (
                <span className="text-[var(--color-warning-text)] font-medium">
                  · Larger than original
                </span>
              )}
            </p>

            {extraMeta && (
              <p className="text-xs text-[var(--color-text-secondary)]">{extraMeta}</p>
            )}
          </div>
        </div>

        {warningText && (
          <p className="rounded-lg bg-amber-100/70 dark:bg-amber-500/15 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 border border-amber-300/60">
            {warningText}
          </p>
        )}

        <div className={`grid gap-2.5 ${onCompare || onPreview ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          {onCompare && (
            <button
              type="button"
              onClick={onCompare}
              className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg border border-[var(--color-primary)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors"
            >
              <IconColumns size={17} stroke={1.75} aria-hidden="true" />
              {compareLabel}
            </button>
          )}
          {onPreview && (
            <button
              type="button"
              onClick={onPreview}
              className="inline-flex h-[42px] items-center justify-center gap-2 rounded-lg border border-[var(--color-primary)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors"
            >
              <IconEye size={17} stroke={1.75} aria-hidden="true" />
              {previewLabel}
            </button>
          )}
          <DownloadButton
            label={downloadLabel}
            savedLabel={savedLabel}
            disabled={downloadDisabled}
            onDownload={onDownload}
            className="w-full"
          />
        </div>

        {renderQuickConvertBar()}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="flex h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors"
      >
        <IconRefresh size={16} stroke={1.75} aria-hidden="true" />
        {resetLabel}
      </button>
    </div>
  );
}
