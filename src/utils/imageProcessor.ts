import { siteConfig } from '../config/site';
import type { VerifiedImageOutput } from '../types';
import { formatBytes, sanitizeFilename } from './fileValidation';

export interface ImageTransformOptions {
  width: number;
  height: number;
  zoom: number; // >= 1
  rotation: number; // degrees: 0, 90, 180, 270 or free angle
  offsetX: number; // normalized -1..1
  offsetY: number; // normalized -1..1
  background?: string;
}

export interface TargetSizeOptions {
  quality: number; // 0.05..1
  minKb?: number;
  maxKb?: number;
  autoFit: boolean;
}

export interface SignatureFilterOptions {
  grayscale: boolean;
  whiteBackground: boolean;
  brightness: number; // -100..100
  contrast: number; // -100..100
  threshold: number; // 0 (off) or 80..245
}

export interface SignatureVisibilityReport {
  darkPixelRatio: number; // 0..1
  readable: boolean;
  warning?: string;
}

export interface NameDateOptions {
  fullName: string;
  dateText: string;
  fontFamily: 'Arial, sans-serif' | 'Georgia, serif' | '"IBM Plex Mono", monospace';
  fontSize: number;
  textColor: string;
  bandColor: string;
  alignment: 'left' | 'center' | 'right';
  position: 'bottom' | 'top';
  paddingY: number;
  quality: number;
}

export async function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode this image. The file may be corrupted or unsupported.'));
    img.src = src;
  });
}

function clampDimensions(width: number, height: number): { width: number; height: number } {
  const max = siteConfig.limits.maxCanvasDimension;
  const safeW = Math.max(16, Math.min(max, Math.round(width)));
  const safeH = Math.max(16, Math.min(max, Math.round(height)));
  return { width: safeW, height: safeH };
}

export function drawTransformedImage(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  opts: ImageTransformOptions
): void {
  const { width, height } = clampDimensions(opts.width, opts.height);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.');

  ctx.fillStyle = opts.background ?? '#ffffff';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const rad = (opts.rotation * Math.PI) / 180;
  const sin = Math.abs(Math.sin(rad));
  const cos = Math.abs(Math.cos(rad));
  const rotatedW = img.naturalWidth * cos + img.naturalHeight * sin;
  const rotatedH = img.naturalWidth * sin + img.naturalHeight * cos;

  // Cover scale fills the target frame without accidental blank margins at zoom = 1
  const baseScale = Math.max(width / rotatedW, height / rotatedH);
  const scale = baseScale * Math.max(0.5, opts.zoom);

  const panX = opts.offsetX * (width * 0.5);
  const panY = opts.offsetY * (height * 0.5);

  ctx.translate(width / 2 + panX, height / 2 + panY);
  ctx.rotate(rad);
  ctx.scale(scale, scale);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  ctx.restore();
}

