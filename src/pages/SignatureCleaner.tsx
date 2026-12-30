import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { IconRotate, IconZoomIn, IconZoomOut } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { CompareSlider } from '../components/CompareSlider';
import { OriginMenu } from '../components/OriginMenu';
import { ToggleSwitch } from '../components/ToggleSwitch';
import { AdvancedSection } from '../components/AdvancedSection';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { SIGNATURE_PRESETS, getPresetById } from '../data/presets';
import type { DimensionPreset, VerifiedImageOutput } from '../types';
import { triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import {
  applySignatureFilters,
  drawTransformedImage,
  exportVerifiedJpeg,
  loadImageElement,
  type SignatureVisibilityReport,
} from '../utils/imageProcessor';

export function SignatureCleaner() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const consumedInitialFileRef = useRef(false);
  const initialPreset = getPresetById(searchParams.get('preset'));

  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [width, setWidth] = useState(
    initialPreset?.category === 'signature' ? initialPreset.width : 300
  );
  const [height, setHeight] = useState(
    initialPreset?.category === 'signature' ? initialPreset.height : 100
  );
  const [activePresetId, setActivePresetId] = useState<string | null>(
    initialPreset?.category === 'signature' ? initialPreset.id : 'standard-signature'
  );

  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragCommit, setDragCommit] = useState(0);

  const [whiteBackground, setWhiteBackground] = useState(true);
  const [grayscale, setGrayscale] = useState(true);
  const [brightness, setBrightness] = useState(10);
  const [contrast, setContrast] = useState(25);
  const [threshold, setThreshold] = useState(175);
  const [maxKb, setMaxKb] = useState('20');

  const [visibility, setVisibility] = useState<SignatureVisibilityReport | null>(null);
  const [verified, setVerified] = useState<VerifiedImageOutput | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRafRef = useRef<number | null>(null);
  const encodeIdRef = useRef(0);
  const dragRef = useRef<{ active: boolean; sx: number; sy: number; ox: number; oy: number }>({
    active: false,
    sx: 0,
    sy: 0,
    ox: 0,
    oy: 0,
  });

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

  useEffect(() => {
    const p = getPresetById(searchParams.get('preset'));
    if (p && p.category === 'signature') {
      setWidth(p.width);
      setHeight(p.height);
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
      setVisibility(null);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setDragCommit((c) => c + 1);
    } catch (err) {
      URL.revokeObjectURL(nextUrl);
      setError(err instanceof Error ? err.message : 'Unable to decode signature image.');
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

  const safeW = Math.max(40, Math.min(2000, Math.round(width || 300)));
  const safeH = Math.max(20, Math.min(1000, Math.round(height || 100)));

  // Fast 60fps canvas redraw while dragging or tweaking zoom
  useEffect(() => {
    if (!imageEl || !canvasRef.current) return;
    if (drawRafRef.current !== null) cancelAnimationFrame(drawRafRef.current);
    drawRafRef.current = requestAnimationFrame(() => {
      if (!canvasRef.current) return;
      drawTransformedImage(canvasRef.current, imageEl, {
        width: safeW,
        height: safeH,
        zoom,
        rotation: 0,
        offsetX,
        offsetY,
        background: '#ffffff',
      });
      if (!isDragging) {
        applySignatureFilters(canvasRef.current, {
          grayscale,
          whiteBackground,
          brightness,
          contrast,
          threshold,
        });
      }
    });
  }, [imageEl, safeW, safeH, zoom, offsetX, offsetY, grayscale, whiteBackground, brightness, contrast, threshold, isDragging]);

  // Run visibility check & JPEG encode only after drag ends or debounced control changes
  const encodeSignature = useCallback(async () => {
    if (!imageEl || !file || !canvasRef.current) return;
    const parsedMax = maxKb.trim() ? Number(maxKb) : undefined;
    if (parsedMax !== undefined && (Number.isNaN(parsedMax) || parsedMax <= 0)) {
      setError('Maximum KB must be greater than 0.');
      return;
    }

    const runId = ++encodeIdRef.current;
    setError(null);
    setIsEncoding(true);
    try {
      drawTransformedImage(canvasRef.current, imageEl, {
        width: safeW,
        height: safeH,
        zoom,
        rotation: 0,
        offsetX,
        offsetY,
        background: '#ffffff',
      });

      const report = applySignatureFilters(canvasRef.current, {
        grayscale,
        whiteBackground,
        brightness,
        contrast,
        threshold,
      });

      const out = await exportVerifiedJpeg(canvasRef.current, `${file.name}-signature`, {
        quality: 0.9,
        maxKb: parsedMax,
        autoFit: parsedMax !== undefined,
      });

      if (runId !== encodeIdRef.current) {
        URL.revokeObjectURL(out.url);
        return;
      }

      setVisibility(report);
      setVerified((prev) => {
        if (prev?.url) URL.revokeObjectURL(prev.url);
        return out;
      });
    } catch (err) {
      if (runId === encodeIdRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to clean signature.');
      }
    } finally {
      if (runId === encodeIdRef.current) {
        setIsEncoding(false);
      }
    }
  }, [imageEl, file, safeW, safeH, zoom, offsetX, offsetY, grayscale, whiteBackground, brightness, contrast, threshold, maxKb]);

  useEffect(() => {
    if (!imageEl || isDragging) return;
    const timer = window.setTimeout(() => {
      void encodeSignature();
    }, 220);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageEl, file, safeW, safeH, zoom, grayscale, whiteBackground, brightness, contrast, threshold, maxKb, dragCommit, isDragging]);

  const applyPreset = (preset: DimensionPreset) => {
    setWidth(preset.width);
    setHeight(preset.height);
    setActivePresetId(preset.id);
    setOffsetX(0);
    setOffsetY(0);
  };

  const resetFilters = () => {
    setWhiteBackground(true);
    setGrayscale(true);
    setBrightness(10);
    setContrast(25);
    setThreshold(175);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setDragCommit((c) => c + 1);
  };

  const resetAll = () => {
    setFile(null);
    setImageEl(null);
    setVerified(null);
    setVisibility(null);
    setCompareOpen(false);
    setError(null);
  };

  const finishDrag = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    setDragCommit((c) => c + 1);
  };

  const isReadable = visibility === null || visibility.readable;

  return (
    <ToolLayout
      breadcrumbLabel="Signature Cleaner"
      title="Signature Cleaner"
      description="Clean a signature scan onto a white background."
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <OriginMenu
          buttonLabel={
            SIGNATURE_PRESETS.find((p) => p.id === activePresetId)?.name
              ? `Preset: ${SIGNATURE_PRESETS.find((p) => p.id === activePresetId)?.name}`
              : 'Signature presets'
          }
          ariaLabel="Choose a sample signature size preset"
          selectedId={activePresetId}
          options={SIGNATURE_PRESETS.map((preset) => ({
            id: preset.id,
            label: preset.name,
            detail: `${preset.width}×${preset.height}`,
          }))}
          onSelect={(id) => {
            const match = SIGNATURE_PRESETS.find((p) => p.id === id);
            if (match) applyPreset(match);
          }}
        />
        <span className="text-[12px] text-[var(--color-text-secondary)]">
          Sample sizes, not official.
        </span>
      </div>

      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
          label="Upload a signature photo"
          helperText="Supports JPG, JPEG, and PNG scans or phone photos of ink signatures on paper."
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Left Preview + Right Result/Download Card */}
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 sm:grid-cols-[186px_minmax(0,1fr)] sm:gap-4 lg:grid-cols-[220px_minmax(0,1fr)] items-stretch">
              {/* Left: Compact draggable signature preview */}
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-1 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2 min-h-[120px] max-h-[170px] overflow-hidden">
                  <canvas
                    ref={canvasRef}
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setIsDragging(true);
                      dragRef.current = { active: true, sx: e.clientX, sy: e.clientY, ox: offsetX, oy: offsetY };
                    }}
                    onPointerMove={(e) => {
                      if (!dragRef.current.active) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      if (!rect.width || !rect.height) return;
                      setOffsetX(Math.max(-1.2, Math.min(1.2, dragRef.current.ox + (e.clientX - dragRef.current.sx) / (rect.width * 0.5))));
                      setOffsetY(Math.max(-1.2, Math.min(1.2, dragRef.current.oy + (e.clientY - dragRef.current.sy) / (rect.height * 0.5))));
                    }}
                    onPointerUp={finishDrag}
                    onPointerCancel={finishDrag}
                    style={{ maxWidth: '100%', maxHeight: '100%', touchAction: 'none' }}
                    className="rounded border border-[var(--color-border-strong)] bg-white shadow-xs cursor-grab active:cursor-grabbing"
                    aria-label="Signature preview canvas. Drag to reposition."
                  />
                </div>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => (z > 1.05 ? 1 : 1.5))}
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
                    onClick={resetFilters}
                    aria-label="Reset controls"
                    title="Reset controls"
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    <IconRotate size={13} stroke={1.75} aria-hidden="true" />
                  </button>
                </div>
              </div>

              {/* Right: Status, ink %, Compare, green Download & New */}
              <div className="min-w-0">
                {!verified ? (
                  <div className="flex h-full items-center">
                    <div className="w-full">
                      <ProcessingCard kind="signature" label="Cleaning signature…" progress={70} />
                    </div>
                  </div>
                ) : (
                  file && (
                    <OutputResultCard
                      compact
                      isUpdating={isEncoding}
                      tone={isReadable && verified.withinTargetRange ? 'success' : 'warning'}
                      heading={
                        !isReadable
                          ? 'Blank/faint ink'
                          : verified.withinTargetRange
                          ? 'Ready'
                          : 'Check KB'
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
                      extraMeta={
                        visibility
                          ? `Ink: ${(visibility.darkPixelRatio * 100).toFixed(1)}% · Drag preview to center`
                          : undefined
                      }
                      warningText={
                        visibility?.warning ??
                        (!verified.withinTargetRange ? verified.message : undefined)
                      }
                      compareLabel="Compare"
                      onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
                      downloadLabel="Download JPG"
                      downloadDisabled={!isReadable}
                      onDownload={() => {
                        if (isReadable) triggerBlobDownload(verified.blob, verified.filename);
                      }}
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
            title="Compare original scan & cleaned signature"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && verified?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={verified.url}
                beforeLabel="Original scan"
                afterLabel="Cleaned JPG"
              />
            )}
          </PreviewModal>

          {/* Compact Settings Card below */}
          <div className="raybeans-card p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Width (px)</span>
                <input
                  type="number"
                  min={40}
                  max={2000}
                  value={width}
                  onChange={(e) => {
                    setActivePresetId(null);
                    setWidth(Math.max(40, Math.min(2000, Number(e.target.value) || 40)));
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-2 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Height (px)</span>
                <input
                  type="number"
                  min={20}
                  max={1000}
                  value={height}
                  onChange={(e) => {
                    setActivePresetId(null);
                    setHeight(Math.max(20, Math.min(1000, Number(e.target.value) || 20)));
                  }}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-2 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Max KB</span>
                <input
                  type="number"
                  min={1}
                  max={5000}
                  value={maxKb}
                  onChange={(e) => setMaxKb(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-2 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </label>
            </div>

            <div className="border-t border-[var(--color-border)] pt-3">
              <ToggleSwitch
                checked={whiteBackground}
                onChange={setWhiteBackground}
                label="White background cleanup"
              />
            </div>

            <AdvancedSection>
              <ToggleSwitch
                checked={grayscale}
                onChange={setGrayscale}
                label="Convert to grayscale"
              />

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Threshold (0 = soft)</span>
                  <span className="font-mono-spec">{threshold}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={240}
                  step={5}
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Brightness</span>
                  <span className="font-mono-spec">{brightness}</span>
                </div>
                <input
                  type="range"
                  min={-80}
                  max={80}
                  step={1}
                  value={brightness}
                  onChange={(e) => setBrightness(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Contrast</span>
                  <span className="font-mono-spec">{contrast}</span>
                </div>
                <input
                  type="range"
                  min={-50}
                  max={100}
                  step={1}
                  value={contrast}
                  onChange={(e) => setContrast(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[var(--color-text-secondary)]">Crop Zoom</span>
                  <span className="font-mono-spec">{Math.round(zoom * 100)}%</span>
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
                    aria-label="Crop zoom level"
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
            </AdvancedSection>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
