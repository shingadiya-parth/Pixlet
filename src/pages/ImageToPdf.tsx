import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  IconArrowDown,
  IconArrowUp,
  IconFileText,
  IconGripVertical,
  IconTrash,
} from '@tabler/icons-react';
import { siteConfig } from '../config/site';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { DownloadButton } from '../components/DownloadButton';
import { HoldToConfirmButton } from '../components/HoldToConfirmButton';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { AdvancedSection } from '../components/AdvancedSection';
import { SwipeToRemoveItem } from '../components/SwipeToRemoveItem';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { useToast } from '../components/Toast';
import { formatBytes, triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import { loadImageElement } from '../utils/imageProcessor';
import {
  buildPdfFromImages,
  type GeneratedPdfResult,
  type PageSizeKey,
  type PdfImageItem,
} from '../utils/pdfTools';

export interface ImageToPdfProps {
  title?: string;
  breadcrumbLabel?: string;
  description?: string;
  shortAnswer?: string;
  seoSlug?: string;
}

export function ImageToPdf({
  title = 'Image to PDF',
  breadcrumbLabel = 'Image to PDF',
  description = 'Combine JPG or PNG images into one PDF. Drag to reorder pages and pick A4, Letter, or a custom size.',
  shortAnswer,
  seoSlug,
}: ImageToPdfProps = {}) {
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const consumedInitialFilesRef = useRef(false);
  const [items, setItems] = useState<PdfImageItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dragTilt, setDragTilt] = useState<number>(0);
  const dragPointerRef = useRef<{ x: number; y: number; t: number }>({ x: 0, y: 0, t: 0 });

  const [pageSize, setPageSize] = useState<PageSizeKey>('a4');
  const [customWidthMm, setCustomWidthMm] = useState(210);
  const [customHeightMm, setCustomHeightMm] = useState(297);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [marginMm, setMarginMm] = useState(10);
  const [fitToPage, setFitToPage] = useState(true);
  const [outputName, setOutputName] = useState('raybeans-document');

  const [result, setResult] = useState<GeneratedPdfResult | null>(null);
  const [isBuilding, setIsBuilding] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const itemsRef = useRef<PdfImageItem[]>(items);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
    };
  }, []);

  useEffect(() => {
    if (!result) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(result.blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [result]);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    setError(null);
    setResult(null);

    if (itemsRef.current.length + files.length > siteConfig.limits.maxPdfImages) {
      setError(`You can combine up to ${siteConfig.limits.maxPdfImages} images per PDF.`);
      return;
    }

    const added: PdfImageItem[] = [];
    const failures: string[] = [];

    for (const file of files) {
      const check = await validateImageFile(file);
      if (!check.valid) {
        failures.push(`${file.name}: ${check.error}`);
        continue;
      }
      const url = URL.createObjectURL(file);
      try {
        const img = await loadImageElement(url);
        added.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          url,
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
        });
      } catch {
        URL.revokeObjectURL(url);
        failures.push(`${file.name}: Could not decode image.`);
      }
    }

    if (added.length > 0) {
      setItems((prev) => [...prev, ...added]);
    }
    if (failures.length > 0) {
      setError(failures.join(' '));
    }
  }, []);

  // Load files passed from the Homepage upload box
  useEffect(() => {
    if (consumedInitialFilesRef.current) return;
    const state = location.state as { initialFiles?: File[] } | null;
    if (state?.initialFiles && state.initialFiles.length > 0) {
      consumedInitialFilesRef.current = true;
      void handleFilesSelected(state.initialFiles);
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [handleFilesSelected, location.pathname, location.search, location.state, navigate]);

  const removeItem = (id: string) => {
    setResult(null);
    const removedIdx = items.findIndex((i) => i.id === id);
    const target = removedIdx >= 0 ? items[removedIdx] : undefined;
    if (!target) return;

    setItems((prev) => prev.filter((i) => i.id !== id));

    let restored = false;
    showToast({
      message: `Removed "${target.name}".`,
      tone: 'info',
      actionLabel: 'Undo',
      durationMs: 5500,
      onAction: () => {
        restored = true;
        setItems((prev) => {
          const copy = [...prev];
          const insertAt = Math.min(Math.max(0, removedIdx), copy.length);
          copy.splice(insertAt, 0, target);
          return copy;
        });
      },
    });

    window.setTimeout(() => {
      if (!restored && !itemsRef.current.some((i) => i.id === target.id)) {
        URL.revokeObjectURL(target.url);
      }
    }, 6200);
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    setResult(null);
    setItems((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  };

  const handleGenerate = async () => {
    setError(null);
    setIsBuilding(true);
    try {
      const generated = await buildPdfFromImages(items, {
        pageSize,
        customWidthMm,
        customHeightMm,
        orientation,
        marginMm,
        fitToPage,
        outputName,
      });
      setResult(generated);
      triggerBlobDownload(generated.blob, generated.filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF generation failed.');
      throw err;
    } finally {
      setIsBuilding(false);
    }
  };

  const totalInputBytes = items.reduce((sum, item) => sum + item.file.size, 0);
  const coverItem = items[0];

  return (
    <ToolLayout
      breadcrumbLabel={breadcrumbLabel}
      title={title}
      description={description}
      shortAnswer={shortAnswer}
      seoSlug={seoSlug}
    >
      {error && <ErrorMessage message={error} />}

      {items.length === 0 ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
          label="Upload images to combine into PDF"
          helperText={`Select JPG or PNG files (up to ${siteConfig.limits.maxPdfImages} pages).`}
          multiple
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Top Workspace: Left PDF Thumbnail + Right Actions/Download (Zero Scroll!) */}
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 sm:grid-cols-[152px_minmax(0,1fr)] sm:gap-4 items-stretch">
              {/* Left: First-page preview with page count */}
              <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2 gap-1.5 min-h-[128px]">
                {coverItem ? (
                  <img
                    src={coverItem.url}
                    alt={`Page 1: ${coverItem.name}`}
                    className="h-24 w-auto max-w-full rounded border border-[var(--color-border-strong)] bg-white object-contain shadow-xs"
                  />
                ) : (
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
                    <IconFileText size={24} stroke={1.75} aria-hidden="true" />
                  </span>
                )}
                <span className="font-mono-spec text-[11px] font-semibold text-[var(--color-text-secondary)]">
                  {items.length} page{items.length === 1 ? '' : 's'}
                </span>
              </div>

              {/* Right: Build / Progress / Ready Result + Preview + Green Download */}
              <div className="min-w-0 flex flex-col justify-center">
                {isBuilding ? (
                  <ProcessingCard
                    compact
                    kind="pdf"
                    label="Building PDF…"
                    progress={65}
                    detail={`${items.length} page${items.length === 1 ? '' : 's'}`}
                  />
                ) : result ? (
                  <OutputResultCard
                    compact
                    tone="success"
                    heading="Ready"
                    filename={result.filename}
                    kind="pdf"
                    outputBytes={result.bytes}
                    extraMeta={`${result.pageCount} page${result.pageCount === 1 ? '' : 's'} · ${pageSize.toUpperCase()}`}
                    showEmailFit
                    previewLabel="Preview"
                    onPreview={previewUrl ? () => setPreviewOpen(true) : undefined}
                    downloadLabel="Download PDF"
                    savedLabel="Saved"
                    onDownload={() => triggerBlobDownload(result.blob, result.filename)}
                    resetLabel="New"
                    onReset={() => {
                      itemsRef.current.forEach((item) => URL.revokeObjectURL(item.url));
                      setItems([]);
                      setResult(null);
                      setPreviewOpen(false);
                      setError(null);
                    }}
                  />
                ) : (
                  <div className="flex h-full flex-col justify-between gap-2.5">
                    <div className="space-y-2">
                      <div>
                        <p className="text-[13px] font-bold text-[var(--color-text)] truncate">
                          {items.length} image{items.length === 1 ? '' : 's'} ready for PDF
                        </p>
                        <p className="font-mono-spec text-[11px] text-[var(--color-text-secondary)]">
                          Total input: {formatBytes(totalInputBytes)} · {pageSize.toUpperCase()}
                        </p>
                      </div>

                      <input
                        type="text"
                        value={outputName}
                        aria-label="Output PDF filename"
                        placeholder="Output filename"
                        onChange={(e) => setOutputName(e.target.value)}
                        className="w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[13px] text-[var(--color-text)]"
                      />

                      <div className="grid grid-cols-3 gap-1.5">
                        {([
                          { id: 'a4', label: 'A4' },
                          { id: 'letter', label: 'Letter' },
                          { id: 'custom', label: 'Custom' },
                        ] as const).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setPageSize(opt.id);
                              setResult(null);
                            }}
                            aria-pressed={pageSize === opt.id}
                            className={`h-8 rounded-lg border text-[12px] font-medium transition-colors ${
                              pageSize === opt.id
                                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <DownloadButton
                      label="Create & Download PDF"
                      savedLabel="PDF Downloaded"
                      disabled={items.length === 0}
                      onDownload={handleGenerate}
                      className="w-full !h-[38px] !text-[13px]"
                    />
                  </div>
                )}
              </div>
            </div>

            {pageSize === 'custom' && !result && !isBuilding && (
              <div className="mt-3 grid grid-cols-2 gap-2.5 border-t border-[var(--color-border)] pt-3">
                <label className="block">
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">Width (mm)</span>
                  <input
                    type="number"
                    min={40}
                    max={1000}
                    value={customWidthMm}
                    onChange={(e) => setCustomWidthMm(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] px-3 py-1.5 font-mono-spec text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">Height (mm)</span>
                  <input
                    type="number"
                    min={40}
                    max={1000}
                    value={customHeightMm}
                    onChange={(e) => setCustomHeightMm(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] px-3 py-1.5 font-mono-spec text-sm"
                  />
                </label>
              </div>
            )}
          </div>

          {/* Add More + Reorder Pages */}
          <div className="raybeans-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--color-text)]">
                Pages ({items.length})
              </h2>
              <HoldToConfirmButton
                label="Clear all"
                holdingLabel="Hold to clear…"
                onConfirm={() => {
                  const snapshot = [...items];
                  setItems([]);
                  setResult(null);
                  let restored = false;
                  showToast({
                    message: `Cleared ${snapshot.length} page${snapshot.length === 1 ? '' : 's'}.`,
                    tone: 'info',
                    actionLabel: 'Undo',
                    durationMs: 5500,
                    onAction: () => {
                      restored = true;
                      setItems(snapshot);
                    },
                  });
                  window.setTimeout(() => {
                    if (!restored) {
                      snapshot.forEach((item) => {
                        if (!itemsRef.current.some((i) => i.id === item.id)) {
                          URL.revokeObjectURL(item.url);
                        }
                      });
                    }
                  }, 6200);
                }}
              />
            </div>

            <ul className="space-y-2">
              {items.map((item, idx) => {
                const isDragging = dragIndex === idx;
                const isDropTarget = dragOverIndex === idx && dragIndex !== null && dragIndex !== idx;
                return (
                  <li
                    key={item.id}
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(idx);
                      setDragTilt(0);
                      dragPointerRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
                    }}
                    onDrag={(e) => {
                      if (e.clientX === 0 && e.clientY === 0) return;
                      const now = performance.now();
                      const dt = Math.max(12, now - dragPointerRef.current.t);
                      const vx = (e.clientX - dragPointerRef.current.x) / dt;
                      const vy = (e.clientY - dragPointerRef.current.y) / dt;
                      dragPointerRef.current = { x: e.clientX, y: e.clientY, t: now };
                      const swing = Math.max(-6.5, Math.min(6.5, vx * 5.5 + vy * 2.2));
                      if (Math.abs(swing - dragTilt) > 0.25) {
                        setDragTilt(swing);
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverIndex(idx);
                    }}
                    onDragLeave={() => {
                      setDragOverIndex((prev) => (prev === idx ? null : prev));
                    }}
                    onDragEnd={() => {
                      setDragIndex(null);
                      setDragOverIndex(null);
                      setDragTilt(0);
                    }}
                    onDrop={() => {
                      if (dragIndex !== null) moveItem(dragIndex, idx);
                      setDragIndex(null);
                      setDragOverIndex(null);
                      setDragTilt(0);
                    }}
                    style={
                      isDragging
                        ? {
                            transform: `scale(1.015) rotate(${dragTilt.toFixed(2)}deg)`,
                            transition: 'transform 110ms ease-out',
                          }
                        : { transform: 'rotate(0deg)', transition: 'transform 260ms cubic-bezier(0.22,1.2,0.36,1)' }
                    }
                    className="transition-[opacity] duration-150"
                  >
                    <SwipeToRemoveItem onRemove={() => removeItem(item.id)}>
                      <div
                        className={`flex items-center gap-2 sm:gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 sm:p-2.5 transition-[opacity,border-color,background-color] duration-150 ${
                          isDragging
                            ? 'opacity-80 border-[var(--color-primary)] shadow-[0_14px_30px_-10px_rgba(36,71,198,0.28)]'
                            : isDropTarget
                            ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary-tint)] bg-[var(--color-primary-soft)]/40'
                            : ''
                        }`}
                      >
                        <IconGripVertical
                          size={18}
                          stroke={1.75}
                          aria-hidden="true"
                          className="shrink-0 text-[var(--color-text-secondary)] cursor-grab hidden sm:block"
                        />
                        <span className="w-5 text-center font-mono-spec text-xs font-medium text-[var(--color-text-secondary)] shrink-0">
                          {idx + 1}
                        </span>
                        <img
                          src={item.url}
                          alt={item.name}
                          className="h-11 w-9 rounded border border-[var(--color-border)] object-cover bg-[var(--color-bg)] shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-[var(--color-text)]">{item.name}</p>
                          <p className="font-mono-spec text-[11px] text-[var(--color-text-secondary)]">
                            {item.width} × {item.height} px · {formatBytes(item.file.size)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => moveItem(idx, idx - 1)}
                            disabled={idx === 0}
                            aria-label={`Move ${item.name} earlier`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] disabled:opacity-35"
                          >
                            <IconArrowUp size={15} stroke={1.75} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveItem(idx, idx + 1)}
                            disabled={idx === items.length - 1}
                            aria-label={`Move ${item.name} later`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)] disabled:opacity-35"
                          >
                            <IconArrowDown size={15} stroke={1.75} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            aria-label={`Remove ${item.name}`}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)]"
                          >
                            <IconTrash size={15} stroke={1.75} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </SwipeToRemoveItem>
                  </li>
                );
              })}
            </ul>

            <UploadBox
              accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
              label="Add more images"
              helperText={`Up to ${siteConfig.limits.maxPdfImages} pages total.`}
              multiple
              compact
              onFilesSelected={handleFilesSelected}
            />

            <AdvancedSection>
              <div className="space-y-1">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Orientation</span>
                <div className="grid grid-cols-2 gap-2">
                  {(['portrait', 'landscape'] as const).map((ori) => (
                    <button
                      key={ori}
                      type="button"
                      onClick={() => {
                        setOrientation(ori);
                        setResult(null);
                      }}
                      aria-pressed={orientation === ori}
                      className={`rounded-lg border py-2 text-xs font-medium capitalize transition-colors ${
                        orientation === ori
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                      }`}
                    >
                      {ori}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Margin</span>
                  <span className="font-mono-spec">{marginMm} mm</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={35}
                  value={marginMm}
                  onChange={(e) => {
                    setMarginMm(Number(e.target.value));
                    setResult(null);
                  }}
                  className="w-full"
                />
              </label>

              <ToggleSwitch
                checked={fitToPage}
                onChange={(checked) => {
                  setFitToPage(checked);
                  setResult(null);
                }}
                label="Fit image cleanly to page"
              />
            </AdvancedSection>
          </div>

          <PreviewModal
            open={previewOpen}
            title={result ? `Preview: ${result.filename}` : 'PDF Preview'}
            onClose={() => setPreviewOpen(false)}
          >
            {previewUrl && result && (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                  <iframe
                    src={previewUrl}
                    title={`Preview of ${result.filename}`}
                    className="h-[60vh] w-full bg-white"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
                  <span>If your browser does not show PDFs inside this window, download it directly.</span>
                  <DownloadButton
                    label="Download PDF"
                    savedLabel="PDF Downloaded"
                    onDownload={() => triggerBlobDownload(result.blob, result.filename)}
                  />
                </div>
              </div>
            )}
          </PreviewModal>
        </div>
      )}
    </ToolLayout>
  );
}
