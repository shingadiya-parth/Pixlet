import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { sanitizeFilename, triggerBlobDownload } from '../utils/fileValidation';
import {
  canvasToFormatBlob,
  loadImageElement,
  removeImageBackground,
  type BackgroundRemoveOptions,
} from '../services/imageProcessor';

const REPLACE_SWATCHES = ['#ffffff', '#eef2ff', '#ecfeff', '#0f172a', '#4f46e5', '#06b6d4'];

export function BackgroundRemover() {
  const location = useLocation();
  const initialStateFile = (location.state as { initialFile?: File } | null)?.initialFile;

  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<BackgroundRemoveOptions['mode']>('edge-flood');
  const [tolerance, setTolerance] = useState(32);
  const [feather, setFeather] = useState(14);
  const [useAutoColor, setUseAutoColor] = useState(true);
  const [manualHex, setManualHex] = useState('#ffffff');
  const [replacement, setReplacement] = useState<'transparent' | 'solid'>('transparent');
  const [replacementColor, setReplacementColor] = useState('#ffffff');
  const [detectedHex, setDetectedHex] = useState<string>('#ffffff');
  const [removedPct, setRemovedPct] = useState(0);

  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    bytes: number;
    filename: string;
    width: number;
    height: number;
  } | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hydratedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result]);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    const chosen = files[0];
    if (!chosen) return;
    setError(null);
    const nextUrl = URL.createObjectURL(chosen);
    try {
      const loaded = await loadImageElement(nextUrl);
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return nextUrl;
      });
      setFile(chosen);
      setImageEl(loaded);
      setResult(null);
      setCompareOpen(false);
    } catch {
      URL.revokeObjectURL(nextUrl);
      setError('Could not open this image. Try JPG, PNG, or WebP.');
    }
  }, []);

  useEffect(() => {
    if (initialStateFile && !hydratedRef.current) {
      hydratedRef.current = true;
      handleFilesSelected([initialStateFile]);
    }
  }, [initialStateFile, handleFilesSelected]);

  useEffect(() => {
    if (!imageEl || !file || !canvasRef.current) return;
    const timer = window.setTimeout(async () => {
      try {
        const cleanHex = manualHex.replace('#', '');
        const parsedManual: [number, number, number] | null =
          !useAutoColor && cleanHex.length === 6
            ? [
                parseInt(cleanHex.slice(0, 2), 16),
                parseInt(cleanHex.slice(2, 4), 16),
                parseInt(cleanHex.slice(4, 6), 16),
              ]
            : null;

        const canvas = canvasRef.current!;
        const report = removeImageBackground(canvas, imageEl, {
          mode,
          tolerance,
          feather,
          targetRgb: parsedManual,
          replacement,
          replacementColor,
        });

        setRemovedPct(Math.round(report.removedRatio * 100));
        const [dr, dg, db] = report.detectedRgb;
        setDetectedHex(
          `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`
        );

        const format = replacement === 'transparent' ? 'png' : 'png';
        const blob = await canvasToFormatBlob(canvas, format, 0.95);
        const url = URL.createObjectURL(blob);
        setResult((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return {
            blob,
            url,
            bytes: blob.size,
            width: canvas.width,
            height: canvas.height,
            filename: `${sanitizeFilename(file.name, 'cutout')}-nobg.png`,
          };
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Background removal failed.');
      }
    }, 120);

    return () => window.clearTimeout(timer);
  }, [imageEl, file, mode, tolerance, feather, useAutoColor, manualHex, replacement, replacementColor]);

  return (
    <ToolLayout
      breadcrumbLabel="Background Remover"
      title="Background Remover"
      description="Remove solid or studio backgrounds into crisp transparent PNGs or replace them with any custom color."
      isAi
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/*,.jpg,.jpeg,.png,.webp"
          label="Drop a photo to remove its background"
          helperText="Works best on product shots, portraits, signatures, and solid-color backdrops."
          onFilesSelected={handleFilesSelected}
          heroVariant
        />
      ) : (
        <div className="space-y-4">
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_300px] items-start">
              <div className="transparency-grid min-w-0 flex min-h-[260px] max-h-[420px] items-center justify-center rounded-xl border border-[var(--color-border)] p-2 overflow-hidden">
                <canvas
                  ref={canvasRef}
                  style={{ maxHeight: '390px', maxWidth: '100%' }}
                  className="rounded"
                  aria-label="Background removed preview"
                />
              </div>

              <div className="min-w-0 space-y-3">
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[var(--color-surface-muted)] p-1">
                  <button
                    type="button"
                    onClick={() => setMode('edge-flood')}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      mode === 'edge-flood'
                        ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                        : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    Smart Edge
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('global-color')}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      mode === 'global-color'
                        ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                        : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    All Matching
                  </button>
                </div>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Tolerance</span>
                    <span className="font-mono-spec">{tolerance}</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={120}
                    step={2}
                    value={tolerance}
                    onChange={(e) => setTolerance(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Edge Feather</span>
                    <span className="font-mono-spec">{feather}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    step={2}
                    value={feather}
                    onChange={(e) => setFeather(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <div className="space-y-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] p-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <label className="inline-flex items-center gap-2 font-medium text-[var(--color-text)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useAutoColor}
                        onChange={(e) => setUseAutoColor(e.target.checked)}
                        className="accent-[var(--color-primary)]"
                      />
                      Auto-detect corners
                    </label>
                    <span
                      className="inline-flex h-5 w-5 rounded-full border border-[var(--color-border-strong)]"
                      style={{ backgroundColor: useAutoColor ? detectedHex : manualHex }}
                      title={`Target color ${useAutoColor ? detectedHex : manualHex}`}
                    />
                  </div>
                  {!useAutoColor && (
                    <input
                      type="color"
                      value={manualHex}
                      onChange={(e) => setManualHex(e.target.value)}
                      aria-label="Pick background color to remove"
                      className="h-8 w-full cursor-pointer rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5"
                    />
                  )}
                </div>

                <div className="space-y-2">
                  <span className="block text-xs font-medium text-[var(--color-text-secondary)]">
                    Replacement Background
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setReplacement('transparent')}
                      className={`h-8 rounded-lg border text-xs font-semibold transition-colors ${
                        replacement === 'transparent'
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                      }`}
                    >
                      Transparent
                    </button>
                    <button
                      type="button"
                      onClick={() => setReplacement('solid')}
                      className={`h-8 rounded-lg border text-xs font-semibold transition-colors ${
                        replacement === 'solid'
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                      }`}
                    >
                      Solid Color
                    </button>
                  </div>

                  {replacement === 'solid' && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {REPLACE_SWATCHES.map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setReplacementColor(swatch)}
                          style={{ backgroundColor: swatch }}
                          aria-label={`Replace with ${swatch}`}
                          className={`h-6 w-6 rounded-full border border-[var(--color-border-strong)] ${
                            replacementColor.toLowerCase() === swatch ? 'ring-2 ring-[var(--color-primary)] ring-offset-1' : ''
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={replacementColor}
                        onChange={(e) => setReplacementColor(e.target.value)}
                        aria-label="Custom replacement background"
                        className="h-6 w-8 cursor-pointer rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5"
                      />
                    </div>
                  )}
                </div>

                <p className="text-[11px] text-[var(--color-text-secondary)]">
                  Removed: <span className="font-mono-spec font-semibold text-[var(--color-text)]">{removedPct}%</span> of pixels locally.
                </p>
              </div>
            </div>
          </div>

          {result && file && (
            <OutputResultCard
              tone={removedPct >= 2 ? 'success' : 'warning'}
              heading={removedPct >= 2 ? 'Background Removed' : 'Little Background Detected'}
              filename={result.filename}
              kind="image"
              thumbnailUrl={result.url}
              originalDims={{ width: imageEl.naturalWidth, height: imageEl.naturalHeight }}
              outputDims={{ width: result.width, height: result.height }}
              originalBytes={file.size}
              outputBytes={result.bytes}
              extraMeta={
                replacement === 'transparent' ? 'Transparent PNG' : `Solid fill ${replacementColor}`
              }
              warningText={
                removedPct < 2
                  ? 'Try increasing Tolerance or switching to "All Matching" / picking the background color manually.'
                  : undefined
              }
              compareLabel="Compare"
              onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
              downloadLabel="Download Cutout PNG"
              onDownload={() => triggerBlobDownload(result.blob, result.filename)}
              resetLabel="Process Another File"
              onReset={() => {
                setFile(null);
                setImageEl(null);
                setResult(null);
                setCompareOpen(false);
              }}
            />
          )}

          <PreviewModal
            open={compareOpen}
            title="Before & After Background Removal"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && result?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={result.url}
                beforeLabel="Original"
                afterLabel="Removed"
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>
        </div>
      )}
    </ToolLayout>
  );
}
