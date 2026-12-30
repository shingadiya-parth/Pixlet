import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { siteConfig } from '../config/site';
import { buildJsonLdGraph, getCanonicalUrl, getRouteMeta } from '../utils/seo';

function upsertMeta(selector: string, createAttrs: Record<string, string>, content: string): void {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    Object.entries(createAttrs).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useDocumentMeta(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = getRouteMeta(pathname);
    const canonical = getCanonicalUrl(meta.path);

    const ogImageUrl = `${siteConfig.url}${siteConfig.seo.ogImage}`;

    document.title = meta.title;
    upsertMeta(
      'meta[name="robots"]',
      { name: 'robots' },
      meta.isNotFound ? 'noindex, nofollow' : 'index, follow'
    );
    upsertMeta('meta[name="description"]', { name: 'description' }, meta.description);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, meta.title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, meta.description);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonical);
    upsertMeta('meta[property="og:type"]', { property: 'og:type' }, 'website');
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name' }, siteConfig.name);
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, ogImageUrl);
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card' }, siteConfig.seo.twitterCard);
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, meta.title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, meta.description);
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, ogImageUrl);

    let canonicalLink = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', canonical);

    // Inject route-specific JSON-LD structured data for rich Google snippets
    let ldScript = document.querySelector<HTMLScriptElement>('script#raybeans-route-jsonld');
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'raybeans-route-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(buildJsonLdGraph(meta, canonical));
  }, [pathname]);
}
