import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { IconChevronDown } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { CompareSlider } from '../components/CompareSlider';
import { useToast } from '../components/Toast';
import { triggerBlobDownload } from '../utils/fileValidation';
import {
  FORMAT_META,
  buildTargetSizePdfFromImage,
  convertImageToFormat,
  loadImageElement,
  type UniversalImageFormat,
} from '../services/imageProcessor';
import { decodeHeicToBlob, isHeicFile } from '../services/heicDecoder';

const POPULAR_PAIRS: Array<{ pair: string; label: string; toFormat: UniversalImageFormat; to?: string }> = [
  { pair: 'jpg-to-png', label: 'JPG → PNG', toFormat: 'png' },
  { pair: 'png-to-jpg', label: 'PNG → JPG', toFormat: 'jpeg' },
  { pair: 'heic-to-jpg', label: 'HEIC → JPG', toFormat: 'jpeg' },
  { pair: 'webp-to-jpg', label: 'WebP → JPG', toFormat: 'jpeg' },
  { pair: 'jpg-to-webp', label: 'JPG → WebP', toFormat: 'webp' },
  { pair: 'image-to-pdf', label: 'Image → PDF', toFormat: 'pdf', to: '/tools/image-to-pdf' },
  { pair: 'svg-to-png', label: 'SVG → PNG', toFormat: 'png' },
];

const OUTPUT_FORMATS: UniversalImageFormat[] = ['jpeg', 'png', 'webp', 'svg', 'pdf'];

const ADVANCED_LEGACY_FORMATS = [
  { code: 'TIFF', note: 'Lossless print format — best converted via desktop editors if unsupported.' },
  { code: 'BMP', note: 'Uncompressed bitmap — supported as input in Chrome/Edge/Safari.' },
  { code: 'EPS', note: 'Legacy PostScript vector — export as SVG or PDF before editing in browser.' },
  { code: 'GIF', note: 'First frame can be loaded and exported as PNG, WebP, or JPG.' },
];

function parseTargetFromPair(pair?: string): UniversalImageFormat {
  if (!pair) return 'png';
  const parts = pair.toLowerCase().split('-to-');
  const dest = parts[1] ?? '';
  if (dest === 'jpg' || dest === 'jpeg') return 'jpeg';
  if (dest === 'webp') return 'webp';
  if (dest === 'svg') return 'svg';
  if (dest === 'pdf') return 'pdf';
  return 'png';
}

function formatTitleFromPair(pair?: string): { title: string; breadcrumb: string } {
  if (!pair) return { title: 'Smart Image Converter', breadcrumb: 'Image Converter' };
  const parts = pair.toLowerCase().split('-to-');
  if (parts.length !== 2) {
    return { title: 'Smart Image Converter', breadcrumb: 'Image Converter' };
  }
  const from = parts[0].toUpperCase();
  const to = parts[1].toUpperCase();
  return { title: `${from} to ${to} Converter`, breadcrumb: `${from} to ${to}` };
}

export interface SmartConverterProps {
  defaultPair?: string;
  defaultTargetFormat?: UniversalImageFormat;
  defaultTargetPdfKb?: number;
  title?: string;
  breadcrumbLabel?: string;
  description?: string;
  shortAnswer?: string;
  seoSlug?: string;
  heicOnlyHint?: boolean;
}

