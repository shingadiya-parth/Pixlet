import React, { useEffect, useRef, useState } from 'react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { AdvancedSection } from '../components/AdvancedSection';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { triggerBlobDownload, validateImageFile } from '../utils/fileValidation';
import {
  exportVerifiedJpeg,
  loadImageElement,
  renderNameDateCanvas,
  type NameDateOptions,
} from '../utils/imageProcessor';
import type { VerifiedImageOutput } from '../types';

export function NameDatePhoto() {
  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [dateText, setDateText] = useState('');
  const [fontFamily, setFontFamily] =
    useState<NameDateOptions['fontFamily']>('Arial, sans-serif');
  const [fontSize, setFontSize] = useState(28);
  const [textColor, setTextColor] = useState('#172033');
  const [bandColor, setBandColor] = useState('#ffffff');
  const [alignment, setAlignment] = useState<NameDateOptions['alignment']>('center');
  const [position, setPosition] = useState<NameDateOptions['position']>('bottom');
  const [paddingY, setPaddingY] = useState(14);
  const [quality, setQuality] = useState(0.92);

  const [output, setOutput] = useState<VerifiedImageOutput | null>(null);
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

  const handleFilesSelected = async (files: File[]) => {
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
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      setSourceUrl(nextUrl);
      setFile(chosen);
      setImageEl(loaded);
      setOutput(null);
      const suggested = Math.max(16, Math.min(54, Math.round(Math.min(loaded.naturalWidth, 1200) * 0.05)));
      setFontSize(suggested);
    } catch (err) {
      URL.revokeObjectURL(nextUrl);
      setError(err instanceof Error ? err.message : 'Unable to decode image.');
    }
  };

  // Instant canvas preview update
  useEffect(() => {
    if (!imageEl || !canvasRef.current) return;
    renderNameDateCanvas(canvasRef.current, imageEl, {
      fullName,
      dateText,
      fontFamily,
      fontSize,
      textColor,
      bandColor,
      alignment,
      position,
      paddingY,
      quality,
    });
  }, [imageEl, fullName, dateText, fontFamily, fontSize, textColor, bandColor, alignment, position, paddingY, quality]);

  // Debounced JPEG export without collapsing the right-side card
  useEffect(() => {
    if (!imageEl || !file || !canvasRef.current) return;
    const runId = ++encodeIdRef.current;
    const timer = window.setTimeout(async () => {
      setIsEncoding(true);
      try {
        renderNameDateCanvas(canvasRef.current!, imageEl, {
          fullName,
          dateText,
          fontFamily,
          fontSize,
          textColor,
          bandColor,
          alignment,
          position,
          paddingY,
          quality,
        });
        const out = await exportVerifiedJpeg(canvasRef.current!, `${file.name}-labeled`, {
          quality,
          autoFit: false,
        });
        if (runId !== encodeIdRef.current) {
          URL.revokeObjectURL(out.url);
          return;
        }
        setOutput((prev) => {
          if (prev?.url) URL.revokeObjectURL(prev.url);
          return out;
        });
      } catch (err) {
        if (runId === encodeIdRef.current) {
          setError(err instanceof Error ? err.message : 'Could not render caption.');
        }
      } finally {
        if (runId === encodeIdRef.current) {
          setIsEncoding(false);
        }
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [imageEl, file, fullName, dateText, fontFamily, fontSize, textColor, bandColor, alignment, position, paddingY, quality]);

  return (
    <ToolLayout
      breadcrumbLabel="Name & Date on Photo"
      title="Name and Date on Photo"
      description="Add your name and date on a clean strip above or below any photo."
    >
      {error && <ErrorMessage message={error} />}

      {!imageEl ? (
        <UploadBox
          accept="image/jpeg,image/jpg,image/png,.jpg,.jpeg,.png"
          label="Upload a photo to add name and date"
          helperText="Supports JPG, JPEG, and PNG up to 25 MB. Enter your own details on the next screen."
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Left Preview + Right Download Card */}
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 sm:grid-cols-[176px_minmax(0,1fr)] sm:gap-4 lg:grid-cols-[210px_minmax(0,1fr)] items-stretch">
              <div className="flex min-w-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1.5 sm:p-2 min-h-[132px] max-h-[190px] sm:max-h-[220px] overflow-hidden">
                <canvas
                  ref={canvasRef}
                  style={{ maxHeight: '100%', maxWidth: '100%' }}
                  className="rounded border border-[var(--color-border-strong)] bg-white shadow-xs"
                  aria-label="Preview of photograph with name and date caption"
                />
              </div>

              <div className="min-w-0">
                {!output ? (
                  <div className="flex h-full items-center">
                    <div className="w-full">
                      <ProcessingCard kind="photo" label="Preparing photo…" progress={70} />
                    </div>
                  </div>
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
                      originalDims={{
                        width: imageEl.naturalWidth,
                        height: imageEl.naturalHeight,
                      }}
                      outputDims={{
                        width: output.width,
                        height: output.height,
                      }}
                      originalBytes={file.size}
                      outputBytes={output.bytes}
                      extraMeta={
                        fullName.trim() || dateText.trim()
                          ? 'Text strip applied'
                          : 'Enter name or date below'
                      }
                      compareLabel="Compare"
                      onCompare={sourceUrl ? () => setCompareOpen(true) : undefined}
                      downloadLabel="Download JPG"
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
            title="Compare original & captioned photo"
            onClose={() => setCompareOpen(false)}
          >
            {sourceUrl && output?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={output.url}
                beforeLabel="Original"
                afterLabel="Captioned JPG"
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>

          {/* Compact Caption Details Card */}
          <div className="raybeans-card p-4 sm:p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">Caption Details</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Full Name</span>
                <input
                  type="text"
                  placeholder="Enter your name"
                  value={fullName}
                  maxLength={80}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Date Text</span>
                <input
                  type="text"
                  placeholder="e.g. 12/05/2026"
                  value={dateText}
                  maxLength={40}
                  onChange={(e) => setDateText(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Position</span>
                <select
                  value={position}
                  onChange={(e) => setPosition(e.target.value as NameDateOptions['position'])}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)]"
                >
                  <option value="bottom">Bottom strip</option>
                  <option value="top">Top strip</option>
                </select>
              </label>
            </div>

            <AdvancedSection>
              <label className="block">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Font</span>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value as NameDateOptions['fontFamily'])}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2.5 text-sm text-[var(--color-text)]"
                >
                  <option value="Arial, sans-serif">Clean Sans</option>
                  <option value="Georgia, serif">Classic Serif</option>
                  <option value='"IBM Plex Mono", monospace'>Monospace</option>
                </select>
              </label>

              <div className="space-y-1">
                <span className="text-xs font-medium text-[var(--color-text-secondary)]">Alignment</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['left', 'center', 'right'] as const).map((align) => (
                    <button
                      key={align}
                      type="button"
                      onClick={() => setAlignment(align)}
                      aria-pressed={alignment === align}
                      className={`rounded-lg border py-2 text-xs font-medium capitalize transition-colors ${
                        alignment === align
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                      }`}
                    >
                      {align}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">Text color</span>
                  <div className="mt-1.5 flex items-center gap-2">
                    {['#0f172a', '#000000', '#2447c6', '#b91c1c', '#ffffff'].map((swatch) => {
                      const active = textColor.toLowerCase() === swatch;
                      return (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setTextColor(swatch)}
                          aria-label={`Set text color ${swatch}`}
                          aria-pressed={active}
                          style={{ backgroundColor: swatch }}
                          className={`h-7 w-7 rounded-full border border-[var(--color-border-strong)] transition-transform duration-150 ${
                            active
                              ? 'scale-110 ring-2 ring-[var(--color-primary)] ring-offset-2'
                              : 'hover:scale-105'
                          }`}
                        />
                      );
                    })}
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      aria-label="Custom text color"
                      className="h-7 w-8 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5 cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">Strip background</span>
                  <div className="mt-1.5 flex items-center gap-2">
                    {['#ffffff', '#f8fafc', '#fefce8', '#0f172a', '#2447c6'].map((swatch) => {
                      const active = bandColor.toLowerCase() === swatch;
                      return (
                        <button
                          key={swatch}
                          type="button"
                          onClick={() => setBandColor(swatch)}
                          aria-label={`Set strip background ${swatch}`}
                          aria-pressed={active}
                          style={{ backgroundColor: swatch }}
                          className={`h-7 w-7 rounded-full border border-[var(--color-border-strong)] transition-transform duration-150 ${
                            active
                              ? 'scale-110 ring-2 ring-[var(--color-primary)] ring-offset-2'
                              : 'hover:scale-105'
                          }`}
                        />
                      );
                    })}
                    <input
                      type="color"
                      value={bandColor}
                      onChange={(e) => setBandColor(e.target.value)}
                      aria-label="Custom strip background color"
                      className="h-7 w-8 rounded-md border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Font size</span>
                  <span className="font-mono-spec">{fontSize} px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={72}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">Strip padding</span>
                  <span className="font-mono-spec">{paddingY} px</span>
                </div>
                <input
                  type="range"
                  min={6}
                  max={48}
                  value={paddingY}
                  onChange={(e) => setPaddingY(Number(e.target.value))}
                  className="w-full"
                />
              </label>

              <label className="block">
                <div className="flex justify-between text-xs font-medium mb-1">
                  <span className="text-[var(--color-text-secondary)]">JPG quality</span>
                  <span className="font-mono-spec">{Math.round(quality * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.3}
                  max={1}
                  step={0.01}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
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
