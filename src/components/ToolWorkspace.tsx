import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileUp,
  Loader2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { TOOLS, type ToolDefinition } from '../data/tools';
import type { UiTranslation } from '../data/translations';
import type {
  ConversionOptions,
  ConversionResult,
} from '../utils/converters';
import { formatBytes, MAX_FILE_SIZE_BYTES } from '../utils/formatBytes';
import { ToolIcon } from './ToolIcon';

interface ToolWorkspaceProps {
  tool: ToolDefinition;
  t: UiTranslation;
  onNavigate: (path: string) => void;
}

export const ToolWorkspace: React.FC<ToolWorkspaceProps> = ({ tool, t, onNavigate }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [result, setResult] = useState<ConversionResult | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  // Tool-specific options
  const [detectedPdfPages, setDetectedPdfPages] = useState<number | null>(null);
  const [pageRanges, setPageRanges] = useState('');
  const [splitMode, setSplitMode] = useState<'range' | 'all'>('all');
  const [rotationAngle, setRotationAngle] = useState<90 | 180 | 270>(90);
  const [compressionLevel, setCompressionLevel] = useState<'light' | 'recommended' | 'strong'>(
    'recommended'
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [imageQuality, setImageQuality] = useState(75);
  const [resizeWidth, setResizeWidth] = useState(1200);
  const [resizeHeight, setResizeHeight] = useState(800);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const [lockAspect, setLockAspect] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Clean up object URL on tool switch or reset
  useEffect(() => {
    setFiles([]);
    setErrorMsg(null);
    setResult(null);
    setProgress(0);
    setProgressText('');
    setDetectedPdfPages(null);
    setPageRanges('');
    setPassword('');
    setAspectRatio(null);
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tool.id]);

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const inspectUploadedFiles = async (nextFiles: File[]) => {
    if (nextFiles.length === 0) return;
    const primary = nextFiles[0];

    // Inspect PDF page count when applicable
    if (
      primary.name.toLowerCase().endsWith('.pdf') &&
      tool.id !== 'unlock-pdf'
    ) {
      try {
        const { getPdfPageCount } = await import('../utils/pdfWorker');
        const count = await getPdfPageCount(primary);
        setDetectedPdfPages(count);
      } catch {
        setDetectedPdfPages(null);
      }
    } else {
      setDetectedPdfPages(null);
    }

    // Inspect Image dimensions for resize-image
    if (tool.id === 'resize-image') {
      const url = URL.createObjectURL(primary);
      const img = new Image();
      img.onload = () => {
        setResizeWidth(img.naturalWidth);
        setResizeHeight(img.naturalHeight);
        setAspectRatio(img.naturalWidth / Math.max(1, img.naturalHeight));
        URL.revokeObjectURL(url);
      };
      img.onerror = () => URL.revokeObjectURL(url);
      img.src = url;
    }
  };

  const handleFilesAdded = async (incoming: FileList | File[]) => {
    setErrorMsg(null);
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
    setResult(null);

    const list = Array.from(incoming);
    if (list.length === 0) return;

    const oversized = list.find((f) => f.size > MAX_FILE_SIZE_BYTES);
    if (oversized) {
      setErrorMsg(`${oversized.name}: ${t.fileTooLarge}`);
      return;
    }

    const totalSize = (tool.multiple ? [...files, ...list] : list).reduce(
      (sum, f) => sum + f.size,
      0
    );
    if (totalSize > MAX_FILE_SIZE_BYTES) {
      setErrorMsg(t.fileTooLarge);
      return;
    }

    const next = tool.multiple ? [...files, ...list] : [list[0]];
    setFiles(next);
    await inspectUploadedFiles(next);
  };

  const removeFile = (index: number) => {
    const next = files.filter((_, i) => i !== index);
    setFiles(next);
    if (next.length === 0) {
      setDetectedPdfPages(null);
    }
  };

  const moveFile = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= files.length) return;
    const next = [...files];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setFiles(next);
  };

  const handleConvert = async () => {
    if (files.length === 0) {
      setErrorMsg('Please select a file to convert first.');
      return;
    }

    setErrorMsg(null);
    setIsConverting(true);
    setProgress(5);
    setProgressText(t.converting);

    const options: ConversionOptions = {
      pageRanges,
      splitMode,
      rotationAngle,
      compressionLevel,
      password,
      imageQuality: imageQuality / 100,
      resizeWidth,
      resizeHeight,
    };

    try {
      const { runToolConversion } = await import('../utils/converters');
      const res = await runToolConversion(tool.id, files, options, (pct, msg) => {
        setProgress(pct);
        setProgressText(msg);
      });
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      const url = URL.createObjectURL(res.blob);
      setDownloadUrl(url);
      setResult(res);
      setProgress(100);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Conversion failed. Please check your file.');
    } finally {
      setIsConverting(false);
    }
  };

  const handleReset = () => {
    setFiles([]);
    setResult(null);
    setErrorMsg(null);
    setProgress(0);
    setProgressText('');
    setDetectedPdfPages(null);
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
  };

  const relatedTools = TOOLS.filter((item) => item.id !== tool.id).slice(0, 4);

  return (
    <div className="w-full">
      {/* Breadcrumb & Hero Header */}
      <section className="w-full border-b border-slate-200 bg-gradient-to-b from-blue-50/60 to-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 pb-8">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500 mb-4">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="hover:text-blue-600 transition-colors"
            >
              Home
            </a>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>{t.categories[tool.category]}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="text-slate-900 font-medium">{tool.name}</span>
          </nav>

          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <ToolIcon toolId={tool.id} className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 mb-2">
                {tool.h1}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                {tool.shortDesc} {t.maxFileSizeNote}.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Upload & Conversion Workspace */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
          {/* Upload Dropzone */}
          {!result && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files) {
                  handleFilesAdded(e.dataTransfer.files);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              className={`rounded-xl border-2 border-dashed p-8 sm:p-10 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-blue-600 bg-blue-50/70'
                  : 'border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/30'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={tool.acceptAttr}
                multiple={tool.multiple}
                onChange={(e) => {
                  if (e.target.files) {
                    handleFilesAdded(e.target.files);
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
              <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-4">
                <FileUp className="w-6 h-6" aria-hidden="true" />
              </div>
              <p className="text-base sm:text-lg font-bold text-slate-900 mb-1">
                {t.dropzoneTitle}
              </p>
              <p className="text-xs sm:text-sm text-slate-500 mb-5">
                {t.dropzoneSubtitle} · Accepted: {tool.acceptedLabels.join(', ')}
              </p>
              <span className="inline-flex items-center justify-center px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors">
                {t.browseFiles}
              </span>
            </div>
          )}

          {/* Selected Files List */}
          {files.length > 0 && !result && (
            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
                  Selected {files.length} file{files.length > 1 ? 's' : ''}
                  {detectedPdfPages !== null ? ` · ${detectedPdfPages} pages detected` : ''}
                </span>
                <span className="tabular-nums">
                  Total: {formatBytes(files.reduce((s, f) => s + f.size, 0))} / 50 MB
                </span>
              </div>

              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-3 px-4 py-3 bg-white"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{file.name}</p>
                      <p className="text-xs text-slate-500 tabular-nums">{formatBytes(file.size)}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {tool.multiple && files.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={() => moveFile(idx, -1)}
                            disabled={idx === 0}
                            aria-label="Move file up"
                            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveFile(idx, 1)}
                            disabled={idx === files.length - 1}
                            aria-label="Move file down"
                            className="p-1.5 rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                          >
                            <ArrowDown className="w-4 h-4" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        aria-label={`Remove ${file.name}`}
                        className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contextual Tool Parameters */}
          {files.length > 0 && !result && (
            <div className="mt-6 space-y-4">
              {tool.id === 'split-pdf' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap gap-3">
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                      <input
                        type="radio"
                        name="splitMode"
                        checked={splitMode === 'all'}
                        onChange={() => setSplitMode('all')}
                        className="accent-blue-600"
                      />
                      Split every page into separate PDFs (ZIP)
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                      <input
                        type="radio"
                        name="splitMode"
                        checked={splitMode === 'range'}
                        onChange={() => setSplitMode('range')}
                        className="accent-blue-600"
                      />
                      Extract custom page range
                    </label>
                  </div>
                  {splitMode === 'range' && (
                    <div>
                      <label htmlFor="split-range" className="block text-xs font-medium text-slate-600 mb-1">
                        Pages to extract {detectedPdfPages ? `(1–${detectedPdfPages})` : ''} — e.g., 1-3, 5
                      </label>
                      <input
                        id="split-range"
                        type="text"
                        value={pageRanges}
                        onChange={(e) => setPageRanges(e.target.value)}
                        placeholder="1-3, 5"
                        className="w-full sm:w-72 h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {tool.id === 'compress-pdf' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">
                    Compression Level
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: 'light', label: 'Light Compression', desc: 'High DPI, mild size drop' },
                        { id: 'recommended', label: 'Recommended', desc: 'Best size & clarity balance' },
                        { id: 'strong', label: 'Strong Compression', desc: 'Smallest file size' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCompressionLevel(opt.id)}
                        className={`text-start p-3 rounded-lg border transition-colors cursor-pointer ${
                          compressionLevel === opt.id
                            ? 'border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-sm font-semibold">{opt.label}</div>
                        <div className="text-xs text-slate-500">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tool.id === 'rotate-pdf' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-2">
                      Rotation Angle
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {([90, 180, 270] as const).map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => setRotationAngle(deg)}
                          className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors cursor-pointer ${
                            rotationAngle === deg
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-blue-400'
                          }`}
                        >
                          {deg}° {deg === 90 ? 'Clockwise' : deg === 180 ? 'Flip' : 'Counter-Clockwise'}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label htmlFor="rotate-pages" className="block text-xs font-medium text-slate-600 mb-1">
                      Specific pages (optional — leave blank for all pages)
                    </label>
                    <input
                      id="rotate-pages"
                      type="text"
                      value={pageRanges}
                      onChange={(e) => setPageRanges(e.target.value)}
                      placeholder="e.g. 1, 3-4"
                      className="w-full sm:w-72 h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {tool.id === 'delete-pages' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <label htmlFor="delete-pages-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Enter page numbers to delete {detectedPdfPages ? `(Document has ${detectedPdfPages} pages)` : ''}
                  </label>
                  <input
                    id="delete-pages-input"
                    type="text"
                    value={pageRanges}
                    onChange={(e) => setPageRanges(e.target.value)}
                    placeholder="e.g. 1, 3-5"
                    className="w-full sm:w-80 h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}

              {(tool.id === 'protect-pdf' || tool.id === 'unlock-pdf') && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <label htmlFor="pdf-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {tool.id === 'protect-pdf'
                      ? 'Set PDF Password'
                      : 'Enter Current PDF Password to Unlock'}
                  </label>
                  <div className="relative w-full sm:w-80">
                    <input
                      id="pdf-password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password..."
                      className="w-full h-10 ps-3 pe-10 text-sm bg-white border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute end-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              )}

              {tool.id === 'compress-image' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <label htmlFor="img-quality" className="text-xs font-semibold text-slate-700">
                      Image Output Quality
                    </label>
                    <span className="text-sm font-mono font-semibold text-blue-600 tabular-nums">
                      {imageQuality}%
                    </span>
                  </div>
                  <input
                    id="img-quality"
                    type="range"
                    min={15}
                    max={95}
                    value={imageQuality}
                    onChange={(e) => setImageQuality(Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                  />
                </div>
              )}

              {tool.id === 'resize-image' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
                    <div>
                      <label htmlFor="resize-w" className="block text-xs font-semibold text-slate-700 mb-1">
                        Width (px)
                      </label>
                      <input
                        id="resize-w"
                        type="number"
                        min={1}
                        max={10000}
                        value={resizeWidth}
                        onChange={(e) => {
                          const w = Math.max(1, Number(e.target.value));
                          setResizeWidth(w);
                          if (lockAspect && aspectRatio) {
                            setResizeHeight(Math.max(1, Math.round(w / aspectRatio)));
                          }
                        }}
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="resize-h" className="block text-xs font-semibold text-slate-700 mb-1">
                        Height (px)
                      </label>
                      <input
                        id="resize-h"
                        type="number"
                        min={1}
                        max={10000}
                        value={resizeHeight}
                        onChange={(e) => {
                          const h = Math.max(1, Number(e.target.value));
                          setResizeHeight(h);
                          if (lockAspect && aspectRatio) {
                            setResizeWidth(Math.max(1, Math.round(h * aspectRatio)));
                          }
                        }}
                        className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={lockAspect}
                      onChange={(e) => setLockAspect(e.target.checked)}
                      className="accent-blue-600"
                    />
                    Lock original aspect ratio
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Error Feedback */}
          {errorMsg && (
            <div
              role="alert"
              className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-3 text-sm text-red-800"
            >
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Progress Bar */}
          {isConverting && (
            <div className="mt-6 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                <span className="flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
                  {progressText}
                </span>
                <span className="font-mono tabular-nums">{progress}%</span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={progressText}
                className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden"
              >
                <div
                  className="h-full bg-blue-600 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Primary Convert CTA Button */}
          {!result && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-slate-500">{t.privacyGuarantee}</p>
              <button
                type="button"
                disabled={isConverting || files.length === 0}
                onClick={handleConvert}
                className="w-full sm:w-auto px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm sm:text-base transition-colors cursor-pointer"
              >
                {isConverting ? t.converting : `${t.convertButton} (${tool.name})`}
              </button>
            </div>
          )}

          {/* Conversion Complete Result Card */}
          {result && downloadUrl && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-6 space-y-5">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Conversion Complete</h2>
                  <p className="text-sm text-slate-700 mt-0.5">{result.summary}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white rounded-lg border border-slate-200 p-4 text-sm">
                <div>
                  <span className="block text-xs text-slate-500">Output File</span>
                  <span className="font-semibold text-slate-900 break-all">{result.filename}</span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Original Size</span>
                  <span className="font-mono font-medium text-slate-700 tabular-nums">
                    {formatBytes(result.originalBytes)}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">New Size</span>
                  <span className="font-mono font-semibold text-blue-600 tabular-nums">
                    {formatBytes(result.outputBytes)}
                  </span>
                </div>
              </div>

              {result.previewText && (
                <div className="rounded-lg border border-slate-200 bg-white p-4">
                  <span className="block text-xs font-semibold text-slate-500 mb-2">
                    Extracted Text Preview
                  </span>
                  <pre className="text-xs font-mono text-slate-700 whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {result.previewText}
                  </pre>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={downloadUrl}
                  download={result.filename}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-colors"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>{t.downloadResult}</span>
                </a>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium text-sm transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" aria-hidden="true" />
                  <span>{t.resetTool}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* SEO How-To, FAQ & Internal Cross-Linking */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 pb-12 space-y-10">
        {/* How-To Guide */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 mb-4">{t.howToTitle}</h2>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {tool.howToSteps.map((step, i) => (
              <li key={i} className="space-y-1.5">
                <span className="text-xs font-bold text-blue-600 tabular-nums">
                  0{i + 1}. Step {i + 1}
                </span>
                <p className="text-sm text-slate-700 leading-relaxed">{step}</p>
              </li>
            ))}
          </ol>
        </div>

        {/* FAQ Section */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900 mb-5">{t.faqTitle}</h2>
          <div className="divide-y divide-slate-200">
            {tool.faqs.map((faq, idx) => (
              <div key={idx} className="py-4 first:pt-0 last:pb-0">
                <h3 className="text-base font-semibold text-slate-900 mb-1.5">{faq.question}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 pt-5 border-t border-slate-100 text-xs text-slate-500 leading-relaxed">
            Keywords: {tool.keywords.join(' · ')}
          </p>
        </div>

        {/* Related Tools */}
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-4">{t.relatedToolsTitle}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {relatedTools.map((rel) => (
              <a
                key={rel.id}
                href={`/${rel.slug}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/${rel.slug}`);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-500 transition-colors"
              >
                <div className="flex items-center gap-2.5 mb-2">
                  <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <ToolIcon toolId={rel.id} className="w-4 h-4" />
                  </span>
                  <span className="text-sm font-bold text-slate-900">{rel.name}</span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">{rel.shortDesc}</p>
              </a>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
