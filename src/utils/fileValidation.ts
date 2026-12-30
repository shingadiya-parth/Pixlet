import { siteConfig } from '../config/site';

export interface FileValidationResult {
  valid: boolean;
  error?: string;
  isHeic?: boolean;
  detectedFormat?: 'jpeg' | 'png' | 'webp' | 'avif' | 'pdf';
}

export interface ImageValidationOptions {
  allowExtendedFormats?: boolean;
  allowedFormats?: Array<'jpeg' | 'png' | 'webp' | 'avif'>;
}

const IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png']);
const EXTENDED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);
const EXTENDED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif']);
const HEIC_EXTENSIONS = new Set(['heic', 'heif']);
const HEIC_MIME_TYPES = new Set(['image/heic', 'image/heif', 'image/heic-sequence', 'image/heif-sequence']);

export function getFileExtension(filename: string): string {
  const idx = filename.lastIndexOf('.');
  if (idx === -1) return '';
  return filename.slice(idx + 1).toLowerCase();
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function sanitizeFilename(name: string, fallback = 'raybeans-output'): string {
  const base = name.replace(/\.[^/.]+$/, '');
  const cleaned = base
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}

export async function inspectMagicBytes(
  file: File
): Promise<'jpeg' | 'png' | 'webp' | 'avif' | 'pdf' | 'heic' | 'unknown'> {
  try {
    const slice = file.slice(0, 16);
    const buffer = await slice.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (bytes.length < 4) return 'unknown';

    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return 'jpeg';
    }
    // PNG: 89 50 4E 47
    if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      return 'png';
    }
    // WebP: RIFF....WEBP
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      return 'webp';
    }
    // PDF: %PDF (25 50 44 46)
    if (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    ) {
      return 'pdf';
    }
    // ISO BMFF container ("ftyp" at offset 4) for AVIF and HEIC/HEIF
    if (
      bytes.length >= 12 &&
      bytes[4] === 0x66 &&
      bytes[5] === 0x74 &&
      bytes[6] === 0x79 &&
      bytes[7] === 0x70
    ) {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]).toLowerCase();
      if (['avif', 'avis'].includes(brand)) {
        return 'avif';
      }
      if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'heif'].includes(brand)) {
        return 'heic';
      }
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export async function validateImageFile(
  file: File,
  options?: ImageValidationOptions
): Promise<FileValidationResult> {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();
  const allowExtended = Boolean(options?.allowExtendedFormats || options?.allowedFormats);
  const allowedFormats = options?.allowedFormats;

  if (HEIC_EXTENSIONS.has(ext) || HEIC_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      isHeic: true,
      error:
        'HEIC/HEIF photos are not supported directly by this browser. Convert the photo to JPG or PNG on your device first (for example, iOS Settings → Camera → Formats → Most Compatible, or Save As JPG) and upload it here.',
    };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected file is empty. Please choose another image.' };
  }

  if (file.size > siteConfig.limits.maxImageBytes) {
    return {
      valid: false,
      error: `This image is ${formatBytes(file.size)}, which exceeds the safe browser limit of ${formatBytes(siteConfig.limits.maxImageBytes)}.`,
    };
  }

  const magic = await inspectMagicBytes(file);
  if (magic === 'heic') {
    return {
      valid: false,
      isHeic: true,
      error:
        'This file uses HEIC/HEIF encoding inside a renamed container. Please export or save it as a standard JPG or PNG and try again.',
    };
  }

  if (allowExtended) {
    const validExtOrMime = EXTENDED_MIME_TYPES.has(mime) || EXTENDED_EXTENSIONS.has(ext);
    const isImageMagic =
      magic === 'jpeg' || magic === 'png' || magic === 'webp' || magic === 'avif';
    if (!validExtOrMime || !isImageMagic) {
      return {
        valid: false,
        error:
          'Unsupported file type. Please choose a valid JPG, PNG, WebP, or AVIF image.',
      };
    }
    if (allowedFormats && !allowedFormats.includes(magic)) {
      const readable = allowedFormats
        .map((f) => f.toUpperCase().replace('JPEG', 'JPG'))
        .join(', ');
      return {
        valid: false,
        error: `Please upload a ${readable} image for this tool.`,
      };
    }
    return { valid: true, detectedFormat: magic };
  }

  const hasValidType = IMAGE_MIME_TYPES.has(mime) || IMAGE_EXTENSIONS.has(ext);
  if (!hasValidType || (magic !== 'jpeg' && magic !== 'png')) {
    return {
      valid: false,
      error: 'Unsupported or corrupted image file. Please select a valid JPG, JPEG, or PNG image.',
    };
  }

  return { valid: true, detectedFormat: magic };
}

export async function validatePdfFile(file: File): Promise<FileValidationResult> {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();

  if (file.size === 0) {
    return { valid: false, error: 'The selected PDF file is empty.' };
  }

  if (file.size > siteConfig.limits.maxPdfBytes) {
    return {
      valid: false,
      error: `This PDF is ${formatBytes(file.size)}, which exceeds the safe browser limit of ${formatBytes(siteConfig.limits.maxPdfBytes)}.`,
    };
  }

  if (mime !== 'application/pdf' && ext !== 'pdf') {
    return {
      valid: false,
      error: 'Unsupported file type. Please select a valid PDF document.',
    };
  }

  const magic = await inspectMagicBytes(file);
  if (magic !== 'pdf') {
    return {
      valid: false,
      error: 'This file does not appear to be a valid PDF (missing PDF header). It may be corrupted or renamed.',
    };
  }

  return { valid: true, detectedFormat: 'pdf' };
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1000);
}
