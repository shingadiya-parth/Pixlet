import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  IconFlipHorizontal,
  IconFlipVertical,
  IconRotate,
  IconRotateClockwise,
} from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { sanitizeFilename, triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import { loadImageElement } from '../utils/imageProcessor';

type OutputFormat = 'jpeg' | 'png' | 'webp';

export function RotateImage() {
  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [angle, setAngle] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [format, setFormat] = useState<OutputFormat>('png');

  const [output, setOutput] = useState<{
    blob: Blob;
    url: string;
    bytes: number;
    width: number;
    height: number;
    filename: string;
  } | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const encodeIdRef = useRef(0);

  useEffect(() => () => { if (sourceUrl) URL.revokeObjectURL(sourceUrl); }, [sourceUrl]);
  useEffect(() => () => { if (output?.url) URL.revokeObjectURL(output.url); }, [output]);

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
      setSourceUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return nextUrl; });
      setFile(chosen);
      setImageEl(loaded);
      setOutput(null);
      setAngle(0);
      setFlipH(false);
      setFlipV(false);
    } catch {
      URL.revokeObjectURL(nextUrl);
      setError('Unable to decode this image.');
    }
  }, []);

  useEffect(() => {
    if (!imageEl || !file || !canvasRef.current) return;
    const runId = ++encodeIdRef.current;

    const timer = window.setTimeout(async () => {
      setIsEncoding(true);
      try {
        const rad = (angle * Math.PI) / 180;
        const absCos = Math.abs(Math.cos(rad));
        const absSin = Math.abs(Math.sin(rad));
        const w = Math.max(1, Math.round(imageEl.naturalWidth * absCos + imageEl.naturalHeight * absSin));
        const h = Math.max(1, Math.round(imageEl.naturalWidth * absSin + imageEl.naturalHeight * absCos));

        const canvas = canvasRef.current!;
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
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(rad);
        ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
        ctx.drawImage(imageEl, -imageEl.naturalWidth / 2, -imageEl.naturalHeight / 2);
        ctx.restore();

        const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
        const ext = format === 'jpeg' ? 'jpg' : format;
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Export failed.'))),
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
            width: w,
            height: h,
            filename: `${sanitizeFilename(file.name, 'rotated')}-rotated.${ext}`,
          };
        });
      } catch (err) {
        if (runId === encodeIdRef.current) setError(err instanceof Error ? err.message : 'Rotation failed.');
      } finally {
        if (runId === encodeIdRef.current) setIsEncoding(false);
      }
    }, 160);
    return () => window.clearTimeout(timer);
  }, [imageEl, file, angle, flipH, flipV, format]);

  return (
    <ToolLayout
      breadcrumbLabel="Rotate & Flip"
      title="Rotate & Flip Image"
      description="Turn sideways photos 90°, flip upside-down images 180°, or mirror horizontally and vertically."
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
          label="Upload an image to rotate or flip"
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
                  aria-label="Rotated image preview"
                />
              </div>

              <div className="min-w-0">
                {!output ? (
                  <ProcessingCard compact kind="photo" label="Rotating…" progress={70} />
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
                      outputDims={{ width: output.width, height: output.height }}
                      originalBytes={file.size}
                      outputBytes={output.bytes}
                      extraMeta={`Angle ${angle}°${flipH ? ' · Flip H' : ''}${flipV ? ' · Flip V' : ''}`}
                      downloadLabel={`Download ${format === 'jpeg' ? 'JPG' : format.toUpperCase()}`}
                      onDownload={() => triggerBlobDownload(output.blob, output.filename)}
                      resetLabel="New"
                      onReset={() => {
                        setFile(null);
                        setImageEl(null);
                        setOutput(null);
                      }}
                    />
                  )
                )}
              </div>
            </div>
          </div>

          <div className="raybeans-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAngle((a) => (a - 90 + 360) % 360)}
                className="raybeans-btn-secondary h-9 px-3 text-xs"
              >
                <IconRotate size={15} stroke={1.75} aria-hidden="true" />
                Rotate Left
              </button>
              <button
                type="button"
                onClick={() => setAngle((a) => (a + 90) % 360)}
                className="raybeans-btn-secondary h-9 px-3 text-xs"
              >
                <IconRotateClockwise size={15} stroke={1.75} aria-hidden="true" />
                Rotate Right
              </button>
              <button
                type="button"
                onClick={() => setFlipH((v) => !v)}
                aria-pressed={flipH}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                  flipH
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text)]'
                }`}
              >
                <IconFlipHorizontal size={15} stroke={1.75} aria-hidden="true" />
                Flip H
              </button>
              <button
                type="button"
                onClick={() => setFlipV((v) => !v)}
                aria-pressed={flipV}
                className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold ${
                  flipV
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-surface)] text-[var(--color-text)]'
                }`}
              >
                <IconFlipVertical size={15} stroke={1.75} aria-hidden="true" />
                Flip V
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Angle</span>
                  <span className="font-mono-spec">{angle}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={1}
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <div>
                <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                  Output format
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['png', 'jpeg', 'webp'] as const).map((fmt) => (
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
