import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Combine,
  Download,
  FileArchive,
  FilePenLine,
  FileText,
  FileUp,
  Lock,
  Loader2,
  Menu,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { PdfAnnotation, PdfWalaResult } from './pdfWalaEngine';

const EditPdfCanvas = lazy(() =>
  import('./EditPdfCanvas').then((m) => ({ default: m.EditPdfCanvas }))
);

const warmToolModules = (toolId?: string | null) => {
  void import('./pdfWalaEngine');
  if (toolId === 'edit-pdf') {
    void import('./EditPdfCanvas');
  }
};

type WalaToolId = 'pdf-to-word' | 'merge-pdf' | 'compress-pdf' | 'edit-pdf';

interface WalaToolMeta {
  id: WalaToolId;
  name: string;
  tagline: string;
  description: string;
  actionLabel: string;
  multiple: boolean;
  outputExt: string;
  accentBg: string;
  accentText: string;
  icon: React.ReactNode;
  highlights: string[];
}

const MAX_BYTES = 200 * 1024 * 1024; // 200 MB

function formatSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${units[i]}`;
}

const WALA_TOOLS: WalaToolMeta[] = [
  {
    id: 'pdf-to-word',
    name: 'PDF to Word',
    tagline: 'DOCX · Preserves Formatting',
    description:
      'Convert PDF documents into editable Microsoft Word (.docx) files while keeping headings, bold styles, alignment, and page breaks intact.',
    actionLabel: 'Convert to Word',
    multiple: false,
    outputExt: 'DOCX',
    accentBg: 'bg-blue-600',
    accentText: 'text-blue-600',
    icon: <FileText className="w-6 h-6" aria-hidden="true" />,
    highlights: ['Preserves headings & bold text', 'Keeps page breaks & alignment', 'Editable in Word & Google Docs'],
  },
  {
    id: 'merge-pdf',
    name: 'Merge PDF',
    tagline: 'Combine Unlimited Files',
    description:
      'Join multiple PDF files into one neatly organized document in seconds. Reorder files before merging with zero quality loss.',
    actionLabel: 'Merge PDFs Now',
    multiple: true,
    outputExt: 'PDF',
    accentBg: 'bg-sky-600',
    accentText: 'text-sky-600',
    icon: <Combine className="w-6 h-6" aria-hidden="true" />,
    highlights: ['Lossless vector & image copy', 'Drag & drop + reorder pages', 'Up to 200 MB total upload'],
  },
  {
    id: 'compress-pdf',
    name: 'Compress PDF',
    tagline: 'Smaller Size · Crisp Quality',
    description:
      'Reduce large PDF file sizes for email attachments and portal uploads while keeping text and images sharp and readable.',
    actionLabel: 'Compress PDF',
    multiple: false,
    outputExt: 'PDF',
    accentBg: 'bg-indigo-600',
    accentText: 'text-indigo-600',
    icon: <FileArchive className="w-6 h-6" aria-hidden="true" />,
    highlights: ['3 compression levels', 'Before & after size report', 'Smart smallest-file picker'],
  },
  {
    id: 'edit-pdf',
    name: 'Edit PDF',
    tagline: 'Text · Image · Signature',
    description:
      'Open any PDF in your browser to add and style text, insert images or stamps, and draw or type your handwritten signature.',
    actionLabel: 'Save Edited PDF',
    multiple: false,
    outputExt: 'PDF',
    accentBg: 'bg-blue-700',
    accentText: 'text-blue-700',
    icon: <FilePenLine className="w-6 h-6" aria-hidden="true" />,
    highlights: ['Add & drag custom text', 'Insert PNG/JPG images', 'Draw or type signatures'],
  },
];

const FAQS = [
  {
    q: 'Is PDF Wala really 100% free with no signup?',
    a: 'Yes. Every tool on PDF Wala—PDF to Word, Merge PDF, Compress PDF, and Edit PDF—is completely free to use with no account creation, no credit card, and no watermarks.',
  },
  {
    q: 'How large can my PDF files be?',
    a: 'PDF Wala supports files up to 200 MB directly in your browser. For Merge PDF, you can combine multiple files up to a combined 200 MB limit.',
  },
  {
    q: 'Are my uploaded PDF documents safe and private?',
    a: 'Yes. All conversion, merging, compression, and editing runs 100% locally in your browser memory using client-side Web engines. Your files are never uploaded to or saved on external servers.',
  },
  {
    q: 'Does PDF to Word keep my original formatting?',
    a: 'Yes. Our converter inspects PDF text coordinates, font weights, headings, line spacing, alignment, and page breaks to build a clean, structured .docx document ready for Microsoft Word or Google Docs.',
  },
  {
    q: 'How do I add my signature in Edit PDF?',
    a: 'Open Edit PDF, drop your PDF file, click "Add Signature" in the toolbar, then either draw your signature with a mouse/touchscreen or type it in cursive ink. Drag it into place and click "Save Edited PDF".',
  },
  {
    q: 'Does PDF Wala work on mobile phones and tablets?',
    a: 'Yes. PDF Wala is fully responsive and works smoothly on modern iOS Safari, Android Chrome, Windows, and macOS browsers.',
  },
];

export const PdfWalaApp: React.FC = () => {
  const [activeToolId, setActiveToolId] = useState<WalaToolId | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [infoModal, setInfoModal] = useState<'privacy' | 'terms' | 'about' | null>(null);

  // Workspace state
  const [files, setFiles] = useState<File[]>([]);
  const [pageCounts, setPageCounts] = useState<Record<string, number>>({});
  const [isDragging, setIsDragging] = useState(false);
  const [compressLevel, setCompressLevel] = useState<'low' | 'recommended' | 'extreme'>('recommended');
  const [annotations, setAnnotations] = useState<PdfAnnotation[]>([]);

  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<PdfWalaResult | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeTool = WALA_TOOLS.find((t) => t.id === activeToolId) || null;

  useEffect(() => {
    return () => {
      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
    };
  }, [downloadUrl]);

  const resetWorkspace = () => {
    setFiles([]);
    setPageCounts({});
    setAnnotations([]);
    setErrorMsg(null);
    setResult(null);
    setProgress(0);
    setProgressLabel('');
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }
  };

  const openTool = (id: WalaToolId | null) => {
    resetWorkspace();
    setActiveToolId(id);
    setMobileMenuOpen(false);
    if (id) warmToolModules(id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const addFiles = async (incoming: FileList | File[]) => {
    if (!activeTool) return;
    setErrorMsg(null);
    setResult(null);
    if (downloadUrl) {
      URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(null);
    }

    const list = Array.from(incoming).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );

    if (list.length === 0) {
      setErrorMsg('Please select a valid PDF (.pdf) file.');
      return;
    }

    const tooBig = list.find((f) => f.size > MAX_BYTES);
    if (tooBig) {
      setErrorMsg(`"${tooBig.name}" exceeds the 200 MB file limit.`);
      return;
    }

    const nextFiles = activeTool.multiple ? [...files, ...list] : [list[0]];
    const totalBytes = nextFiles.reduce((s, f) => s + f.size, 0);
    if (totalBytes > MAX_BYTES) {
      setErrorMsg('Combined file size exceeds the 200 MB limit.');
      return;
    }

    setFiles(nextFiles);
    setAnnotations([]);

    // Inspect page counts asynchronously
    try {
      const { inspectPdfPageCount } = await import('./pdfWalaEngine');
      for (const f of list) {
        const key = `${f.name}-${f.size}-${f.lastModified}`;
        try {
          const count = await inspectPdfPageCount(f);
          setPageCounts((prev) => ({ ...prev, [key]: count }));
        } catch {
          // Ignore encrypted/unreadable count previews
        }
      }
    } catch {
      // ignore
    }
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setAnnotations([]);
  };

  const moveFile = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= files.length) return;
    const copy = [...files];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setFiles(copy);
  };

  const handleProcess = async () => {
    if (!activeTool || files.length === 0) return;

    if (activeTool.id === 'merge-pdf' && files.length < 2) {
      setErrorMsg('Please add at least 2 PDF files to merge.');
      return;
    }

    setErrorMsg(null);
    setProcessing(true);
    setProgress(4);
    setProgressLabel('Starting browser engine...');

    try {
      const engine = await import('./pdfWalaEngine');
      const onProg = (pct: number, label: string) => {
        setProgress(pct);
        setProgressLabel(label);
      };

      let out: PdfWalaResult;
      if (activeTool.id === 'pdf-to-word') {
        out = await engine.convertPdfToWord(files[0], onProg);
      } else if (activeTool.id === 'merge-pdf') {
        out = await engine.mergePdfFiles(files, onProg);
      } else if (activeTool.id === 'compress-pdf') {
        out = await engine.compressPdfFile(files[0], compressLevel, onProg);
      } else {
        out = await engine.exportEditedPdf(files[0], annotations, onProg);
      }

      if (downloadUrl) URL.revokeObjectURL(downloadUrl);
      setDownloadUrl(URL.createObjectURL(out.blob));
      setResult(out);
      setProgress(100);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not process this PDF. Please try another file.'
      );
    } finally {
      setProcessing(false);
    }
  };

  const totalSelectedBytes = files.reduce((s, f) => s + f.size, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* 3-Zone Top Navigation Bar */}
      <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              openTool(null);
            }}
            className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            <img
              src="/assets/aistudio/WhatsApp_Image_2026-12-11_at_10.26.24_AM_889533d5.jpeg"
              alt="PDF Wala logo"
              width={36}
              height={36}
              decoding="async"
              fetchPriority="high"
              className="w-9 h-9 rounded-xl object-cover shrink-0 shadow-sm"
            />
            <span>
              PDF <span className="text-blue-600">Wala</span>
            </span>
          </a>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Primary tools"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600"
          >
            {WALA_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => openTool(tool.id)}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors cursor-pointer ${
                  activeToolId === tool.id
                    ? 'text-blue-600 underline underline-offset-8 decoration-2'
                    : 'hover:text-blue-600'
                }`}
              >
                {tool.name}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openTool(activeToolId ? null : 'edit-pdf')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {activeToolId ? 'All Tools' : 'Edit a PDF'}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5">
            {WALA_TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => openTool(tool.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold flex items-center justify-between cursor-pointer ${
                  activeToolId === tool.id
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{tool.name}</span>
                <span className="text-xs font-normal text-slate-400">{tool.outputExt}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <main className="flex-1">
        {!activeTool ? (
          <>
            {/* Hero Section */}
            <section className="w-full bg-gradient-to-b from-blue-50/80 via-white to-white border-b border-slate-100">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-10 sm:pt-16 sm:pb-14 text-center">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold tracking-wide mb-5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" aria-hidden="true" />
                  <span>100% Free - No Signup</span>
                </div>

                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 max-w-3xl mx-auto leading-[1.12] mb-4">
                  Every tool you need to work with PDFs in one place
                </h1>
                <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed mb-10">
                  Convert PDF to Word keeping your formatting, merge multiple PDFs, compress large files without losing quality, and edit PDFs up to <strong className="font-semibold text-slate-800">200 MB</strong> directly in your browser.
                </p>

                {/* iLovePDF-style Clean Tool Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
                  {WALA_TOOLS.map((tool) => (
                    <button
                      key={tool.id}
                      type="button"
                      onMouseEnter={() => warmToolModules(tool.id)}
                      onFocus={() => warmToolModules(tool.id)}
                      onClick={() => openTool(tool.id)}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 hover:border-blue-500 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-5">
                          <div
                            className={`w-12 h-12 rounded-xl ${tool.accentBg} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform`}
                          >
                            {tool.icon}
                          </div>
                          <span className="text-xs font-medium text-slate-400">
                            {tool.outputExt}
                          </span>
                        </div>

                        <h2 className="text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-1.5">
                          {tool.name}
                        </h2>
                        <p className="text-xs font-medium text-blue-600/90 mb-2.5">
                          {tool.tagline}
                        </p>
                        <p className="text-sm text-slate-600 leading-relaxed mb-5">
                          {tool.description}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-sm font-semibold text-blue-600">
                        <span>Open Tool</span>
                        <ArrowRight
                          className="w-4 h-4 group-hover:translate-x-1 transition-transform"
                          aria-hidden="true"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Why PDF Wala / Capabilities Band */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
              <div className="max-w-2xl mb-10">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mb-2">
                  Built for speed, quality, and total privacy
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  No software installation, no account wall, and no waiting for slow remote upload queues.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                    <Zap className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-1.5">
                    Supports Files up to 200 MB
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Process large reports, e-books, scanned handouts, and multi-document bundles up to 200 MB smoothly inside your browser.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                    <Lock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-1.5">
                    100% Private Browser Processing
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Your contracts, resumes, and personal PDFs never leave your device. Closing the tab immediately clears memory.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-1.5">
                    Clean Output, Zero Watermarks
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Every converted Word file, merged PDF, compressed document, and signed page downloads completely clean and ready to share.
                  </p>
                </div>
              </div>
            </section>

            {/* Simple 3-Step Workflow */}
            <section className="w-full bg-slate-50 border-y border-slate-200">
              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-14">
                <h2 className="text-2xl font-extrabold text-slate-900 text-center mb-10">
                  How PDF Wala Works
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  {[
                    {
                      num: '01.',
                      title: 'Choose a PDF Tool',
                      desc: 'Pick PDF to Word, Merge PDF, Compress PDF, or Edit PDF from the grid above.',
                    },
                    {
                      num: '02.',
                      title: 'Drop Your File (Up to 200 MB)',
                      desc: 'Drag and drop your PDF into the upload box. Adjust options or add text, images, and signatures.',
                    },
                    {
                      num: '03.',
                      title: 'Download Instantly',
                      desc: 'Watch the live progress bar complete in seconds and save your real output file with one click.',
                    },
                  ].map((step) => (
                    <div key={step.num} className="space-y-2">
                      <span className="text-sm font-mono font-semibold text-blue-600 tabular-nums">
                        {step.num}
                      </span>
                      <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                      <p className="text-sm text-slate-600 leading-relaxed">{step.desc}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* FAQ Section */}
            <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-14 sm:py-16">
              <div className="text-center mb-10">
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 mb-2">
                  Frequently Asked Questions
                </h2>
                <p className="text-sm sm:text-base text-slate-600">
                  Everything you need to know about PDF Wala.
                </p>
              </div>

              <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white overflow-hidden">
                {FAQS.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q}>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <span className="text-sm sm:text-base font-semibold text-slate-900">
                          {item.q}
                        </span>
                        <ChevronDown
                          className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-blue-600' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                      {isOpen && (
                        <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          /* ================= ACTIVE TOOL WORKSPACE ================= */
          <section className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
            <button
              type="button"
              onClick={() => openTool(null)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 mb-6 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Back to All Tools</span>
            </button>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div className="flex items-start gap-4">
                <div
                  className={`w-12 h-12 rounded-xl ${activeTool.accentBg} text-white flex items-center justify-center shrink-0`}
                >
                  {activeTool.icon}
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    {activeTool.name}
                  </h1>
                  <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                    {activeTool.description}
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold self-start shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>100% Free - No Signup</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm space-y-6">
              {/* Upload Dropzone */}
              {!result && (activeTool.id !== 'edit-pdf' || files.length === 0) && (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files) addFiles(e.dataTransfer.files);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-10 sm:p-12 text-center cursor-pointer transition-colors ${
                    isDragging
                      ? 'border-blue-600 bg-blue-50/70'
                      : 'border-slate-300 bg-slate-50/70 hover:border-blue-500 hover:bg-blue-50/40'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    multiple={activeTool.multiple}
                    onChange={(e) => {
                      if (e.target.files) {
                        addFiles(e.target.files);
                        e.target.value = '';
                      }
                    }}
                    className="hidden"
                  />

                  <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-4">
                    <FileUp className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <p className="text-lg font-bold text-slate-900 mb-1">
                    {activeTool.multiple
                      ? 'Drag & drop PDF files here'
                      : 'Drag & drop your PDF file here'}
                  </p>
                  <p className="text-sm text-slate-500 mb-6">
                    Supports files up to 200 MB · Processed locally in your browser
                  </p>
                  <span className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
                    {activeTool.multiple ? 'Select PDF Files' : 'Select PDF File'}
                  </span>
                </div>
              )}

              {/* Selected Files List */}
              {files.length > 0 && !result && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-slate-500">
                    <span>
                      {files.length} file{files.length === 1 ? '' : 's'} selected
                    </span>
                    <div className="flex items-center gap-4">
                      <span className="tabular-nums">
                        {formatSize(totalSelectedBytes)} / 200 MB
                      </span>
                      {activeTool.id === 'edit-pdf' && (
                        <button
                          type="button"
                          onClick={resetWorkspace}
                          className="text-blue-600 hover:underline cursor-pointer"
                        >
                          Change PDF
                        </button>
                      )}
                    </div>
                  </div>

                  {activeTool.id !== 'edit-pdf' && (
                    <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden">
                      {files.map((file, idx) => {
                        const key = `${file.name}-${file.size}-${file.lastModified}`;
                        const pages = pageCounts[key];
                        return (
                          <div
                            key={`${key}-${idx}`}
                            className="px-4 py-3 bg-white flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-slate-900 truncate">
                                {file.name}
                              </p>
                              <p className="text-xs text-slate-500 tabular-nums">
                                {formatSize(file.size)}
                                {pages ? ` · ${pages} page${pages === 1 ? '' : 's'}` : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {activeTool.multiple && files.length > 1 && (
                                <>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => moveFile(idx, -1)}
                                    aria-label="Move up"
                                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                  >
                                    <ArrowUp className="w-4 h-4" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === files.length - 1}
                                    onClick={() => moveFile(idx, 1)}
                                    aria-label="Move down"
                                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                                  >
                                    <ArrowDown className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => removeFile(idx)}
                                aria-label={`Remove ${file.name}`}
                                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Compression Level Selector */}
              {activeTool.id === 'compress-pdf' && files.length > 0 && !result && (
                <div className="space-y-2.5">
                  <span className="block text-xs font-semibold text-slate-700">
                    Compression Level
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        {
                          id: 'low',
                          label: 'Less Compression',
                          desc: 'Highest visual sharpness, mild size reduction',
                        },
                        {
                          id: 'recommended',
                          label: 'Recommended',
                          desc: 'Best balance of quality and smaller size',
                        },
                        {
                          id: 'extreme',
                          label: 'Extreme Compression',
                          desc: 'Maximum size reduction for small uploads',
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCompressLevel(opt.id)}
                        className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                          compressLevel === opt.id
                            ? 'border-blue-600 bg-blue-50 text-blue-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-sm font-bold">{opt.label}</div>
                        <div className="text-xs text-slate-500 mt-1">{opt.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Interactive Edit PDF Canvas */}
              {activeTool.id === 'edit-pdf' && files.length > 0 && !result && (
                <Suspense
                  fallback={
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-10 text-center text-sm font-medium text-slate-600 flex items-center justify-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
                      <span>Loading PDF editor...</span>
                    </div>
                  }
                >
                  <EditPdfCanvas
                    file={files[0]}
                    annotations={annotations}
                    onChangeAnnotations={setAnnotations}
                  />
                </Suspense>
              )}

              {/* Error Banner */}
              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-3 text-sm text-red-800"
                >
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Live Progress Bar */}
              {processing && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
                      {progressLabel}
                    </span>
                    <span className="font-mono tabular-nums text-blue-700">{progress}%</span>
                  </div>
                  <div
                    role="progressbar"
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label={progressLabel}
                    className="w-full h-3 rounded-full bg-slate-100 overflow-hidden"
                  >
                    <div
                      className="h-full bg-blue-600 transition-all duration-200 rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Action Footer */}
              {!result && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-100">
                  <div className="text-xs text-slate-500">
                    {activeTool.highlights.join(' · ')}
                  </div>
                  <button
                    type="button"
                    disabled={processing || files.length === 0}
                    onClick={handleProcess}
                    className="w-full sm:w-auto px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm sm:text-base font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {processing ? 'Processing...' : activeTool.actionLabel}
                  </button>
                </div>
              )}

              {/* Download Ready State */}
              {result && downloadUrl && (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 space-y-6">
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h2 className="text-xl font-bold text-slate-900">Your file is ready!</h2>
                      <p className="text-sm text-slate-700 mt-1">{result.summary}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-white p-4 text-sm">
                    <div>
                      <span className="block text-xs text-slate-500">Output Filename</span>
                      <span className="font-semibold text-slate-900 break-all">
                        {result.filename}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">Original Size</span>
                      <span className="font-mono font-medium text-slate-700 tabular-nums">
                        {formatSize(result.originalBytes)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-slate-500">Output Size</span>
                      <span className="font-mono font-bold text-blue-600 tabular-nums">
                        {formatSize(result.outputBytes)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href={downloadUrl}
                      download={result.filename}
                      className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm sm:text-base font-semibold transition-colors shadow-sm"
                    >
                      <Download className="w-5 h-5" aria-hidden="true" />
                      <span>Download {activeTool.outputExt}</span>
                    </a>
                    <button
                      type="button"
                      onClick={resetWorkspace}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Process Another File</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Switcher to Other Tools */}
            <div className="mt-12">
              <h2 className="text-lg font-bold text-slate-900 mb-4">More PDF Wala Tools</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {WALA_TOOLS.filter((t) => t.id !== activeTool.id).map((other) => (
                  <button
                    key={other.id}
                    type="button"
                    onClick={() => openTool(other.id)}
                    className="rounded-xl border border-slate-200 bg-white p-4 text-left hover:border-blue-500 transition-colors flex items-center gap-3 cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg ${other.accentBg} text-white flex items-center justify-center shrink-0`}
                    >
                      {other.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900">{other.name}</div>
                      <div className="text-xs text-slate-500 truncate">{other.tagline}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-200 bg-slate-50 mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-200">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-2 text-lg font-extrabold font-display text-slate-900">
                <img
                  src="/assets/aistudio/WhatsApp_Image_2026-12-11_at_10.26.24_AM_889533d5.jpeg"
                  alt="PDF Wala logo"
                  width={28}
                  height={28}
                  loading="lazy"
                  decoding="async"
                  className="w-7 h-7 rounded-lg object-cover shrink-0"
                />
                <span>
                  PDF <span className="text-blue-600">Wala</span>
                </span>
              </div>
              <p className="text-sm text-slate-600 max-w-md leading-relaxed">
                Fast, clean, browser-based PDF tools supporting files up to 200 MB. 100% Free - No Signup, no watermarks, and complete local privacy.
              </p>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">PDF Tools</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                {WALA_TOOLS.map((tool) => (
                  <li key={tool.id}>
                    <button
                      type="button"
                      onClick={() => openTool(tool.id)}
                      className="hover:text-blue-600 transition-colors cursor-pointer"
                    >
                      {tool.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">Information</h3>
              <ul className="space-y-2 text-sm text-slate-600">
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('about')}
                    className="hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    About PDF Wala
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('privacy')}
                    className="hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setInfoModal('terms')}
                    className="hover:text-blue-600 transition-colors cursor-pointer"
                  >
                    Terms of Use
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>© {new Date().getFullYear()} PDF Wala. All rights reserved.</p>
            <p>100% Free - No Signup · Up to 200 MB Browser Processing</p>
          </div>
        </div>
      </footer>

      {/* Clean Info Modal for About / Privacy / Terms */}
      {infoModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {infoModal === 'about'
                  ? 'About PDF Wala'
                  : infoModal === 'privacy'
                    ? 'Privacy Policy'
                    : 'Terms of Use'}
              </h2>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-sm text-slate-600 leading-relaxed space-y-3">
              {infoModal === 'about' && (
                <p>
                  PDF Wala gives everyone fast, clean access to essential PDF utilities—PDF to Word, Merge PDF, Compress PDF, and Edit PDF—directly inside the web browser up to 200 MB with zero signups or watermarks.
                </p>
              )}
              {infoModal === 'privacy' && (
                <p>
                  PDF Wala processes all documents locally inside your browser using client-side JavaScript memory. Files are never uploaded, stored, or shared with remote servers. Refreshing or closing the tab discards active file data immediately.
                </p>
              )}
              {infoModal === 'terms' && (
                <p>
                  You retain full ownership of all documents processed with PDF Wala. Tools are provided free of charge for lawful personal, academic, and commercial use. Always keep a backup copy of important original files.
                </p>
              )}
            </div>
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
