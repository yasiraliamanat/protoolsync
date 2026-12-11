import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, ShieldCheck, Zap } from 'lucide-react';
import { TOOLS, type ToolCategory, type ToolDefinition } from '../data/tools';
import type { UiTranslation } from '../data/translations';
import { ToolIcon } from './ToolIcon';

interface HomeViewProps {
  t: UiTranslation;
  onNavigate: (path: string) => void;
}

const CATEGORIES_ORDER: ToolCategory[] = ['to-pdf', 'from-pdf', 'edit-pdf', 'image'];

export const HomeView: React.FC<HomeViewProps> = ({ t, onNavigate }) => {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ToolCategory>('all');

  const quickShortcuts: Array<{ label: string; slug: string }> = [
    { label: 'PDF to Word Free', slug: 'pdf-to-word' },
    { label: 'Merge PDF Free', slug: 'merge-pdf' },
    { label: 'Compress PDF Online', slug: 'compress-pdf' },
    { label: 'Free PDF Converter (Word to PDF)', slug: 'word-to-pdf' },
  ];

  const categoriesToDisplay =
    selectedCategory === 'all' ? CATEGORIES_ORDER : [selectedCategory];

  const renderToolCard = (tool: ToolDefinition) => {
    const title = t.toolNames?.[tool.id] || tool.name;
    return (
      <a
        key={tool.id}
        href={`/${tool.slug}`}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(`/${tool.slug}`);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        className="group block rounded-xl border border-slate-200 bg-white p-5 hover:border-blue-500 hover:shadow-sm transition-all focus-visible:outline-2 focus-visible:outline-blue-600"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors shrink-0">
            <ToolIcon toolId={tool.id} className="w-5 h-5" />
          </div>
          <span className="text-xs font-medium text-slate-400 tabular-nums">
            {tool.acceptedLabels[0]} → {tool.outputLabel}
          </span>
        </div>

        <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors mb-1.5">
          {title}
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
          {tool.shortDesc}
        </p>
      </a>
    );
  };

  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="w-full border-b border-slate-200 bg-gradient-to-b from-blue-50/70 via-white to-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
          <div className="max-w-3xl">
            <p className="text-xs sm:text-sm font-semibold text-blue-600 mb-3">
              {t.maxFileSizeNote}
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-extrabold tracking-tight text-slate-900 leading-[1.12] mb-4">
              {t.heroTitle}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mb-7">
              {t.heroSubtitle}
            </p>

            {/* Primary Shortcut Links */}
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/merge-pdf"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/merge-pdf');
                }}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>Merge PDF Free</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>

              {quickShortcuts
                .filter((s) => s.slug !== 'merge-pdf')
                .map((shortcut) => (
                  <a
                    key={shortcut.slug}
                    href={`/${shortcut.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/${shortcut.slug}`);
                    }}
                    className="inline-flex items-center px-4 py-2.5 rounded-lg border border-slate-200 bg-white hover:border-blue-500 hover:text-blue-600 text-slate-700 text-sm font-medium transition-colors whitespace-nowrap"
                  >
                    {shortcut.label}
                  </a>
                ))}
            </div>
          </div>
        </div>
      </section>

      {/* Main 25-Tool Directory */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {/* Interactive Category Segmented Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-slate-200">
          <div>
            <h2 className="text-xl font-bold text-slate-900">{t.allTools}</h2>
            <p className="text-sm text-slate-500">
              Select any converter or editor below to upload files up to 50 MB.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter tools by category"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg self-start"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === 'all'}
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All ({TOOLS.length})
            </button>
            {CATEGORIES_ORDER.map((cat) => {
              const count = TOOLS.filter((tool) => tool.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={selectedCategory === cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-white text-blue-600 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.categories[cat]} ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Grouped Grid of All 25 Tools */}
        <div className="space-y-12">
          {categoriesToDisplay.map((category) => {
            const groupTools = TOOLS.filter((tool) => tool.category === category);
            return (
              <div key={category} id={`cat-${category}`} className="scroll-mt-6">
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                    {t.categories[category]}
                  </h2>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {groupTools.length} tools
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {groupTools.map(renderToolCard)}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Value & SEO Trust Section */}
      <section className="w-full border-t border-slate-200 bg-slate-50/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="max-w-2xl mb-8">
            <h2 className="text-2xl font-bold text-slate-900 mb-2">
              Why Choose ProToolSync as Your Free PDF Converter
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Built for fast everyday workflows across the United States and worldwide—convert PDF to Word free, compress PDF online, or merge PDF free without software installs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <Zap className="w-6 h-6 text-blue-600 mb-3" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Supports Files Up to 50 MB
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Handle multi-page scanned manuals, large Excel spreadsheets, and high-resolution photo bundles up to 50 MB directly in your browser.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <ShieldCheck className="w-6 h-6 text-blue-600 mb-3" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                Private Browser Processing
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Your tax forms, legal contracts, and resumes stay in local browser memory rather than sitting on third-party storage servers.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <CheckCircle2 className="w-6 h-6 text-blue-600 mb-3" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-900 mb-1.5">
                25 Tools, Zero Watermarks
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every converter—from PDF to Word free and Merge PDF free to Image compression—exports clean, unbranded files with zero sign-up walls.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
