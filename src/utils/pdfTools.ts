// Heavy PDF libraries are loaded dynamically only when a PDF tool action runs.
let pdfjsPromise: Promise<typeof import('pdfjs-dist')> | null = null;
async function loadPdfLib() {
  return import('pdf-lib');
}
async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    ]).then(([lib, workerMod]) => {
      lib.GlobalWorkerOptions.workerSrc = workerMod.default;
      return lib;
    });
  }
  return pdfjsPromise;
}
import { siteConfig } from '../config/site';
import { sanitizeFilename } from './fileValidation';


export interface PdfImageItem {
  id: string;
  file: File;
  url: string;
  name: string;
  width: number;
  height: number;
}

export type PageSizeKey = 'a4' | 'letter' | 'custom';

export interface ImageToPdfOptions {
  pageSize: PageSizeKey;
  customWidthMm: number;
  customHeightMm: number;
  orientation: 'portrait' | 'landscape';
  marginMm: number;
  fitToPage: boolean;
  outputName: string;
}

export interface GeneratedPdfResult {
  blob: Blob;
  bytes: number;
  pageCount: number;
  filename: string;
  validated: boolean;
}

const MM_TO_PT = 72 / 25.4;

function resolvePagePoints(opts: ImageToPdfOptions, PageSizes: typeof import('pdf-lib').PageSizes): [number, number] {
  let base: [number, number];
  if (opts.pageSize === 'letter') {
    base = [PageSizes.Letter[0], PageSizes.Letter[1]];
  } else if (opts.pageSize === 'custom') {
    const w = Math.max(40, Math.min(1000, opts.customWidthMm || 210)) * MM_TO_PT;
    const h = Math.max(40, Math.min(1000, opts.customHeightMm || 297)) * MM_TO_PT;
    base = [w, h];
  } else {
    base = [PageSizes.A4[0], PageSizes.A4[1]];
  }

  const [w, h] = base;
  if (opts.orientation === 'landscape') {
    return [Math.max(w, h), Math.min(w, h)];
  }
  return [Math.min(w, h), Math.max(w, h)];
}

async function fileToEmbeddableJpegOrPng(file: File): Promise<{ bytes: Uint8Array; isPng: boolean }> {
  const mime = file.type.toLowerCase();
  const ab = await file.arrayBuffer();
  const raw = new Uint8Array(ab);
  if (mime === 'image/png' || (raw[0] === 0x89 && raw[1] === 0x50)) {
    return { bytes: raw, isPng: true };
  }
  if (mime === 'image/jpeg' || mime === 'image/jpg' || (raw[0] === 0xff && raw[1] === 0xd8)) {
    return { bytes: raw, isPng: false };
  }
  throw new Error(`Unsupported image encoding in "${file.name}". Please use JPG or PNG files.`);
}

export async function buildPdfFromImages(
  items: PdfImageItem[],
  opts: ImageToPdfOptions
): Promise<GeneratedPdfResult> {
  if (items.length === 0) {
    throw new Error('Add at least one image before creating a PDF.');
  }

  const { PDFDocument, PageSizes } = await loadPdfLib();
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setCreator(siteConfig.name);
  pdfDoc.setProducer(siteConfig.name);

  const [pageW, pageH] = resolvePagePoints(opts, PageSizes);
  const marginPt = Math.max(0, Math.min(50, opts.marginMm)) * MM_TO_PT;
  const usableW = Math.max(20, pageW - marginPt * 2);
  const usableH = Math.max(20, pageH - marginPt * 2);

  for (const item of items) {
    const { bytes, isPng } = await fileToEmbeddableJpegOrPng(item.file);
    const embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
    const page = pdfDoc.addPage([pageW, pageH]);

    const imgW = embedded.width;
    const imgH = embedded.height;

    let drawW = imgW;
    let drawH = imgH;

    if (opts.fitToPage) {
      const scale = Math.min(usableW / imgW, usableH / imgH);
      drawW = imgW * scale;
      drawH = imgH * scale;
    } else if (imgW > usableW || imgH > usableH) {
      const scale = Math.min(usableW / imgW, usableH / imgH);
      drawW = imgW * scale;
      drawH = imgH * scale;
    }

    const x = marginPt + (usableW - drawW) / 2;
    const y = marginPt + (usableH - drawH) / 2;

    page.drawImage(embedded, { x, y, width: drawW, height: drawH });
  }

  const savedBytes = await pdfDoc.save({ useObjectStreams: true });
  const copyBuffer = new Uint8Array(savedBytes);

  // Structural re-parse validation to ensure a valid PDF was written
  const checkDoc = await PDFDocument.load(copyBuffer);
  const validatedPageCount = checkDoc.getPageCount();
  if (validatedPageCount !== items.length) {
    throw new Error('Generated PDF failed page-count validation.');
  }

  const blob = new Blob([copyBuffer], { type: 'application/pdf' });
  const filename = `${sanitizeFilename(opts.outputName, 'raybeans-document')}.pdf`;

  return {
    blob,
    bytes: blob.size,
    pageCount: validatedPageCount,
    filename,
    validated: true,
  };
}

