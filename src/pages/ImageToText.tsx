import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { IconCheck, IconCopy, IconDownload, IconRefresh } from '@tabler/icons-react';
import { ToolLayout } from '../components/ToolLayout';
import { UploadBox } from '../components/UploadBox';
import { ErrorMessage } from '../components/ErrorMessage';
import { ProcessingCard } from '../components/ProcessingCard';
import { sanitizeFilename, triggerBlobDownload } from '../utils/fileValidation';
import { extractTextFromImage } from '../services/imageProcessor';

const LANGUAGES = [
  { code: 'eng', label: 'English' },
  { code: 'guj', label: 'Gujarati (ગુજરાતી)' },
  { code: 'hin', label: 'Hindi (हिन्दी)' },
];

export function ImageToText() {
  const location = useLocation();
  const initialStateFile = (location.state as { initialFile?: File } | null)?.initialFile;

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [lang, setLang] = useState('eng');
  const [running, setRunning] = useState(false);
  const [status, setStatus] = useState('');
  const [progress, setProgress] = useState(0);
  const [text, setText] = useState('');
  const [confidence, setConfidence] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFilesSelected = useCallback((files: File[]) => {
    const chosen = files[0];
    if (!chosen) return;
    setError(null);
    setText('');
    setConfidence(null);
    const nextUrl = URL.createObjectURL(chosen);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
    setFile(chosen);
  }, []);

  useEffect(() => {
    if (initialStateFile && !hydratedRef.current) {
      hydratedRef.current = true;
      handleFilesSelected([initialStateFile]);
    }
  }, [initialStateFile, handleFilesSelected]);

  const handleRunOcr = async () => {
    if (!file) return;
    setRunning(true);
    setProgress(5);
    setStatus('Starting OCR engine…');
    setError(null);
    try {
      const output = await extractTextFromImage(file, lang, (st, pct) => {
        setStatus(st);
        setProgress(Math.max(5, pct));
      });
      setText(output.text);
      setConfidence(output.confidence);
    } catch (err) {
      setError(
        err instanceof Error
          ? `${err.message} (Check your internet connection for first-time language model loading.)`
          : 'Could not extract text from this image.'
      );
    } finally {
      setRunning(false);
    }
  };

  const handleCopy = async () => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadTxt = () => {
    if (!text || !file) return;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    triggerBlobDownload(blob, `${sanitizeFilename(file.name, 'ocr-output')}.txt`);
  };

  return (
    <ToolLayout
      breadcrumbLabel="Image to Text (OCR)"
      title="Image to Text (OCR)"
      description="Extract copyable text from screenshots, scanned documents, receipts, and photos directly inside your browser."
      isAi
    >
      {error && <ErrorMessage message={error} />}

      {!file ? (
        <UploadBox
          accept="image/*,.jpg,.jpeg,.png,.webp"
          label="Drop an image or screenshot to read text"
          helperText="Supports English, Gujarati, and Hindi via client-side Tesseract OCR."
          onFilesSelected={handleFilesSelected}
          heroVariant
        />
      ) : (
        <div className="space-y-4">
          <div className="raybeans-card p-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[260px_minmax(0,1fr)] items-start">
              <div className="min-w-0 space-y-3">
                {previewUrl && (
                  <div className="flex max-h-[240px] items-center justify-center overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-2">
                    <img
                      src={previewUrl}
                      alt={file.name}
                      className="max-h-[220px] w-auto rounded object-contain"
                    />
                  </div>
                )}

                <label className="block">
                  <span className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1">
                    Text Language
                  </span>
                  <select
                    value={lang}
                    onChange={(e) => setLang(e.target.value)}
                    disabled={running}
                    className="h-9 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text)]"
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={handleRunOcr}
                  disabled={running}
                  className="raybeans-btn-primary w-full !h-10"
                >
                  {running ? 'Reading Text…' : text ? 'Re-scan Image' : 'Extract Text'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setFile(null);
                    setPreviewUrl(null);
                    setText('');
                    setConfidence(null);
                    setError(null);
                  }}
                  className="raybeans-btn-secondary w-full !h-9 text-xs"
                >
                  <IconRefresh size={14} stroke={1.75} />
                  Process Another File
                </button>
              </div>

              <div className="min-w-0 space-y-3">
                {running ? (
                  <ProcessingCard
                    kind="photo"
                    label={status || 'Extracting text…'}
                    progress={progress}
                    detail="First run downloads the language model into browser cache."
                  />
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--color-text-secondary)]">
                        Extracted Text
                        {confidence !== null && (
                          <span className="ml-2 font-mono-spec text-emerald-700 dark:text-emerald-300">
                            · Confidence {confidence}%
                          </span>
                        )}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCopy}
                          disabled={!text}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs font-semibold text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] disabled:opacity-45"
                        >
                          {copied ? <IconCheck size={14} className="text-emerald-600" /> : <IconCopy size={14} />}
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadTxt}
                          disabled={!text}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 text-xs font-semibold text-white hover:bg-[var(--color-primary-hover)] disabled:opacity-45"
                        >
                          <IconDownload size={14} />
                          Download .TXT
                        </button>
                      </div>
                    </div>

                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder='Click "Extract Text" to scan words from your image…'
                      rows={11}
                      aria-label="Extracted OCR text"
                      className="w-full rounded-xl border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-3.5 text-sm leading-relaxed text-[var(--color-text)] focus:border-[var(--color-primary)] focus:outline-none"
                    />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolLayout>
  );
}
