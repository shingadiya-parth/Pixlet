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
  renderWatermarkedImage,
  type WatermarkOptions,
} from '../services/imageProcessor';

const POSITIONS: Array<{ id: WatermarkOptions['position']; label: string }> = [
  { id: 'top-left', label: 'TL' },
  { id: 'top-center', label: 'TC' },
  { id: 'top-right', label: 'TR' },
  { id: 'center-left', label: 'CL' },
  { id: 'center', label: 'Center' },
  { id: 'center-right', label: 'CR' },
  { id: 'bottom-left', label: 'BL' },
  { id: 'bottom-center', label: 'BC' },
  { id: 'bottom-right', label: 'BR' },
];

export function WatermarkTool() {
  const location = useLocation();
  const initialStateFile = (location.state as { initialFile?: File } | null)?.initialFile;

  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<'text' | 'logo'>('text');
  const [text, setText] = useState('© Raybeans');
  const [logoEl, setLogoEl] = useState<HTMLImageElement | null>(null);
  const [color, setColor] = useState('#ffffff');
  const [opacity, setOpacity] = useState(0.75);
  const [fontSize, setFontSize] = useState(48);
  const [logoScale, setLogoScale] = useState(0.22);
  const [rotation, setRotation] = useState(0);
  const [position, setPosition] = useState<WatermarkOptions['position']>('bottom-right');
  const [margin, setMargin] = useState(32);

  const [result, setResult] = useState<{ blob: Blob; url: string; bytes: number; filename: string } | null>(null);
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
      setFontSize(Math.max(20, Math.round(Math.min(loaded.naturalWidth, loaded.naturalHeight) * 0.055)));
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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    if (!chosen) return;
    const url = URL.createObjectURL(chosen);
    try {
      const loaded = await loadImageElement(url);
      setLogoEl(loaded);
      setMode('logo');
    } catch {
      setError('Could not load watermark logo image.');
    } finally {
      URL.revokeObjectURL(url);
    }
  };

  useEffect(() => {
    if (!imageEl || !file || !canvasRef.current) return;
    const timer = window.setTimeout(async () => {
      try {
        const canvas = canvasRef.current!;
        renderWatermarkedImage(canvas, imageEl, {
          mode,
          text,
          logoImage: logoEl,
          color,
          opacity,
          fontSize,
          logoScale,
          rotation,
          position,
          margin,
        });
        const blob = await canvasToFormatBlob(canvas, 'png', 0.95);
        const url = URL.createObjectURL(blob);
        setResult((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return {
            blob,
            url,
            bytes: blob.size,
            filename: `${sanitizeFilename(file.name, 'image')}-watermarked.png`,
          };
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to apply watermark.');
      }
    }, 100);
    return () => window.clearTimeout(timer);
  }, [imageEl, file, mode, text, logoEl, color, opacity, fontSize, logoScale, rotation, position, margin]);

  return (
    <ToolLayout
      breadcrumbLabel="Watermark Tool"
      title="Watermark Tool"
      description="Protect your photos with a customizable text or logo watermark, opacity, and 9-grid or tiled placement."
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/*,.jpg,.jpeg,.png,.webp"
          label="Drop a photo to add a watermark"
          helperText="Supports JPG, PNG, and WebP up to 25 MB."
          onFilesSelected={handleFilesSelected}
          heroVariant
        />
      ) : (
        <div className="space-y-4">
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px] items-start">
              <div className="transparency-grid min-w-0 flex min-h-[260px] max-h-[420px] items-center justify-center rounded-xl border border-[var(--color-border)] p-2 overflow-hidden">
                <canvas
                  ref={canvasRef}
                  style={{ maxHeight: '390px', maxWidth: '100%' }}
                  className="rounded shadow-xs"
                  aria-label="Watermarked image preview"
                />
              </div>

              <div className="min-w-0 space-y-3">
                <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-[var(--color-surface-muted)] p-1">
                  <button
                    type="button"
                    onClick={() => setMode('text')}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      mode === 'text'
                        ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                        : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    Text Watermark
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('logo')}
                    className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                      mode === 'logo'
                        ? 'bg-[var(--color-surface)] text-[var(--color-primary)] shadow-xs'
                        : 'text-[var(--color-text-secondary)]'
                    }`}
                  >
                    Logo Image
                  </button>
                </div>

                {mode === 'text' ? (
                  <div className="space-y-2.5">
                    <label className="block">
                      <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1">
                        Watermark Text
                      </span>
                      <input
                        type="text"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        className="h-9 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text)]"
                      />
                    </label>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-[var(--color-text-secondary)]">Color</span>
                      {['#ffffff', '#0f172a', '#4f46e5', '#06b6d4'].map((swatch) => (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setColor(swatch)}
                          style={{ backgroundColor: swatch }}
                          aria-label={`Text color ${swatch}`}
                          className={`h-6 w-6 rounded-full border border-[var(--color-border-strong)] ${
                            color.toLowerCase() === swatch ? 'ring-2 ring-[var(--color-primary)] ring-offset-1' : ''
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        aria-label="Custom watermark color"
                        className="h-6 w-8 cursor-pointer rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5"
                      />
                    </div>
                  </div>
                ) : (
                  <label className="block rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-3 text-center text-xs cursor-pointer hover:border-[var(--color-primary)]">
                    <span className="font-semibold text-[var(--color-primary)]">
                      {logoEl ? 'Change logo PNG/SVG' : 'Upload logo PNG/SVG'}
                    </span>
                    <input type="file" accept="image/*" onChange={handleLogoUpload} className="sr-only" />
                  </label>
                )}

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Opacity</span>
                    <span className="font-mono-spec">{Math.round(opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={opacity}
                    onChange={(e) => setOpacity(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                {mode === 'text' ? (
                  <label className="block">
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-[var(--color-text-secondary)]">Size</span>
                      <span className="font-mono-spec">{fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={14}
                      max={160}
                      step={2}
                      value={fontSize}
                      onChange={(e) => setFontSize(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                ) : (
                  <label className="block">
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-[var(--color-text-secondary)]">Logo Scale</span>
                      <span className="font-mono-spec">{Math.round(logoScale * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0.06}
                      max={0.5}
                      step={0.02}
                      value={logoScale}
                      onChange={(e) => setLogoScale(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                )}

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Rotation</span>
                    <span className="font-mono-spec">{rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={45}
                    step={1}
                    value={rotation}
                    onChange={(e) => setRotation(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <div>
                  <span className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                    Position
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {POSITIONS.map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        onClick={() => setPosition(pos.id)}
                        className={`h-8 rounded-md border text-[11px] font-semibold transition-colors ${
                          position === pos.id
                            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)]'
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPosition('tile')}
                    className={`mt-1.5 h-8 w-full rounded-md border text-xs font-semibold transition-colors ${
                      position === 'tile'
                        ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)]'
                    }`}
                  >
                    Tile Across Full Image
                  </button>
                </div>

                {position !== 'tile' && (
                  <label className="block">
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-[var(--color-text-secondary)]">Margin</span>
                      <span className="font-mono-spec">{margin}px</span>
                    </div>
                    <input
                      type="range"
                      min={12}
                      max={120}
                      step={4}
                      value={margin}
                      onChange={(e) => setMargin(Number(e.target.value))}
                      className="w-full"
                    />
                  </label>
                )}
              </div>
            </div>
          </div>

          {result && file && (
            <OutputResultCard
              tone="success"
              heading="Watermarked Image Ready"
              filename={result.filename}
              kind="image"
              thumbnailUrl={result.url}
              outputDims={{ width: imageEl.naturalWidth, height: imageEl.naturalHeight }}
              originalBytes={file.size}
              outputBytes={result.bytes}
              compareLabel="Compare"
              onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
              downloadLabel="Download Watermarked PNG"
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
            title="Compare Original & Watermarked"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && result?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={result.url}
                beforeLabel="Original"
                afterLabel="Watermarked"
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>
        </div>
      )}
    </ToolLayout>
  );
}