export function applySignatureFilters(
  canvas: HTMLCanvasElement,
  filters: SignatureFilterOptions
): SignatureVisibilityReport {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  const { width, height } = canvas;
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;

  const brightnessOffset = (filters.brightness / 100) * 255;
  const c = filters.contrast * 2.55;
  const contrastFactor = (259 * (c + 255)) / (255 * (259 - c));

  let darkPixels = 0;
  const totalPixels = width * height;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (filters.grayscale || filters.whiteBackground || filters.threshold > 0) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (filters.grayscale) {
        r = lum;
        g = lum;
        b = lum;
      }
    }

    // Apply brightness & contrast
    r = contrastFactor * (r + brightnessOffset - 128) + 128;
    g = contrastFactor * (g + brightnessOffset - 128) + 128;
    b = contrastFactor * (b + brightnessOffset - 128) + 128;

    r = Math.max(0, Math.min(255, r));
    g = Math.max(0, Math.min(255, g));
    b = Math.max(0, Math.min(255, b));

    const lumAfter = 0.299 * r + 0.587 * g + 0.114 * b;

    if (filters.threshold > 0) {
      if (lumAfter >= filters.threshold) {
        r = 255;
        g = 255;
        b = 255;
      } else {
        // Darken ink cleanly while preserving subtle smoothness near edges
        const inkFactor = Math.max(0.08, lumAfter / filters.threshold);
        const shade = Math.round(inkFactor * 55);
        r = shade;
        g = shade;
        b = filters.grayscale ? shade : Math.min(80, shade + 24);
      }
    } else if (filters.whiteBackground) {
      // Softly push light paper tint toward pure white without destroying faint strokes
      if (lumAfter > 195) {
        const push = Math.min(1, (lumAfter - 195) / 45);
        r = r + (255 - r) * push;
        g = g + (255 - g) * push;
        b = b + (255 - b) * push;
      }
    }

    data[i] = Math.round(r);
    data[i + 1] = Math.round(g);
    data[i + 2] = Math.round(b);
    data[i + 3] = 255;

    const finalLum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (finalLum < 165) {
      darkPixels += 1;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  const darkPixelRatio = totalPixels > 0 ? darkPixels / totalPixels : 0;
  if (darkPixelRatio < 0.004) {
    return {
      darkPixelRatio,
      readable: false,
      warning:
        'Signature looks nearly blank. Lower threshold or brightness in Advanced settings so your ink shows clearly.',
    };
  }
  if (darkPixelRatio > 0.65) {
    return {
      darkPixelRatio,
      readable: false,
      warning:
        'Most of the image turned dark. Raise threshold or brightness in Advanced settings so the background stays white.',
    };
  }
  return { darkPixelRatio, readable: true };
}

