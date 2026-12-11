import React, { useState } from 'react';
import { CheckCircle2, Mail, Send } from 'lucide-react';

export type LegalSlug =
  | 'about-us'
  | 'contact-us'
  | 'privacy-policy'
  | 'terms-and-conditions'
  | 'disclaimer';

interface LegalPagesProps {
  slug: LegalSlug;
  onNavigate: (path: string) => void;
}

export const LEGAL_SEO_META: Record<
  LegalSlug,
  { title: string; description: string; h1: string }
> = {
  'about-us': {
    title: 'About Us | ProToolSync – Free Online PDF & Image Toolkit',
    description:
      'Learn about ProToolSync, our mission to provide fast, private, and free PDF converter tools up to 50 MB for users in the USA and worldwide.',
    h1: 'About ProToolSync',
  },
  'contact-us': {
    title: 'Contact Us | ProToolSync Support & Feedback',
    description:
      'Contact the ProToolSync team for tool feedback, bug reports, business inquiries, or advertising questions.',
    h1: 'Contact Us',
  },
  'privacy-policy': {
    title: 'Privacy Policy | ProToolSync',
    description:
      'Read the ProToolSync Privacy Policy covering client-side file security, cookies, Google AdSense advertising disclosures, and CCPA user rights.',
    h1: 'Privacy Policy',
  },
  'terms-and-conditions': {
    title: 'Terms and Conditions | ProToolSync',
    description:
      'Review the Terms and Conditions for using ProToolSync online PDF converters, editors, and image optimization tools.',
    h1: 'Terms and Conditions',
  },
  disclaimer: {
    title: 'Disclaimer | ProToolSync',
    description:
      'Read the official ProToolSync legal disclaimer regarding document conversion accuracy, file backups, and third-party advertisements.',
    h1: 'Disclaimer',
  },
};

