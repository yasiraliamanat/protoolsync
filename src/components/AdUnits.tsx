import React, { useEffect, useRef } from 'react';

interface IframeAdSlotProps {
  adKey: string;
  width: number;
  height: number;
  title: string;
  className?: string;
}

const IframeAdSlot: React.FC<IframeAdSlotProps> = ({
  adKey,
  width,
  height,
  title,
  className = '',
}) => {
  const srcDoc = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        overflow: hidden;
        background: transparent;
        display: flex;
        align-items: center;
        justify-content: center;
        width: ${width}px;
        height: ${height}px;
      }
    </style>
  </head>
  <body>
    <script>
      atOptions = {
        'key' : '${adKey}',
        'format' : 'iframe',
        'height' : ${height},
        'width' : ${width},
        'params' : {}
      };
    </script>
    <script data-cfasync="false" src="https://bauval.org/22/${adKey}"></script>
  </body>
</html>`;

  return (
    <iframe
      title={title}
      srcDoc={srcDoc}
      width={width}
      height={height}
      scrolling="no"
      frameBorder="0"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-top-navigation-by-user-activation"
      className={`border-0 overflow-hidden bg-transparent block ${className}`}
      style={{ width: `${width}px`, height: `${height}px` }}
    />
  );
};

export const TopResponsiveAd: React.FC<{ adLabel: string }> = ({ adLabel }) => {
  return (
    <aside
      aria-label={adLabel}
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 pt-3 pb-1 flex flex-col items-center justify-center"
    >
      {/* Desktop 728x90 Leaderboard */}
      <div className="hidden md:flex items-center justify-center w-[728px] h-[90px] overflow-hidden">
        <IframeAdSlot
          adKey="e177fafda421afd59139461f82024c76"
          width={728}
          height={90}
          title="Leaderboard Advertisement"
        />
      </div>

      {/* Mobile 320x50 Banner */}
      <div className="flex md:hidden items-center justify-center w-[320px] h-[50px] overflow-hidden">
        <IframeAdSlot
          adKey="4e70978529973a70ee77943c1ae4e18d"
          width={320}
          height={50}
          title="Mobile Banner Advertisement"
        />
      </div>
    </aside>
  );
};

export const RectangleAd: React.FC<{ adLabel: string }> = ({ adLabel }) => {
  return (
    <aside
      aria-label={adLabel}
      className="w-full flex flex-col items-center justify-center py-6 px-4"
    >
      <div className="w-[300px] h-[250px] overflow-hidden flex items-center justify-center">
        <IframeAdSlot
          adKey="623c5b9672f533e781610d1d35ac4572"
          width={300}
          height={250}
          title="Medium Rectangle Advertisement"
        />
      </div>
    </aside>
  );
};

export const SkyscraperAd: React.FC<{ adLabel: string }> = ({ adLabel }) => {
  return (
    <aside
      aria-label={adLabel}
      className="hidden xl:flex flex-col items-center shrink-0 w-[160px] pt-8 pe-2"
    >
      <div className="sticky top-6 w-[160px] h-[600px] overflow-hidden">
        <IframeAdSlot
          adKey="a48ff0fa94201c59933ae9d5195a57cb"
          width={160}
          height={600}
          title="Skyscraper Advertisement"
        />
      </div>
    </aside>
  );
};

export const NativeAdBanner: React.FC<{ adLabel: string }> = ({ adLabel }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    const existingScript = document.querySelector(
      'script[src="https://bauval.org/21/275972fc25a8d50972d4bf72db95271a"]'
    );
    if (existingScript) return;

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.src = 'https://bauval.org/21/275972fc25a8d50972d4bf72db95271a';
    el.prepend(script);
  }, []);

  return (
    <aside
      aria-label={adLabel}
      className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 flex justify-center"
    >
      <div ref={wrapperRef} className="w-full flex justify-center">
        <div id="container-275972fc25a8d50972d4bf72db95271a" />
      </div>
    </aside>
  );
};
