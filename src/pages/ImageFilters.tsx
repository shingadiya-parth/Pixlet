import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { sanitizeFilename, triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import { loadImageElement } from '../utils/imageProcessor';

interface FilterState {
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: number;
  sepia: number;
  invert: number;
}

const DEFAULT_FILTERS: FilterState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  grayscale: 0,
  sepia: 0,
  invert: 0,
};

const PRESETS: Array<{ label: string; values: FilterState }> = [
  { label: 'Original', values: DEFAULT_FILTERS },
  { label: 'B&W', values: { ...DEFAULT_FILTERS, grayscale: 100, contrast: 112 } },
  { label: 'High Contrast', values: { ...DEFAULT_FILTERS, contrast: 138, brightness: 104 } },
  { label: 'Sepia', values: { ...DEFAULT_FILTERS, sepia: 85, contrast: 105 } },
  { label: 'Warm', values: { ...DEFAULT_FILTERS, brightness: 106, saturation: 122, sepia: 18 } },
  { label: 'Invert', values: { ...DEFAULT_FILTERS, invert: 100 } },
];

type OutputFormat = 'jpeg' | 'png' | 'webp';

export function ImageFilters() {
  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [format, setFormat] = useState<OutputFormat>('jpeg');

  const [output, setOutput] = useState<{
    blob: Blob;
    url: string;
    bytes: number;
    filename: string;
  } | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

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
      setFilters(DEFAULT_FILTERS);
      setOutput(null);
      setCompareOpen(false);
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
        const canvas = canvasRef.current!;
        canvas.width = imageEl.naturalWidth;
        canvas.height = imageEl.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context is unavailable.');

        if (format === 'jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        } else {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturation}%) grayscale(${filters.grayscale}%) sepia(${filters.sepia}%) invert(${filters.invert}%)`;
        ctx.drawImage(imageEl, 0, 0);
        ctx.filter = 'none';

        const mime = format === 'png' ? 'image/png' : format === 'webp' ? 'image/webp' : 'image/jpeg';
        const ext = format === 'jpeg' ? 'jpg' : format;
        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Could not export filtered image.'))),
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
            filename: `${sanitizeFilename(file.name, 'filtered')}-edited.${ext}`,
          };
        });
      } catch (err) {
        if (runId === encodeIdRef.current) setError(err instanceof Error ? err.message : 'Filter failed.');
      } finally {
        if (runId === encodeIdRef.current) setIsEncoding(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [imageEl, file, filters, format]);

  return (
    <ToolLayout
      breadcrumbLabel="Image Filters"
      title="Image Filters & B&W"
      description="Convert photos to black and white, sepia, or tune brightness, contrast, and saturation."
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
          label="Upload an image to edit"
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
                  aria-label="Filtered image preview"
                />
              </div>

              <div className="min-w-0">
                {!output ? (
                  <ProcessingCard compact kind="photo" label="Applying filter…" progress={70} />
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
                      outputDims={{ width: imageEl.naturalWidth, height: imageEl.naturalHeight }}
                      originalBytes={file.size}
                      outputBytes={output.bytes}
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
            title="Compare original & filtered image"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && output?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={output.url}
                beforeLabel="Original"
                afterLabel="Edited"
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>

          <div className="raybeans-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap gap-2">
              {PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setFilters(preset.values)}
                  className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {([
                { key: 'brightness', label: 'Brightness', min: 30, max: 180 },
                { key: 'contrast', label: 'Contrast', min: 40, max: 200 },
                { key: 'saturation', label: 'Saturation', min: 0, max: 220 },
              ] as const).map((item) => (
                <label key={item.key} className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">{item.label}</span>
                    <span className="font-mono-spec">{filters[item.key]}%</span>
                  </div>
                  <input
                    type="range"
                    min={item.min}
                    max={item.max}
                    value={filters[item.key]}
                    onChange={(e) =>
                      setFilters((prev) => ({ ...prev, [item.key]: Number(e.target.value) }))
                    }
                    className="w-full"
                  />
                </label>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-3">
              <span className="text-xs font-medium text-[var(--color-text-secondary)] mr-1">Format:</span>
              {(['jpeg', 'png', 'webp'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  aria-pressed={format === fmt}
                  className={`h-8 rounded-lg border px-3 text-xs font-semibold uppercase ${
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
      )}
    </ToolLayout>
  );
}
