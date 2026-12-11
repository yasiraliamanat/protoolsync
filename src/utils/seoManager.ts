export interface SeoMetadataInput {
  title: string;
  description: string;
  keywords: string[];
  path: string;
  lang: string;
  dir: 'ltr' | 'rtl';
  schemaType?: 'WebApplication' | 'WebPage';
  howToSteps?: string[];
  faqs?: Array<{ question: string; answer: string }>;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applySeoMetadata(meta: SeoMetadataInput) {
  document.documentElement.lang = meta.lang;
  document.documentElement.dir = meta.dir;
  document.title = meta.title;

  upsertMeta('name', 'description', meta.description);
  upsertMeta('name', 'keywords', meta.keywords.join(', '));
  upsertMeta('property', 'og:title', meta.title);
  upsertMeta('property', 'og:description', meta.description);
  upsertMeta('property', 'og:type', 'website');
  upsertMeta('name', 'twitter:title', meta.title);
  upsertMeta('name', 'twitter:description', meta.description);

  const canonicalUrl = `${window.location.origin}${meta.path}`;
  upsertMeta('property', 'og:url', canonicalUrl);

  let canonicalLink = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalLink) {
    canonicalLink = document.createElement('link');
    canonicalLink.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalLink);
  }
  canonicalLink.setAttribute('href', canonicalUrl);

  const graph: Record<string, unknown>[] = [
    {
      '@type': meta.schemaType === 'WebPage' ? 'WebPage' : 'WebApplication',
      name: meta.title,
      url: canonicalUrl,
      description: meta.description,
      applicationCategory: 'UtilitiesApplication',
      operatingSystem: 'All',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ];

  if (meta.howToSteps && meta.howToSteps.length > 0) {
    graph.push({
      '@type': 'HowTo',
      name: meta.title,
      step: meta.howToSteps.map((text, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        text,
      })),
    });
  }

  if (meta.faqs && meta.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: meta.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  let jsonLdScript = document.getElementById('schema-jsonld') as HTMLScriptElement | null;
  if (!jsonLdScript) {
    jsonLdScript = document.createElement('script');
    jsonLdScript.id = 'schema-jsonld';
    jsonLdScript.type = 'application/ld+json';
    document.head.appendChild(jsonLdScript);
  }
  jsonLdScript.textContent = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': graph,
  });
}
