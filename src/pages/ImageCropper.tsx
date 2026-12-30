import React, { useCallback, useEffect, useRef, useState } from 'react';
import { IconRotate } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { sanitizeFilename, triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import { drawTransformedImage, loadImageElement } from '../utils/imageProcessor';

interface RatioPreset {
  id: string;
  label: string;
  ratio: number; // width / height
}

const RATIOS: RatioPreset[] = [
  { id: '1:1', label: '1:1 Square', ratio: 1 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '3:4', label: '3:4', ratio: 3 / 4 },
  { id: '35:45', label: '35:45 ID', ratio: 35 / 45 },
];

type OutputFormat = 'jpeg' | 'png' | 'webp';

export function ImageCropper() {
  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [ratioId, setRatioId] = useState<string>('1:1');
  const [format, setFormat] = useState<OutputFormat>('jpeg');
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragCommit, setDragCommit] = useState(0);

  const [output, setOutput] = useState<{
    blob: Blob;
    url: string;
    bytes: number;
    width: number;
    height: number;
    filename: string;
  } | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef({ active: false, sx: 0, sy: 0, ox: 0, oy: 0 });
  const encodeIdRef = useRef(0);

  useEffect(() => () => { if (sourceUrl) URL.revokeObjectURL(sourceUrl); }, [sourceUrl]);
  useEffect(() => () => { if (output?.url) URL.revokeObjectURL(output.url); }, [output]);

  const activeRatio = RATIOS.find((r) => r.id === ratioId)?.ratio ?? 1;
  const outWidth = imageEl
    ? Math.max(64, Math.min(2400, activeRatio >= 1 ? Math.round(Math.min(imageEl.naturalWidth, 1600)) : Math.round(Math.min(imageEl.naturalHeight, 1600) * activeRatio)))
    : 800;
  const outHeight = Math.max(64, Math.round(outWidth / activeRatio));

  const handleFilesSelected = useCallback(async (files: File[]) => {
    setError(null);
    const chosen = files[0];
    if (!chosen) return;
    const validation = await validateImageFile(chosen, { allowExtendedFormats: true });
    if (!validation.valid) {
      setError(validation.error ?? 'Unsupported image file.');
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
      setOutput(null);
      setZoom(1);
      setOffsetX(0);
      setOffsetY(0);
      setDragCommit((c) => c + 1);
    } catch {
      URL.revokeObjectURL(nextUrl);
      setError('Unable to decode this image.');
    }
  }, []);

  // Fast 60fps crop frame preview
  useEffect(() => {
    if (!imageEl || !canvasRef.current) return;
    const raf = requestAnimationFrame(() => {
      if (!canvasRef.current) return;
      drawTransformedImage(canvasRef.current, imageEl, {
        width: outWidth,
        height: outHeight,
        zoom,
        rotation: 0,
        offsetX,
        offsetY,
        background: '#ffffff',
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [imageEl, outWidth, outHeight, zoom, offsetX, offsetY]);

  // Encode only after drag finishes or settings change
  useEffect(() => {
    if (!imageEl || !file || !canvasRef.current || isDragging) return;
    const runId = ++encodeIdRef.current;
    const timer = window.setTimeout(async () => {
      setIsEncoding(true);
      try {
        drawTransformedImage(canvasRef.current!, imageEl, {
          width: outWidth,
          height: outHeight,
          zoom,
          rotation: 0,
          offsetX,
          offsetY,
          background: '#ffffff',
        });
        const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
        const ext = format === 'jpeg' ? 'jpg' : format;
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvasRef.current!.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Could not export cropped image.'))),
            mime,
            format === 'png' ? undefined : 0.92
          );
        });
        const url = URL.createObjectURL(blob);
        if (runId !== encodeIdRef.current) {
          URL.revokeObjectURL(url);
          return;
        }
        setOutput((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return {
            blob,
            url,
            bytes: blob.size,
            width: outWidth,
            height: outHeight,
            filename: `${sanitizeFilename(file.name, 'cropped')}-crop.${ext}`,
          };
        });
      } catch (err) {
        if (runId === encodeIdRef.current) {
          setError(err instanceof Error ? err.message : 'Crop export failed.');
        }
      } finally {
        if (runId === encodeIdRef.current) setIsEncoding(false);
      }
    }, 220);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageEl, file, outWidth, outHeight, zoom, format, dragCommit, isDragging]);

  const finishDrag = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setIsDragging(false);
    setDragCommit((c) => c + 1);
  };

  return (
    <ToolLayout
      breadcrumbLabel="Image Cropper"
      title="Image Cropper"
      description="Crop photos to square, 4:3, 16:9, or ID portrait ratios. Drag to frame your shot."
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
          label="Upload an image to crop"
          helperText="Supports JPG, PNG, WebP, and AVIF up to 25 MB."
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 sm:grid-cols-[180px_minmax(0,1fr)] sm:gap-4 items-stretch">
              <div className="flex min-w-0 flex-col gap-2">
                <div className="flex flex-1 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2 min-h-[132px] max-h-[190px] overflow-hidden">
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
                    style={{ maxHeight: '100%', maxWidth: '100%', touchAction: 'none' }}
                    className="rounded border border-[var(--color-border-strong)] bg-white shadow-xs cursor-grab active:cursor-grabbing"
                    aria-label="Drag to frame cropped image"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                    setDragCommit((c) => c + 1);
                  }}
                  className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[11px] font-medium text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                >
                  <IconRotate size={13} stroke={1.75} aria-hidden="true" />
                  Center
                </button>
              </div>

              <div className="min-w-0">
                {!output ? (
                  <ProcessingCard compact kind="photo" label="Cropping…" progress={70} />
                ) : (
                  file && (
                    <OutputResultCard
                      compact
                      isUpdating={isEncoding}
                      tone="success"
                      heading="Ready"
                      filename={output.filename}
                      kind="image"
                      thumbnailUrl={output.url}
                      originalDims={{ width: imageEl.naturalWidth, height: imageEl.naturalHeight }}
                      outputDims={{ width: output.width, height: output.height }}
                      originalBytes={file.size}
                      outputBytes={output.bytes}
                      extraMeta={`Ratio ${ratioId} · Drag preview to frame`}
                      compareLabel="Compare"
                      onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
                      downloadLabel={`Download ${format === 'jpeg' ? 'JPG' : format.toUpperCase()}`}
                      onDownload={() => triggerBlobDownload(output.blob, output.filename)}
                      resetLabel="New"
                      onReset={() => {
                        setFile(null);
                        setImageEl(null);
                        setOutput(null);
                        setCompareOpen(false);
                      }}
                    />
                  )
                )}
              </div>
            </div>
          </div>

          <PreviewModal
            open={compareOpen}
            title="Compare original & cropped image"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && output?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={output.url}
                beforeLabel="Original"
                afterLabel="Cropped"
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>

          <div className="raybeans-card p-4 sm:p-5 space-y-4">
            <div>
              <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                Aspect ratio
              </span>
              <div className="flex flex-wrap gap-2">
                {RATIOS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      setRatioId(r.id);
                      setOffsetX(0);
                      setOffsetY(0);
                    }}
                    aria-pressed={ratioId === r.id}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      ratioId === r.id
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Zoom</span>
                  <span className="font-mono-spec">{Math.round(zoom * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.02}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <div>
                <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                  Output format
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['jpeg', 'png', 'webp'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      aria-pressed={format === fmt}
                      className={`h-9 rounded-lg border text-xs font-semibold uppercase ${
                        format === fmt
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                      }`}
                    >
                      {fmt === 'jpeg' ? 'JPG' : fmt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
