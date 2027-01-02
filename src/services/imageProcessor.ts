import { siteConfig } from '../config/site';
import { sanitizeFilename } from '../utils/fileValidation';
import {
  applySignatureFilters,
  drawTransformedImage,
  exportVerifiedJpeg,
  loadImageElement,
  renderNameDateCanvas,
  type ImageTransformOptions,
  type NameDateOptions,
  type SignatureFilterOptions,
  type SignatureVisibilityReport,
  type TargetSizeOptions,
} from '../utils/imageProcessor';

export {
  applySignatureFilters,
  drawTransformedImage,
  exportVerifiedJpeg,
  loadImageElement,
  renderNameDateCanvas,
};
export type {
  ImageTransformOptions,
  NameDateOptions,
  SignatureFilterOptions,
  SignatureVisibilityReport,
  TargetSizeOptions,
};

export type UniversalImageFormat = 'jpeg' | 'png' | 'webp' | 'svg' | 'pdf';

export const FORMAT_META: Record<
  UniversalImageFormat,
  { label: string; mime: string; ext: string; supportsQuality: boolean }
> = {
  jpeg: { label: 'JPG', mime: 'image/jpeg', ext: 'jpg', supportsQuality: true },
  png: { label: 'PNG', mime: 'image/png', ext: 'png', supportsQuality: false },
  webp: { label: 'WebP', mime: 'image/webp', ext: 'webp', supportsQuality: true },
  svg: { label: 'SVG', mime: 'image/svg+xml', ext: 'svg', supportsQuality: false },
  pdf: { label: 'PDF', mime: 'application/pdf', ext: 'pdf', supportsQuality: false },
};

export interface WatermarkOptions {
  mode: 'text' | 'logo';
  text: string;
  logoImage?: HTMLImageElement | null;
  color: string;
  opacity: number; // 0.05..1
  fontSize: number; // px relative to canvas
  logoScale: number; // 0.05..0.5 of image width
  rotation: number; // -90..90 degrees
  position:
    | 'top-left'
    | 'top-center'
    | 'top-right'
    | 'center-left'
    | 'center'
    | 'center-right'
    | 'bottom-left'
    | 'bottom-center'
    | 'bottom-right'
    | 'tile';
  margin: number;
}

export interface BackgroundRemoveOptions {
  mode: 'edge-flood' | 'global-color';
  tolerance: number; // 5..140
  feather: number; // 0..40
  targetRgb: [number, number, number] | null; // null => auto sample corners
  replacement: 'transparent' | 'solid';
  replacementColor: string;
  /** Optional API hook for server-side AI segmentation upgrade without changing UI */
  aiApiEndpoint?: string;
}

export interface UpscaleEnhanceOptions {
  scale: 1 | 2 | 3 | 4;
  sharpness: number; // 0..100
  denoise: number; // 0..100
  contrast: number; // -50..80
  saturation: number; // -50..80
  brightness: number; // -40..40
  /** Optional API hook for server-side super-resolution upgrade */
  aiApiEndpoint?: string;
}

export interface BatchProcessOptions {
  format: 'jpeg' | 'png' | 'webp';
  quality: number;
  maxWidth: number; // 0 => keep original width
  targetMaxKb: number; // 0 => ignore target size
}

export interface BatchItemResult {
  name: string;
  outputName: string;
  originalBytes: number;
  outputBytes: number;
  width: number;
  height: number;
  blob: Blob;
  error?: string;
}

