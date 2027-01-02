import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { AdvancedSection } from '../components/AdvancedSection';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { sanitizeFilename, triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import { loadImageElement } from '../utils/imageProcessor';

type OutputFormat = 'jpeg' | 'webp' | 'png';

interface CompressedImageOutput {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  bytes: number;
  quality: number;
  filename: string;
  format: OutputFormat;
}

const MIME_BY_FORMAT: Record<OutputFormat, string> = {
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  png: 'image/png',
};

const EXT_BY_FORMAT: Record<OutputFormat, string> = {
  jpeg: 'jpg',
  webp: 'webp',
  png: 'png',
};

async function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode image in this format.'))),
      mime,
      quality
    );
  });
}

export interface ImageCompressorProps {
  defaultFormat?: OutputFormat;
  defaultTargetKb?: string;
  title?: string;
  breadcrumbLabel?: string;
  description?: string;
  shortAnswer?: string;
  seoSlug?: string;
}

export function ImageCompressor({
  defaultFormat = 'jpeg',
  defaultTargetKb = '',
  title = 'Image Compressor',
  breadcrumbLabel = 'Image Compressor',
  description = 'Shrink JPG, PNG, WebP, or AVIF photos into smaller KB sizes right on your device.',
  shortAnswer,
  seoSlug,
}: ImageCompressorProps = {}) {
  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [format, setFormat] = useState<OutputFormat>(defaultFormat);
  const [quality, setQuality] = useState(0.75);
  const [targetKb, setTargetKb] = useState(defaultTargetKb);
  const [maxWidth, setMaxWidth] = useState<number>(0); // 0 = original width

  const [output, setOutput] = useState<CompressedImageOutput | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const encodeIdRef = useRef(0);

  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (output?.url) URL.revokeObjectURL(output.url);
    };
  }, [output]);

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
      setCompareOpen(false);
    } catch (err) {
      URL.revokeObjectURL(nextUrl);
      setError(err instanceof Error ? err.message : 'Unable to decode this image in your browser.');
    }
  }, []);

  useEffect(() => {
    if (!imageEl || !file || !canvasRef.current) return;
    const runId = ++encodeIdRef.current;

    const timer = window.setTimeout(async () => {
      setIsEncoding(true);
      setError(null);
      try {
        const canvas = canvasRef.current!;
        const ratio =
          maxWidth > 0 && imageEl.naturalWidth > maxWidth
            ? maxWidth / imageEl.naturalWidth
            : 1;
        const w = Math.max(1, Math.round(imageEl.naturalWidth * ratio));
        const h = Math.max(1, Math.round(imageEl.naturalHeight * ratio));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context is unavailable.');
        if (format === 'jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        } else {
          ctx.clearRect(0, 0, w, h);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(imageEl, 0, 0, w, h);

        const mime = MIME_BY_FORMAT[format];
        const parsedTarget = targetKb.trim() ? Number(targetKb) : 0;
        let usedQuality = quality;
        let blob: Blob;

        if (format !== 'png' && parsedTarget > 0 && !Number.isNaN(parsedTarget)) {
          const maxBytes = parsedTarget * 1024;
          let lo = 0.08;
          let hi = 0.96;
          let bestBlob: Blob | null = null;
          let bestQ = lo;
          for (let i = 0; i < 8; i += 1) {
            const mid = (lo + hi) / 2;
            const candidate = await canvasToBlob(canvas, mime, mid);
            if (candidate.size <= maxBytes) {
              bestBlob = candidate;
              bestQ = mid;
              lo = mid;
            } else {
              hi = mid;
            }
          }
          if (bestBlob) {
            blob = bestBlob;
            usedQuality = bestQ;
          } else {
            blob = await canvasToBlob(canvas, mime, 0.08);
            usedQuality = 0.08;
          }
        } else {
          blob = await canvasToBlob(canvas, mime, quality);
        }

        const outUrl = URL.createObjectURL(blob);
        if (runId !== encodeIdRef.current) {
          URL.revokeObjectURL(outUrl);
          return;
        }
        const filename = `${sanitizeFilename(file.name, 'compressed')}-compressed.${EXT_BY_FORMAT[format]}`;
        setOutput((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return {
            blob,
            url: outUrl,
            width: w,
            height: h,
            bytes: blob.size,
            quality: usedQuality,
            filename,
            format,
          };
        });
      } catch (err) {
        if (runId === encodeIdRef.current) {
          setError(err instanceof Error ? err.message : 'Compression failed.');
        }
      } finally {
        if (runId === encodeIdRef.current) {
          setIsEncoding(false);
        }
      }
    }, 200);

    return () => window.clearTimeout(timer);
  }, [imageEl, file, format, quality, targetKb, maxWidth]);

  const parsedTarget = targetKb.trim() ? Number(targetKb) : 0;
  const missedTarget =
    output !== null &&
    format !== 'png' &&
    parsedTarget > 0 &&
    output.bytes > parsedTarget * 1024;
  const grew = output !== null && file !== null && output.bytes > file.size;

  return (
    <ToolLayout
      breadcrumbLabel={breadcrumbLabel}
      title={title}
      description={description}
      shortAnswer={shortAnswer}
      seoSlug={seoSlug}
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
          label="Upload an image to compress"
          helperText="Supports JPG, PNG, WebP, and AVIF up to 25 MB."
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 sm:grid-cols-[176px_minmax(0,1fr)] sm:gap-4 items-stretch">
              <div className="flex min-w-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2 min-h-[132px] max-h-[190px] overflow-hidden">
                <canvas
                  ref={canvasRef}
                  style={{ maxHeight: '100%', maxWidth: '100%' }}
                  className="rounded border border-[var(--color-border-strong)] bg-white shadow-xs"
                  aria-label="Compressed image preview"
                />
              </div>

              <div className="min-w-0">
                {!output ? (
                  <div className="flex h-full items-center">
                    <div className="w-full">
                      <ProcessingCard compact kind="photo" label="Compressing…" progress={72} />
                    </div>
                  </div>
                ) : (
                  file && (
                    <OutputResultCard
                      compact
                      isUpdating={isEncoding}
                      tone={grew || missedTarget ? 'warning' : 'success'}
                      heading={
                        missedTarget
                          ? 'Above target KB'
                          : grew
                          ? 'Larger file'
                          : 'Ready'
                      }
                      filename={output.filename}
                      kind="image"
                      thumbnailUrl={output.url}
                      originalDims={{
                        width: imageEl.naturalWidth,
                        height: imageEl.naturalHeight,
                      }}
                      outputDims={{ width: output.width, height: output.height }}
                      originalBytes={file.size}
                      outputBytes={output.bytes}
                      extraMeta={
                        format === 'png'
                          ? 'PNG (lossless)'
                          : `${format.toUpperCase()} ${Math.round(output.quality * 100)}%`
                      }
                      warningText={
                        missedTarget
                          ? `Lowest size at this resolution is ${Math.round(output.bytes / 1024)} KB. Lower Max Width below to shrink further.`
                          : grew
                          ? 'Try JPG or WebP format, or lower quality.'
                          : undefined
                      }
                      compareLabel="Compare"
                      onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
                      downloadLabel={`Download ${EXT_BY_FORMAT[format].toUpperCase()}`}
                      onDownload={() => triggerBlobDownload(output.blob, output.filename)}
                      resetLabel="New"
                      onReset={() => {
                        setFile(null);
                        setImageEl(null);
                        setOutput(null);
                        setCompareOpen(false);
                        setError(null);
                      }}
                    />
                  )
                )}
              </div>
            </div>
          </div>

          <PreviewModal
            open={compareOpen}
            title="Compare original & compressed image"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && output?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={output.url}
                beforeLabel="Original"
                afterLabel="Compressed"
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>

          <div className="raybeans-card p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Output format</span>
                <div className="mt-1 grid grid-cols-3 gap-1.5">
                  {(['jpeg', 'webp', 'png'] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setFormat(fmt)}
                      aria-pressed={format === fmt}
                      className={`h-9 rounded-lg border text-xs font-semibold uppercase transition-colors ${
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

              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Target Max KB (optional)</span>
                <input
                  type="number"
                  min={5}
                  max={25000}
                  placeholder="e.g. 100"
                  disabled={format === 'png'}
                  value={targetKb}
                  onChange={(e) => setTargetKb(e.target.value)}
                  className="mt-1 h-9 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 font-mono-spec text-sm text-[var(--color-text)] disabled:opacity-50"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-medium">
                  <span className="text-[var(--color-text-secondary)]">Quality</span>
                  <span className="font-mono-spec">{format === 'png' ? 'Lossless' : `${Math.round(quality * 100)}%`}</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={0.95}
                  step={0.02}
                  disabled={format === 'png'}
                  value={quality}
                  onChange={(e) => {
                    setTargetKb('');
                    setQuality(Number(e.target.value));
                  }}
                  className="mt-2.5 w-full disabled:opacity-50"
                />
              </label>
            </div>

            <AdvancedSection>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Max width (px)</span>
                <select
                  value={maxWidth}
                  onChange={(e) => setMaxWidth(Number(e.target.value))}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)]"
                >
                  <option value={0}>Keep original width ({imageEl.naturalWidth} px)</option>
                  <option value={1920}>1920 px (Full HD)</option>
                  <option value={1280}>1280 px (HD / Web)</option>
                  <option value={1024}>1024 px</option>
                  <option value={800}>800 px (Small)</option>
                  <option value={600}>600 px (Compact)</option>
                </select>
              </label>
            </AdvancedSection>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
