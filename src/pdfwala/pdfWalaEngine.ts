import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  PageBreak,
  Paragraph,
  TextRun,
} from 'docx';
import { PDFDocument, rgb, StandardFonts, type PDFImage } from 'pdf-lib';
import { pdfjsLib } from './pdfjsLoader';

export { pdfjsLib };

export const PDF_WALA_MAX_BYTES = 200 * 1024 * 1024; // 200 MB

export type ProgressFn = (percent: number, label: string) => void;

export interface PdfWalaResult {
  blob: Blob;
  filename: string;
  originalBytes: number;
  outputBytes: number;
  summary: string;
  pageCount?: number;
}

export interface TextAnnotation {
  id: string;
  type: 'text';
  page: number; // 1-indexed
  xPct: number; // 0..1 relative to page width
  yPct: number; // 0..1 relative to page height (top-left)
  text: string;
  fontSize: number; // pt
  color: string; // hex #RRGGBB
  bold: boolean;
}

export interface ImageAnnotation {
  id: string;
  type: 'image' | 'signature';
  page: number; // 1-indexed
  xPct: number; // 0..1
  yPct: number; // 0..1
  wPct: number; // 0..1
  hPct: number; // 0..1
  dataUrl: string;
}

export type PdfAnnotation = TextAnnotation | ImageAnnotation;

const pageCountCache = new WeakMap<File, number>();

/**
 * Time-budgeted frame yielder: avoids per-page 4ms-15ms setTimeout clamping overhead
 * while still yielding smoothly every ~32ms so the browser UI and progress bar stay responsive.
 */
