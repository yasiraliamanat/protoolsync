import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  PenTool,
  Trash2,
  Type,
  Undo2,
  X,
} from 'lucide-react';
import { pdfjsLib } from './pdfjsLoader';
import type {
  ImageAnnotation,
  PdfAnnotation,
  TextAnnotation,
} from './pdfWalaEngine';

interface EditPdfCanvasProps {
  file: File;
  annotations: PdfAnnotation[];
  onChangeAnnotations: React.Dispatch<React.SetStateAction<PdfAnnotation[]>>;
}

export const EditPdfCanvas: React.FC<EditPdfCanvasProps> = ({
  file,
  annotations,
  onChangeAnnotations,
}) => {
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [rendering, setRendering] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Text insertion controls
  const [newText, setNewText] = useState('Sample Text');
  const [textSize, setTextSize] = useState(18);
  const [textColor, setTextColor] = useState('#0F172A');
  const [textBold, setTextBold] = useState(false);

  // Signature pad modal
  const [sigModalOpen, setSigModalOpen] = useState(false);
  const [sigMode, setSigMode] = useState<'draw' | 'type'>('draw');
  const [typedSig, setTypedSig] = useState('');
  const [sigColor, setSigColor] = useState('#1D4ED8');
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  // Dragging state
  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origXPct: number;
    origYPct: number;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const pageCacheRef = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  // Load PDF document
  useEffect(() => {
    let active = true;
    pageCacheRef.current.clear();
    (async () => {
      setRendering(true);
      const data = new Uint8Array(await file.arrayBuffer());
      const doc = await pdfjsLib.getDocument({ data, verbosity: 0 }).promise;
      if (!active) {
        await doc.cleanup();
        return;
      }
      pdfDocRef.current = doc;
      setNumPages(doc.numPages);
      setPageNum(1);
    })();

    return () => {
      active = false;
      renderTaskRef.current?.cancel();
      pageCacheRef.current.clear();
      if (pdfDocRef.current) {
        pdfDocRef.current.cleanup();
        pdfDocRef.current = null;
      }
    };
  }, [file]);

  // Render active page to canvas with instant LRU cache + next-page background prefetch
  useEffect(() => {
    let cancelled = false;

    const renderPageToOffscreen = async (
      doc: pdfjsLib.PDFDocumentProxy,
      targetPage: number
    ): Promise<HTMLCanvasElement> => {
      const cached = pageCacheRef.current.get(targetPage);
      if (cached) return cached;

      const page = await doc.getPage(targetPage);
      const vp = page.getViewport({ scale: 1.35 });
      const offscreen = document.createElement('canvas');
      offscreen.width = vp.width;
      offscreen.height = vp.height;
      const offCtx = offscreen.getContext('2d', { alpha: false });
      if (!offCtx) throw new Error('Canvas 2D context unavailable.');
      offCtx.fillStyle = '#FFFFFF';
      offCtx.fillRect(0, 0, offscreen.width, offscreen.height);

      const task = page.render({ canvasContext: offCtx, viewport: vp, canvas: offscreen });
      renderTaskRef.current = task;
      await task.promise;
      page.cleanup();

      // Keep LRU cache bounded to 6 pages
      if (pageCacheRef.current.size >= 6) {
        const oldestKey = pageCacheRef.current.keys().next().value;
        if (oldestKey !== undefined) pageCacheRef.current.delete(oldestKey);
      }
      pageCacheRef.current.set(targetPage, offscreen);
      return offscreen;
    };

    (async () => {
      const doc = pdfDocRef.current;
      const canvas = canvasRef.current;
      if (!doc || !canvas) return;

      const cached = pageCacheRef.current.get(pageNum);
      if (cached) {
        canvas.width = cached.width;
        canvas.height = cached.height;
        const ctx = canvas.getContext('2d', { alpha: false });
        if (ctx) ctx.drawImage(cached, 0, 0);
        setRendering(false);
      } else {
        setRendering(true);
        try {
          const rendered = await renderPageToOffscreen(doc, pageNum);
          if (cancelled) return;
          canvas.width = rendered.width;
          canvas.height = rendered.height;
          const ctx = canvas.getContext('2d', { alpha: false });
          if (ctx) ctx.drawImage(rendered, 0, 0);
        } catch {
          // Ignore cancelled render tasks during rapid page flips
        } finally {
          if (!cancelled) setRendering(false);
        }
      }

      // Background prefetch next page for instant page turns
      if (!cancelled && pageNum < doc.numPages && !pageCacheRef.current.has(pageNum + 1)) {
        try {
          await renderPageToOffscreen(doc, pageNum + 1);
        } catch {
          // Ignore prefetch cancellation
        }
      }
    })();

    return () => {
      cancelled = true;
      renderTaskRef.current?.cancel();
    };
  }, [pageNum, numPages, file]);

  const handleAddText = () => {
    const id = `txt_${Date.now()}`;
    const item: TextAnnotation = {
      id,
      type: 'text',
      page: pageNum,
      xPct: 0.14,
      yPct: 0.18,
      text: newText.trim() || 'New Text',
      fontSize: textSize,
      color: textColor,
      bold: textBold,
    };
    onChangeAnnotations((prev) => [...prev, item]);
    setSelectedId(id);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const imgFile = e.target.files?.[0];
    if (!imgFile) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        // Normalize webp/other formats into PNG dataUrl so pdf-lib always embeds cleanly
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const normalized = c.toDataURL('image/png');
        const ratio = img.naturalHeight / Math.max(1, img.naturalWidth);
        const wPct = 0.28;
        const hPct = Math.min(0.45, Math.max(0.06, wPct * ratio * 0.78));
        const id = `img_${Date.now()}`;
        const ann: ImageAnnotation = {
          id,
          type: 'image',
          page: pageNum,
          xPct: 0.2,
          yPct: 0.25,
          wPct,
          hPct,
          dataUrl: normalized,
        };
        onChangeAnnotations((prev) => [...prev, ann]);
        setSelectedId(id);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(imgFile);
    e.target.value = '';
  };

  // Signature pad drawing handlers
  const getSigCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handleSigDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    isDrawingRef.current = true;
    const { x, y } = getSigCoords(e);
    ctx.strokeStyle = sigColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const handleSigMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const ctx = sigCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getSigCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleSigUp = () => {
    isDrawingRef.current = false;
  };

  const clearSigCanvas = () => {
    const c = sigCanvasRef.current;
    const ctx = c?.getContext('2d');
    if (c && ctx) ctx.clearRect(0, 0, c.width, c.height);
  };

  const insertSignature = () => {
    let dataUrl = '';
    if (sigMode === 'draw') {
      const c = sigCanvasRef.current;
      if (!c) return;
      dataUrl = c.toDataURL('image/png');
    } else {
      const text = typedSig.trim() || 'Signature';
      const c = document.createElement('canvas');
      c.width = 480;
      c.height = 140;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = sigColor;
      ctx.font = 'italic 54px Georgia, "Times New Roman", serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 24, 72);
      dataUrl = c.toDataURL('image/png');
    }

    const id = `sig_${Date.now()}`;
    const ann: ImageAnnotation = {
      id,
      type: 'signature',
      page: pageNum,
      xPct: 0.52,
      yPct: 0.72,
      wPct: 0.3,
      hPct: 0.09,
      dataUrl,
    };
    onChangeAnnotations((prev) => [...prev, ann]);
    setSelectedId(id);
    setSigModalOpen(false);
    setTypedSig('');
  };

  // Dragging overlays on the PDF page
  const startDrag = (e: React.PointerEvent, ann: PdfAnnotation) => {
    e.stopPropagation();
    setSelectedId(ann.id);
    dragRef.current = {
      id: ann.id,
      startX: e.clientX,
      startY: e.clientY,
      origXPct: ann.xPct,
      origYPct: ann.yPct,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const drag = dragRef.current;
    const container = overlayRef.current;
    if (!drag || !container) return;
    const rect = container.getBoundingClientRect();
    const dxPct = (e.clientX - drag.startX) / rect.width;
    const dyPct = (e.clientY - drag.startY) / rect.height;

    onChangeAnnotations((prev) =>
      prev.map((item) => {
        if (item.id !== drag.id) return item;
        return {
          ...item,
          xPct: Math.max(0, Math.min(0.92, drag.origXPct + dxPct)),
          yPct: Math.max(0, Math.min(0.92, drag.origYPct + dyPct)),
        };
      })
    );
  };

  const stopDrag = () => {
    dragRef.current = null;
  };

  const pageAnnotations = annotations.filter((a) => a.page === pageNum);
  const selectedItem = annotations.find((a) => a.id === selectedId) || null;

  return (
    <div className="space-y-4">
      {/* Editor Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleAddText}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Type className="w-4 h-4" aria-hidden="true" />
            <span>Add Text</span>
          </button>

          <button
            type="button"
            onClick={() => imageInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-500 hover:text-blue-600 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <ImagePlus className="w-4 h-4" aria-hidden="true" />
            <span>Add Image</span>
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleImageUpload}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => setSigModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 hover:border-blue-500 hover:text-blue-600 text-slate-700 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <PenTool className="w-4 h-4" aria-hidden="true" />
            <span>Add Signature</span>
          </button>

          <button
            type="button"
            disabled={annotations.length === 0}
            onClick={() => {
              onChangeAnnotations((prev) => prev.slice(0, -1));
              setSelectedId(null);
            }}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 disabled:opacity-40 text-xs font-medium cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undo</span>
          </button>
        </div>

        {/* Page Navigation */}
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="tabular-nums px-1">
            Page {pageNum} / {numPages}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            aria-label="Next page"
            className="p-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contextual Style Bar for New / Selected Text or Image */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        {selectedItem?.type === 'text' ? (
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <input
              type="text"
              value={selectedItem.text}
              onChange={(e) =>
                onChangeAnnotations((prev) =>
                  prev.map((a) =>
                    a.id === selectedItem.id && a.type === 'text'
                      ? { ...a, text: e.target.value }
                      : a
                  )
                )
              }
              aria-label="Edit selected text"
              className="h-9 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 min-w-[180px] flex-1 max-w-xs focus:border-blue-600 focus:outline-none"
            />
            <label className="inline-flex items-center gap-1.5 text-slate-600">
              Size
              <input
                type="number"
                min={8}
                max={72}
                value={selectedItem.fontSize}
                onChange={(e) =>
                  onChangeAnnotations((prev) =>
                    prev.map((a) =>
                      a.id === selectedItem.id && a.type === 'text'
                        ? { ...a, fontSize: Math.max(8, Math.min(72, Number(e.target.value) || 14)) }
                        : a
                    )
                  )
                }
                className="w-16 h-9 px-2 rounded-lg border border-slate-300 tabular-nums"
              />
            </label>
            <input
              type="color"
              value={selectedItem.color}
              aria-label="Text color"
              onChange={(e) =>
                onChangeAnnotations((prev) =>
                  prev.map((a) =>
                    a.id === selectedItem.id && a.type === 'text'
                      ? { ...a, color: e.target.value }
                      : a
                  )
                )
              }
              className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
            />
            <button
              type="button"
              onClick={() =>
                onChangeAnnotations((prev) =>
                  prev.map((a) =>
                    a.id === selectedItem.id && a.type === 'text'
                      ? { ...a, bold: !a.bold }
                      : a
                  )
                )
              }
              className={`px-3 h-9 rounded-lg border font-bold cursor-pointer ${
                selectedItem.bold
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              B
            </button>
          </div>
        ) : selectedItem && (selectedItem.type === 'image' || selectedItem.type === 'signature') ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-slate-700 capitalize">
              Selected {selectedItem.type} size:
            </span>
            <input
              type="range"
              min={10}
              max={85}
              value={Math.round(selectedItem.wPct * 100)}
              onChange={(e) => {
                const nextW = Number(e.target.value) / 100;
                const scaleFactor = nextW / Math.max(0.01, selectedItem.wPct);
                onChangeAnnotations((prev) =>
                  prev.map((a) =>
                    a.id === selectedItem.id && (a.type === 'image' || a.type === 'signature')
                      ? { ...a, wPct: nextW, hPct: Math.min(0.85, a.hPct * scaleFactor) }
                      : a
                  )
                );
              }}
              className="w-36 accent-blue-600 cursor-pointer"
            />
            <span className="font-mono text-slate-600 tabular-nums">
              {Math.round(selectedItem.wPct * 100)}% width
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 flex-1">
            <span className="text-slate-500">Default text:</span>
            <input
              type="text"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
              placeholder="Type text to insert..."
              className="h-9 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 min-w-[160px] flex-1 max-w-xs focus:border-blue-600 focus:outline-none"
            />
            <input
              type="number"
              min={8}
              max={72}
              value={textSize}
              aria-label="Default font size"
              onChange={(e) => setTextSize(Math.max(8, Math.min(72, Number(e.target.value) || 18)))}
              className="w-16 h-9 px-2 rounded-lg border border-slate-300 tabular-nums"
            />
            <input
              type="color"
              value={textColor}
              aria-label="Default text color"
              onChange={(e) => setTextColor(e.target.value)}
              className="w-9 h-9 rounded-lg border border-slate-300 cursor-pointer"
            />
            <button
              type="button"
              onClick={() => setTextBold((b) => !b)}
              className={`px-3 h-9 rounded-lg border font-bold cursor-pointer ${
                textBold
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-white text-slate-700 border-slate-300'
              }`}
            >
              B
            </button>
          </div>
        )}

        {selectedItem && (
          <button
            type="button"
            onClick={() => {
              onChangeAnnotations((prev) => prev.filter((a) => a.id !== selectedItem.id));
              setSelectedId(null);
            }}
            className="inline-flex items-center gap-1 px-3 h-9 rounded-lg border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 font-medium cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delete</span>
          </button>
        )}
      </div>

      {/* Rendered PDF Page Canvas + Interactive Drag Overlays */}
      <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-4 flex justify-center">
        <div
          ref={overlayRef}
          onClick={() => setSelectedId(null)}
          onPointerMove={onPointerMove}
          onPointerUp={stopDrag}
          onPointerLeave={stopDrag}
          className="relative inline-block shadow-md bg-white select-none touch-none max-w-full"
        >
          <canvas ref={canvasRef} className="block max-w-full h-auto" />

          {rendering && (
            <div className="absolute inset-0 bg-white/70 flex items-center justify-center text-sm font-medium text-slate-600">
              Rendering page {pageNum}...
            </div>
          )}

          {pageAnnotations.map((ann) => {
            const isSelected = ann.id === selectedId;
            if (ann.type === 'text') {
              return (
                <div
                  key={ann.id}
                  onPointerDown={(e) => startDrag(e, ann)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedId(ann.id);
                  }}
                  style={{
                    left: `${ann.xPct * 100}%`,
                    top: `${ann.yPct * 100}%`,
                    fontSize: `${ann.fontSize * 1.15}px`,
                    color: ann.color,
                    fontWeight: ann.bold ? 700 : 400,
                    lineHeight: 1.2,
                  }}
                  className={`absolute cursor-move px-1.5 py-0.5 rounded whitespace-pre-wrap ${
                    isSelected
                      ? 'ring-2 ring-blue-600 bg-blue-50/40'
                      : 'hover:ring-1 hover:ring-blue-400'
                  }`}
                >
                  {ann.text}
                </div>
              );
            }

            return (
              <div
                key={ann.id}
                onPointerDown={(e) => startDrag(e, ann)}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedId(ann.id);
                }}
                style={{
                  left: `${ann.xPct * 100}%`,
                  top: `${ann.yPct * 100}%`,
                  width: `${ann.wPct * 100}%`,
                  height: `${ann.hPct * 100}%`,
                }}
                className={`absolute cursor-move ${
                  isSelected
                    ? 'ring-2 ring-blue-600 bg-blue-50/20'
                    : 'hover:ring-1 hover:ring-blue-400'
                }`}
              >
                <img
                  src={ann.dataUrl}
                  alt={ann.type === 'signature' ? 'Signature overlay' : 'Image overlay'}
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
              </div>
            );
          })}
        </div>
      </div>

      <p className="text-xs text-slate-500">
        Tip: Drag any text, image, or signature directly on the page to position it. Total edits queued: <span className="font-semibold tabular-nums text-slate-700">{annotations.length}</span>.
      </p>

      {/* Signature Pad Modal */}
      {sigModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add Signature"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">Create Signature</h3>
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                aria-label="Close signature dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="inline-flex p-1 rounded-lg bg-slate-100">
                <button
                  type="button"
                  onClick={() => setSigMode('draw')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    sigMode === 'draw' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Draw
                </button>
                <button
                  type="button"
                  onClick={() => setSigMode('type')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    sigMode === 'type' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Type
                </button>
              </div>

              <div className="flex items-center gap-2">
                {['#0F172A', '#1D4ED8', '#DC2626'].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() => setSigColor(color)}
                    aria-label={`Ink color ${color}`}
                    style={{ backgroundColor: color }}
                    className={`w-6 h-6 rounded-full cursor-pointer ${
                      sigColor === color ? 'ring-2 ring-offset-2 ring-blue-600' : ''
                    }`}
                  />
                ))}
              </div>
            </div>

            {sigMode === 'draw' ? (
              <div className="space-y-2">
                <canvas
                  ref={sigCanvasRef}
                  width={460}
                  height={160}
                  onPointerDown={handleSigDown}
                  onPointerMove={handleSigMove}
                  onPointerUp={handleSigUp}
                  onPointerLeave={handleSigUp}
                  className="w-full h-40 rounded-xl border border-dashed border-slate-300 bg-slate-50 cursor-crosshair touch-none"
                />
                <button
                  type="button"
                  onClick={clearSigCanvas}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Clear pad
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                <input
                  type="text"
                  value={typedSig}
                  onChange={(e) => setTypedSig(e.target.value)}
                  placeholder="Type your full name..."
                  className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm focus:border-blue-600 focus:outline-none"
                />
                <div
                  style={{ color: sigColor, fontFamily: 'Georgia, serif' }}
                  className="h-24 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-3xl italic px-4 truncate"
                >
                  {typedSig || 'Your Signature'}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSigModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={insertSignature}
                className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Place Signature
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
