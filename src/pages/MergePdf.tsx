import React, { useCallback, useEffect, useState } from 'react';
import { IconArrowDown, IconArrowUp, IconFileText, IconTrash } from '@tabler/icons-react';
import { siteConfig } from '../config/site';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { DownloadButton } from '../components/DownloadButton';
import { SwipeToRemoveItem } from '../components/SwipeToRemoveItem';
import { ProcessingCard } from '../components/ProcessingCard';
import { OutputResultCard } from '../components/OutputResultCard';
import { PreviewModal } from '../components/PreviewModal';
import { formatBytes, triggerBlobDownload, validatePdfFile } from '../utils/fileValidation';
import {
  inspectPdfFile,
  mergePdfFiles,
  type GeneratedPdfResult,
} from '../utils/pdfTools';

interface PdfQueueItem {
  id: string;
  file: File;
  pageCount: number;
}

export function MergePdf() {
  const [items, setItems] = useState<PdfQueueItem[]>([]);
  const [outputName, setOutputName] = useState('merged-document');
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

  const handleFilesSelected = useCallback(
    async (files: File[]) => {
      setError(null);
      setResult(null);

      if (items.length + files.length > siteConfig.limits.maxMergePdfs) {
        setError(`You can merge up to ${siteConfig.limits.maxMergePdfs} PDFs at once.`);
        return;
      }

      const added: PdfQueueItem[] = [];
      const failures: string[] = [];

      for (const file of files) {
        const validation = await validatePdfFile(file);
        if (!validation.valid) {
          failures.push(`${file.name}: ${validation.error}`);
          continue;
        }
        try {
          const info = await inspectPdfFile(file);
          added.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            file,
            pageCount: info.pageCount,
          });
        } catch {
          failures.push(`${file.name}: Encrypted or corrupted PDF.`);
        }
      }

      if (added.length > 0) setItems((prev) => [...prev, ...added]);
      if (failures.length > 0) setError(failures.join(' '));
    },
    [items.length]
  );

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    setResult(null);
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };

  const removeItem = (id: string) => {
    setResult(null);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setError('Add at least two PDF files to merge.');
      return;
    }
    setError(null);
    setIsWorking(true);
    try {
      const merged = await mergePdfFiles(
        items.map((i) => i.file),
        outputName
      );
      setResult(merged);
      triggerBlobDownload(merged.blob, merged.filename);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF merge failed.');
      throw err;
    } finally {
      setIsWorking(false);
    }
  };

  const totalPages = items.reduce((sum, i) => sum + i.pageCount, 0);
  const totalBytes = items.reduce((sum, i) => sum + i.file.size, 0);

  return (
    <ToolLayout
      breadcrumbLabel="Merge PDF"
      title="Merge PDF"
      description="Combine two or more PDF documents into one clean file in your chosen order."
    >
      {error && <ErrorMessage message={error} />}

      {items.length === 0 ? (
        <UploadBox
          accept="application/pdf,.pdf"
          label="Upload PDF files to merge"
          helperText={`Select 2 or more unencrypted PDFs (up to ${siteConfig.limits.maxMergePdfs} files).`}
          multiple
          onFilesSelected={handleFilesSelected}
        />
      ) : (
        <div className="space-y-4">
          {/* Compact Top Workspace */}
          <div className="raybeans-card p-3 sm:p-4">
            <div className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 sm:grid-cols-[152px_minmax(0,1fr)] sm:gap-4 items-stretch">
              <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-2 gap-1.5 min-h-[124px]">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
                  <IconFileText size={22} stroke={1.75} aria-hidden="true" />
                </span>
                <span className="font-mono-spec text-[11px] font-semibold text-[var(--color-text)]">
                  {items.length} file{items.length === 1 ? '' : 's'}
                </span>
                <span className="text-[10px] text-[var(--color-text-secondary)]">
                  {totalPages} pg · {formatBytes(totalBytes)}
                </span>
              </div>

              <div className="min-w-0 flex flex-col justify-center">
                {isWorking ? (
                  <ProcessingCard
                    compact
                    kind="pdf"
                    label="Merging PDFs…"
                    progress={68}
                    detail={`${items.length} files · ${totalPages} pages`}
                  />
                ) : result ? (
                  <OutputResultCard
                    compact
                    tone="success"
                    heading="Ready"
                    filename={result.filename}
                    kind="pdf"
                    outputBytes={result.bytes}
                    extraMeta={`${result.pageCount} pages combined`}
                    showEmailFit
                    previewLabel="Preview"
                    onPreview={previewUrl ? () => setPreviewOpen(true) : undefined}
                    downloadLabel="Download PDF"
                    savedLabel="Saved"
                    onDownload={() => triggerBlobDownload(result.blob, result.filename)}
                    resetLabel="New"
                    onReset={() => {
                      setItems([]);
                      setResult(null);
                      setPreviewOpen(false);
                      setError(null);
                    }}
                  />
                ) : (
                  <div className="flex h-full flex-col justify-between gap-2.5">
                    <div className="space-y-1.5">
                      <p className="text-[13px] font-bold text-[var(--color-text)]">
                        {items.length < 2
                          ? 'Add at least 1 more PDF'
                          : `Ready to merge ${items.length} PDFs`}
                      </p>
                      <input
                        type="text"
                        value={outputName}
                        aria-label="Merged PDF filename"
                        onChange={(e) => setOutputName(e.target.value)}
                        className="w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[13px] text-[var(--color-text)]"
                      />
                    </div>
                    <DownloadButton
                      label="Merge & Download PDF"
                      savedLabel="PDF Merged"
                      disabled={items.length < 2}
                      onDownload={handleMerge}
                      className="w-full !h-[38px] !text-[13px]"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* File order queue */}
          <div className="raybeans-card p-4 space-y-3">
            <h2 className="text-sm font-semibold text-[var(--color-text)]">
              Document order ({items.length})
            </h2>
            <ul className="space-y-2">
              {items.map((item, idx) => (
                <li key={item.id}>
                  <SwipeToRemoveItem onRemove={() => removeItem(item.id)}>
                    <div className="flex items-center gap-2 sm:gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 sm:p-2.5">
                      <span className="w-5 text-center font-mono-spec text-xs font-semibold text-[var(--color-text-secondary)]">
                        {idx + 1}
                      </span>
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#FFF1F2] text-[#BE123C] border border-[#FECDD3]">
                        <IconFileText size={18} stroke={1.75} aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[var(--color-text)]">{item.file.name}</p>
                        <p className="font-mono-spec text-[11px] text-[var(--color-text-secondary)]">
                          {item.pageCount} pg · {formatBytes(item.file.size)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx - 1)}
                          disabled={idx === 0}
                          aria-label={`Move ${item.file.name} earlier`}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] disabled:opacity-35"
                        >
                          <IconArrowUp size={15} stroke={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveItem(idx, idx + 1)}
                          disabled={idx === items.length - 1}
                          aria-label={`Move ${item.file.name} later`}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-text-secondary)] disabled:opacity-35"
                        >
                          <IconArrowDown size={15} stroke={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          aria-label={`Remove ${item.file.name}`}
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)]"
                        >
                          <IconTrash size={15} stroke={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </SwipeToRemoveItem>
                </li>
              ))}
            </ul>

            <UploadBox
              accept="application/pdf,.pdf"
              label="Add more PDFs"
              helperText={`Up to ${siteConfig.limits.maxMergePdfs} files total.`}
              multiple
              compact
              onFilesSelected={handleFilesSelected}
            />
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
