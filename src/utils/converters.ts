import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import mammoth from 'mammoth';
import { degrees, PDFDocument } from 'pdf-lib';
import PptxGenJS from 'pptxgenjs';
import * as XLSX from 'xlsx';
import type { ToolId } from '../data/tools';
import { formatBytes, parsePageRanges, stripExtension } from './formatBytes';
import { pdfjsLib } from './pdfWorker';

export interface ConversionOptions {
  // Split / Rotate / Delete
  pageRanges?: string;
  splitMode?: 'range' | 'all';
  rotationAngle?: 90 | 180 | 270;
  // Compress PDF
  compressionLevel?: 'light' | 'recommended' | 'strong';
  // Protect / Unlock
  password?: string;
  // Image compression / resize
  imageQuality?: number; // 0.1 - 0.95
  resizeWidth?: number;
  resizeHeight?: number;
}

export interface ConversionResult {
  blob: Blob;
  filename: string;
  summary: string;
  previewText?: string;
  originalBytes: number;
  outputBytes: number;
}

type ProgressCallback = (percent: number, message: string) => void;

const yieldToMain = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error(`Unable to decode image file: ${file.name}`));
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode image output.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function sanitizePdfText(text: string): string {
  // Replace characters outside basic Latin/Latin-1 that default Helvetica font cannot render cleanly
  return text.replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, ' ');
}

function renderLinesToJsPdf(
  lines: Array<{ text: string; fontSize?: number; bold?: boolean; spacingAfter?: number }>,
  landscape = false
): Blob {
  const doc = new jsPDF({
    orientation: landscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'letter',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let cursorY = margin;

  for (const item of lines) {
    const fontSize = item.fontSize ?? 11;
    const lineHeight = fontSize * 1.42;
    doc.setFont('helvetica', item.bold ? 'bold' : 'normal');
    doc.setFontSize(fontSize);

    const cleaned = sanitizePdfText(item.text);
    const wrapped = doc.splitTextToSize(cleaned || ' ', maxWidth) as string[];

    for (const line of wrapped) {
      if (cursorY + lineHeight > pageHeight - margin) {
        doc.addPage();
        cursorY = margin;
      }
      doc.text(line, margin, cursorY);
      cursorY += lineHeight;
    }

    cursorY += item.spacingAfter ?? 6;
  }

  return doc.output('blob');
}

async function imagesToPdf(files: File[], onProgress: ProgressCallback): Promise<Blob> {
  const pdfDoc = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    onProgress(Math.round(((i + 0.5) / files.length) * 85), `Embedding image ${i + 1} of ${files.length}...`);
    await yieldToMain();

    const img = await loadImageElement(file);
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);

    const usePng = file.type === 'image/png';
    const encodedBlob = await canvasToBlob(canvas, usePng ? 'image/png' : 'image/jpeg', 0.92);
    const bytes = new Uint8Array(await encodedBlob.arrayBuffer());
    const embedded = usePng ? await pdfDoc.embedPng(bytes) : await pdfDoc.embedJpg(bytes);

    // Fit nicely within Letter or match aspect ratio scaled to max 792pt
    const maxDim = 792;
    const scale = Math.min(1, maxDim / Math.max(embedded.width, embedded.height));
    const width = Math.max(100, embedded.width * scale);
    const height = Math.max(100, embedded.height * scale);

    const page = pdfDoc.addPage([width, height]);
    page.drawImage(embedded, { x: 0, y: 0, width, height });
  }

  onProgress(95, 'Finalizing PDF...');
  const saved = await pdfDoc.save();
  return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
}

