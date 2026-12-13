import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Menu, Search, X } from 'lucide-react';
import { TOOLS, type ToolCategory, type ToolDefinition } from '../data/tools';
import { LANGUAGES, type LanguageCode, type UiTranslation } from '../data/translations';
import { PWAInstallButton } from '../pwa/PWAInstallButton';

interface HeaderProps {
  currentPath: string;
  language: LanguageCode;
  t: UiTranslation;
  onNavigate: (path: string) => void;
  onLanguageChange: (lang: LanguageCode) => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentPath,
  language,
  t,
  onNavigate,
  onLanguageChange,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 8);
    return TOOLS.filter(
      (tool) =>
        tool.name.toLowerCase().includes(q) ||
        tool.shortDesc.toLowerCase().includes(q) ||
        tool.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
        t.categories[tool.category].toLowerCase().includes(q)
    ).slice(0, 10);
  }, [query, t]);

  // Global keyboard shortcut: '/' or Ctrl+K / Cmd+K focuses search bar
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsOpen(true);
      } else if (!isTyping && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, []);

  // Close search dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectTool = (tool: ToolDefinition) => {
    setQuery('');
    setIsOpen(false);
    setMobileMenuOpen(false);
    onNavigate(`/${tool.slug}`);
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setIsOpen(true);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filteredTools.length ? (prev + 1) % filteredTools.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filteredTools.length ? (prev - 1 + filteredTools.length) % filteredTools.length : 0
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredTools[activeIndex]) {
        handleSelectTool(filteredTools[activeIndex]);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      searchInputRef.current?.blur();
    }
  };

  const navCategories: Array<{ key: ToolCategory; path: string }> = [
    { key: 'to-pdf', path: '/#to-pdf' },
    { key: 'from-pdf', path: '/#from-pdf' },
    { key: 'edit-pdf', path: '/#edit-pdf' },
    { key: 'image', path: '/#image' },
  ];

  const handleCategoryClick = (cat: ToolCategory) => {
    setMobileMenuOpen(false);
    if (currentPath !== '/') {
      onNavigate('/');
      setTimeout(() => {
        document.getElementById(`cat-${cat}`)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(`cat-${cat}`)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="w-full bg-white border-b border-slate-200 relative z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-600 rounded-md"
        >
          <span className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <path d="M9 15h6" />
              <path d="M9 11h3" />
            </svg>
          </span>
          <span className="font-display">
            ProTool<span className="text-blue-600">Sync</span>
          </span>
        </a>

        {/* Zone 2: Category Links + Instant Keyboard Search Bar */}
        <div className="hidden md:flex items-center gap-6 flex-1 min-w-0 justify-center">
          <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-600 shrink-0">
            {navCategories.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleCategoryClick(item.key)}
                className="hover:text-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1"
              >
                {t.categories[item.key]}
              </button>
            ))}
          </nav>

          {/* Instant Keyboard Search */}
          <div ref={dropdownRef} className="relative flex-1 max-w-md min-w-[220px]">
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-slate-400 absolute start-3 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="search"
                role="combobox"
                aria-expanded={isOpen}
                aria-controls="tool-search-listbox"
                aria-label={t.searchPlaceholder}
                value={query}
                onFocus={() => setIsOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                  setIsOpen(true);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={t.searchPlaceholder}
                className="w-full h-10 ps-9 pe-14 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none transition-colors"
              />
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-mono text-slate-400 bg-white border border-slate-200 rounded absolute end-2.5 pointer-events-none">
                Ctrl+K
              </kbd>
            </div>

            {isOpen && (
              <div
                id="tool-search-listbox"
                role="listbox"
                className="absolute top-full mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-50 max-h-96 overflow-y-auto"
              >
                {filteredTools.length === 0 ? (
                  <div className="px-4 py-6 text-sm text-slate-500 text-center">
                    {t.noSearchResults}
                  </div>
                ) : (
                  filteredTools.map((tool, index) => (
                    <button
                      key={tool.id}
                      type="button"
                      role="option"
                      aria-selected={index === activeIndex}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleSelectTool(tool)}
                      className={`w-full text-start px-4 py-2.5 flex items-center justify-between gap-3 border-b border-slate-100 last:border-b-0 transition-colors cursor-pointer ${
                        index === activeIndex ? 'bg-blue-50 text-blue-900' : 'hover:bg-slate-50 text-slate-800'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">
                          {t.toolNames?.[tool.id] || tool.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">{tool.shortDesc}</div>
                      </div>
                      <span className="text-xs text-slate-400 whitespace-nowrap shrink-0">
                        {t.categories[tool.category]} · {tool.outputLabel}
                      </span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* Zone 3: Install App + Language Selector + Mobile Menu Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <PWAInstallButton />
          <div className="relative flex items-center">
            <Globe
              className="w-4 h-4 text-slate-500 absolute start-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="language-selector" className="sr-only">
              Select Language
            </label>
            <select
              id="language-selector"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="h-9 ps-8 pe-6 text-xs sm:text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:border-blue-500 focus:border-blue-600 focus:outline-none cursor-pointer"
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeName} ({lang.label})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation and search"
            className="md:hidden w-10 h-10 rounded-lg border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-50"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Search & Category Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-3 pointer-events-none" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && filteredTools[0]) {
                  handleSelectTool(filteredTools[0]);
                }
              }}
              placeholder={t.searchPlaceholder}
              className="w-full h-10 ps-9 pe-3 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
            />
          </div>

          {query.trim().length > 0 && (
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-60 overflow-y-auto">
              {filteredTools.map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => handleSelectTool(tool)}
                  className="w-full text-start px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-blue-50 flex items-center justify-between"
                >
                  <span>{t.toolNames?.[tool.id] || tool.name}</span>
                  <span className="text-xs text-slate-400">{tool.outputLabel}</span>
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {navCategories.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => handleCategoryClick(item.key)}
                className="px-3 py-2 text-sm font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg text-start hover:border-blue-400"
              >
                {t.categories[item.key]}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