export function SmartConverter({
  defaultPair,
  defaultTargetFormat,
  defaultTargetPdfKb = 0,
  title: propTitle,
  breadcrumbLabel: propBreadcrumb,
  description: propDescription,
  shortAnswer,
  seoSlug,
  heicOnlyHint = false,
}: SmartConverterProps = {}) {
  const { pair: routePair } = useParams<{ pair?: string }>();
  const pair = defaultPair ?? routePair;
  const location = useLocation();
  const { showToast } = useToast();
  const initialStateFile = (location.state as { initialFile?: File } | null)?.initialFile;

  const [file, setFile] = useState<File | null>(null);
  const [imageEl, setImageEl] = useState<HTMLImageElement | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDecodingHeic, setIsDecodingHeic] = useState(false);

  const [targetFormat, setTargetFormat] = useState<UniversalImageFormat>(
    () => defaultTargetFormat ?? parseTargetFromPair(pair)
  );
  const [quality, setQuality] = useState(0.9);
  const [targetPdfKb, setTargetPdfKb] = useState<number>(defaultTargetPdfKb);
  const [bgColor, setBgColor] = useState('#ffffff');
  const [maxWidth, setMaxWidth] = useState(0);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    bytes: number;
    width: number;
    height: number;
    filename: string;
    mime: string;
    quality?: number;
    withinTarget?: boolean;
  } | null>(null);
  const [isEncoding, setIsEncoding] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const encodeIdRef = useRef(0);
  const hydratedRef = useRef(false);

  useEffect(() => {
    setTargetFormat(defaultTargetFormat ?? parseTargetFromPair(pair));
  }, [defaultTargetFormat, pair]);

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
    setError(null);
    const chosen = files[0];
    if (!chosen) return;
    if (chosen.size > 25 * 1024 * 1024) {
      setError('File is larger than 25 MB. Please choose a smaller image.');
      return;
    }

    let sourceBlob: Blob = chosen;
    const isHeic = await isHeicFile(chosen);
    if (isHeic) {
      setIsDecodingHeic(true);
      try {
        sourceBlob = await decodeHeicToBlob(chosen, 'image/jpeg', 0.94);
      } catch (err) {
        setIsDecodingHeic(false);
        setError(
          err instanceof Error
            ? err.message
            : 'Could not decode this HEIC/HEIF file in your browser.'
        );
        return;
      } finally {
        setIsDecodingHeic(false);
      }
    }

    const nextUrl = URL.createObjectURL(sourceBlob);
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
      setError('Your browser could not decode this file format. Try JPG, PNG, WebP, SVG, AVIF, or HEIC.');
    }
  }, []);

  useEffect(() => {
    if (initialStateFile && !hydratedRef.current) {
      hydratedRef.current = true;
      handleFilesSelected([initialStateFile]);
    }
  }, [initialStateFile, handleFilesSelected]);

  useEffect(() => {
    if (!imageEl || !file) return;
    const runId = ++encodeIdRef.current;

    const timer = window.setTimeout(async () => {
      setIsEncoding(true);
      setError(null);
      try {
        if (targetFormat === 'pdf' && targetPdfKb > 0) {
          const pdfOut = await buildTargetSizePdfFromImage(imageEl, file.name, targetPdfKb, {
            bgColor,
            maxWidth,
            canvas: canvasRef.current ?? undefined,
          });
          const url = URL.createObjectURL(pdfOut.blob);
          if (runId !== encodeIdRef.current) {
            URL.revokeObjectURL(url);
            return;
          }
          setResult((prev) => {
            if (prev?.url) URL.revokeObjectURL(prev.url);
            return {
              blob: pdfOut.blob,
              url,
              bytes: pdfOut.blob.size,
              width: pdfOut.width,
              height: pdfOut.height,
              filename: pdfOut.filename,
              mime: pdfOut.mime,
              quality: pdfOut.quality,
              withinTarget: pdfOut.withinTarget,
            };
          });
        } else {
          const converted = await convertImageToFormat(imageEl, file.name, targetFormat, {
            quality,
            bgColor,
            maxWidth,
            canvas: canvasRef.current ?? undefined,
          });
          const url = URL.createObjectURL(converted.blob);
          if (runId !== encodeIdRef.current) {
            URL.revokeObjectURL(url);
            return;
          }
          setResult((prev) => {
            if (prev?.url) URL.revokeObjectURL(prev.url);
            return {
              blob: converted.blob,
              url,
              bytes: converted.blob.size,
              width: converted.width,
              height: converted.height,
              filename: converted.filename,
              mime: converted.mime,
            };
          });
        }
      } catch (err) {
        if (runId === encodeIdRef.current) {
          setError(err instanceof Error ? err.message : 'Conversion failed.');
        }
      } finally {
        if (runId === encodeIdRef.current) {
          setIsEncoding(false);
        }
      }
    }, 140);

    return () => window.clearTimeout(timer);
  }, [imageEl, file, targetFormat, quality, bgColor, maxWidth, targetPdfKb]);

  const parsedHeader = formatTitleFromPair(pair);
  const title = propTitle ?? parsedHeader.title;
  const breadcrumb = propBreadcrumb ?? parsedHeader.breadcrumb;
  const description =
    propDescription ??
    'Convert JPG, PNG, WebP, HEIC, SVG, and PDF files instantaneously inside your browser.';
  const canCompare = Boolean(sourceUrl && result?.url && targetFormat !== 'pdf');

  return (
    <ToolLayout
      breadcrumbLabel={breadcrumb}
      title={title}
      description={description}
      shortAnswer={shortAnswer}
      seoSlug={seoSlug}
    >
      {/* Smart route quick-pair switcher */}
      <div className="flex flex-wrap items-center gap-1.5">
        {POPULAR_PAIRS.map((item) => {
          const active = pair === item.pair;
          return (
            <Link
              key={item.pair}
              to={item.to ?? `/convert/${item.pair}`}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                active
                  ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]'
              }`}
            >
              {item.label}
            </Link>
          );
        })}
      </div>

      {error && <ErrorMessage message={error} />}

      {isDecodingHeic ? (
        <div className="raybeans-card p-6">
          <ProcessingCard
            kind="photo"
            label="Decoding HEIC photo in your browser…"
            progress={50}
            detail="First run loads the local HEIC decoder — files stay on your device."
          />
        </div>
      ) : !imageEl ? (
        <div className="space-y-3">
          <UploadBox
            accept={
              heicOnlyHint
                ? '.heic,.heif,image/heic,image/heif,image/*'
                : 'image/*,.jpg,.jpeg,.png,.webp,.svg,.avif,.heic,.heif,.gif,.bmp'
            }
            label={
              heicOnlyHint
                ? 'Drop a HEIC or HEIF photo to convert to JPG'
                : targetFormat === 'pdf' && targetPdfKb > 0
                ? `Drop a JPG or PNG image to make a PDF under ${targetPdfKb} KB`
                : `Drop an image to convert to ${FORMAT_META[targetFormat].label}`
            }
            helperText={
              heicOnlyHint
                ? 'Supports iPhone HEIC and HEIF photos up to 25 MB, decoded privately in your browser.'
                : 'Supports JPG, PNG, WebP, HEIC, SVG, AVIF, and more up to 25 MB.'
            }
            onFilesSelected={handleFilesSelected}
            heroVariant
          />

          {/* Legacy formats tucked cleanly inside Advanced Formats dropdown */}
          <div className="raybeans-card px-4 py-3">
            <button
              type="button"
              onClick={() => setAdvancedOpen((o) => !o)}
              aria-expanded={advancedOpen}
              className="flex w-full items-center justify-between text-left text-xs font-semibold text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
            >
              <span>Advanced Formats (TIFF, BMP, EPS, GIF)</span>
              <IconChevronDown
                size={15}
                stroke={1.75}
                className={`transition-transform duration-150 ${advancedOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <div className="accordion-grid" data-open={advancedOpen ? 'true' : 'false'}>
              <div className="accordion-inner">
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 text-xs text-[var(--color-text-secondary)]">
                  {ADVANCED_LEGACY_FORMATS.map((fmt) => (
                    <li
                      key={fmt.code}
                      className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2"
                    >
                      <span className="font-mono-spec font-semibold text-[var(--color-text)]">{fmt.code}</span>
                      <span className="ml-1.5">— {fmt.note}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Step 2: Essential Settings Panel */}
          <div className="raybeans-card p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
              <div>
                <label
                  htmlFor="converter-format"
                  className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
                >
                  Output Format
                </label>
                <select
                  id="converter-format"
                  value={targetFormat}
                  onChange={(e) => setTargetFormat(e.target.value as UniversalImageFormat)}
                  className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-sm font-medium text-[var(--color-text)]"
                >
                  {OUTPUT_FORMATS.map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {FORMAT_META[fmt].label} (.{FORMAT_META[fmt].ext})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="converter-max-width"
                  className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
                >
                  Max Width (px, 0 = keep)
                </label>
                <input
                  id="converter-max-width"
                  type="number"
                  min={0}
                  max={4096}
                  step={10}
                  value={maxWidth}
                  onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value) || 0))}
                  className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </div>

              {targetFormat === 'pdf' && defaultTargetPdfKb > 0 && (
                <div>
                  <label
                    htmlFor="converter-target-pdf-kb"
                    className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
                  >
                    Target PDF Max KB
                  </label>
                  <input
                    id="converter-target-pdf-kb"
                    type="number"
                    min={10}
                    max={5000}
                    step={5}
                    value={targetPdfKb}
                    onChange={(e) => setTargetPdfKb(Math.max(10, Number(e.target.value) || 100))}
                    className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono-spec text-sm text-[var(--color-text)]"
                  />
                </div>
              )}

              {FORMAT_META[targetFormat].supportsQuality && (
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[var(--color-text-secondary)]">Quality</span>
                    <span className="font-mono-spec text-[var(--color-text)]">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.02}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="h-10 w-full"
                  />
                </div>
              )}

              {targetFormat === 'jpeg' && (
                <div>
                  <span className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5">
                    Background Fill
                  </span>
                  <div className="flex h-10 items-center gap-2">
                    {['#ffffff', '#0f172a', '#eef2ff'].map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => setBgColor(swatch)}
                        aria-label={`Fill color ${swatch}`}
                        style={{ backgroundColor: swatch }}
                        className={`h-7 w-7 rounded-full border border-[var(--color-border-strong)] ${
                          bgColor.toLowerCase() === swatch ? 'ring-2 ring-[var(--color-primary)] ring-offset-2' : ''
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      aria-label="Custom background fill"
                      className="h-7 w-9 cursor-pointer rounded border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-0.5"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Step 3 & 4: Side-by-side Preview + High-Visibility Result */}
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-[200px_minmax(0,1fr)] items-stretch">
              <div className="transparency-grid flex min-w-0 min-h-[160px] max-h-[240px] items-center justify-center rounded-xl border border-[var(--color-border)] p-2 overflow-hidden">
                <canvas
                  ref={canvasRef}
                  style={{ maxHeight: '100%', maxWidth: '100%' }}
                  className="rounded shadow-xs"
                  aria-label="Converted image preview"
                />
              </div>

              <div className="min-w-0">
                {!result ? (
                  <ProcessingCard
                    compact
                    kind={targetFormat === 'pdf' ? 'pdf' : 'photo'}
                    label={`Converting to ${FORMAT_META[targetFormat].label}…`}
                    progress={72}
                  />
                ) : (
                  file && (
                    <OutputResultCard
                      compact
                      isUpdating={isEncoding}
                      tone={result.withinTarget === false ? 'warning' : 'success'}
                      heading={
                        result.withinTarget === false
                          ? 'Above target KB'
                          : 'Converted & Ready'
                      }
                      filename={result.filename}
                      kind={targetFormat === 'pdf' ? 'pdf' : 'image'}
                      thumbnailUrl={targetFormat === 'pdf' ? undefined : result.url}
                      originalDims={{ width: imageEl.naturalWidth, height: imageEl.naturalHeight }}
                      outputDims={{ width: result.width, height: result.height }}
                      originalBytes={file.size}
                      outputBytes={result.bytes}
                      extraMeta={
                        targetFormat === 'png'
                          ? 'Lossless PNG'
                          : targetFormat === 'svg'
                          ? 'Embedded SVG wrapper'
                          : targetFormat === 'pdf' && targetPdfKb > 0
                          ? `Target ≤ ${targetPdfKb} KB · JPG ${Math.round((result.quality ?? quality) * 100)}%`
                          : targetFormat === 'pdf'
                          ? 'Single-page PDF'
                          : `${FORMAT_META[targetFormat].label} ${Math.round(quality * 100)}%`
                      }
                      warningText={
                        result.withinTarget === false
                          ? `Smallest PDF produced is ${Math.ceil(result.bytes / 1024)} KB, above your ${targetPdfKb} KB target. Try a simpler crop or lower Max Width.`
                          : undefined
                      }
                      compareLabel="Compare"
                      onCompare={canCompare ? () => setCompareOpen(true) : undefined}
                      downloadLabel={`Download ${FORMAT_META[targetFormat].label}`}
                      onDownload={() => {
                        triggerBlobDownload(result.blob, result.filename);
                        showToast({ message: `Downloaded ${result.filename}`, tone: 'success' });
                      }}
                      resetLabel="Process Another File"
                      onReset={() => {
                        setFile(null);
                        setImageEl(null);
                        setResult(null);
                        setCompareOpen(false);
                        setError(null);
                      }}
                      onQuickConvert={(fmt) => setTargetFormat(fmt)}
                    />
                  )
                )}
              </div>
            </div>
          </div>

          <PreviewModal
            open={compareOpen}
            title="Before & After Comparison"
            onClose={() => setCompareOpen(false)}
          >
            {canCompare && sourceUrl && result?.url && (
              <CompareSlider
                beforeSrc={sourceUrl}
                afterSrc={result.url}
                beforeLabel="Original"
                afterLabel={FORMAT_META[targetFormat].label}
                aspectClass="aspect-[4/3]"
              />
            )}
          </PreviewModal>
        </div>
      )}
    </ToolLayout>
  );
}