async function wordToPdf(file: File, onProgress: ProgressCallback): Promise<Blob> {
  onProgress(25, 'Reading Word document...');
  const ext = file.name.toLowerCase().split('.').pop() || '';
  const blocks: Array<{ text: string; fontSize?: number; bold?: boolean; spacingAfter?: number }> = [];

  if (ext === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.convertToHtml({ arrayBuffer });
    const parsed = new DOMParser().parseFromString(result.value, 'text/html');
    const elements = parsed.body.querySelectorAll('h1, h2, h3, h4, p, li, tr');

    elements.forEach((el) => {
      const text = (el.textContent || '').trim();
      if (!text) return;
      const tag = el.tagName.toLowerCase();
      if (tag === 'h1') {
        blocks.push({ text, fontSize: 18, bold: true, spacingAfter: 10 });
      } else if (tag === 'h2') {
        blocks.push({ text, fontSize: 15, bold: true, spacingAfter: 8 });
      } else if (tag === 'h3' || tag === 'h4') {
        blocks.push({ text, fontSize: 13, bold: true, spacingAfter: 6 });
      } else if (tag === 'li') {
        blocks.push({ text: `• ${text}`, fontSize: 11, spacingAfter: 4 });
      } else if (tag === 'tr') {
        const cells = Array.from(el.querySelectorAll('th, td'))
          .map((c) => (c.textContent || '').trim())
          .filter(Boolean);
        blocks.push({ text: cells.length ? cells.join('  |  ') : text, fontSize: 10, spacingAfter: 4 });
      } else {
        blocks.push({ text, fontSize: 11, spacingAfter: 7 });
      }
    });
  }

  if (blocks.length === 0) {
    const raw = await file.text();
    const cleaned = ext === 'rtf'
      ? raw.replace(/\\[a-z]+\d* ?/gi, '').replace(/[{}]/g, '')
      : raw.replace(/[^\x20-\x7E\n\r\t]/g, ' ');
    cleaned
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0)
      .forEach((line) => blocks.push({ text: line.trim(), fontSize: 11, spacingAfter: 5 }));
  }

  if (blocks.length === 0) {
    blocks.push({ text: `Converted document: ${file.name}`, fontSize: 12 });
  }

  onProgress(80, 'Rendering PDF pages...');
  return renderLinesToJsPdf(blocks, false);
}

async function excelToPdf(file: File, onProgress: ProgressCallback): Promise<Blob> {
  onProgress(25, 'Parsing workbook sheets...');
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data, { type: 'array' });

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'letter', compress: true });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 36;
  const usableWidth = pageWidth - margin * 2;

  workbook.SheetNames.forEach((sheetName, sheetIdx) => {
    if (sheetIdx > 0) doc.addPage();
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });

    let y = margin;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(sanitizePdfText(sheetName), margin, y);
    y += 20;

    const maxCols = Math.max(1, ...rows.slice(0, 100).map((r) => (Array.isArray(r) ? r.length : 1)));
    const colCount = Math.min(maxCols, 10);
    const colWidth = usableWidth / colCount;
    const rowHeight = 18;

    rows.forEach((rawRow, rIdx) => {
      const row = Array.isArray(rawRow) ? rawRow : [rawRow];
      if (y + rowHeight > pageHeight - margin) {
        doc.addPage();
        y = margin;
      }

      if (rIdx === 0) {
        doc.setFillColor(239, 246, 255);
        doc.rect(margin, y - 12, usableWidth, rowHeight, 'F');
        doc.setFont('helvetica', 'bold');
      } else {
        doc.setFont('helvetica', 'normal');
      }
      doc.setFontSize(9);

      for (let c = 0; c < colCount; c++) {
        const val = row[c] !== undefined && row[c] !== null ? String(row[c]) : '';
        const text = sanitizePdfText(val).slice(0, 28);
        doc.text(text, margin + c * colWidth + 4, y);
      }

      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y + 5, margin + usableWidth, y + 5);
      y += rowHeight;
    });
  });

  onProgress(90, 'Finalizing PDF...');
  return doc.output('blob');
}