export function renderNameDateCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  opts: NameDateOptions
): void {
  const maxWidth = 1400;
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const imgW = Math.round(img.naturalWidth * scale);
  const imgH = Math.round(img.naturalHeight * scale);

  const hasName = opts.fullName.trim().length > 0;
  const hasDate = opts.dateText.trim().length > 0;
  const lines: string[] = [];
  if (hasName) lines.push(opts.fullName.trim());
  if (hasDate) lines.push(opts.dateText.trim());

  const lineHeight = Math.round(opts.fontSize * 1.28);
  const stripHeight = lines.length > 0 ? lines.length * lineHeight + opts.paddingY * 2 : 0;

  canvas.width = imgW;
  canvas.height = imgH + stripHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const imageY = opts.position === 'top' ? stripHeight : 0;
  const stripY = opts.position === 'top' ? 0 : imgH;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, imageY, imgW, imgH);

  if (stripHeight > 0) {
    ctx.fillStyle = opts.bandColor;
    ctx.fillRect(0, stripY, canvas.width, stripHeight);

    ctx.fillStyle = opts.textColor;
    ctx.font = `600 ${opts.fontSize}px ${opts.fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = opts.alignment;

    const sidePadding = Math.max(18, Math.round(imgW * 0.04));
    const textX =
      opts.alignment === 'left'
        ? sidePadding
        : opts.alignment === 'right'
        ? imgW - sidePadding
        : imgW / 2;

    lines.forEach((line, idx) => {
      const textY = stripY + opts.paddingY + lineHeight * (idx + 0.5);
      ctx.fillText(line, textX, textY, imgW - sidePadding * 2);
    });
  }
}

function canvasToJpegBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const q = Math.max(0.05, Math.min(1, quality));
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode JPG image in browser memory.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      q
    );
  });
}

async function readActualImageDimensions(blob: Blob): Promise<{ width: number; height: number }> {
  const url = URL.createObjectURL(blob);
  try {
    const decoded = await loadImageElement(url);
    return { width: decoded.naturalWidth, height: decoded.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Generates a verified JPG output matching target pixel dimensions and KB range.
 * Never falsely reports success when the requested KB range cannot be achieved.
 */
export async function exportVerifiedJpeg(
  canvas: HTMLCanvasElement,
  baseFilename: string,
  opts: TargetSizeOptions
): Promise<VerifiedImageOutput> {
  const minBytes = opts.minKb && opts.minKb > 0 ? opts.minKb * 1024 : undefined;
  const maxBytes = opts.maxKb && opts.maxKb > 0 ? opts.maxKb * 1024 : undefined;

  let chosenQuality = opts.quality;
  let blob = await canvasToJpegBlob(canvas, chosenQuality);

  if (opts.autoFit && (minBytes !== undefined || maxBytes !== undefined)) {
    let low = 0.08;
    let high = 0.99;
    let bestBlob = blob;
    let bestQuality = chosenQuality;

    // Binary search for highest quality fitting <= maxBytes (and >= minBytes if set)
    for (let step = 0; step < 9; step += 1) {
      const mid = (low + high) / 2;
      const candidate = await canvasToJpegBlob(canvas, mid);

      const aboveMin = minBytes === undefined || candidate.size >= minBytes;
      const belowMax = maxBytes === undefined || candidate.size <= maxBytes;

      if (aboveMin && belowMax) {
        bestBlob = candidate;
        bestQuality = mid;
        low = mid; // Try higher quality while staying within max
      } else if (!belowMax) {
        high = mid;
        if (bestBlob.size > (maxBytes ?? Infinity) && candidate.size < bestBlob.size) {
          bestBlob = candidate;
          bestQuality = mid;
        }
      } else {
        low = mid;
        if (bestBlob.size < (minBytes ?? 0) && candidate.size > bestBlob.size) {
          bestBlob = candidate;
          bestQuality = mid;
        }
      }
    }

    // Re-check extremes if not yet inside target range
    if (
      (maxBytes !== undefined && bestBlob.size > maxBytes) ||
      (minBytes !== undefined && bestBlob.size < minBytes)
    ) {
      const qMin = await canvasToJpegBlob(canvas, 0.05);
      const qMax = await canvasToJpegBlob(canvas, 1.0);
      if (maxBytes !== undefined && bestBlob.size > maxBytes && qMin.size < bestBlob.size) {
        bestBlob = qMin;
        bestQuality = 0.05;
      } else if (minBytes !== undefined && bestBlob.size < minBytes && qMax.size > bestBlob.size) {
        bestBlob = qMax;
        bestQuality = 1.0;
      }
    }

    blob = bestBlob;
    chosenQuality = bestQuality;
  }

  // Re-decode the generated blob to verify its actual output dimensions
  const actualDims = await readActualImageDimensions(blob);
  const actualBytes = blob.size;
  const actualKb = Number((actualBytes / 1024).toFixed(1));

  const withinMin = minBytes === undefined || actualBytes >= minBytes;
  const withinMax = maxBytes === undefined || actualBytes <= maxBytes;
  const dimsMatch = actualDims.width === canvas.width && actualDims.height === canvas.height;
  const withinTargetRange = withinMin && withinMax && dimsMatch;

  let message = `Verified ${actualDims.width} × ${actualDims.height} px · ${formatBytes(actualBytes)} JPG ready.`;
  if (!dimsMatch) {
    message = `Output dimensions (${actualDims.width} × ${actualDims.height} px) did not match requested (${canvas.width} × ${canvas.height} px).`;
  } else if (!withinMax && opts.maxKb) {
    message = `Actual size is ${actualKb} KB, above your ${opts.maxKb} KB limit even at ${Math.round(chosenQuality * 100)}% JPG quality. Try smaller pixel dimensions or stronger cropping.`;
  } else if (!withinMin && opts.minKb) {
    message = `Actual size is ${actualKb} KB, below your ${opts.minKb} KB minimum even at ${Math.round(chosenQuality * 100)}% JPG quality. A simple photo or small dimensions naturally compress smaller than ${opts.minKb} KB.`;
  }

  const filename = `${sanitizeFilename(baseFilename)}-${actualDims.width}x${actualDims.height}.jpg`;
  const url = URL.createObjectURL(blob);

  return {
    blob,
    url,
    width: actualDims.width,
    height: actualDims.height,
    bytes: actualBytes,
    kb: actualKb,
    quality: chosenQuality,
    format: 'image/jpeg',
    filename,
    targetMinKb: opts.minKb,
    targetMaxKb: opts.maxKb,
    withinTargetRange,
    message,
  };
}