export interface PdfInspection {
  pageCount: number;
  bytes: number;
  title?: string;
}

export async function inspectPdfFile(file: File): Promise<PdfInspection> {
  const buffer = await file.arrayBuffer();
  const data = new Uint8Array(buffer);

  const pdfjsLib = await loadPdfJs();
  const loadingTask = pdfjsLib.getDocument({ data });
  const doc = await loadingTask.promise;
  try {
    const metadata = await doc.getMetadata().catch(() => null);
    const info = metadata?.info as Record<string, unknown> | undefined;
    const rawTitle = typeof info?.Title === 'string' ? info.Title.trim() : undefined;
    return {
      pageCount: doc.numPages,
      bytes: file.size,
      title: rawTitle || undefined,
    };
  } finally {
    await doc.cleanup();
    await loadingTask.destroy();
  }
}

export type CompressionMode = 'rasterize' | 'rewrite';

export interface CompressPdfOptions {
  mode: CompressionMode;
  scale: number;
  jpegQuality: number;
  outputName: string;
  onProgress?: (currentPage: number, totalPages: number) => void;
}

export interface CompressedPdfResult {
  blob: Blob;
  originalBytes: number;
  compressedBytes: number;
  pageCount: number;
  filename: string;
  mode: CompressionMode;
  reductionPercent: number;
  textSelectable: boolean;
}

export async function compressPdfFile(
  file: File,
  opts: CompressPdfOptions
): Promise<CompressedPdfResult> {
  const originalBuffer = await file.arrayBuffer();
  const originalBytes = file.size;
  const { PDFDocument } = await loadPdfLib();

  if (opts.mode === 'rewrite') {
    const srcDoc = await PDFDocument.load(new Uint8Array(originalBuffer), { ignoreEncryption: false });
    const outBytes = await srcDoc.save({ useObjectStreams: true, addDefaultPage: false });
    const outCopy = new Uint8Array(outBytes);
    const verifyDoc = await PDFDocument.load(outCopy);
    const blob = new Blob([outCopy], { type: 'application/pdf' });
    const reductionPercent = Number((((originalBytes - blob.size) / originalBytes) * 100).toFixed(1));

    return {
      blob,
      originalBytes,
      compressedBytes: blob.size,
      pageCount: verifyDoc.getPageCount(),
      filename: `${sanitizeFilename(opts.outputName, 'raybeans-optimized')}.pdf`,
      mode: 'rewrite',
      reductionPercent,
      textSelectable: true,
    };
  }

  const pdfjsLib = await loadPdfJs();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(originalBuffer) });
  const pdfJsDoc = await loadingTask.promise;

  try {
    const pageCount = pdfJsDoc.numPages;
    if (pageCount > siteConfig.limits.maxPdfRenderPages) {
      throw new Error(
        `This PDF has ${pageCount} pages. Page-rendering compression supports up to ${siteConfig.limits.maxPdfRenderPages} pages in browser memory.`
      );
    }

    const outPdf = await PDFDocument.create();
    outPdf.setCreator(siteConfig.name);
    outPdf.setProducer(siteConfig.name);

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable.');

    for (let i = 1; i <= pageCount; i += 1) {
      opts.onProgress?.(i, pageCount);
      const page = await pdfJsDoc.getPage(i);
      const baseViewport = page.getViewport({ scale: 1 });
      const renderViewport = page.getViewport({ scale: opts.scale });

      canvas.width = Math.max(1, Math.round(renderViewport.width));
      canvas.height = Math.max(1, Math.round(renderViewport.height));

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvas, canvasContext: ctx, viewport: renderViewport }).promise;

      const jpgBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error(`Failed to render page ${i}.`))),
          'image/jpeg',
          opts.jpegQuality
        );
      });

      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embedded = await outPdf.embedJpg(jpgBytes);
      const outPage = outPdf.addPage([baseViewport.width, baseViewport.height]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: baseViewport.width,
        height: baseViewport.height,
      });

      page.cleanup();
    }

    canvas.width = 0;
    canvas.height = 0;

    const saved = await outPdf.save({ useObjectStreams: true });
    const outCopy = new Uint8Array(saved);
    const verified = await PDFDocument.load(outCopy);
    const blob = new Blob([outCopy], { type: 'application/pdf' });
    const reductionPercent = Number((((originalBytes - blob.size) / originalBytes) * 100).toFixed(1));

    return {
      blob,
      originalBytes,
      compressedBytes: blob.size,
      pageCount: verified.getPageCount(),
      filename: `${sanitizeFilename(opts.outputName, 'raybeans-compressed')}.pdf`,
      mode: 'rasterize',
      reductionPercent,
      textSelectable: false,
    };
  } finally {
    await pdfJsDoc.cleanup();
    await loadingTask.destroy();
  }
}