async function powerpointToPdf(file: File, onProgress: ProgressCallback): Promise<Blob> {
  onProgress(25, 'Extracting presentation slides...');
  const zip = await JSZip.loadAsync(await file.arrayBuffer());
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = parseInt(a.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      const numB = parseInt(b.match(/slide(\d+)\.xml/i)?.[1] || '0', 10);
      return numA - numB;
    });

  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: [960, 540], compress: true });

  if (slideFiles.length === 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.text(sanitizePdfText(stripExtension(file.name)), 48, 80);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(12);
    doc.text('Legacy .ppt binary slide text could not be parsed cleanly. Save as .pptx for full slide extraction.', 48, 120);
    return doc.output('blob');
  }

  for (let i = 0; i < slideFiles.length; i++) {
    if (i > 0) doc.addPage([960, 540], 'landscape');
    onProgress(30 + Math.round((i / slideFiles.length) * 60), `Rendering slide ${i + 1} of ${slideFiles.length}...`);

    const xmlStr = await zip.files[slideFiles[i]].async('string');
    const xmlDoc = new DOMParser().parseFromString(xmlStr, 'application/xml');
    const paragraphs = Array.from(xmlDoc.getElementsByTagName('a:p'))
      .map((p) =>
        Array.from(p.getElementsByTagName('a:t'))
          .map((t) => t.textContent || '')
          .join('')
          .trim()
      )
      .filter(Boolean);

    // Clean slide background & header bar
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, 960, 540, 'F');
    doc.setFillColor(37, 99, 235);
    doc.rect(0, 0, 960, 8, 'F');

    let y = 72;
    paragraphs.forEach((line, idx) => {
      if (y > 490) return;
      doc.setFont('helvetica', idx === 0 ? 'bold' : 'normal');
      doc.setFontSize(idx === 0 ? 24 : 14);
      doc.setTextColor(idx === 0 ? 15 : 51, idx === 0 ? 23 : 65, idx === 0 ? 42 : 85);
      const wrapped = doc.splitTextToSize(sanitizePdfText(line), 840) as string[];
      for (const w of wrapped) {
        if (y > 490) break;
        doc.text(w, 60, y);
        y += idx === 0 ? 32 : 22;
      }
      y += idx === 0 ? 14 : 6;
    });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Slide ${i + 1} / ${slideFiles.length}`, 860, 515);
  }

  return doc.output('blob');
}

async function htmlToPdf(file: File, onProgress: ProgressCallback): Promise<Blob> {
  onProgress(30, 'Parsing HTML markup...');
  const rawHtml = await file.text();
  const parsed = new DOMParser().parseFromString(rawHtml, 'text/html');
  parsed.querySelectorAll('script, style, noscript').forEach((n) => n.remove());

  const blocks: Array<{ text: string; fontSize?: number; bold?: boolean; spacingAfter?: number }> = [];
  const nodes = parsed.body.querySelectorAll('h1, h2, h3, h4, p, li, pre, blockquote');

  nodes.forEach((el) => {
    const text = (el.textContent || '').trim();
    if (!text) return;
    const tag = el.tagName.toLowerCase();
    if (tag === 'h1') blocks.push({ text, fontSize: 18, bold: true, spacingAfter: 10 });
    else if (tag === 'h2') blocks.push({ text, fontSize: 15, bold: true, spacingAfter: 8 });
    else if (tag === 'h3' || tag === 'h4') blocks.push({ text, fontSize: 13, bold: true, spacingAfter: 6 });
    else if (tag === 'li') blocks.push({ text: `• ${text}`, fontSize: 11, spacingAfter: 4 });
    else blocks.push({ text, fontSize: 11, spacingAfter: 6 });
  });

  if (blocks.length === 0) {
    const fallback = (parsed.body.textContent || rawHtml).trim();
    fallback
      .split(/\r?\n/)
      .filter(Boolean)
      .forEach((line) => blocks.push({ text: line, fontSize: 11, spacingAfter: 5 }));
  }

  onProgress(85, 'Building PDF...');
  return renderLinesToJsPdf(blocks, false);
}

async function textToPdf(file: File, onProgress: ProgressCallback): Promise<Blob> {
  onProgress(35, 'Formatting text pages...');
  const text = await file.text();
  const lines = text.split(/\r?\n/).map((line) => ({
    text: line.length ? line : ' ',
    fontSize: 10.5,
    spacingAfter: 2,
  }));
  onProgress(85, 'Generating PDF...');
  return renderLinesToJsPdf(lines, false);
}

async function extractLinesFromPdf(
  file: File,
  onProgress: ProgressCallback
): Promise<Array<{ pageNumber: number; lines: Array<{ y: number; items: Array<{ x: number; text: string }> }> }>> {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pages: Array<{ pageNumber: number; lines: Array<{ y: number; items: Array<{ x: number; text: string }> }> }> = [];

  for (let p = 1; p <= pdf.numPages; p++) {
    onProgress(15 + Math.round((p / pdf.numPages) * 65), `Reading page ${p} of ${pdf.numPages}...`);
    await yieldToMain();
    const page = await pdf.getPage(p);
    const content = await page.getTextContent();

    const rowMap = new Map<number, Array<{ x: number; text: string }>>();
    for (const item of content.items) {
      if (!('str' in item) || !item.str.trim()) continue;
      const transform = item.transform;
      const x = Math.round(transform[4]);
      const y = Math.round(transform[5] / 4) * 4; // cluster within 4pt vertical band
      if (!rowMap.has(y)) rowMap.set(y, []);
      rowMap.get(y)!.push({ x, text: item.str });
    }

    const sortedRows = Array.from(rowMap.entries())
      .sort((a, b) => b[0] - a[0])
      .map(([y, items]) => ({
        y,
        items: items.sort((a, b) => a.x - b.x),
      }));

    pages.push({ pageNumber: p, lines: sortedRows });
  }

  await pdf.cleanup();
  return pages;
}

async function pdfToWord(file: File, onProgress: ProgressCallback): Promise<Blob> {
  const pages = await extractLinesFromPdf(file, onProgress);
  onProgress(85, 'Generating DOCX document...');

  const children: Paragraph[] = [];
  for (const page of pages) {
    children.push(
      new Paragraph({
        text: `Page ${page.pageNumber}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 120 },
      })
    );

    if (page.lines.length === 0) {
      children.push(new Paragraph({ children: [new TextRun('[No selectable text on this page]')] }));
    } else {
      for (const row of page.lines) {
        const lineText = row.items.map((i) => i.text).join(' ').replace(/\s+/g, ' ').trim();
        if (lineText) {
          children.push(
            new Paragraph({
              children: [new TextRun({ text: lineText, size: 22 })],
              spacing: { after: 80 },
            })
          );
        }
      }
    }
  }

  const doc = new Document({
    sections: [{ children }],
  });

  return Packer.toBlob(doc);
}

