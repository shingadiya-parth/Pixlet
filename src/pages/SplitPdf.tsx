import React, { useCallback, useEffect, useState } from 'react';
import { IconFileText, IconTrash } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { DownloadButton } from '../components/DownloadButton';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { formatBytes, triggerBlobDownload, validatePdfFile } from '../utils/fileValidation';
import {
  inspectPdfFile,
  parsePageRanges,
  splitPdfFile,
  type GeneratedPdfResult,
  type PdfInspection,
} from '../utils/pdfTools';

export function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<PdfInspection | null>(null);
  const [rangeText, setRangeText] = useState('1');
  const [outputName, setOutputName] = useState('extracted-pages');
  const [error, setError] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [result, setResult] = useState<GeneratedPdfResult | null>(null);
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
      setRangeText(inspected.pageCount > 1 ? `1-${Math.min(2, inspected.pageCount)}` : '1');
      setOutputName(`${chosen.name.replace(/\.pdf$/i, '')}-pages`);
    } catch {
      setError('Could not read this PDF. It may be password-protected or corrupted.');
    }
  }, []);

  const handleExtract = async () => {
    if (!file || !info) return;
    const parsed = parsePageRanges(rangeText, info.pageCount);
    if (parsed.error) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setIsWorking(true);
    try {
      const extracted = await splitPdfFile(file, parsed.indices, outputName);
      setResult(extracted);
      triggerBlobDownload(extracted.blob, extracted.filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF split failed.');
      throw err;
    } finally {
      setIsWorking(false);
    }
  };

  const resetAll = () => {
    setFile(null);
    setInfo(null);
    setResult(null);
    setPreviewOpen(false);
    setError(null);
  };

  const half = info ? Math.max(1, Math.ceil(info.pageCount / 2)) : 1;

  return (
    <ToolLayout
      breadcrumbLabel="Split PDF"
      title="Split PDF"
      description="Extract specific pages or page ranges from any PDF into a new document."
    >
      {error && <ErrorMessage message={error} />}

      {!file || !info ? (
        <UploadBox
          accept="application/pdf,.pdf"
          label="Upload a PDF to split"
          helperText="Supports unencrypted PDFs up to 50 MB."
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 sm:grid-cols-[152px_minmax(0,1fr)] sm:gap-4 items-stretch">
              <div className="flex min-w-0 flex-col items-center justify-between rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-2 gap-1.5 min-h-[128px]">
                <div className="flex flex-1 flex-col items-center justify-center gap-1 text-center">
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
                  className="inline-flex h-7 w-full items-center justify-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[11px] font-medium text-[var(--color-text-secondary)] hover:border-rose-300 hover:bg-rose-500/10 hover:text-rose-600 dark:hover:text-rose-400"
                >
                  <IconTrash size={13} stroke={1.75} aria-hidden="true" />
                  Remove
                </button>
              </div>

              <div className="min-w-0 flex flex-col justify-center">
                {isWorking ? (
                  <ProcessingCard compact kind="pdf" label="Extracting pages…" progress={70} />
                ) : result ? (
                  <OutputResultCard
                    compact
                    tone="success"
                    heading="Ready"
                    filename={result.filename}
                    kind="pdf"
                    outputBytes={result.bytes}
                    extraMeta={`${result.pageCount} extracted page${result.pageCount === 1 ? '' : 's'}`}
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
                    <div className="space-y-1.5">
                      <p className="truncate text-[13px] font-bold text-[var(--color-text)]" title={file.name}>
                        {file.name}
                      </p>
                      <label className="block">
                        <span className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                          Pages to extract (1–{info.pageCount})
                        </span>
                        <input
                          type="text"
                          value={rangeText}
                          placeholder="e.g. 1-3, 5"
                          onChange={(e) => {
                            setRangeText(e.target.value);
                            setResult(null);
                          }}
                          className="mt-0.5 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-1.5 font-mono-spec text-[13px] text-[var(--color-text)]"
                        />
                      </label>
                    </div>

                    <DownloadButton
                      label="Extract & Download PDF"
                      savedLabel="PDF Extracted"
                      onDownload={handleExtract}
                      className="w-full !h-[38px] !text-[13px]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="raybeans-card p-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { setRangeText('1'); setResult(null); }}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              >
                First page
              </button>
              <button
                type="button"
                onClick={() => { setRangeText(`${info.pageCount}`); setResult(null); }}
                className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
              >
                Last page
              </button>
              {info.pageCount > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => { setRangeText(`1-${half}`); setResult(null); }}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    First half (1–{half})
                  </button>
                  <button
                    type="button"
                    onClick={() => { setRangeText(`${half + 1}-${info.pageCount}`); setResult(null); }}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                  >
                    Second half ({half + 1}–{info.pageCount})
                  </button>
                </>
              )}
            </div>

            <label className="block max-w-xs">
              <span className="text-xs font-medium text-[var(--color-text-secondary)]">Output filename</span>
              <input
                type="text"
                value={outputName}
                onChange={(e) => setOutputName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)]"
              />
            </label>
          </div>

          <PreviewModal
            open={previewOpen}
            title={result ? `Preview: ${result.filename}` : 'PDF Preview'}
            onClose={() => setPreviewOpen(false)}
          >
            {previewUrl && result && (
              <div className="space-y-3">
                <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
                  <iframe src={previewUrl} title={`Preview of ${result.filename}`} className="h-[60vh] w-full bg-white" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-secondary)]">
                  <span>If your browser does not display PDFs inline, download it directly.</span>
                  <DownloadButton
                    label="Download PDF"
                    savedLabel="Saved"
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