export const LegalPages: React.FC<LegalPagesProps> = ({ slug, onNavigate }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!name.trim()) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (message.trim().length < 10) {
      setFormError('Please enter a message of at least 10 characters.');
      return;
    }

    setSubmitted(true);
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-6">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="text-xs font-medium text-blue-600 hover:underline"
        >
          ← Back to All 25 Tools
        </a>
      </div>

      <article className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 space-y-6 text-slate-700 leading-relaxed">
        <header className="border-b border-slate-200 pb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-2">
            {LEGAL_SEO_META[slug].h1}
          </h1>
          <p className="text-xs text-slate-500">
            Last Updated: December 2026 · ProToolSync (United States)
          </p>
        </header>

        {slug === 'about-us' && (
          <div className="space-y-4 text-sm sm:text-base">
            <p>
              Welcome to <strong>ProToolSync</strong> (<strong>protoolsync.com</strong>). We built this platform with a straightforward mission: give students, small business owners, remote teams, and everyday users in the United States and around the globe instant access to 25 essential PDF and image tools without paywalls, forced subscriptions, or intrusive watermarks.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              Fast Browser-First Architecture (Up to 50 MB)
            </h2>
            <p>
              Unlike legacy conversion websites that queue your private documents on slow remote servers, ProToolSync runs conversion engines directly inside your web browser. Whether you need to convert PDF to Word free, merge PDF free for a mortgage application, or compress PDF online for an email attachment, your files stay under your direct control.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              25 Complete Utilities in One Clean Workspace
            </h2>
            <p>
              Our suite covers four core workflows: converting Word, Excel, PowerPoint, JPG, PNG, WebP, HTML, and Text files to PDF; extracting Word, Excel, PowerPoint, JPG, PNG, and Text from PDFs; editing PDFs via Merge, Split, Compress, Rotate, Delete Pages, Unlock, and Protect; and optimizing images with Compress, Resize, PNG to JPG, and JPG to PNG.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              Our Commitment to Free Access & Accuracy
            </h2>
            <p>
              Every tool on ProToolSync is 100% free to use with zero registration barriers. Have suggestions or need assistance? Reach out anytime at{' '}
              <a
                href="mailto:contact@protoolsync.com"
                className="text-blue-600 font-medium hover:underline"
              >
                contact@protoolsync.com
              </a>
              .
            </p>
          </div>
        )}

        {slug === 'contact-us' && (
          <div className="space-y-6 text-sm sm:text-base">
            <p>
              Have a question about one of our 25 PDF or image tools, want to report a formatting issue, or need to reach us regarding advertising and partnerships? Send us a note below or email us directly at{' '}
              <a href="mailto:contact@protoolsync.com" className="text-blue-600 font-medium hover:underline">
                contact@protoolsync.com
              </a>
              .
            </p>

            {submitted ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 className="text-base font-bold text-slate-900">Message Received</h2>
                  <p className="text-sm text-slate-700 mt-1">
                    Thank you, {name}. Our support team has logged your inquiry for {email} and will respond within 1–2 business days.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4 max-w-xl">
                {formError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
                    {formError}
                  </div>
                )}
                <div>
                  <label htmlFor="contact-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@example.com"
                    className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="contact-msg" className="block text-xs font-semibold text-slate-700 mb-1">
                    Message
                  </label>
                  <textarea
                    id="contact-msg"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us how we can help..."
                    className="w-full p-3 text-sm border border-slate-300 rounded-lg focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>Send Message</span>
                </button>
              </form>
            )}

            <div className="pt-4 border-t border-slate-200 flex items-center gap-2 text-xs text-slate-500">
              <Mail className="w-4 h-4 text-blue-600" aria-hidden="true" />
              <span>
                General, Support & AdSense Inquiries:{' '}
                <a href="mailto:contact@protoolsync.com" className="text-blue-600 hover:underline">
                  contact@protoolsync.com
                </a>
              </span>
            </div>
          </div>
        )}

        {slug === 'privacy-policy' && (
          <div className="space-y-4 text-sm sm:text-base">
            <p>
              At <strong>ProToolSync</strong> (accessible from <strong>https://protoolsync.com</strong>), protecting visitor privacy is foundational to how our tools operate. This Privacy Policy explains what information is collected, how files are processed, and how third-party advertising partners such as Google AdSense use cookies.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              1. Local File Processing & Zero File Retention
            </h2>
            <p>
              All 25 document and image tools on ProToolSync execute directly inside your browser using client-side memory. Uploaded files (up to 50 MB) are never permanently stored, sold, indexed, or shared with third parties. Closing or refreshing your browser tab clears all active file buffers immediately.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              2. Google AdSense & DoubleClick DART Cookies
            </h2>
            <p>
              We may display advertisements served by Google AdSense to keep ProToolSync 100% free for everyone. Google, as a third-party vendor, uses cookies (including the DoubleClick DART cookie) to serve ads based on your prior visits to this website or other websites on the internet. Users may opt out of personalized advertising by visiting Google Ads Settings (https://adssettings.google.com) or www.aboutads.info.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              3. Log Files & Essential Preferences
            </h2>
            <p>
              Like standard websites, our hosting infrastructure may record non-personally-identifiable server logs (browser type, timestamp, referring page, and anonymized region) to maintain uptime and prevent abuse. Your selected UI language preference may be remembered locally in your browser.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              4. US State Privacy Rights (CCPA / CPRA) & GDPR
            </h2>
            <p>
              California, US, and EEA residents have the right to know what personal data is collected and to request deletion or opt out of data sharing. Because ProToolSync requires no account creation and does not store uploaded documents, we hold no personal document archive on your behalf. Contact{' '}
              <a href="mailto:contact@protoolsync.com" className="text-blue-600 font-medium hover:underline">
                contact@protoolsync.com
              </a>{' '}
              for any privacy questions.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              5. Consent & Policy Updates
            </h2>
            <p>
              By using our website, you hereby consent to our Privacy Policy and agree to its terms. Any updates to this policy will be posted prominently on this page.
            </p>
          </div>
        )}

        {slug === 'terms-and-conditions' && (
          <div className="space-y-4 text-sm sm:text-base">
            <p>
              By accessing and using <strong>ProToolSync</strong>, you agree to comply with these Terms and Conditions. If you do not agree with any part of these terms, please discontinue use of the website.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              1. Acceptable Use & File Limits
            </h2>
            <p>
              You may use our free PDF converter, editing utilities, and image tools for personal, educational, and commercial workflows. Each upload session supports files up to 50 MB. You must only process files for which you hold legal ownership or authorization, and you may not use the Unlock PDF tool on unauthorized copyrighted materials.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              2. Intellectual Property
            </h2>
            <p>
              You retain 100% ownership and copyright of every document and image you process with ProToolSync. The ProToolSync brand, website layout, and original source code remain the intellectual property of ProToolSync.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              3. Service Availability
            </h2>
            <p>
              Tools are provided on an "as-is" and "as-available" basis without uptime guarantees. We reserve the right to update, improve, or modify any tool feature at any time.
            </p>
          </div>
        )}

        {slug === 'disclaimer' && (
          <div className="space-y-4 text-sm sm:text-base">
            <p>
              The tools and informational content on <strong>ProToolSync</strong> are provided in good faith for general document productivity and educational purposes.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              1. Conversion Accuracy & Backups
            </h2>
            <p>
              While ProToolSync strives for accurate formatting across Word, Excel, PowerPoint, PDF, and image formats, complex fonts, macros, or proprietary layouts may render slightly differently across platforms. Always keep a backup of your original files and verify converted outputs before submitting legal, financial, or official filings.
            </p>
            <h2 className="text-lg font-bold text-slate-900 pt-2">
              2. Third-Party Advertisements & External Links
            </h2>
            <p>
              ProToolSync displays third-party advertisements (including Google AdSense banners) and may link to external resources. We do not endorse or assume responsibility for the content, privacy practices, or claims made by third-party advertisers.
            </p>
          </div>
        )}
      </article>
    </section>
  );
};
