import React from 'react';
import type { UiTranslation } from '../data/translations';

interface FooterProps {
  t: UiTranslation;
  onNavigate: (path: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ t, onNavigate }) => {
  const link = (path: string, label: string) => (
    <a
      href={path}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(path);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      className="text-sm text-slate-600 hover:text-blue-600 transition-colors whitespace-nowrap"
    >
      {label}
    </a>
  );

  return (
    <footer className="w-full border-t border-slate-200 bg-slate-50 mt-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-200">
          <div className="md:col-span-2 space-y-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900 font-display"
            >
              <span>
                ProTool<span className="text-blue-600">Sync</span>
              </span>
            </a>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              {t.footerTagline}
            </p>
            <p className="text-xs text-slate-500">
              {t.privacyGuarantee}
            </p>
            <p className="text-xs text-slate-500">
              Contact:{' '}
              <a
                href="mailto:contact@protoolsync.com"
                className="text-blue-600 hover:underline"
              >
                contact@protoolsync.com
              </a>
            </p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Popular PDF Tools</h3>
            <ul className="space-y-2">
              <li>{link('/pdf-to-word', 'PDF to Word Free')}</li>
              <li>{link('/merge-pdf', 'Merge PDF Free')}</li>
              <li>{link('/compress-pdf', 'Compress PDF Online')}</li>
              <li>{link('/word-to-pdf', 'Free PDF Converter')}</li>
              <li>{link('/jpg-to-pdf', 'JPG to PDF')}</li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Company & Legal</h3>
            <ul className="space-y-2">
              <li>{link('/about-us', t.footerAbout)}</li>
              <li>{link('/contact-us', t.footerContact)}</li>
              <li>{link('/privacy-policy', t.footerPrivacy)}</li>
              <li>{link('/terms-and-conditions', t.footerTerms)}</li>
              <li>{link('/disclaimer', t.footerDisclaimer)}</li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} ProToolSync (protoolsync.com). All rights reserved. Built for fast browser productivity.</p>
          <p>Supports files up to 50 MB · Free PDF Converter · United States & Worldwide</p>
        </div>
      </div>
    </footer>
  );
};
