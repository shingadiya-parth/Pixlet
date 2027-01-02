import { getFileExtension, inspectMagicBytes } from '../utils/fileValidation';

const HEIC_EXTENSIONS = new Set(['heic', 'heif']);
const HEIC_MIME_TYPES = new Set([
  'image/heic',
  'image/heif',
  'image/heic-sequence',
  'image/heif-sequence',
]);

/**
 * Checks extension, MIME type, and ISO BMFF container magic bytes for HEIC/HEIF photos.
 */
export async function isHeicFile(file: File): Promise<boolean> {
  const ext = getFileExtension(file.name);
  const mime = (file.type || '').toLowerCase();
  if (HEIC_EXTENSIONS.has(ext) || HEIC_MIME_TYPES.has(mime)) {
    return true;
  }
  const magic = await inspectMagicBytes(file);
  return magic === 'heic';
}

/**
 * Lazily loads `heic2any` only when a user uploads a HEIC/HEIF image and decodes it
 * locally in the browser into a standard JPEG or PNG Blob. Zero server uploads.
 */
export async function decodeHeicToBlob(
  file: File,
  outputMime: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.92
): Promise<Blob> {
  const mod = await import('heic2any');
  const heic2any = mod.default ?? (mod as unknown as typeof mod.default);
  if (typeof heic2any !== 'function') {
    throw new Error('HEIC decoder failed to initialize in this browser.');
  }

  const converted = await heic2any({
    blob: file,
    toType: outputMime,
    quality: outputMime === 'image/jpeg' ? Math.max(0.1, Math.min(1, quality)) : undefined,
  });

  const blob = Array.isArray(converted) ? converted[0] : converted;
  if (!(blob instanceof Blob) || blob.size === 0) {
    throw new Error('Could not decode this HEIC/HEIF file. Please check that the file is not corrupted.');
  }
  return blob;
}
