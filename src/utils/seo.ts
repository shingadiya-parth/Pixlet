import seoRoutesData from '../data/seoRoutes.json';
import { SEO_TOOLS } from '../data/seoTools';
import { siteConfig } from '../config/site';

export interface RouteFaqItem {
  q: string;
  a: string;
}

export interface ExtendedRouteMeta {
  path: string;
  title: string;
  description: string;
  h1: string;
  breadcrumbLabel: string;
  category?: string;
  summary?: string;
  shortAnswer?: string;
  priority?: string;
  steps?: string[];
  tips?: string[];
  related?: string[];
  relatedSlugs?: string[];
  faqs?: RouteFaqItem[];
  isNotFound?: boolean;
  redirectOnly?: boolean;
}

const seoToolMetaMap: Record<string, ExtendedRouteMeta> = Object.fromEntries(
  SEO_TOOLS.map((tool) => [
    tool.slug,
    {
      path: tool.slug,
      title: tool.seoTitle,
      description: tool.metaDescription,
      h1: tool.h1,
      breadcrumbLabel: tool.breadcrumbLabel,
      category: tool.category,
      summary: tool.shortAnswer,
      shortAnswer: tool.shortAnswer,
      priority: tool.priority,
      steps: tool.steps,
      relatedSlugs: tool.relatedSlugs,
      faqs: tool.faqs,
    },
  ])
);

export const ROUTE_META: Record<string, ExtendedRouteMeta> = {
  ...(seoRoutesData as Record<string, ExtendedRouteMeta>),
  ...seoToolMetaMap,
};

export function getCanonicalUrl(path: string): string {
  const cleanPath = path === '/' ? '/' : path.replace(/\/+$/, '');
  const base =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : siteConfig.url;
  return `${base}${cleanPath}`;
}

export function getRouteMeta(pathname: string): ExtendedRouteMeta {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  if (ROUTE_META[cleanPath]) return ROUTE_META[cleanPath];
  if (cleanPath.startsWith('/convert/')) {
    const pair = cleanPath.replace('/convert/', '').toLowerCase();
    const parts = pair.split('-to-');
    const from = (parts[0] || 'Image').toUpperCase();
    const to = (parts[1] || 'PNG').toUpperCase();
    return {
      path: cleanPath,
      title: `${from} to ${to} Converter — Free Online | Raybeans`,
      description: `Convert ${from} images to ${to} privately in your browser with quality controls and before/after preview.`,
      h1: `${from} to ${to} Converter`,
      breadcrumbLabel: `${from} to ${to}`,
      category: 'MultimediaApplication',
    };
  }
  return {
    path: cleanPath,
    title: 'Page Not Found | Raybeans',
    description: 'The requested page could not be found on Raybeans.',
    h1: 'Page Not Found',
    breadcrumbLabel: 'Not Found',
    isNotFound: true,
  };
}

export function buildJsonLdGraph(meta: ExtendedRouteMeta, canonical: string): object {
  const baseOrigin = canonical.replace(meta.path === '/' ? /\/$/ : new RegExp(`${meta.path}$`), '');
  const graph: object[] = [
    {
      '@type': 'WebApplication',
      name: meta.path === '/' ? siteConfig.name : `${meta.h1} — ${siteConfig.name}`,
      url: canonical,
      applicationCategory: meta.category ?? 'UtilitiesApplication',
      operatingSystem: 'All',
      browserRequirements: 'Requires a modern web browser with JavaScript enabled',
      description: meta.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ];

  if (meta.path.startsWith('/tools/') || meta.path.startsWith('/convert/')) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${baseOrigin}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: meta.breadcrumbLabel,
          item: canonical,
        },
      ],
    });
  }

  if (meta.faqs && meta.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: meta.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.a,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