function clampDim(value: number): number {
  return Math.max(16, Math.min(siteConfig.limits.maxCanvasDimension, Math.round(value)));
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 255, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function cmToPx(cm: number, dpi = 300): number {
  return Math.max(16, Math.round((cm / 2.54) * dpi));
}

export function pxToCm(px: number, dpi = 300): number {
  return Number(((px * 2.54) / dpi).toFixed(2));
}

/**
 * Load an image from a pasted HTTP(S) URL.
 * Requires the remote host to allow CORS for canvas reading/export.
 */
export async function loadImageFromUrl(rawUrl: string): Promise<{ file: File; img: HTMLImageElement; objectUrl: string }> {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Please paste a valid http:// or https:// image URL.');
  }

  let response: Response;
  try {
    response = await fetch(trimmed, { mode: 'cors' });
  } catch {
    throw new Error(
      'This website blocked direct browser loading (CORS). Download the image first, then drop it here.'
    );
  }
  if (!response.ok) {
    throw new Error(`Could not fetch image (HTTP ${response.status}).`);
  }

  const blob = await response.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error('The pasted URL did not return an image file.');
  }

  const guessedName = trimmed.split('?')[0].split('/').pop() || 'remote-image.png';
  const file = new File([blob], guessedName, { type: blob.type });
  const objectUrl = URL.createObjectURL(blob);
  try {
    const img = await loadImageElement(objectUrl);
    return { file, img, objectUrl };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function canvasToFormatBlob(
  canvas: HTMLCanvasElement,
  format: 'jpeg' | 'png' | 'webp',
  quality = 0.9
): Promise<Blob> {
  const meta = FORMAT_META[format];
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Could not encode ${meta.label} in browser memory.`));
          return;
        }
        resolve(blob);
      },
      meta.mime,
      meta.supportsQuality ? Math.max(0.05, Math.min(1, quality)) : undefined
    );
  });
}

/**
 * Convert an HTMLImageElement into JPG, PNG, WebP, SVG wrapper, or single-page PDF.
 */
export async function convertImageToFormat(
  img: HTMLImageElement,
  baseFilename: string,
  targetFormat: UniversalImageFormat,
  options: {
    quality?: number;
    bgColor?: string;
    maxWidth?: number;
    canvas?: HTMLCanvasElement;
  } = {}
): Promise<{ blob: Blob; filename: string; width: number; height: number; mime: string }> {
  const quality = options.quality ?? 0.9;
  const bgColor = options.bgColor ?? '#ffffff';
  const scale =
    options.maxWidth && options.maxWidth > 0 && img.naturalWidth > options.maxWidth
      ? options.maxWidth / img.naturalWidth
      : 1;

  const width = clampDim(img.naturalWidth * scale);
  const height = clampDim(img.naturalHeight * scale);
  const canvas = options.canvas ?? document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (targetFormat === 'jpeg') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  const safeBase = sanitizeFilename(baseFilename, 'converted');

  if (targetFormat === 'svg') {
    const dataUrl = canvas.toDataURL('image/png');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">\n  <image href="${dataUrl}" width="${width}" height="${height}" />\n</svg>`;
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    return {
      blob,
      filename: `${safeBase}.svg`,
      width,
      height,
      mime: 'image/svg+xml',
    };
  }

  if (targetFormat === 'pdf') {
    const jpegBlob = await canvasToFormatBlob(canvas, 'jpeg', quality);
    const jpegBytes = await jpegBlob.arrayBuffer();
    const { PDFDocument } = await import('pdf-lib');
    const pdfDoc = await PDFDocument.create();
    const embedded = await pdfDoc.embedJpg(jpegBytes);
    const page = pdfDoc.addPage([width, height]);
    page.drawImage(embedded, { x: 0, y: 0, width, height });
    const bytes = await pdfDoc.save();
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
    return {
      blob,
      filename: `${safeBase}.pdf`,
      width,
      height,
      mime: 'application/pdf',
    };
  }

  const blob = await canvasToFormatBlob(canvas, targetFormat, quality);
  return {
    blob,
    filename: `${safeBase}.${FORMAT_META[targetFormat].ext}`,
    width,
    height,
    mime: FORMAT_META[targetFormat].mime,
  };
}

/**
 * Builds a single-page PDF from an image and iteratively tunes JPEG quality (and resolution
 * if needed) so the serialized PDF byte size fits at or under `targetMaxKb` KB.
 * Never falsely reports success if the target cannot be achieved.
 */