function createScheduler(onProgress: ProgressFn) {
  let lastYield = performance.now();
  let lastReport = 0;

  const nextFrame = () =>
    new Promise<void>((resolve) => {
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => resolve());
      } else {
        setTimeout(resolve, 0);
      }
    });

  return {
    async step(percent: number, label: string, forceReport = false) {
      const now = performance.now();
      if (forceReport || percent >= 100 || now - lastReport >= 45) {
        onProgress(percent, label);
        lastReport = now;
      }
      if (now - lastYield >= 32) {
        await nextFrame();
        lastYield = performance.now();
      }
    },
  };
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, idx)).toFixed(2))} ${units[i(idx)]}`;
}

function i(idx: number): number {
  return idx;
}

function baseFileName(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b) reject(new Error('Failed to encode rendered page image.'));
        else resolve(b);
      },
      mime,
      quality
    );
  });
}

function decodeDataUrlToBytes(dataUrl: string): { bytes: Uint8Array; isPng: boolean } {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) {
    throw new Error('Invalid image data.');
  }
  const header = dataUrl.slice(0, commaIdx);
  const isPng = header.includes('image/png');
  const base64 = dataUrl.slice(commaIdx + 1);
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let idx = 0; idx < len; idx++) {
    bytes[idx] = binary.charCodeAt(idx);
  }
  return { bytes, isPng };
}

export async function inspectPdfPageCount(file: File): Promise<number> {
  const cached = pageCountCache.get(file);
  if (cached !== undefined) return cached;

  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({
    data,
    disableAutoFetch: true,
    disableStream: true,
    verbosity: 0,
  }).promise;
  const count = pdf.numPages;
  await pdf.cleanup();
  pageCountCache.set(file, count);
  return count;
}

/**
 * 1. PDF to Word (.docx) with parallel page text extraction + layout, heading, bold/italic, and alignment preservation
 */
export async function convertPdfToWord(
  file: File,
  onProgress: ProgressFn
): Promise<PdfWalaResult> {
  const sched = createScheduler(onProgress);
  await sched.step(8, 'Loading PDF document...', true);

  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
  const totalPages = pdf.numPages;
  pageCountCache.set(file, totalPages);

  interface SpanItem {
    x: number;
    w: number;
    text: string;
    fontSize: number;
    bold: boolean;
    italic: boolean;
  }

  const docParagraphs: Paragraph[] = [];
  const BATCH_SIZE = 4;

  for (let startPage = 1; startPage <= totalPages; startPage += BATCH_SIZE) {
    const endPage = Math.min(totalPages, startPage + BATCH_SIZE - 1);
    const pageNums: number[] = [];
    for (let p = startPage; p <= endPage; p++) pageNums.push(p);

    const extractedBatch = await Promise.all(
      pageNums.map(async (p) => {
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 1.0 });
        const textContent = await page.getTextContent();
        page.cleanup();
        return { p, pageWidth: viewport.width, items: textContent.items };
      })
    );

    for (const { p, pageWidth, items } of extractedBatch) {
      await sched.step(
        12 + Math.round((p / totalPages) * 72),
        `Converting page ${p} of ${totalPages}...`
      );

      const lineMap = new Map<number, SpanItem[]>();

      for (let k = 0; k < items.length; k++) {
        const raw = items[k];
        if (!('str' in raw) || !raw.str) continue;
        const str = raw.str;
        if (str.length === 0) continue;

        const t = raw.transform;
        const fontSize = Math.max(8, Math.round(Math.hypot(t[0], t[1]) || t[3] || 11));
        const x = t[4];
        const bandStep = Math.max(3, fontSize * 0.35);
        const yBand = Math.round(t[5] / bandStep) * bandStep;
        const fontName = ('fontName' in raw ? String(raw.fontName) : '').toLowerCase();
        const bold = /bold|black|heavy|semibold|demi|700|800/.test(fontName);
        const italic = /italic|oblique/.test(fontName);

        let bucket = lineMap.get(yBand);
        if (!bucket) {
          bucket = [];
          lineMap.set(yBand, bucket);
        }
        bucket.push({
          x,
          w: raw.width || 0,
          text: str,
          fontSize,
          bold,
          italic,
        });
      }

      const sortedLines = Array.from(lineMap.entries())
        .sort((a, b) => b[0] - a[0])
        .map(([y, spans]) => ({
          y,
          spans: spans.sort((a, b) => a.x - b.x),
        }));

      if (sortedLines.length === 0) {
        docParagraphs.push(
          new Paragraph({
            children: [
              new TextRun({
                text: `[Page ${p} contains no selectable text — scanned image page]`,
                italics: true,
                color: '64748B',
                size: 20,
              }),
            ],
            spacing: { after: 160 },
          })
        );
      } else {
        let prevY: number | null = null;

        for (let li = 0; li < sortedLines.length; li++) {
          const line = sortedLines[li];
          let hasContent = false;
          let maxFont = 8;
          let allBold = true;

          for (let si = 0; si < line.spans.length; si++) {
            const sp = line.spans[si];
            if (!hasContent && sp.text.trim().length > 0) hasContent = true;
            if (sp.fontSize > maxFont) maxFont = sp.fontSize;
            if (!sp.bold) allBold = false;
          }
          if (!hasContent) continue;

          const firstX = line.spans[0].x;
          const lastSpan = line.spans[line.spans.length - 1];
          const lineEnd = lastSpan.x + lastSpan.w;
          const lineCenter = (firstX + lineEnd) / 2;

          let alignment: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.LEFT;
          if (
            lineEnd - firstX < pageWidth * 0.72 &&
            Math.abs(lineCenter - pageWidth / 2) < pageWidth * 0.08
          ) {
            alignment = AlignmentType.CENTER;
          } else if (firstX > pageWidth * 0.55 && lineEnd > pageWidth * 0.8) {
            alignment = AlignmentType.RIGHT;
          }

          const verticalGap = prevY !== null ? Math.max(0, prevY - line.y) : 0;
          const spacingBefore = verticalGap > maxFont * 1.9 ? 180 : 0;
          prevY = line.y;

          const runs: TextRun[] = [];
          for (let i = 0; i < line.spans.length; i++) {
            const sp = line.spans[i];
            const prev = i > 0 ? line.spans[i - 1] : null;
            let prefix = '';
            if (prev) {
              const gap = sp.x - (prev.x + prev.w);
              if (gap > sp.fontSize * 1.8) prefix = '\t';
              else if (
                gap > sp.fontSize * 0.18 &&
                !prev.text.endsWith(' ') &&
                !sp.text.startsWith(' ')
              ) {
                prefix = ' ';
              }
            }
            runs.push(
              new TextRun({
                text: prefix + sp.text,
                bold: sp.bold || maxFont >= 16,
                italics: sp.italic,
                size: Math.min(48, Math.max(16, Math.round(sp.fontSize * 2))),
                font: 'Calibri',
              })
            );
          }

          const heading =
            maxFont >= 20
              ? HeadingLevel.HEADING_1
              : maxFont >= 16
                ? HeadingLevel.HEADING_2
                : maxFont >= 13.5 && allBold
                  ? HeadingLevel.HEADING_3
                  : undefined;

          docParagraphs.push(
            new Paragraph({
              heading,
              alignment,
              children: runs,
              spacing: {
                before: heading ? 220 : spacingBefore,
                after: heading ? 110 : 75,
                line: 276,
              },
            })
          );
        }
      }

      if (p < totalPages) {
        docParagraphs.push(new Paragraph({ children: [new PageBreak()] }));
      }
    }
  }

  await pdf.cleanup();

  await sched.step(90, 'Building editable Word (.docx) file...', true);

  const docx = new Document({
    creator: 'PDF Wala',
    title: baseFileName(file.name),
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, right: 900, bottom: 900, left: 900 },
          },
        },
        children: docParagraphs,
      },
    ],
  });

  const blob = await Packer.toBlob(docx);
  onProgress(100, 'Complete!');

  return {
    blob,
    filename: `${baseFileName(file.name)}.docx`,
    originalBytes: file.size,
    outputBytes: blob.size,
    pageCount: totalPages,
    summary: `Converted ${totalPages} page${totalPages === 1 ? '' : 's'} into an editable Word (.docx) document with preserved headings and alignment.`,
  };
}

/**
 * 2. Merge multiple PDFs losslessly with prefetched ArrayBuffers
 */
export async function mergePdfFiles(
  files: File[],
  onProgress: ProgressFn
): Promise<PdfWalaResult> {
  if (files.length < 2) {
    throw new Error('Please upload at least 2 PDF files to merge.');
  }

  const sched = createScheduler(onProgress);
  await sched.step(8, 'Initializing merged PDF...', true);

  const merged = await PDFDocument.create();
  let totalPages = 0;

  let nextBufferPromise: Promise<ArrayBuffer> | null = files[0].arrayBuffer();

  for (let i = 0; i < files.length; i++) {
    await sched.step(
      12 + Math.round(((i + 0.5) / files.length) * 76),
      `Merging file ${i + 1} of ${files.length} (${files[i].name})...`,
      true
    );

    const buf = await nextBufferPromise!;
    nextBufferPromise = i + 1 < files.length ? files[i + 1].arrayBuffer() : null;

    const src = await PDFDocument.load(buf, { ignoreEncryption: true });
    const indices = src.getPageIndices();
    const copied = await merged.copyPages(src, indices);
    for (let c = 0; c < copied.length; c++) {
      merged.addPage(copied[c]);
    }
    totalPages += indices.length;
  }

  await sched.step(94, 'Saving combined PDF...', true);
  const saved = await merged.save({ useObjectStreams: true });
  const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
  const originalBytes = files.reduce((sum, f) => sum + f.size, 0);

  onProgress(100, 'Complete!');
  return {
    blob,
    filename: `${baseFileName(files[0].name)}-merged.pdf`,
    originalBytes,
    outputBytes: blob.size,
    pageCount: totalPages,
    summary: `Merged ${files.length} PDF files (${totalPages} total pages) losslessly.`,
  };
}

/**
 * 3. Compress PDF (Balanced / Extreme / High Quality)
 * Uses double-buffered { alpha: false } canvases so page rendering overlaps with JPEG compression & PDF embedding.
 */
export async function compressPdfFile(
  file: File,
  level: 'low' | 'recommended' | 'extreme',
  onProgress: ProgressFn
): Promise<PdfWalaResult> {
  const sched = createScheduler(onProgress);
  await sched.step(8, 'Reading PDF structure...', true);

  const rawBytes = new Uint8Array(await file.arrayBuffer());

  // 1. Lossless object-stream optimization
  const losslessDoc = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
  const losslessBytes = await losslessDoc.save({ useObjectStreams: true });

  const scale = level === 'low' ? 1.45 : level === 'extreme' ? 0.85 : 1.15;
  const quality = level === 'low' ? 0.84 : level === 'extreme' ? 0.45 : 0.65;

  // Hand rawBytes directly to pdf.js without creating a second 200 MB copy
  const pdf = await pdfjsLib.getDocument({ data: rawBytes, verbosity: 0 }).promise;
  const totalPages = pdf.numPages;
  pageCountCache.set(file, totalPages);

  const rasterDoc = await PDFDocument.create();

  // Double-buffered reusable canvases (alpha: false skips expensive transparent buffer clearing)
  const canvases = [document.createElement('canvas'), document.createElement('canvas')];
  const ctxs = canvases.map((c) => {
    const ctx = c.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Browser Canvas 2D context unavailable.');
    return ctx;
  });

  let pendingEncode: Promise<void> | null = null;

  for (let p = 1; p <= totalPages; p++) {
    await sched.step(
      14 + Math.round((p / totalPages) * 76),
      `Compressing page ${p} of ${totalPages}...`
    );

    const bufIdx = (p - 1) & 1;
    const canvas = canvases[bufIdx];
    const ctx = ctxs[bufIdx];

    const page = await pdf.getPage(p);
    const origVp = page.getViewport({ scale: 1.0 });
    const renderVp = page.getViewport({ scale });

    const w = Math.max(1, Math.round(renderVp.width));
    const h = Math.max(1, Math.round(renderVp.height));
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;
    page.cleanup();

    // Ensure previous page finished embedding in exact page order before queuing this page
    if (pendingEncode) await pendingEncode;

    const pageW = origVp.width;
    const pageH = origVp.height;
    pendingEncode = (async () => {
      const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
      const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
      const embedded = await rasterDoc.embedJpg(jpgBytes);
      const outPage = rasterDoc.addPage([pageW, pageH]);
      outPage.drawImage(embedded, {
        x: 0,
        y: 0,
        width: pageW,
        height: pageH,
      });
    })();
  }

  if (pendingEncode) await pendingEncode;

  await pdf.cleanup();
  await sched.step(94, 'Selecting smallest optimized output...', true);

  const rasterBytes = await rasterDoc.save({ useObjectStreams: true });
  const bestBytes =
    rasterBytes.byteLength < losslessBytes.byteLength ? rasterBytes : losslessBytes;
  const blob = new Blob([new Uint8Array(bestBytes)], { type: 'application/pdf' });

  const savedPct =
    file.size > blob.size
      ? Math.round(((file.size - blob.size) / file.size) * 100)
      : 0;

  onProgress(100, 'Complete!');
  return {
    blob,
    filename: `${baseFileName(file.name)}-compressed.pdf`,
    originalBytes: file.size,
    outputBytes: blob.size,
    pageCount: totalPages,
    summary:
      savedPct > 0
        ? `Reduced PDF size by ${savedPct}% (${formatFileSize(file.size)} → ${formatFileSize(blob.size)}).`
        : `Optimized PDF object streams (${formatFileSize(blob.size)}).`,
  };
}

/**
 * 4. Apply Text, Image, and Signature annotations onto a real PDF with pdf-lib
 * Uses direct base64 decoding + embedded image caching for instant export.
 */
export async function exportEditedPdf(
  file: File,
  annotations: PdfAnnotation[],
  onProgress: ProgressFn
): Promise<PdfWalaResult> {
  const sched = createScheduler(onProgress);
  await sched.step(12, 'Loading original PDF...', true);

  const origBytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(origBytes, { ignoreEncryption: true });
  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const totalPages = pdfDoc.getPageCount();
  const imageCache = new Map<string, PDFImage>();

  for (let i = 0; i < annotations.length; i++) {
    const ann = annotations[i];
    await sched.step(
      20 + Math.round(((i + 1) / Math.max(1, annotations.length)) * 70),
      `Applying edit ${i + 1} of ${annotations.length}...`
    );

    if (ann.page < 1 || ann.page > totalPages) continue;
    const page = pdfDoc.getPage(ann.page - 1);
    const { width, height } = page.getSize();

    if (ann.type === 'text') {
      const safeText = ann.text.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
      const { r, g, b } = hexToRgb(ann.color);
      const font = ann.bold ? helveticaBold : helvetica;
      const lines = safeText.split(/\r?\n/);
      const x = ann.xPct * width;
      let y = height - ann.yPct * height - ann.fontSize;

      for (const line of lines) {
        page.drawText(line, {
          x,
          y,
          size: ann.fontSize,
          font,
          color: rgb(r, g, b),
        });
        y -= ann.fontSize * 1.25;
      }
    } else {
      let embedded = imageCache.get(ann.dataUrl);
      if (!embedded) {
        const { bytes, isPng } = decodeDataUrlToBytes(ann.dataUrl);
        embedded = isPng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);
        imageCache.set(ann.dataUrl, embedded);
      }

      const drawW = ann.wPct * width;
      const drawH = ann.hPct * height;
      const x = ann.xPct * width;
      const y = height - ann.yPct * height - drawH;

      page.drawImage(embedded, {
        x,
        y,
        width: drawW,
        height: drawH,
      });
    }
  }

  await sched.step(95, 'Saving edited PDF...', true);

  const saved = await pdfDoc.save({ useObjectStreams: true });
  const blob = new Blob([new Uint8Array(saved)], { type: 'application/pdf' });

  onProgress(100, 'Complete!');
  return {
    blob,
    filename: `${baseFileName(file.name)}-edited.pdf`,
    originalBytes: file.size,
    outputBytes: blob.size,
    pageCount: totalPages,
    summary: `Applied ${annotations.length} edit${annotations.length === 1 ? '' : 's'} across ${totalPages} page${totalPages === 1 ? '' : 's'}.`,
  };
}
