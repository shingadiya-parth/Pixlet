import React, { useState } from 'react';
import { IconCheck, IconTrash, IconZip } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProcessingCard } from '../components/ProcessingCard';
import { AdSlot } from '../components/AdSlot';
import { formatBytes, triggerBlobDownload } from '../utils/fileValidation';
import {
  FORMAT_META,
  processBatchImagesToZip,
  type BatchItemResult,
} from '../services/imageProcessor';

export function BatchProcessor() {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp'>('webp');
  const [quality, setQuality] = useState(0.84);
  const [maxWidth, setMaxWidth] = useState(1600);
  const [targetMaxKb, setTargetMaxKb] = useState(0);

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusLabel, setStatusLabel] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [zipOutput, setZipOutput] = useState<{
    blob: Blob;
    results: BatchItemResult[];
    totalOriginal: number;
    totalOutput: number;
  } | null>(null);

  const handleAddFiles = (incoming: File[]) => {
    setError(null);
    setZipOutput(null);
    setFiles((prev) => {
      const combined = [...prev, ...incoming];
      if (combined.length > 10) {
        setError('Batch Processor supports up to 10 images at once. Extra files were skipped.');
        return combined.slice(0, 10);
      }
      return combined;
    });
  };

  const handleRunBatch = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    setProgress(5);
    setError(null);
    try {
      const output = await processBatchImagesToZip(
        files,
        { format, quality, maxWidth, targetMaxKb },
        (done, total, currentName) => {
          setProgress(Math.round((done / Math.max(1, total)) * 95));
          setStatusLabel(`Processing ${done + 1 <= total ? done + 1 : total} of ${total}: ${currentName}`);
        }
      );
      setZipOutput({
        blob: output.zipBlob,
        results: output.results,
        totalOriginal: output.totalOriginal,
        totalOutput: output.totalOutput,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const savedBytes = zipOutput ? Math.max(0, zipOutput.totalOriginal - zipOutput.totalOutput) : 0;
  const savedPct =
    zipOutput && zipOutput.totalOriginal > 0
      ? Math.round((savedBytes / zipOutput.totalOriginal) * 100)
      : 0;

  return (
    <ToolLayout
      breadcrumbLabel="Batch Processor"
      title="Batch Image Processor"
      description="Convert, resize, and compress up to 10 images at once and download them in one clean .ZIP archive."
    >
      {error && <ErrorMessage message={error} />}

      {files.length === 0 ? (
        <UploadBox
          accept="image/*,.jpg,.jpeg,.png,.webp,.avif"
          label="Drop up to 10 images here"
          helperText="Select multiple JPG, PNG, WebP, or AVIF files to process together into a single ZIP."
          multiple
          maxFiles={10}
          onFilesSelected={handleAddFiles}
          heroVariant
        />
      ) : (
        <div className="space-y-4">
          {/* Batch Settings */}
          <div className="raybeans-card p-4 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end">
              <div>
                <label
                  htmlFor="batch-format"
                  className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
                >
                  Output Format
                </label>
                <select
                  id="batch-format"
                  value={format}
                  onChange={(e) => {
                    setFormat(e.target.value as 'jpeg' | 'png' | 'webp');
                    setZipOutput(null);
                  }}
                  className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-sm font-medium text-[var(--color-text)]"
                >
                  <option value="webp">WebP (smallest)</option>
                  <option value="jpeg">JPG (compatible)</option>
                  <option value="png">PNG (lossless)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="batch-width"
                  className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
                >
                  Max Width (px, 0 = original)
                </label>
                <input
                  id="batch-width"
                  type="number"
                  min={0}
                  max={4096}
                  step={50}
                  value={maxWidth}
                  onChange={(e) => {
                    setMaxWidth(Math.max(0, Number(e.target.value) || 0));
                    setZipOutput(null);
                  }}
                  className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono-spec text-sm text-[var(--color-text)]"
                />
              </div>

              {format === 'jpeg' ? (
                <div>
                  <label
                    htmlFor="batch-target-kb"
                    className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5"
                  >
                    Target Max KB (0 = off)
                  </label>
                  <input
                    id="batch-target-kb"
                    type="number"
                    min={0}
                    max={5000}
                    step={10}
                    value={targetMaxKb}
                    onChange={(e) => {
                      setTargetMaxKb(Math.max(0, Number(e.target.value) || 0));
                      setZipOutput(null);
                    }}
                    className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 font-mono-spec text-sm text-[var(--color-text)]"
                  />
                </div>
              ) : (
                <div className="text-xs text-[var(--color-text-secondary)] pb-2">
                  Up to 10 images bundled client-side via JSZip.
                </div>
              )}

              {format !== 'png' && (
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span className="text-[var(--color-text-secondary)]">Quality</span>
                    <span className="font-mono-spec">{Math.round(quality * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1}
                    step={0.02}
                    value={quality}
                    onChange={(e) => {
                      setQuality(Number(e.target.value));
                      setZipOutput(null);
                    }}
                    className="h-10 w-full"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Queue list */}
          <div className="raybeans-card p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-[var(--color-text)]">
                Queue ({files.length} / 10 images)
              </p>
              <div className="flex items-center gap-2">
                {files.length < 10 && (
                  <label className="raybeans-btn-secondary !h-8 !px-3 text-xs cursor-pointer">
                    + Add More
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        if (e.target.files) handleAddFiles(Array.from(e.target.files));
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setFiles([]);
                    setZipOutput(null);
                  }}
                  className="text-xs font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-error-text)]"
                >
                  Clear All
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--color-border)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="py-2 pr-3 font-medium">File</th>
                    <th className="py-2 px-3 font-medium text-right">Original</th>
                    <th className="py-2 px-3 font-medium text-right">Output</th>
                    <th className="py-2 pl-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {files.map((file, idx) => {
                    const out = zipOutput?.results[idx];
                    return (
                      <tr key={`${file.name}-${idx}`}>
                        <td className="py-2 pr-3 font-medium text-[var(--color-text)] max-w-[240px] truncate">
                          {file.name}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-spec text-[var(--color-text-secondary)]">
                          {formatBytes(file.size)}
                        </td>
                        <td className="py-2 px-3 text-right font-mono-spec">
                          {out ? (
                            out.error ? (
                              <span className="text-[var(--color-error-text)]">{out.error}</span>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-300 font-semibold">
                                {formatBytes(out.outputBytes)} ({FORMAT_META[format].label})
                              </span>
                            )
                          ) : (
                            <span className="text-[var(--color-text-secondary)]">Pending</span>
                          )}
                        </td>
                        <td className="py-2 pl-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setFiles((prev) => prev.filter((_, i) => i !== idx));
                              setZipOutput(null);
                            }}
                            aria-label={`Remove ${file.name}`}
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-error-soft)] hover:text-[var(--color-error-text)]"
                          >
                            <IconTrash size={14} stroke={1.75} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {processing ? (
              <ProcessingCard kind="photo" label={statusLabel} progress={progress} />
            ) : zipOutput ? (
              <div className="space-y-3 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/60 dark:border-emerald-500/40 dark:bg-emerald-500/10 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                      <IconCheck size={14} stroke={2.4} />
                    </span>
                    <span className="text-sm font-bold text-[var(--color-text)]">
                      ZIP Archive Ready ({zipOutput.results.filter((r) => !r.error).length} files)
                    </span>
                  </div>
                  <span className="font-mono-spec text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    {formatBytes(zipOutput.totalOriginal)} → {formatBytes(zipOutput.totalOutput)}
                    {savedPct > 0 ? ` (-${savedPct}%)` : ''}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => triggerBlobDownload(zipOutput.blob, `raybeans-batch-${format}.zip`)}
                    className="raybeans-btn-primary w-full sm:flex-1 !min-w-0 !h-[44px]"
                  >
                    <IconZip size={18} stroke={1.75} className="shrink-0" />
                    <span className="truncate">Download .ZIP Archive</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFiles([]);
                      setZipOutput(null);
                    }}
                    className="raybeans-btn-secondary w-full sm:w-auto !min-w-0 !h-[44px]"
                  >
                    <span className="truncate">Process Another Batch</span>
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleRunBatch}
                className="raybeans-btn-primary w-full !h-[44px]"
              >
                Convert &amp; Zip {files.length} {files.length === 1 ? 'Image' : 'Images'}
              </button>
            )}
          </div>

          {zipOutput && !processing && <AdSlot position="after-result" />}
        </div>
      )}
    </ToolLayout>
  );
}