export async function buildTargetSizePdfFromImage(
  img: HTMLImageElement,
  baseFilename: string,
  targetMaxKb: number,
  options: {
    bgColor?: string;
    maxWidth?: number;
    canvas?: HTMLCanvasElement;
  } = {}
): Promise<{
  blob: Blob;
  filename: string;
  width: number;
  height: number;
  mime: string;
  quality: number;
  withinTarget: boolean;
}> {
  const targetBytes = Math.max(10, targetMaxKb) * 1024;
  const bgColor = options.bgColor ?? '#ffffff';
  const baseMaxW =
    options.maxWidth && options.maxWidth > 0 && img.naturalWidth > options.maxWidth
      ? options.maxWidth
      : img.naturalWidth;
  const safeBase = sanitizeFilename(baseFilename, 'converted');

  const encodePdfAt = async (
    targetW: number,
    targetH: number,
    q: number,
    targetCanvas: HTMLCanvasElement
  ): Promise<Blob> => {
    targetCanvas.width = targetW;
    targetCanvas.height = targetH;
    const ctx = targetCanvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const jpgBlob = await canvasToFormatBlob(targetCanvas, 'jpeg', q);
    const jpgBytes = await jpgBlob.arrayBuffer();
    const { PDFDocument } = await import('pdf-lib');
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setCreator(siteConfig.name);
    pdfDoc.setProducer(siteConfig.name);
    const embedded = await pdfDoc.embedJpg(jpgBytes);
    const page = pdfDoc.addPage([targetW, targetH]);
    page.drawImage(embedded, { x: 0, y: 0, width: targetW, height: targetH });
    const pdfBytes = await pdfDoc.save({ useObjectStreams: true });
    return new Blob([pdfBytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  };

  const scratch = document.createElement('canvas');
  const scaleFactors = [1, 0.85, 0.72, 0.6, 0.48, 0.38, 0.3, 0.24, 0.18];

  let smallest: { blob: Blob; width: number; height: number; quality: number } | null = null;
  let bestFit: { blob: Blob; width: number; height: number; quality: number } | null = null;

  for (const factor of scaleFactors) {
    const scale = (baseMaxW / img.naturalWidth) * factor;
    const w = clampDim(img.naturalWidth * scale);
    const h = clampDim(img.naturalHeight * scale);
    if (factor < 1 && Math.max(w, h) < 120) break;

    let low = 0.08;
    let high = 0.94;
    let fitAtScale: { blob: Blob; quality: number } | null = null;

    // Fast floor check before running full binary search at this resolution
    const minCandidate = await encodePdfAt(w, h, low, scratch);
    if (!smallest || minCandidate.size < smallest.blob.size) {
      smallest = { blob: minCandidate, width: w, height: h, quality: low };
    }
    if (minCandidate.size > targetBytes) {
      continue;
    }

    fitAtScale = { blob: minCandidate, quality: low };
    for (let step = 0; step < 6; step += 1) {
      const mid = (low + high) / 2;
      const candidate = await encodePdfAt(w, h, mid, scratch);
      if (candidate.size <= targetBytes) {
        fitAtScale = { blob: candidate, quality: mid };
        low = mid;
      } else {
        high = mid;
      }
    }

    bestFit = {
      blob: fitAtScale.blob,
      width: w,
      height: h,
      quality: fitAtScale.quality,
    };
    break;
  }

  const chosen = bestFit ?? smallest!;
  const withinTarget = chosen.blob.size <= targetBytes;

  // Keep preview canvas in sync with the chosen output resolution
  if (options.canvas) {
    options.canvas.width = chosen.width;
    options.canvas.height = chosen.height;
    const pCtx = options.canvas.getContext('2d');
    if (pCtx) {
      pCtx.imageSmoothingEnabled = true;
      pCtx.imageSmoothingQuality = 'high';
      pCtx.fillStyle = bgColor;
      pCtx.fillRect(0, 0, chosen.width, chosen.height);
      pCtx.drawImage(img, 0, 0, chosen.width, chosen.height);
    }
  }

  return {
    blob: chosen.blob,
    filename: `${safeBase}-${Math.round(targetMaxKb)}kb.pdf`,
    width: chosen.width,
    height: chosen.height,
    mime: 'application/pdf',
    quality: chosen.quality,
    withinTarget,
  };
}

/**
 * Draw text or logo watermark with opacity, angle, and 9-grid / tiled positioning.
 */
export function renderWatermarkedImage(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  opts: WatermarkOptions
): void {
  const maxDim = siteConfig.limits.maxCanvasDimension;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const width = clampDim(img.naturalWidth * scale);
  const height = clampDim(img.naturalHeight * scale);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opts.opacity));
  const rad = (opts.rotation * Math.PI) / 180;

  const drawSingleAt = (x: number, y: number, align: CanvasTextAlign, baseline: CanvasTextBaseline) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rad);

    if (opts.mode === 'text' && opts.text.trim()) {
      ctx.font = `700 ${Math.round(opts.fontSize)}px "DM Sans", Arial, sans-serif`;
      ctx.textAlign = align;
      ctx.textBaseline = baseline;
      // Subtle outline for legibility across bright & dark photos
      ctx.lineWidth = Math.max(1.5, opts.fontSize * 0.08);
      ctx.strokeStyle = opts.color.toLowerCase() === '#ffffff' ? 'rgba(15,23,42,0.45)' : 'rgba(255,255,255,0.45)';
      ctx.strokeText(opts.text, 0, 0);
      ctx.fillStyle = opts.color;
      ctx.fillText(opts.text, 0, 0);
    } else if (opts.mode === 'logo' && opts.logoImage) {
      const targetW = Math.max(24, width * opts.logoScale);
      const ratio = opts.logoImage.naturalHeight / Math.max(1, opts.logoImage.naturalWidth);
      const targetH = targetW * ratio;
      let dx = -targetW / 2;
      let dy = -targetH / 2;
      if (align === 'left') dx = 0;
      else if (align === 'right') dx = -targetW;
      if (baseline === 'top') dy = 0;
      else if (baseline === 'bottom') dy = -targetH;
      ctx.drawImage(opts.logoImage, dx, dy, targetW, targetH);
    }

    ctx.restore();
  };

  if (opts.position === 'tile') {
    const stepX = Math.max(160, Math.round(width / 3));
    const stepY = Math.max(140, Math.round(height / 3));
    for (let y = stepY * 0.45; y < height + stepY * 0.5; y += stepY) {
      for (let x = stepX * 0.35; x < width + stepX * 0.5; x += stepX) {
        drawSingleAt(x, y, 'center', 'middle');
      }
    }
  } else {
    const m = Math.max(12, Math.round(opts.margin));
    const [v, h] =
      opts.position === 'center'
        ? ['center', 'center']
        : (opts.position.split('-') as ['top' | 'center' | 'bottom', 'left' | 'center' | 'right']);

    const x = h === 'left' ? m : h === 'right' ? width - m : width / 2;
    const y = v === 'top' ? m : v === 'bottom' ? height - m : height / 2;
    const align: CanvasTextAlign = h === 'left' ? 'left' : h === 'right' ? 'right' : 'center';
    const baseline: CanvasTextBaseline = v === 'top' ? 'top' : v === 'bottom' ? 'bottom' : 'middle';
    drawSingleAt(x, y, align, baseline);
  }

  ctx.restore();
}

