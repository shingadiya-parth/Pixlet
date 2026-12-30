import { describe, expect, it } from 'vitest';
import { formatBytes, getFileExtension, sanitizeFilename, validateImageFile, validatePdfFile } from '../utils/fileValidation';

describe('fileValidation', () => {
  it('formats byte counts cleanly', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(formatBytes(1024 * 1024 * 1.5)).toBe('1.50 MB');
  });

  it('sanitizes unsafe filenames', () => {
    expect(sanitizeFilename('../../my weird photo!!.jpg')).toBe('my-weird-photo');
    expect(sanitizeFilename('...')).toBe('raybeans-output');
  });

  it('extracts lowercase extensions', () => {
    expect(getFileExtension('scan.PDF')).toBe('pdf');
    expect(getFileExtension('noext')).toBe('');
  });

  it('rejects HEIC files with actionable explanation', async () => {
    const file = new File([new Uint8Array([0, 0, 0, 24])], 'IMG_001.HEIC', { type: 'image/heic' });
    const res = await validateImageFile(file);
    expect(res.valid).toBe(false);
    expect(res.isHeic).toBe(true);
  });

  it('rejects spoofed JPG file with invalid header bytes', async () => {
    const file = new File(['not a real image'], 'fake.jpg', { type: 'image/jpeg' });
    const res = await validateImageFile(file);
    expect(res.valid).toBe(false);
  });

  it('accepts valid PDF header bytes', async () => {
    const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    const file = new File([pdfBytes], 'sample.pdf', { type: 'application/pdf' });
    const res = await validatePdfFile(file);
    expect(res.valid).toBe(true);
  });
});