async function pdfToExcel(file: File, onProgress: ProgressCallback): Promise<Blob> {
  const pages = await extractLinesFromPdf(file, onProgress);
  onProgress(85, 'Building XLSX spreadsheet...');

  const workbook = XLSX.utils.book_new();
  pages.forEach((page) => {
    const sheetRows: string[][] = page.lines.map((row) => {
      // Split into separate cells when horizontal gap between items is notable
      const cells: string[] = [];
      let current = '';
      let prevX: number | null = null;

      for (const item of row.items) {
        if (prevX !== null && item.x - prevX > 36) {
          cells.push(current.trim());
          current = item.text;
        } else {
          current += (current ? ' ' : '') + item.text;
        }
        prevX = item.x + item.text.length * 4;
      }
      if (current.trim()) cells.push(current.trim());
      return cells;
    });

    const worksheet = XLSX.utils.aoa_to_sheet(sheetRows.length ? sheetRows : [['No text extracted']]);
    XLSX.utils.book_append_sheet(workbook, worksheet, `Page ${page.pageNumber}`);
  });

  const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

async function pdfToPowerpoint(file: File, onProgress: ProgressCallback): Promise<Blob> {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';

  for (let p = 1; p <= pdf.numPages; p++) {
    onProgress(15 + Math.round((p / pdf.numPages) * 70), `Rendering slide ${p} of ${pdf.numPages}...`);
    await yieldToMain();
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const slide = pptx.addSlide();
    slide.addImage({ data: dataUrl, x: 0, y: 0, w: '100%', h: '100%', sizing: { type: 'contain', w: 10, h: 5.625 } });
  }

  await pdf.cleanup();
  onProgress(92, 'Packaging PPTX deck...');
  const out = await pptx.write({ outputType: 'blob' });
  return out as Blob;
}

async function pdfToImages(
  file: File,
  format: 'jpeg' | 'png',
  onProgress: ProgressCallback
): Promise<{ blob: Blob; isZip: boolean; pageCount: number }> {
  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const mime = format === 'png' ? 'image/png' : 'image/jpeg';
  const ext = format === 'png' ? 'png' : 'jpg';

  if (pdf.numPages === 1) {
    onProgress(50, 'Rendering page 1...');
    const page = await pdf.getPage(1);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const blob = await canvasToBlob(canvas, mime, 0.92);
    await pdf.cleanup();
    return { blob, isZip: false, pageCount: 1 };
  }

  const zip = new JSZip();
  for (let p = 1; p <= pdf.numPages; p++) {
    onProgress(10 + Math.round((p / pdf.numPages) * 80), `Rendering page ${p} of ${pdf.numPages}...`);
    await yieldToMain();
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.8 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const imgBlob = await canvasToBlob(canvas, mime, 0.9);
    zip.file(`page-${p}.${ext}`, imgBlob);
  }

  const count = pdf.numPages;
  await pdf.cleanup();
  onProgress(95, 'Creating ZIP archive...');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return { blob: zipBlob, isZip: true, pageCount: count };
}

async function pdfToText(file: File, onProgress: ProgressCallback): Promise<{ blob: Blob; text: string }> {
  const pages = await extractLinesFromPdf(file, onProgress);
  const fullText = pages
    .map((page) => {
      const body = page.lines
        .map((r) => r.items.map((i) => i.text).join(' ').replace(/\s+/g, ' ').trim())
        .filter(Boolean)
        .join('\n');
      return `--- Page ${page.pageNumber} ---\n${body}`;
    })
    .join('\n\n');

  const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
  return { blob, text: fullText };
}

async function mergePdfs(files: File[], onProgress: ProgressCallback): Promise<Blob> {
  const merged = await PDFDocument.create();

  for (let i = 0; i < files.length; i++) {
    onProgress(Math.round(((i + 0.5) / files.length) * 85), `Merging file ${i + 1} of ${files.length}...`);
    await yieldToMain();
    const bytes = await files[i].arrayBuffer();
    const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
    const copied = await merged.copyPages(src, src.getPageIndices());
    copied.forEach((p) => merged.addPage(p));
  }

  onProgress(95, 'Saving merged PDF...');
  const out = await merged.save();
  return new Blob([new Uint8Array(out)], { type: 'application/pdf' });
}

async function splitPdf(
  file: File,
  options: ConversionOptions,
  onProgress: ProgressCallback
): Promise<{ blob: Blob; isZip: boolean; count: number }> {
  onProgress(20, 'Loading PDF pages...');
  const bytes = await file.arrayBuffer();
  const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const totalPages = src.getPageCount();

  if (options.splitMode === 'range') {
    if (!options.pageRanges?.trim()) {
      throw new Error(`Please enter page numbers to extract (1-${totalPages}), e.g. "1-3, 5".`);
    }
    const pages = parsePageRanges(options.pageRanges, totalPages);
    if (pages.length === 0) {
      throw new Error(`Please enter valid page numbers between 1 and ${totalPages}.`);
    }
    const outDoc = await PDFDocument.create();
    const copied = await outDoc.copyPages(
      src,
      pages.map((p) => p - 1)
    );
    copied.forEach((p) => outDoc.addPage(p));
    const saved = await outDoc.save();
    return { blob: new Blob([new Uint8Array(saved)], { type: 'application/pdf' }), isZip: false, count: pages.length };
  }

  const zip = new JSZip();
  for (let i = 0; i < totalPages; i++) {
    onProgress(25 + Math.round((i / totalPages) * 65), `Splitting page ${i + 1} of ${totalPages}...`);
    await yieldToMain();
    const single = await PDFDocument.create();
    const [copied] = await single.copyPages(src, [i]);
    single.addPage(copied);
    const saved = await single.save();
    zip.file(`page-${i + 1}.pdf`, saved);
  }
  onProgress(95, 'Creating ZIP archive...');
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return { blob: zipBlob, isZip: true, count: totalPages };
}

async function compressPdf(
  file: File,
  options: ConversionOptions,
  onProgress: ProgressCallback
): Promise<Blob> {
  const level = options.compressionLevel || 'recommended';
  const scale = level === 'light' ? 1.4 : level === 'strong' ? 0.85 : 1.1;
  const quality = level === 'light' ? 0.82 : level === 'strong' ? 0.42 : 0.62;

  const origBytes = new Uint8Array(await file.arrayBuffer());

  // Attempt object stream optimization first
  const directDoc = await PDFDocument.load(origBytes, { ignoreEncryption: true });
  const directOut = await directDoc.save({ useObjectStreams: true });

  // Also rasterize-recompress pages via pdfjs for image-heavy PDFs
  const pdf = await pdfjsLib.getDocument({ data: origBytes.slice() }).promise;
  const compressedDoc = await PDFDocument.create();

  for (let p = 1; p <= pdf.numPages; p++) {
    onProgress(15 + Math.round((p / pdf.numPages) * 75), `Compressing page ${p} of ${pdf.numPages}...`);
    await yieldToMain();
    const page = await pdf.getPage(p);
    const origViewport = page.getViewport({ scale: 1.0 });
    const renderViewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = renderViewport.width;
    canvas.height = renderViewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;

    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
    const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());
    const embedded = await compressedDoc.embedJpg(jpgBytes);
    const newPage = compressedDoc.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(embedded, {
      x: 0,
      y: 0,
      width: origViewport.width,
      height: origViewport.height,
    });
  }

  await pdf.cleanup();
  const rasterOut = await compressedDoc.save({ useObjectStreams: true });

  // Choose whichever non-empty result is smaller
  const chosen = rasterOut.byteLength < directOut.byteLength ? rasterOut : directOut;
  return new Blob([new Uint8Array(chosen)], { type: 'application/pdf' });
}

