import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  IconLock,
  IconLockOpen,
  IconRotate,
  IconRotateClockwise,
  IconZoomIn,
  IconZoomOut,
} from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { RotationDial } from '../components/RotationDial';
import { OriginMenu } from '../components/OriginMenu';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { AdvancedSection } from '../components/AdvancedSection';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { PHOTO_PRESETS, getPresetById } from '../data/presets';
import type { DimensionPreset, VerifiedImageOutput } from '../types';
import { triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import {
  drawTransformedImage,
  exportVerifiedJpeg,
  loadImageElement,
} from '../utils/imageProcessor';
import { cmToPx, pxToCm } from '../services/imageProcessor';

export interface PhotoResizerProps {
  defaultMaxKb?: string;
  defaultPresetId?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  title?: string;
  breadcrumbLabel?: string;
  description?: string;
  shortAnswer?: string;
  seoSlug?: string;
  quickLink?: { to: string; label: string };
}

export function PhotoResizer({
  defaultMaxKb = '50',
  defaultPresetId,
  defaultWidth,
  defaultHeight,
  title = 'Photo Resizer',
  breadcrumbLabel = 'Photo Resizer',
  description = 'Resize and crop photos to exact pixels and file size.',
  shortAnswer,
  seoSlug,
  quickLink,
}: PhotoResizerProps = {}) {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const consumedInitialFileRef = useRef(false);
  const queryPreset = getPresetById(searchParams.get('preset'));
  const propPreset = defaultPresetId ? getPresetById(defaultPresetId) : undefined;
  const initialPreset = queryPreset ?? propPreset;

  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resolvedW =
    initialPreset?.category === 'photo'
      ? initialPreset.width
      : defaultWidth ?? 413;
  const resolvedH =
    initialPreset?.category === 'photo'
      ? initialPreset.height
      : defaultHeight ?? 531;
  const resolvedPresetId =
    initialPreset?.category === 'photo'
      ? initialPreset.id
      : defaultWidth && defaultHeight
      ? null
      : 'passport-portrait';

  const [width, setWidth] = useState<number>(resolvedW);
  const [height, setHeight] = useState<number>(resolvedH);
  const [activePresetId, setActivePresetId] = useState<string | null>(resolvedPresetId);
  const [lockAspect, setLockAspect] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(resolvedW / resolvedH);
  const [dimUnit, setDimUnit] = useState<'px' | 'cm'>('px');

  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragCommit, setDragCommit] = useState(0);

  const [minKb, setMinKb] = useState<string>('');
  const [maxKb, setMaxKb] = useState<string>(defaultMaxKb);
  const [quality, setQuality] = useState(0.88);
  const [autoFitKb, setAutoFitKb] = useState(true);

  const [verified, setVerified] = useState<VerifiedImageOutput | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawRafRef = useRef<number | null>(null);
  const encodeIdRef = useRef(0);
  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Clean up object URLs on unmount or replacement
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (verified?.url) URL.revokeObjectURL(verified.url);
    };
  }, [verified]);

  useEffect(() => {
    return () => {
      if (drawRafRef.current !== null) cancelAnimationFrame(drawRafRef.current);
    };
  }, []);

  // Apply URL preset if user navigates here from homepage presets
  useEffect(() => {
    const p = getPresetById(searchParams.get('preset'));
    if (p && p.category === 'photo') {
      setWidth(p.width);
      setHeight(p.height);
      setAspectRatio(p.width / p.height);
      setActivePresetId(p.id);
    }
  }, [searchParams]);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    setError(null);
    const chosen = files[0];
    if (!chosen) return;

    const validation = await validateImageFile(chosen);
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid image file.');
      return;
    }

    const nextUrl = URL.createObjectURL(chosen);
    try {
      const loaded = await loadImageElement(nextUrl);
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setFile(chosen);
      setImageEl(loaded);
      setVerified(null);
      setZoom(1);
      setRotation(0);
      setOffsetX(0);
      setOffsetY(0);
      setDragCommit((c) => c + 1);
    } catch (err) {
      URL.revokeObjectURL(nextUrl);
      setError(err instanceof Error ? err.message : 'Unable to decode image.');
    }
  }, []);

  // Load file passed from the Homepage upload box
  useEffect(() => {
    if (consumedInitialFileRef.current) return;
    const state = location.state as { initialFile?: File } | null;
    if (state?.initialFile) {
      consumedInitialFileRef.current = true;
      void handleFilesSelected([state.initialFile]);
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [handleFilesSelected, location.pathname, location.search, location.state, navigate]);

  const safeW = Math.max(16, Math.min(4096, Math.round(width || 413)));
  const safeH = Math.max(16, Math.min(4096, Math.round(height || 531)));

  // Fast 60fps preview draw on every transform change (NO JPEG encoding while dragging)
  useEffect(() => {
    if (!imageEl || !previewCanvasRef.current) return;
    if (drawRafRef.current !== null) cancelAnimationFrame(drawRafRef.current);
    drawRafRef.current = requestAnimationFrame(() => {
      if (!previewCanvasRef.current) return;
      drawTransformedImage(previewCanvasRef.current, imageEl, {
        width: safeW,
        height: safeH,
        zoom,
        rotation,
        offsetX,
        offsetY,
        background: '#ffffff',
      });
    });
  }, [imageEl, safeW, safeH, zoom, rotation, offsetX, offsetY]);

  // Heavy JPEG encoding ONLY when not dragging (and after pointer release / debounced setting edits)
  const encodeCurrent = useCallback(async () => {
    if (!imageEl || !file || !previewCanvasRef.current) return;

    const parsedMin = minKb.trim() ? Number(minKb) : undefined;
    const parsedMax = maxKb.trim() ? Number(maxKb) : undefined;

    if (parsedMin !== undefined && (Number.isNaN(parsedMin) || parsedMin < 0)) {
      setError('Minimum KB must be a valid positive number.');
      return;
    }
    if (parsedMax !== undefined && (Number.isNaN(parsedMax) || parsedMax <= 0)) {
      setError('Maximum KB must be greater than 0.');
      return;
    }
    if (parsedMin !== undefined && parsedMax !== undefined && parsedMin > parsedMax) {
      setError('Minimum KB cannot exceed Maximum KB.');
      return;
    }

    const runId = ++encodeIdRef.current;
    setError(null);
    setIsEncoding(true);
    try {
      drawTransformedImage(previewCanvasRef.current, imageEl, {
        width: safeW,
        height: safeH,
        zoom,
        rotation,
        offsetX,
        offsetY,
        background: '#ffffff',
      });

      const out = await exportVerifiedJpeg(previewCanvasRef.current, file.name, {
        quality,
        minKb: parsedMin,
        maxKb: parsedMax,
        autoFit: autoFitKb,
      });

      if (runId !== encodeIdRef.current) {
        URL.revokeObjectURL(out.url);
        return;
      }

      setVerified((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return out;
      });
    } catch (err) {
      if (runId === encodeIdRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to process image.');
      }
    } finally {
      if (runId === encodeIdRef.current) {
        setIsEncoding(false);
      }
    }
  }, [imageEl, file, safeW, safeH, zoom, rotation, offsetX, offsetY, quality, minKb, maxKb, autoFitKb]);

  useEffect(() => {
    if (!imageEl || isDragging) return;
    const timer = window.setTimeout(() => {
      void encodeCurrent();
    }, 240);
    return () => window.clearTimeout(timer);
    // Re-encode when settings change or when dragCommit increments on pointer release
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageEl, file, safeW, safeH, zoom, rotation, quality, minKb, maxKb, autoFitKb, dragCommit, isDragging]);

  const applyPreset = (preset: DimensionPreset) => {
    setWidth(preset.width);
    setHeight(preset.height);
    setAspectRatio(preset.width / preset.height);
    setActivePresetId(preset.id);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleWidthChange = (raw: string) => {
    const val = Math.max(16, Math.min(4096, Number(raw) || 16));
    setActivePresetId(null);
    setWidth(val);
    if (lockAspect && aspectRatio > 0) {
      setHeight(Math.max(16, Math.min(4096, Math.round(val / aspectRatio))));
    }
  };

  const handleHeightChange = (raw: string) => {
    const val = Math.max(16, Math.min(4096, Number(raw) || 16));
    setActivePresetId(null);
    setHeight(val);
    if (lockAspect && aspectRatio > 0) {
      setWidth(Math.max(16, Math.min(4096, Math.round(val * aspectRatio))));
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: offsetX,
      origY: offsetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragStateRef.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const dx = (e.clientX - dragStateRef.current.startX) / (rect.width * 0.5);
    const dy = (e.clientY - dragStateRef.current.startY) / (rect.height * 0.5);
    setOffsetX(Math.max(-1.2, Math.min(1.2, dragStateRef.current.origX + dx)));
    setOffsetY(Math.max(-1.2, Math.min(1.2, dragStateRef.current.origY + dy)));
  };

  const finishDrag = () => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    setDragCommit((c) => c + 1);
  };

  const handleResetView = () => {
    setZoom(1);
    setRotation(0);
    setOffsetX(0);
    setOffsetY(0);
    setDragCommit((c) => c + 1);
  };

  const resetAll = () => {
    setFile(null);
    setImageEl(null);
    setVerified(null);
    setError(null);
    setCompareOpen(false);
  };

  return (
    <ToolLayout
      breadcrumbLabel={breadcrumbLabel}
      title={title}
      description={description}
      shortAnswer={shortAnswer}
      seoSlug={seoSlug}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <OriginMenu
          buttonLabel={
            PHOTO_PRESETS.find((p) => p.id === activePresetId)?.name
              ? `Preset: ${PHOTO_PRESETS.find((p) => p.id === activePresetId)?.name}`
              : 'Sample presets'
          }
          ariaLabel="Choose a sample photo size preset"
          selectedId={activePresetId}
          options={PHOTO_PRESETS.map((preset) => ({
            id: preset.id,
            label: preset.name,
            detail: `${preset.width}×${preset.height}`,
          }))}
          onSelect={(id) => {
            const match = PHOTO_PRESETS.find((p) => p.id === id);
            if (match) applyPreset(match);
          }}
        />
        <span className="text-[12px] text-[var(--color-text-secondary)]">
          Sample sizes, not official.
        </span>
        {quickLink && (
          <Link
            to={quickLink.to}
            className="text-[12px] font-semibold text-[var(--color-primary)] hover:underline sm:ml-auto whitespace-nowrap"
          >
            {quickLink.label}
          </Link>
        )}
      </div>

      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
          label="Upload a photo to resize"
          helperText="Supports JPG, JPEG, and PNG up to 25 MB. Drag & drop or tap to choose."
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Left Preview + Right Result/Download Card (fits on first screen!) */}
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 sm:grid-cols-[176px_minmax(0,1fr)] sm:gap-4 lg:grid-cols-[210px_minmax(0,1fr)] items-stretch">
              {/* Left: Compact draggable preview */}
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-1 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1.5 sm:p-2 min-h-[132px] max-h-[180px] sm:max-h-[210px] overflow-hidden">
                  <canvas
                    ref={previewCanvasRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={finishDrag}
                    onPointerCancel={finishDrag}
                    style={{ maxHeight: '100%', maxWidth: '100%', touchAction: 'none' }}
                    className="rounded border border-[var(--color-border-strong)] bg-white shadow-xs cursor-grab active:cursor-grabbing"
                    aria-label="Interactive photo crop preview canvas. Drag to reposition."
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => (z > 1.05 ? 1 : 1.5))}
                    aria-label={zoom > 1.05 ? 'Reset zoom to 100%' : 'Quick zoom to 150%'}
                    className="inline-flex h-7 flex-1 min-w-0 items-center justify-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] font-mono-spec text-[11px] font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    {zoom > 1.05 ? (
                      <IconZoomOut size={13} stroke={1.75} aria-hidden="true" />
                    ) : (
                      <IconZoomIn size={13} stroke={1.75} aria-hidden="true" />
                    )}
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={handleResetView}
                    aria-label="Reset view"
                    title="Reset view"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    <IconRotate size={13} stroke={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Right: Status, real stats, Compare, green Download & New Photo */}
              <div className="min-w-0">
                {!verified ? (
                  <div className="flex h-full items-center">
                    <div className="w-full">
                      <ProcessingCard kind="photo" label="Resizing photo…" progress={72} />
                    </div>
                  </div>
                ) : (
                  file && (
                    <OutputResultCard
                      compact
                      isUpdating={isEncoding}
                      tone={verified.withinTargetRange ? 'success' : 'warning'}
                      heading={
                        verified.withinTargetRange ? 'Ready' : 'Check KB'
                      }
                      filename={verified.filename}
                      kind="image"
                      thumbnailUrl={verified.url}
                      originalDims={{
                        width: imageEl.naturalWidth,
                        height: imageEl.naturalHeight,
                      }}
                      outputDims={{
                        width: verified.width,
                        height: verified.height,
                      }}
                      originalBytes={file.size}
                      outputBytes={verified.bytes}
                      extraMeta={`JPG ${Math.round(verified.quality * 100)}% · Drag preview to crop`}
                      warningText={verified.withinTargetRange ? undefined : verified.message}
                      compareLabel="Compare"
                      onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
                      downloadLabel="Download JPG"
                      onDownload={() => triggerBlobDownload(verified.blob, verified.filename)}
                      resetLabel="New"
                      onReset={resetAll}
                    />
                  )
                )}
              </div>
            </div>
          </div>

          <PreviewModal
            open={compareOpen}
            title="Compare original & resized photo"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && verified?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={verified.url}
                beforeLabel="Original"
                afterLabel="Resized JPG"
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>

          {/* Compact Settings Card below */}
          <div className="raybeans-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--color-text)]">Size Settings</h2>
              <div className="flex items-center gap-2">
                <div className="inline-flex rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-0.5 text-xs font-semibold">
                  {(['px', 'cm'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => setDimUnit(unit)}
                      className={`rounded-md px-2.5 py-0.5 transition-colors ${
                        dimUnit === unit
                          ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                          : 'text-[var(--color-text-secondary)]'
                      }`}
                    >
                      {unit}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!lockAspect) setAspectRatio(width / height);
                    setLockAspect((v) => !v);
                  }}
                  aria-pressed={lockAspect}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                    lockAspect
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                      : 'border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text)]'
                  }`}
                >
                  {lockAspect ? (
                    <IconLock size={14} stroke={1.75} aria-hidden="true" />
                  ) : (
                    <IconLockOpen size={14} stroke={1.75} aria-hidden="true" />
                  )}
                  {lockAspect ? 'Ratio locked' : 'Lock ratio'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                  Width ({dimUnit})
                </span>
                <input
                  type="number"
                  min={dimUnit === 'px' ? 16 : 0.2}
                  max={dimUnit === 'px' ? 4096 : 35}
                  step={dimUnit === 'px' ? 1 : 0.1}
                  value={dimUnit === 'px' ? width : pxToCm(width)}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (!Number.isFinite(num) || num <= 0) return;
                    handleWidthChange(String(dimUnit === 'px' ? Math.round(num) : cmToPx(num)));
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-2 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                  Height ({dimUnit})
                </span>
                <input
                  type="number"
                  min={dimUnit === 'px' ? 16 : 0.2}
                  max={dimUnit === 'px' ? 4096 : 35}
                  step={dimUnit === 'px' ? 1 : 0.1}
                  value={dimUnit === 'px' ? height : pxToCm(height)}
                  onChange={(e) => {
                    const num = Number(e.target.value);
                    if (!Number.isFinite(num) || num <= 0) return;
                    handleHeightChange(String(dimUnit === 'px' ? Math.round(num) : cmToPx(num)));
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-2 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Max KB</span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  placeholder={defaultMaxKb}
                  value={maxKb}
                  onChange={(e) => setMaxKb(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-2 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </label>
            </div>

            <AdvancedSection>
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[var(--color-text-secondary)]">Zoom</span>
                  <span className="font-mono-spec text-[var(--color-text)]">{Math.round(zoom * 100)}%</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(2))))}
                    aria-label="Zoom out"
                    className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    <IconZoomOut size={16} stroke={1.75} aria-hidden="true" />
                  </button>
                  <input
                    type="range"
                    min={0.6}
                    max={3}
                    step={0.02}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    aria-label="Zoom level"
                    className="w-full min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(3, Number((z + 0.1).toFixed(2))))}
                    aria-label="Zoom in"
                    className="h-8 w-8 shrink-0 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    <IconZoomIn size={16} stroke={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl bg-[var(--color-bg)] px-3.5 py-2.5">
                <RotationDial value={rotation} onChange={setRotation} />
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r - 90 + 360) % 360)}
                    className="raybeans-btn-secondary px-2.5 py-2 text-xs"
                    aria-label="Rotate 90 degrees counter-clockwise"
                  >
                    <IconRotate size={16} stroke={1.75} aria-hidden="true" />
                    -90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    className="raybeans-btn-secondary px-2.5 py-2 text-xs"
                    aria-label="Rotate 90 degrees clockwise"
                  >
                    <IconRotateClockwise size={16} stroke={1.75} aria-hidden="true" />
                    +90°
                  </button>
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Min KB (optional)</span>
                <input
                  type="number"
                  min={0}
                  max={10000}
                  placeholder="e.g. 20"
                  value={minKb}
                  onChange={(e) => setMinKb(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </label>

              <ToggleSwitch
                checked={autoFitKb}
                onChange={setAutoFitKb}
                label="Auto-adjust JPG quality to fit KB range"
              />

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Manual JPG quality</span>
                  <span className="font-mono-spec text-[var(--color-text)]">{Math.round(quality * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.01}
                  value={quality}
                  onChange={(e) => {
                    setAutoFitKb(false);
                    setQuality(Number(e.target.value));
                  }}
                  className="w-full"
                />
              </label>
            </AdvancedSection>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
