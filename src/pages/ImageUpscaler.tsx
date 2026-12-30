import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { sanitizeFilename, triggerBlobDownload } from '../utils/fileValidation';
import {
  canvasToFormatBlob,
  loadImageElement,
  upscaleAndEnhanceCanvas,
} from '../services/imageProcessor';

export function ImageUpscaler() {
  const location = useLocation();
  const initialStateFile = (location.state as { initialFile?: File } | null)?.initialFile;

  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [scale, setScale] = useState<1 | 2 | 3 | 4>(2);
  const [sharpness, setSharpness] = useState(40);
  const [denoise, setDenoise] = useState(15);
  const [contrast, setContrast] = useState(8);
  const [saturation, setSaturation] = useState(6);
  const [brightness, setBrightness] = useState(0);

  const [processing, setProcessing] = useState(false);
  const [capped, setCapped] = useState(false);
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
      setProcessing(true);
      try {
        const canvas = canvasRef.current!;
        const meta = upscaleAndEnhanceCanvas(canvas, imageEl, {
          scale,
          sharpness,
          denoise,
          contrast,
          saturation,
          brightness,
        });
        setCapped(meta.capped);
        const blob = await canvasToFormatBlob(canvas, 'png', 0.96);
        const url = URL.createObjectURL(blob);
        setResult((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return {
            blob,
            url,
            bytes: blob.size,
            width: meta.width,
            height: meta.height,
            filename: `${sanitizeFilename(file.name, 'enhanced')}-${scale}x.png`,
          };
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upscaling failed.');
      } finally {
        setProcessing(false);
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [imageEl, file, scale, sharpness, denoise, contrast, saturation, brightness]);

  return (
    <ToolLayout
      breadcrumbLabel="Image Upscaler"
      title="Image Upscaler & Enhancer"
      description="Enlarge photos 2× to 4× using multi-step high-quality scaling, unsharp-mask sharpening, and color clarity enhancement."
      isAi
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/*,.jpg,.jpeg,.png,.webp"
          label="Drop a photo to upscale & enhance"
          helperText="Sharpens details and enlarges up to 4096 px directly in your browser."
          onFilesSelected={handleFilesSelected}
          heroVariant
        />
      ) : (
        <div className="space-y-4">
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_290px] items-start">
              <div className="min-w-0 flex min-h-[240px] max-h-[420px] items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2 overflow-hidden">
                <canvas
                  ref={canvasRef}
                  style={{ maxHeight: '390px', maxWidth: '100%' }}
                  className="rounded shadow-xs"
                  aria-label="Upscaled image preview"
                />
              </div>

              <div className="min-w-0 space-y-3">
                <div>
                  <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                    Upscale Factor
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {([1, 2, 3, 4] as const).map((factor) => (
                      <button
                        key={factor}
                        type="button"
                        onClick={() => setScale(factor)}
                        className={`h-9 rounded-lg border text-xs font-bold font-mono-spec transition-colors ${
                          scale === factor
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]'
                        }`}
                      >
                        {factor}×
                      </button>
                    ))}
                  </div>
                </div>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Sharpness</span>
                    <span className="font-mono-spec">{sharpness}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={sharpness}
                    onChange={(e) => setSharpness(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Noise Smoothing</span>
                    <span className="font-mono-spec">{denoise}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={denoise}
                    onChange={(e) => setDenoise(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Contrast</span>
                    <span className="font-mono-spec">{contrast > 0 ? `+${contrast}` : contrast}</span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={50}
                    step={2}
                    value={contrast}
                    onChange={(e) => setContrast(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Saturation</span>
                    <span className="font-mono-spec">{saturation > 0 ? `+${saturation}` : saturation}</span>
                  </div>
                  <input
                    type="range"
                    min={-40}
                    max={50}
                    step={2}
                    value={saturation}
                    onChange={(e) => setSaturation(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Brightness</span>
                    <span className="font-mono-spec">{brightness > 0 ? `+${brightness}` : brightness}</span>
                  </div>
                  <input
                    type="range"
                    min={-30}
                    max={30}
                    step={2}
                    value={brightness}
                    onChange={(e) => setBrightness(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
              </div>
            </div>
          </div>

          {processing && !result ? (
            <ProcessingCard kind="photo" label={`Upscaling ${scale}× & enhancing…`} progress={68} />
          ) : (
            result &&
            file && (
              <OutputResultCard
                isUpdating={processing}
                tone="success"
                heading="Enhanced & Ready"
                filename={result.filename}
                kind="image"
                thumbnailUrl={result.url}
                originalDims={{ width: imageEl.naturalWidth, height: imageEl.naturalHeight }}
                outputDims={{ width: result.width, height: result.height }}
                originalBytes={file.size}
                outputBytes={result.bytes}
                extraMeta={capped ? 'Capped safely at 4096 px max' : `${scale}× enhanced PNG`}
                compareLabel="Compare"
                onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
                downloadLabel="Download Enhanced PNG"
                onDownload={() => triggerBlobDownload(result.blob, result.filename)}
                resetLabel="Process Another File"
                onReset={() => {
                  setFile(null);
                  setImageEl(null);
                  setResult(null);
                  setCompareOpen(false);
                }}
              />
            )
          )}

          <PreviewModal
            open={compareOpen}
            title="Before & After Enhancement"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && result?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={result.url}
                beforeLabel="Original"
                afterLabel={`${scale}× Enhanced`}
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>
        </div>
      )}
    </ToolLayout>
  );
}