async function rotatePdf(file: File, options: ConversionOptions, onProgress: ProgressCallback): Promise<Blob> {
  onProgress(35, 'Rotating PDF pages...');
  const angle = options.rotationAngle ?? 90;
  const bytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();

  const targetPages = options.pageRanges?.trim()
    ? parsePageRanges(options.pageRanges, totalPages)
    : Array.from({ length: totalPages }, (_, i) => i + 1);

  for (const pageNum of targetPages) {
    const page = pdfDoc.getPage(pageNum - 1);
    const current = page.getRotation().angle;
    page.setRotation(degrees((current + angle) % 360));
  }

  onProgress(90, 'Saving rotated PDF...');
  const saved = await pdfDoc.save();
  return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
}

async function deletePdfPages(file: File, options: ConversionOptions, onProgress: ProgressCallback): Promise<Blob> {
  onProgress(30, 'Removing selected pages...');
  const bytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const totalPages = pdfDoc.getPageCount();

  const toDelete = parsePageRanges(options.pageRanges || '', totalPages);
  if (toDelete.length === 0) {
    throw new Error(`Enter page numbers to delete (1-${totalPages}), e.g. "2, 4-5".`);
  }
  if (toDelete.length >= totalPages) {
    throw new Error('Cannot delete all pages from the PDF. Leave at least one page.');
  }

  // Delete from highest index down so indices do not shift
  for (let i = toDelete.length - 1; i >= 0; i--) {
    pdfDoc.removePage(toDelete[i] - 1);
  }

  onProgress(90, 'Saving updated PDF...');
  const saved = await pdfDoc.save();
  return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
}