/**
 * Merge multiple unencrypted PDF files in exact array order using pdf-lib.
 */
export async function mergePdfFiles(
  files: File[],
  outputName = 'merged-document'
): Promise<GeneratedPdfResult> {
  if (files.length < 2) {
    throw new Error('Add at least two PDF files to merge.');
  }

  const { PDFDocument } = await loadPdfLib();
  const mergedPdf = await PDFDocument.create();
  mergedPdf.setCreator(siteConfig.name);
  mergedPdf.setProducer(siteConfig.name);

  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const srcPdf = await PDFDocument.load(new Uint8Array(buffer), { ignoreEncryption: false });
    const indices = srcPdf.getPageIndices();
    const copiedPages = await mergedPdf.copyPages(srcPdf, indices);
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }

  const saved = await mergedPdf.save({ useObjectStreams: true });
  const copyBuffer = new Uint8Array(saved);
  const check = await PDFDocument.load(copyBuffer);
  const blob = new Blob([copyBuffer], { type: 'application/pdf' });

  return {
    blob,
    bytes: blob.size,
    pageCount: check.getPageCount(),
    filename: `${sanitizeFilename(outputName, 'merged-document')}.pdf`,
    validated: true,
  };
}

/**
 * Parse 1-based page range strings like "1-3, 5, 8-10" into deduplicated 0-based page indices.
 */
export function parsePageRanges(
  raw: string,
  totalPages: number
): { indices: number[]; error?: string } {
  const cleaned = raw.trim();
  if (!cleaned) {
    return { indices: [], error: 'Enter at least one page number or range (for example: 1-3, 5).' };
  }
  const parts = cleaned.split(',').map((s) => s.trim()).filter(Boolean);
  const chosen = new Set<number>();

  for (const part of parts) {
    const rangeMatch = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if (rangeMatch) {
      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      if (start < 1 || end < 1 || start > totalPages || end > totalPages) {
        return {
          indices: [],
          error: `Range "${part}" is outside this PDF's page count (1–${totalPages}).`,
        };
      }
      const lo = Math.min(start, end);
      const hi = Math.max(start, end);
      for (let p = lo; p <= hi; p += 1) {
        chosen.add(p - 1);
      }
      continue;
    }

    const singleMatch = /^(\d+)$/.exec(part);
    if (singleMatch) {
      const pageNum = Number(singleMatch[1]);
      if (pageNum < 1 || pageNum > totalPages) {
        return {
          indices: [],
          error: `Page ${pageNum} does not exist. Enter pages between 1 and ${totalPages}.`,
        };
      }
      chosen.add(pageNum - 1);
      continue;
    }

    return {
      indices: [],
      error: `Invalid page range "${part}". Use numbers and commas like "1-3, 5".`,
    };
  }

  const indices = Array.from(chosen).sort((a, b) => a - b);
  if (indices.length === 0) {
    return { indices: [], error: 'No valid pages selected.' };
  }
  return { indices };
}

/**
 * Extract selected 0-based page indices from a PDF into a new PDF file.
 */
export async function splitPdfFile(
  file: File,
  pageIndices: number[],
  outputName = 'split-document'
): Promise<GeneratedPdfResult> {
  if (pageIndices.length === 0) {
    throw new Error('Select at least one page to extract.');
  }
  const buffer = await file.arrayBuffer();
  const { PDFDocument } = await loadPdfLib();
  const srcPdf = await PDFDocument.load(new Uint8Array(buffer), { ignoreEncryption: false });
  const outPdf = await PDFDocument.create();
  outPdf.setCreator(siteConfig.name);
  outPdf.setProducer(siteConfig.name);

  const copied = await outPdf.copyPages(srcPdf, pageIndices);
  copied.forEach((page) => outPdf.addPage(page));

  const saved = await outPdf.save({ useObjectStreams: true });
  const copyBuffer = new Uint8Array(saved);
  const check = await PDFDocument.load(copyBuffer);
  const blob = new Blob([copyBuffer], { type: 'application/pdf' });

  return {
    blob,
    bytes: blob.size,
    pageCount: check.getPageCount(),
    filename: `${sanitizeFilename(outputName, 'split-document')}.pdf`,
    validated: true,
  };
}
