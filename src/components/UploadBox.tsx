import React, { useEffect, useId, useRef, useState } from 'react';
import { IconCloudUpload, IconLink, IconLoader2 } from '@tabler/icons-react';
import { t } from '../i18n';
import { useMagnetic } from '../hooks/useMagnetic';
import { loadImageFromUrl } from '../services/imageProcessor';

interface UploadBoxProps {
  accept: string;
  label: string;
  helperText: string;
  multiple?: boolean;
  onFilesSelected: (files: File[]) => void;
  compact?: boolean;
  showPrivacyNote?: boolean;
  embedded?: boolean;
  enablePaste?: boolean;
  enableUrlPaste?: boolean;
  heroVariant?: boolean;
  maxFiles?: number;
}

export function UploadBox({
  accept,
  label,
  helperText,
  multiple = false,
  onFilesSelected,
  compact = false,
  showPrivacyNote = true,
  embedded = false,
  enablePaste = true,
  enableUrlPaste = true,
  heroVariant = false,
  maxFiles,
}: UploadBoxProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const onFilesSelectedRef = useRef(onFilesSelected);
  onFilesSelectedRef.current = onFilesSelected;

  const [isDragging, setIsDragging] = useState(false);
  const [urlOpen, setUrlOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [urlLoading, setUrlLoading] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number; size: number }>>([]);
  const rippleIdRef = useRef(0);
  const magnetic = useMagnetic(4, 1.7);

  const isImageAccept = accept.includes('image') || accept.includes('.jpg') || accept.includes('.png');

  useEffect(() => {
    if (!enablePaste || compact) return;
    const handlePaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length === 0) return;
      e.preventDefault();
      const limited = maxFiles ? files.slice(0, maxFiles) : files;
      onFilesSelectedRef.current(multiple ? limited : [limited[0]]);
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [enablePaste, compact, multiple, maxFiles]);

  const spawnRipple = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.1;
    const x = e.clientX ? e.clientX - rect.left : rect.width / 2;
    const y = e.clientY ? e.clientY - rect.top : rect.height / 2;
    const id = ++rippleIdRef.current;
    setRipples((prev) => [...prev.slice(-2), { id, x, y, size }]);
    window.setTimeout(() => {
      setRipples((prev) => prev.filter((item) => item.id !== id));
    }, 460);
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    onFilesSelected(maxFiles ? files.slice(0, maxFiles) : files);
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const handleUrlLoad = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!urlInput.trim()) return;
    setUrlLoading(true);
    setUrlError(null);
    try {
      const loaded = await loadImageFromUrl(urlInput);
      URL.revokeObjectURL(loaded.objectUrl);
      onFilesSelected([loaded.file]);
      setUrlInput('');
      setUrlOpen(false);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : 'Could not load image URL.');
    } finally {
      setUrlLoading(false);
    }
  };

  const surfaceClass = isDragging
    ? 'border-2 border-dashed border-[#4F46E5] bg-indigo-50/90 dark:bg-indigo-500/20'
    : heroVariant
    ? 'border-2 border-dashed border-indigo-300 dark:border-indigo-500/50 bg-indigo-50/50 dark:bg-indigo-500/10 hover:border-[#4F46E5] hover:bg-indigo-50/80 dark:hover:bg-indigo-500/15'
    : 'border-2 border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] hover:border-[var(--color-primary)] hover:bg-indigo-50/35 dark:hover:bg-indigo-500/10';

  return (
    <div className="space-y-2.5">
      <div
        role="button"
        tabIndex={0}
        aria-label={`${label}. ${helperText}`}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        aria-describedby={showPrivacyNote ? `${inputId}-hint ${inputId}-privacy` : `${inputId}-hint`}
        className={`group transition-colors duration-150 text-center flex flex-col items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
          embedded
            ? 'rounded-xl px-5 py-7 sm:py-8'
            : compact
            ? 'rounded-xl px-4 py-4'
            : heroVariant
            ? 'rounded-2xl px-6 py-9 sm:py-11'
            : 'rounded-2xl px-5 py-8 sm:py-9'
        } ${surfaceClass}`}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => handleFiles(e.target.files)}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />
        <span
          className={`mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl border transition-colors duration-150 ${
            isDragging
              ? 'border-[#4F46E5] bg-[#4F46E5] text-white drop-icon-active'
              : 'border-indigo-200 dark:border-indigo-500/40 bg-white dark:bg-slate-900 text-[#4F46E5] dark:text-indigo-400 group-hover:border-[#4F46E5]'
          }`}
        >
          <IconCloudUpload size={24} stroke={1.75} aria-hidden="true" />
        </span>
        <p className="text-[16px] font-semibold text-[var(--color-text)]">
          {isDragging ? 'Drop to open' : label}
        </p>
        <p id={`${inputId}-hint`} className="mt-1 text-[13px] text-[var(--color-text-secondary)]">
          {helperText}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <span
            onPointerMove={magnetic.onPointerMove}
            onPointerLeave={magnetic.onPointerLeave}
            onClick={spawnRipple}
            style={magnetic.buttonStyle}
            className="relative overflow-hidden raybeans-btn-primary px-6"
          >
            {ripples.map((ripple) => (
              <span
                key={ripple.id}
                aria-hidden="true"
                className="ripple-dot"
                style={{
                  left: ripple.x,
                  top: ripple.y,
                  width: ripple.size,
                  height: ripple.size,
                }}
              />
            ))}
            <span style={magnetic.labelStyle} className="relative z-10">
              Choose {multiple ? 'Files' : 'File'}
            </span>
          </span>

          {!compact && enableUrlPaste && isImageAccept && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setUrlOpen((v) => !v);
                setUrlError(null);
              }}
              className="raybeans-btn-secondary !h-[40px] !px-3.5 text-[13px]"
            >
              <IconLink size={16} stroke={1.75} aria-hidden="true" />
              <span>Paste URL</span>
            </button>
          )}
        </div>

        {!compact && enablePaste && (
          <p className="mt-3 text-[12px] text-[var(--color-text-secondary)]">
            Drag &amp; drop, browse device, or press Ctrl+V
          </p>
        )}
      </div>

      {urlOpen && !compact && (
        <form
          onSubmit={handleUrlLoad}
          className="flex flex-col gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 sm:flex-row"
        >
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="https://yoursite.com/photo.jpg"
            aria-label="Paste image URL"
            required
            className="h-9 flex-1 rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] px-3 text-sm text-[var(--color-text)] focus:border-[var(--color-primary)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={urlLoading}
            className="raybeans-btn-primary !h-9 !px-4 text-xs"
          >
            {urlLoading ? (
              <>
                <IconLoader2 size={14} stroke={2} className="animate-spin" aria-hidden="true" />
                Loading…
              </>
            ) : (
              'Load Image'
            )}
          </button>
        </form>
      )}
      {urlError && (
        <p className="text-xs font-medium text-[var(--color-error-text)]" role="alert">
          {urlError}
        </p>
      )}

      {showPrivacyNote && (
        <p
          id={`${inputId}-privacy`}
          className="text-center text-[12px] text-[var(--color-text-secondary)]"
        >
          {t.upload.privacyNotice}
        </p>
      )}
    </div>
  );
}