async function unlockPdf(file: File, options: ConversionOptions, onProgress: ProgressCallback): Promise<Blob> {
  const password = options.password ?? '';
  const data = new Uint8Array(await file.arrayBuffer());

  let pdf: pdfjsLib.PDFDocumentProxy;
  try {
    pdf = await pdfjsLib.getDocument({ data, password }).promise;
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    if (msg.toLowerCase().includes('password')) {
      throw new Error('Incorrect or missing PDF password. Please enter the current open password.');
    }
    throw new Error('Could not decrypt this PDF. Please verify the file and password.');
  }

  const outDoc = await PDFDocument.create();
  for (let p = 1; p <= pdf.numPages; p++) {
    onProgress(15 + Math.round((p / pdf.numPages) * 75), `Decrypting page ${p} of ${pdf.numPages}...`);
    await yieldToMain();
    const page = await pdf.getPage(p);
    const origViewport = page.getViewport({ scale: 1.0 });
    const renderViewport = page.getViewport({ scale: 1.8 });

    const canvas = document.createElement('canvas');
    canvas.width = renderViewport.width;
    canvas.height = renderViewport.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    await page.render({ canvasContext: ctx, viewport: renderViewport, canvas }).promise;

    const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    const embedded = await outDoc.embedJpg(new Uint8Array(await jpgBlob.arrayBuffer()));
    const newPage = outDoc.addPage([origViewport.width, origViewport.height]);
    newPage.drawImage(embedded, { x: 0, y: 0, width: origViewport.width, height: origViewport.height });
  }

  await pdf.cleanup();
  const saved = await outDoc.save();
  return new Blob([new Uint8Array(saved)], { type: 'application/pdf' });
}

async function protectPdf(file: File, options: ConversionOptions, onProgress: ProgressCallback): Promise<Blob> {
  const password = options.password?.trim() || '';
  if (!password) {
    throw new Error('Please enter a password to encrypt and protect your PDF.');
  }

  const data = new Uint8Array(await file.arrayBuffer());
  const pdf = await pdfjsLib.getDocument({ data }).promise;
  const firstPage = await pdf.getPage(1);
  const firstVp = firstPage.getViewport({ scale: 1.0 });

  const doc = new jsPDF({
    orientation: firstVp.width > firstVp.height ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [firstVp.width, firstVp.height],
    compress: true,
    encryption: {
      userPassword: password,
      ownerPassword: `${password}_owner`,
      userPermissions: ['print', 'copy'],
    },
  });

  for (let p = 1; p <= pdf.numPages; p++) {
    onProgress(15 + Math.round((p / pdf.numPages) * 75), `Encrypting page ${p} of ${pdf.numPages}...`);
    await yieldToMain();
    const page = await pdf.getPage(p);
    const origVp = page.getViewport({ scale: 1.0 });
    const renderVp = page.getViewport({ scale: 1.6 });

    if (p > 1) {
      doc.addPage([origVp.width, origVp.height], origVp.width > origVp.height ? 'landscape' : 'portrait');
    }

    const canvas = document.createElement('canvas');
    canvas.width = renderVp.width;
    canvas.height = renderVp.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: renderVp, canvas }).promise;

    const imgData = canvas.toDataURL('image/jpeg', 0.9);
    doc.addImage(imgData, 'JPEG', 0, 0, origVp.width, origVp.height);
  }

  await pdf.cleanup();
  onProgress(95, 'Finalizing encrypted PDF...');
  return doc.output('blob');
}