/**
 * Sample average RGB color across the four image corners for automatic background detection.
 */
function sampleCornerColor(data: Uint8ClampedArray, width: number, height: number): [number, number, number] {
  const patch = Math.max(2, Math.min(10, Math.floor(Math.min(width, height) * 0.04)));
  const origins = [
    [0, 0],
    [width - patch, 0],
    [0, height - patch],
    [width - patch, height - patch],
  ];
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let count = 0;

  for (const [ox, oy] of origins) {
    for (let y = oy; y < Math.min(height, oy + patch); y += 1) {
      for (let x = ox; x < Math.min(width, ox + patch); x += 1) {
        const idx = (y * width + x) * 4;
        rSum += data[idx];
        gSum += data[idx + 1];
        bSum += data[idx + 2];
        count += 1;
      }
    }
  }
  if (count === 0) return [255, 255, 255];
  return [Math.round(rSum / count), Math.round(gSum / count), Math.round(bSum / count)];
}

/**
 * Client-side edge-seeded flood-fill / chroma background remover.
 * Works instantaneously offline; accepts optional `aiApiEndpoint` hook for future cloud AI.
 */
export function removeImageBackground(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  opts: BackgroundRemoveOptions
): { removedRatio: number; detectedRgb: [number, number, number] } {
  const maxDim = 1600;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const width = clampDim(img.naturalWidth * scale);
  const height = clampDim(img.naturalHeight * scale);
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  const target = opts.targetRgb ?? sampleCornerColor(data, width, height);
  const [tr, tg, tb] = target;

  const tol = Math.max(4, opts.tolerance);
  const feather = Math.max(0, opts.feather);
  const outerTol = tol + feather;
  const outerTolSq = outerTol * outerTol * 3;
  const tolSq = tol * tol * 3;
  const replaceRgb = hexToRgb(opts.replacementColor);

  const colorDistSq = (idx: number) => {
    const dr = data[idx] - tr;
    const dg = data[idx + 1] - tg;
    const db = data[idx + 2] - tb;
    return dr * dr + dg * dg + db * db;
  };

  let removedCount = 0;
  const totalPixels = width * height;

  if (opts.mode === 'edge-flood') {
    const visited = new Uint8Array(totalPixels);
    const alphaMask = new Float32Array(totalPixels);
    alphaMask.fill(1);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const push = (x: number, y: number) => {
      if (x < 0 || x >= width || y < 0 || y >= height) return;
      const p = y * width + x;
      if (visited[p]) return;
      const idx = p * 4;
      const dSq = colorDistSq(idx);
      if (dSq <= outerTolSq) {
        visited[p] = 1;
        if (dSq <= tolSq) {
          alphaMask[p] = 0;
          queue[tail++] = p;
        } else {
          const d = Math.sqrt(dSq);
          const tMin = Math.sqrt(tolSq);
          const tMax = Math.sqrt(outerTolSq);
          alphaMask[p] = Math.max(0, Math.min(1, (d - tMin) / Math.max(1, tMax - tMin)));
        }
      }
    };

    for (let x = 0; x < width; x += 1) {
      push(x, 0);
      push(x, height - 1);
    }
    for (let y = 0; y < height; y += 1) {
      push(0, y);
      push(width - 1, y);
    }

    while (head < tail) {
      const p = queue[head++];
      const x = p % width;
      const y = (p - x) / width;
      push(x - 1, y);
      push(x + 1, y);
      push(x, y - 1);
      push(x, y + 1);
    }

    for (let p = 0; p < totalPixels; p += 1) {
      const keep = alphaMask[p];
      if (keep < 1) {
        const idx = p * 4;
        if (keep < 0.5) removedCount += 1;
        if (opts.replacement === 'transparent') {
          data[idx + 3] = Math.round(data[idx + 3] * keep);
        } else {
          data[idx] = Math.round(data[idx] * keep + replaceRgb[0] * (1 - keep));
          data[idx + 1] = Math.round(data[idx + 1] * keep + replaceRgb[1] * (1 - keep));
          data[idx + 2] = Math.round(data[idx + 2] * keep + replaceRgb[2] * (1 - keep));
          data[idx + 3] = 255;
        }
      }
    }
  } else {
    const tMin = Math.sqrt(tolSq);
    const tMax = Math.sqrt(outerTolSq);
    for (let i = 0; i < data.length; i += 4) {
      const dSq = colorDistSq(i);
      if (dSq <= outerTolSq) {
        const keep =
          dSq <= tolSq ? 0 : Math.max(0, Math.min(1, (Math.sqrt(dSq) - tMin) / Math.max(1, tMax - tMin)));
        if (keep < 0.5) removedCount += 1;
        if (opts.replacement === 'transparent') {
          data[i + 3] = Math.round(data[i + 3] * keep);
        } else {
          data[i] = Math.round(data[i] * keep + replaceRgb[0] * (1 - keep));
          data[i + 1] = Math.round(data[i + 1] * keep + replaceRgb[1] * (1 - keep));
          data[i + 2] = Math.round(data[i + 2] * keep + replaceRgb[2] * (1 - keep));
          data[i + 3] = 255;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  return {
    removedRatio: totalPixels > 0 ? removedCount / totalPixels : 0,
    detectedRgb: target,
  };
}

/**
 * Multi-step high-quality upscale + unsharp mask sharpening + contrast/saturation enhancer.
 */
export function upscaleAndEnhanceCanvas(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  opts: UpscaleEnhanceOptions
): { width: number; height: number; capped: boolean } {
  const maxDim = siteConfig.limits.maxCanvasDimension;
  let targetW = Math.round(img.naturalWidth * opts.scale);
  let targetH = Math.round(img.naturalHeight * opts.scale);
  let capped = false;

  if (Math.max(targetW, targetH) > maxDim) {
    const ratio = maxDim / Math.max(targetW, targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
    capped = true;
  }

  targetW = clampDim(targetW);
  targetH = clampDim(targetH);

  // Progressive 2x stepping preserves edges far better than one giant upscale jump
  let currentSource: CanvasImageSource = img;
  let curW = img.naturalWidth;
  let curH = img.naturalHeight;

  while (curW * 2 < targetW || curH * 2 < targetH) {
    const nextW = Math.min(targetW, curW * 2);
    const nextH = Math.min(targetH, curH * 2);
    const step = document.createElement('canvas');
    step.width = nextW;
    step.height = nextH;
    const sCtx = step.getContext('2d');
    if (!sCtx) break;
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(currentSource, 0, 0, nextW, nextH);
    currentSource = step;
    curW = nextW;
    curH = nextH;
  }

  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context is unavailable.');

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  const contrastVal = 100 + opts.contrast;
  const satVal = 100 + opts.saturation;
  const brightVal = 100 + opts.brightness;
  ctx.filter = `brightness(${brightVal}%) contrast(${contrastVal}%) saturate(${satVal}%)`;
  ctx.drawImage(currentSource, 0, 0, targetW, targetH);
  ctx.filter = 'none';

  // Apply fast 3x3 unsharp-mask / denoise convolution when requested
  if (opts.sharpness > 0 || opts.denoise > 0) {
    const imageData = ctx.getImageData(0, 0, targetW, targetH);
    const src = new Uint8ClampedArray(imageData.data);
    const dst = imageData.data;
    const amount = (opts.sharpness / 100) * 0.9;
    const smooth = (opts.denoise / 100) * 0.35;

    for (let y = 1; y < targetH - 1; y += 1) {
      for (let x = 1; x < targetW - 1; x += 1) {
        const i = (y * targetW + x) * 4;
        const up = i - targetW * 4;
        const down = i + targetW * 4;
        const left = i - 4;
        const right = i + 4;

        for (let c = 0; c < 3; c += 1) {
          const center = src[i + c];
          const avg = (src[up + c] + src[down + c] + src[left + c] + src[right + c]) * 0.25;
          let val = center;
          if (smooth > 0) {
            val = val * (1 - smooth) + avg * smooth;
          }
          if (amount > 0) {
            val = val + (val - avg) * amount * 1.4;
          }
          dst[i + c] = Math.max(0, Math.min(255, Math.round(val)));
        }
      }
    }
    ctx.putImageData(imageData, 0, 0);
  }

  return { width: targetW, height: targetH, capped };
}

/**
 * Client-side OCR powered by Tesseract.js WebAssembly worker.
 */
export async function extractTextFromImage(
  file: File,
  lang: string,
  onProgress?: (status: string, progress: number) => void
): Promise<{ text: string; confidence: number }> {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker(lang, 1, {
    logger: (m) => {
      if (onProgress && typeof m.progress === 'number') {
        onProgress(m.status || 'Recognizing text…', Math.round(m.progress * 100));
      }
    },
  });
  try {
    const result = await worker.recognize(file);
    return {
      text: result.data.text.trim(),
      confidence: Math.round(result.data.confidence),
    };
  } finally {
    await worker.terminate();
  }
}

/**
 * Batch convert/compress/resize up to 10 images and bundle into a downloadable ZIP archive.
 */
export async function processBatchImagesToZip(
  files: File[],
  opts: BatchProcessOptions,
  onProgress?: (done: number, total: number, currentName: string) => void
): Promise<{ zipBlob: Blob; results: BatchItemResult[]; totalOriginal: number; totalOutput: number }> {
  const batch = files.slice(0, 10);
  const { default: JSZip } = await import('jszip');
  const zip = new JSZip();
  const results: BatchItemResult[] = [];
  const canvas = document.createElement('canvas');
  let totalOriginal = 0;
  let totalOutput = 0;

  for (let idx = 0; idx < batch.length; idx += 1) {
    const file = batch[idx];
    totalOriginal += file.size;
    onProgress?.(idx, batch.length, file.name);
    const url = URL.createObjectURL(file);

    try {
      const img = await loadImageElement(url);
      const scale =
        opts.maxWidth > 0 && img.naturalWidth > opts.maxWidth
          ? opts.maxWidth / img.naturalWidth
          : 1;
      const w = clampDim(img.naturalWidth * scale);
      const h = clampDim(img.naturalHeight * scale);
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');

      if (opts.format === 'jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.clearRect(0, 0, w, h);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);

      let blob: Blob;
      if (opts.format === 'jpeg' && opts.targetMaxKb > 0) {
        const fitted = await exportVerifiedJpeg(canvas, file.name, {
          quality: opts.quality,
          maxKb: opts.targetMaxKb,
          autoFit: true,
        });
        blob = fitted.blob;
      } else {
        blob = await canvasToFormatBlob(canvas, opts.format, opts.quality);
      }

      const outName = `${sanitizeFilename(file.name, `image-${idx + 1}`)}-${idx + 1}.${FORMAT_META[opts.format].ext}`;
      zip.file(outName, blob);
      totalOutput += blob.size;
      results.push({
        name: file.name,
        outputName: outName,
        originalBytes: file.size,
        outputBytes: blob.size,
        width: w,
        height: h,
        blob,
      });
    } catch (err) {
      results.push({
        name: file.name,
        outputName: '',
        originalBytes: file.size,
        outputBytes: 0,
        width: 0,
        height: 0,
        blob: new Blob(),
        error: err instanceof Error ? err.message : 'Failed to process image',
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  onProgress?.(batch.length, batch.length, 'Creating ZIP archive…');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return { zipBlob, results, totalOriginal, totalOutput };
}

/**
 * Render an SVG markup string to a downloadable SVG or PNG Blob at exact pixel size.
 */
export async function exportSvgMarkup(
  svgMarkup: string,
  format: 'svg' | 'png',
  sizePx = 512
): Promise<Blob> {
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  if (format === 'svg') return svgBlob;

  const url = URL.createObjectURL(svgBlob);
  try {
    const img = await loadImageElement(url);
    const canvas = document.createElement('canvas');
    canvas.width = sizePx;
    canvas.height = sizePx;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.clearRect(0, 0, sizePx, sizePx);
    ctx.drawImage(img, 0, 0, sizePx, sizePx);
    return await canvasToFormatBlob(canvas, 'png', 1);
  } finally {
    URL.revokeObjectURL(url);
  }
}
