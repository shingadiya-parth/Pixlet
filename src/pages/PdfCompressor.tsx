import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { IconBolt, IconCheck, IconFileText, IconTrash } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { DownloadButton } from '../components/DownloadButton';
import { AdvancedSection } from '../components/AdvancedSection';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { useMagnetic } from '../hooks/useMagnetic';
import { formatBytes, triggerBlobDownload, validatePdfFile } from '../utils/fileValidation';
import {
  compressPdfFile,
  inspectPdfFile,
  type CompressedPdfResult,
  type CompressionMode,
  type PdfInspection,
} from '../utils/pdfTools';

export function PdfCompressor() {
  const location = useLocation();
  const navigate = useNavigate();
  const consumedInitialFileRef = useRef(false);
  const magnetic = useMagnetic(4, 1.7);
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<PdfInspection | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [mode, setMode] = useState<CompressionMode>('rasterize');
  const [scale, setScale] = useState(1.1);
  const [jpegQuality, setJpegQuality] = useState(0.62);
  const [outputName, setOutputName] = useState('compressed-document');

  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<CompressedPdfResult | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    if (!result) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(result.blob);
    setPreviewUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [result]);

  const handleFilesSelected = useCallback(async (files: File[]) => {
    setError(null);
    setResult(null);
    setInfo(null);
    const chosen = files[0];
    if (!chosen) return;

    const validation = await validatePdfFile(chosen);
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid PDF file.');
      return;
    }

    try {
      const inspected = await inspectPdfFile(chosen);
      setFile(chosen);
      setInfo(inspected);
      setOutputName(chosen.name.replace(/\.pdf$/i, '') + '-compressed');
    } catch {
      setError(
        'Could not read this PDF document. It may be password-protected, encrypted, or corrupted.'
      );
    }
  }, []);

  // Load PDF passed from the Homepage upload box
  useEffect(() => {
    if (consumedInitialFileRef.current) return;
    const state = location.state as { initialFile?: File } | null;
    if (state?.initialFile) {
      consumedInitialFileRef.current = true;
      void handleFilesSelected([state.initialFile]);
      navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    }
  }, [handleFilesSelected, location.pathname, location.search, location.state, navigate]);

  const handleCompress = async () => {
    if (!file) return;
    setError(null);
    setResult(null);
    setIsWorking(true);
    setProgress(null);

    try {
      const compressed = await compressPdfFile(file, {
        mode,
        scale,
        jpegQuality,
        outputName,
        onProgress: (current, total) => setProgress({ current, total }),
      });
      setResult(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF compression failed.');
    } finally {
      setIsWorking(false);
      setProgress(null);
    }
  };

  const resetAll = () => {
    setFile(null);
    setInfo(null);
    setResult(null);
    setError(null);
    setPreviewOpen(false);
  };

  const pct = progress ? Math.round((progress.current / progress.total) * 100) : 30;
  const isDone = !isWorking && result !== null;

  return (
    <ToolLayout
      breadcrumbLabel="PDF Compressor"
      title="PDF Compressor"
      description="Check a PDF's page count and make it smaller. Pick smaller scanned pages or keep text selectable."
    >
      {error && <ErrorMessage message={error} />}

      {!file || !info ? (
        <UploadBox
          accept="application/pdf,.pdf"
          label="Upload a PDF document"
          helperText="Supports unencrypted PDFs up to 50 MB. Page count and file size appear immediately."
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Left PDF Badge + Right Progress/Result/Download Card (Zero Scroll!) */}
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 sm:grid-cols-[152px_minmax(0,1fr)] sm:gap-4 items-stretch">
              {/* Left: PDF file card thumbnail */}
              <div className="flex min-w-0 flex-col items-center justify-between rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-2 gap-1.5 min-h-[128px]">
                <div className="flex flex-1 flex-col items-center justify-center gap-1.5 text-center">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
                    <IconFileText size={22} stroke={1.75} aria-hidden="true" />
                  </span>
                  <span className="font-mono-spec text-[11px] font-semibold text-[var(--color-text)]">
                    {formatBytes(info.bytes)}
                  </span>
                  <span className="text-[10px] text-[var(--color-text-secondary)]">
                    {info.pageCount} page{info.pageCount === 1 ? '' : 's'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={resetAll}
                  aria-label="Remove PDF"
                  className="inline-flex h-7 w-full items-center justify-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[11px] font-medium text-[var(--color-text-secondary)] hover:border-[#FECDD3] hover:bg-[#FFF1F2] hover:text-[#BE123C] transition-colors"
                >
                  <IconTrash size={13} stroke={1.75} aria-hidden="true" />
                  Remove
                </button>
              </div>

              {/* Right: Progress, Output Result Card, or Quick Compress Action */}
              <div className="min-w-0 flex flex-col justify-center">
                {isWorking ? (
                  <ProcessingCard
                    compact
                    kind="pdf"
                    label={
                      progress
                        ? `Page ${progress.current} of ${progress.total}…`
                        : 'Compressing PDF…'
                    }
                    progress={pct}
                  />
                ) : result ? (
                  <OutputResultCard
                    compact
                    tone={result.compressedBytes < result.originalBytes ? 'success' : 'warning'}
                    heading={
                      result.compressedBytes < result.originalBytes ? 'Ready' : 'Already compact'
                    }
                    filename={result.filename}
                    kind="pdf"
                    originalBytes={result.originalBytes}
                    outputBytes={result.compressedBytes}
                    extraMeta={`${result.pageCount} pg · Text: ${result.textSelectable ? 'Yes' : 'Image'}`}
                    warningText={
                      result.compressedBytes < result.originalBytes
                        ? undefined
                        : 'Try lower resolution or quality below.'
                    }
                    showEmailFit
                    previewLabel="Preview"
                    onPreview={previewUrl ? () => setPreviewOpen(true) : undefined}
                    downloadLabel="Download PDF"
                    savedLabel="Saved"
                    onDownload={() => triggerBlobDownload(result.blob, result.filename)}
                    resetLabel="New"
                    onReset={resetAll}
                  />
                ) : (
                  <div className="flex h-full flex-col justify-between gap-2.5">
                    <div className="space-y-1">
                      <p className="truncate text-[13px] font-bold text-[var(--color-text)]" title={file.name}>
                        {file.name}
                      </p>
                      <p className="text-[12px] text-[var(--color-text-secondary)]">
                        {mode === 'rasterize'
                          ? 'Smaller file (pages become images)'
                          : 'Keep text selectable'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleCompress}
                      onPointerMove={magnetic.onPointerMove}
                      onPointerLeave={magnetic.onPointerLeave}
                      disabled={isWorking}
                      aria-live="polite"
                      style={magnetic.buttonStyle}
                      className="raybeans-btn-primary w-full px-4 text-[13px] h-[38px]"
                    >
                      <span className="relative z-10 inline-flex items-center gap-1.5" style={magnetic.labelStyle}>
                        <span>Compress PDF</span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Compact Compression Settings Card below */}
          <div className="raybeans-card p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--color-text)]">Compression mode</p>
              {isDone && (
                <button
                  type="button"
                  onClick={handleCompress}
                  disabled={isWorking}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--color-primary)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] transition-colors"
                >
                  {isWorking ? (
                    <IconBolt size={14} stroke={2} className="animate-pulse" aria-hidden="true" />
                  ) : (
                    <IconCheck size={14} stroke={2} aria-hidden="true" />
                  )}
                  Compress Again
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  setMode('rasterize');
                  setResult(null);
                }}
                aria-pressed={mode === 'rasterize'}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  mode === 'rasterize'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  Smaller file (image pages)
                </p>
                <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                  Best for scanned PDFs. Text will not be selectable.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode('rewrite');
                  setResult(null);
                }}
                aria-pressed={mode === 'rewrite'}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  mode === 'rewrite'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]'
                }`}
              >
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  Keep text selectable
                </p>
                <p className="mt-0.5 text-xs text-[var(--color-text-secondary)]">
                  Repacks PDF without converting pages to images.
                </p>
              </button>
            </div>

            {mode === 'rasterize' && (
              <AdvancedSection>
                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Render resolution scale</span>
                    <span className="font-mono-spec">{Math.round(scale * 72)} DPI equiv.</span>
                  </div>
                  <input
                    type="range"
                    min={0.7}
                    max={1.8}
                    step={0.1}
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full"
                  />
                </label>

                <label className="block">
                  <div className="flex justify-between text-xs font-medium mb-1">
                    <span className="text-[var(--color-text-secondary)]">Page JPG quality</span>
                    <span className="font-mono-spec">{Math.round(jpegQuality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={0.9}
                    step={0.02}
                    value={jpegQuality}
                    onChange={(e) => setJpegQuality(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
              </AdvancedSection>
            )}
          </div>

          <PreviewModal
            open={previewOpen}
            title={result ? `Preview: ${result.filename}` : 'PDF Preview'}
            onClose={() => setPreviewOpen(false)}
          >
            {previewUrl && result && (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                  <iframe
                    src={previewUrl}
                    title={`Preview of ${result.filename}`}
                    className="h-[60vh] w-full bg-white"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
                  <span>If your browser does not show PDFs inside this window, download it directly.</span>
                  <DownloadButton
                    label="Download Result PDF"
                    savedLabel="PDF Downloaded"
                    onDownload={() => triggerBlobDownload(result.blob, result.filename)}
                  />
                </div>
              </div>
            )}
          </PreviewModal>
        </div>
      )}
    </ToolLayout>
  );
}