async function processImageTool(
  toolId: 'compress-image' | 'resize-image' | 'png-to-jpg' | 'jpg-to-png',
  file: File,
  options: ConversionOptions,
  onProgress: ProgressCallback
): Promise<{ blob: Blob; ext: string; summary: string }> {
  onProgress(30, 'Decoding image...');
  const img = await loadImageElement(file);
  const origW = img.naturalWidth;
  const origH = img.naturalHeight;

  let targetW = origW;
  let targetH = origH;

  if (toolId === 'resize-image') {
    targetW = Math.max(1, Math.round(options.resizeWidth || origW));
    targetH = Math.max(1, Math.round(options.resizeHeight || origH));
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');

  const isPngCompress = toolId === 'compress-image' && file.type === 'image/png';
  const compressMime = file.type === 'image/webp' || isPngCompress ? 'image/webp' : 'image/jpeg';

  if (toolId === 'png-to-jpg' || (toolId === 'compress-image' && compressMime === 'image/jpeg')) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
  }
  ctx.drawImage(img, 0, 0, targetW, targetH);

  onProgress(80, 'Encoding output image...');

  if (toolId === 'png-to-jpg') {
    const blob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
    return { blob, ext: 'jpg', summary: `Converted PNG (${origW}×${origH}) to JPG.` };
  }

  if (toolId === 'jpg-to-png') {
    const blob = await canvasToBlob(canvas, 'image/png');
    return { blob, ext: 'png', summary: `Converted JPG (${origW}×${origH}) to lossless PNG.` };
  }

  if (toolId === 'resize-image') {
    const mime = file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
    const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
    const blob = await canvasToBlob(canvas, mime, 0.92);
    return { blob, ext, summary: `Resized from ${origW}×${origH} to ${targetW}×${targetH} px.` };
  }

  // compress-image
  const quality = options.imageQuality ?? 0.72;
  const ext = compressMime === 'image/webp' ? 'webp' : 'jpg';
  const blob = await canvasToBlob(canvas, compressMime, quality);
  return {
    blob,
    ext,
    summary: `Compressed at ${Math.round(quality * 100)}% quality (${origW}×${origH} px).`,
  };
}

