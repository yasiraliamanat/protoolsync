import { useCallback, useEffect, useState } from 'react';
import {
  NativeAdBanner,
  RectangleAd,
  SkyscraperAd,
  TopResponsiveAd,
} from './components/AdUnits';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { LEGAL_SEO_META, LegalPages, type LegalSlug } from './components/LegalPages';
import { ToolWorkspace } from './components/ToolWorkspace';
import { TOOL_BY_SLUG, TRENDING_KEYWORDS } from './data/tools';
import { LANGUAGES, TRANSLATIONS, type LanguageCode } from './data/translations';
import { OfflineIndicator } from './pwa/PWAInstallButton';
import { applySeoMetadata } from './utils/seoManager';

const LEGAL_SLUGS = new Set<string>([
  'about-us',
  'contact-us',
  'privacy-policy',
  'terms-and-conditions',
  'disclaimer',
]);

function resolveCurrentRoute(): string {
  const pathname = window.location.pathname.replace(/\/+$/, '');
  if (pathname && pathname !== '/') {
    return pathname;
  }
  const hashSlug = window.location.hash.replace(/^#\/?/, '').trim();
  if (hashSlug && (TOOL_BY_SLUG[hashSlug] || LEGAL_SLUGS.has(hashSlug))) {
    return `/${hashSlug}`;
  }
  return '/';
}

function normalizePath(pathname: string): string {
  const cleaned = pathname.replace(/\/+$/, '');
  return cleaned === '' ? '/' : cleaned;
}

export default function App() {
  const [currentPath, setCurrentPath] = useState<string>(() => resolveCurrentRoute());
  const [language, setLanguage] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('protoolsync_lang') as LanguageCode | null;
    if (saved && TRANSLATIONS[saved]) return saved;
    return 'en';
  });

  const navigate = useCallback((path: string) => {
    const normalized = normalizePath(path);
    if (normalized !== normalizePath(window.location.pathname)) {
      window.history.pushState({}, '', normalized);
    }
    setCurrentPath(normalized);
  }, []);

  useEffect(() => {
    const onRouteChange = () => {
      setCurrentPath(resolveCurrentRoute());
    };
    window.addEventListener('popstate', onRouteChange);
    window.addEventListener('hashchange', onRouteChange);
    return () => {
      window.removeEventListener('popstate', onRouteChange);
      window.removeEventListener('hashchange', onRouteChange);
    };
  }, []);

  const handleLanguageChange = (lang: LanguageCode) => {
    setLanguage(lang);
    localStorage.setItem('protoolsync_lang', lang);
  };

  const t = TRANSLATIONS[language];
  const langMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];
  const slug = currentPath.startsWith('/') ? currentPath.slice(1) : currentPath;
  const activeTool = TOOL_BY_SLUG[slug];
  const activeLegal = LEGAL_SLUGS.has(slug) ? (slug as LegalSlug) : null;

  // Keep <title>, meta description, keywords, canonical & Schema.org JSON-LD synced per route
  useEffect(() => {
    if (activeTool) {
      applySeoMetadata({
        title: activeTool.seoTitle,
        description: activeTool.metaDescription,
        keywords: activeTool.keywords,
        path: `/${activeTool.slug}`,
        lang: langMeta.code,
        dir: langMeta.dir,
        schemaType: 'WebApplication',
        howToSteps: activeTool.howToSteps,
        faqs: activeTool.faqs,
      });
    } else if (activeLegal) {
      const legalMeta = LEGAL_SEO_META[activeLegal];
      applySeoMetadata({
        title: legalMeta.title,
        description: legalMeta.description,
        keywords: [...TRENDING_KEYWORDS, 'protoolsync', activeLegal.replace(/-/g, ' ')],
        path: `/${activeLegal}`,
        lang: langMeta.code,
        dir: langMeta.dir,
        schemaType: 'WebPage',
      });
    } else {
      applySeoMetadata({
        title: 'ProToolSync – Free PDF Converter, Merge, Split & Compress Online',
        description:
          'Free online PDF converter with 25 tools. Convert PDF to Word free, compress PDF online, merge PDF free, and edit images up to 50 MB.',
        keywords: [
          ...TRENDING_KEYWORDS,
          'protoolsync',
          'pdf tools free',
          'split pdf',
          'word to pdf',
          'jpg to pdf',
          'compress image',
        ],
        path: '/',
        lang: langMeta.code,
        dir: langMeta.dir,
        schemaType: 'WebApplication',
      });
    }
  }, [activeTool, activeLegal, langMeta.code, langMeta.dir]);

  return (
    <div dir={langMeta.dir} className="min-h-screen flex flex-col bg-white text-slate-900">
      <Header
        currentPath={currentPath}
        language={language}
        t={t}
        onNavigate={navigate}
        onLanguageChange={handleLanguageChange}
      />

      <TopResponsiveAd adLabel={t.adLabel} />

      <div className="flex-1 w-full flex justify-center">
        <main className="flex-1 min-w-0">
          {activeTool ? (
            <ToolWorkspace tool={activeTool} t={t} onNavigate={navigate} />
          ) : activeLegal ? (
            <LegalPages slug={activeLegal} onNavigate={navigate} />
          ) : (
            <HomeView t={t} onNavigate={navigate} />
          )}
        </main>
        <SkyscraperAd adLabel={t.adLabel} />
      </div>

      <RectangleAd adLabel={t.adLabel} />
      <NativeAdBanner adLabel={t.adLabel} />

      <Footer t={t} onNavigate={navigate} />
      <OfflineIndicator />
    </div>
  );
}