export async function runToolConversion(
  toolId: ToolId,
  files: File[],
  options: ConversionOptions,
  onProgress: ProgressCallback
): Promise<ConversionResult> {
  if (files.length === 0) {
    throw new Error('Please upload at least one file first.');
  }

  const primary = files[0];
  const baseName = stripExtension(primary.name);
  const originalBytes = files.reduce((acc, f) => acc + f.size, 0);

  onProgress(10, 'Preparing file...');

  switch (toolId) {
    case 'word-to-pdf': {
      const blob = await wordToPdf(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.pdf`,
        summary: `Converted ${primary.name} to PDF (${formatBytes(blob.size)}).`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'excel-to-pdf': {
      const blob = await excelToPdf(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.pdf`,
        summary: `Converted spreadsheet ${primary.name} to PDF.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'powerpoint-to-pdf': {
      const blob = await powerpointToPdf(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.pdf`,
        summary: `Converted presentation ${primary.name} to PDF.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'jpg-to-pdf':
    case 'png-to-pdf':
    case 'webp-to-pdf': {
      const blob = await imagesToPdf(files, onProgress);
      return {
        blob,
        filename: `${baseName}.pdf`,
        summary: `Combined ${files.length} image${files.length > 1 ? 's' : ''} into PDF.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'html-to-pdf': {
      const blob = await htmlToPdf(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.pdf`,
        summary: `Converted HTML page ${primary.name} to PDF.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'text-to-pdf': {
      const blob = await textToPdf(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.pdf`,
        summary: `Converted text file ${primary.name} to paginated PDF.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'pdf-to-word': {
      const blob = await pdfToWord(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.docx`,
        summary: `Converted PDF to editable Word document (.docx).`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'pdf-to-excel': {
      const blob = await pdfToExcel(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.xlsx`,
        summary: `Extracted PDF tables into Excel workbook (.xlsx).`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'pdf-to-powerpoint': {
      const blob = await pdfToPowerpoint(primary, onProgress);
      return {
        blob,
        filename: `${baseName}.pptx`,
        summary: `Converted PDF pages into PowerPoint slides (.pptx).`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'pdf-to-jpg': {
      const res = await pdfToImages(primary, 'jpeg', onProgress);
      return {
        blob: res.blob,
        filename: res.isZip ? `${baseName}-jpg-pages.zip` : `${baseName}.jpg`,
        summary: `Exported ${res.pageCount} page${res.pageCount > 1 ? 's' : ''} to JPG.`,
        originalBytes,
        outputBytes: res.blob.size,
      };
    }
    case 'pdf-to-png': {
      const res = await pdfToImages(primary, 'png', onProgress);
      return {
        blob: res.blob,
        filename: res.isZip ? `${baseName}-png-pages.zip` : `${baseName}.png`,
        summary: `Exported ${res.pageCount} page${res.pageCount > 1 ? 's' : ''} to PNG.`,
        originalBytes,
        outputBytes: res.blob.size,
      };
    }
    case 'pdf-to-text': {
      const res = await pdfToText(primary, onProgress);
      return {
        blob: res.blob,
        filename: `${baseName}.txt`,
        summary: `Extracted text into ${baseName}.txt.`,
        previewText: res.text.slice(0, 1200),
        originalBytes,
        outputBytes: res.blob.size,
      };
    }
    case 'merge-pdf': {
      if (files.length < 2) {
        throw new Error('Please upload at least 2 PDF files to merge.');
      }
      const blob = await mergePdfs(files, onProgress);
      return {
        blob,
        filename: `${baseName}-merged.pdf`,
        summary: `Merged ${files.length} PDFs into one document.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'split-pdf': {
      const res = await splitPdf(primary, options, onProgress);
      return {
        blob: res.blob,
        filename: res.isZip ? `${baseName}-split-pages.zip` : `${baseName}-extracted.pdf`,
        summary: res.isZip
          ? `Split PDF into ${res.count} individual page files (ZIP).`
          : `Extracted ${res.count} selected page${res.count > 1 ? 's' : ''} into a new PDF.`,
        originalBytes,
        outputBytes: res.blob.size,
      };
    }
    case 'compress-pdf': {
      const blob = await compressPdf(primary, options, onProgress);
      const savedPct =
        originalBytes > blob.size
          ? Math.round(((originalBytes - blob.size) / originalBytes) * 100)
          : 0;
      return {
        blob,
        filename: `${baseName}-compressed.pdf`,
        summary:
          savedPct > 0
            ? `Reduced file size by ${savedPct}% (${formatBytes(originalBytes)} → ${formatBytes(blob.size)}).`
            : `Optimized PDF structure (${formatBytes(blob.size)}).`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'rotate-pdf': {
      const blob = await rotatePdf(primary, options, onProgress);
      return {
        blob,
        filename: `${baseName}-rotated.pdf`,
        summary: `Rotated PDF by ${options.rotationAngle ?? 90}° permanently.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'delete-pages': {
      const blob = await deletePdfPages(primary, options, onProgress);
      return {
        blob,
        filename: `${baseName}-edited.pdf`,
        summary: `Deleted selected pages (${options.pageRanges}) from PDF.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'unlock-pdf': {
      const blob = await unlockPdf(primary, options, onProgress);
      return {
        blob,
        filename: `${baseName}-unlocked.pdf`,
        summary: `Removed password protection from ${primary.name}.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'protect-pdf': {
      const blob = await protectPdf(primary, options, onProgress);
      return {
        blob,
        filename: `${baseName}-protected.pdf`,
        summary: `Encrypted ${primary.name} with your password.`,
        originalBytes,
        outputBytes: blob.size,
      };
    }
    case 'compress-image':
    case 'resize-image':
    case 'png-to-jpg':
    case 'jpg-to-png': {
      const res = await processImageTool(toolId, primary, options, onProgress);
      return {
        blob: res.blob,
        filename: `${baseName}-${toolId === 'resize-image' ? 'resized' : toolId === 'compress-image' ? 'compressed' : 'converted'}.${res.ext}`,
        summary: res.summary,
        originalBytes,
        outputBytes: res.blob.size,
      };
    }
  }
}
