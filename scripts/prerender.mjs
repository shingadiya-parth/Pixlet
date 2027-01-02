import fs from 'node:fs';
import path from 'node:path';
import { SEO_TOOLS } from '../src/data/seoTools.ts';

const distDir = path.resolve(process.cwd(), 'dist');
const publicDir = path.resolve(process.cwd(), 'public');
const templatePath = path.join(distDir, 'index.html');
const seoJsonPath = path.resolve(process.cwd(), 'src', 'data', 'seoRoutes.json');

if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found. Run vite build first.');
  process.exit(1);
}

const template = fs.readFileSync(templatePath, 'utf8');
const rawSeoRoutes = JSON.parse(fs.readFileSync(seoJsonPath, 'utf8'));
const SITE_URL = 'https://raybeans.co.in';
const TODAY = new Date().toISOString().slice(0, 10);

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildJsonLd(route, canonical) {
  const graph = [
    {
      '@type': 'WebApplication',
      name: route.path === '/' ? 'Raybeans' : `${route.h1} — Raybeans`,
      url: canonical,
      applicationCategory: route.category || 'UtilitiesApplication',
      operatingSystem: 'All',
      browserRequirements: 'Requires a modern web browser with JavaScript enabled',
      description: route.description,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
    },
  ];

  if (route.path.startsWith('/tools/') || route.path.startsWith('/convert/')) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: route.breadcrumbLabel, item: canonical },
      ],
    });
  }

  if (Array.isArray(route.faqs) && route.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: route.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.q,
        acceptedAnswer: { '@type': 'Answer', text: faq.a },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

// Merge single-source-of-truth programmatic SEO routes over seoRoutes.json
const mergedMap = { ...rawSeoRoutes };
for (const tool of SEO_TOOLS) {
  mergedMap[tool.slug] = {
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
  };
}

const routes = Object.values(mergedMap).filter((r) => !r.redirectOnly);
const allToolLinksHtml = routes
  .filter((r) => r.path.startsWith('/tools/') || r.path.startsWith('/convert/'))
  .map((r) => `<a href="${escapeHtml(r.path)}">${escapeHtml(r.breadcrumbLabel)}</a>`)
  .join(' · ');

for (const route of routes) {
  const canonical = `${SITE_URL}${route.path === '/' ? '/' : route.path}`;
  let html = template;

  html = html.replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(route.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" content="${escapeHtml(route.description)}" />`
  );
  html = html.replace(
    /<link rel="canonical" href=".*?" \/>/,
    `<link rel="canonical" href="${escapeHtml(canonical)}" />`
  );
  html = html.replace(
    /<meta property="og:url" content=".*?" \/>/,
    `<meta property="og:url" content="${escapeHtml(canonical)}" />`
  );
  html = html.replace(
    /<meta property="og:title" content=".*?" \/>/,
    `<meta property="og:title" content="${escapeHtml(route.title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escapeHtml(route.description)}" />`
  );
  html = html.replace(
    /<meta name="twitter:title" content=".*?" \/>/,
    `<meta name="twitter:title" content="${escapeHtml(route.title)}" />`
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escapeHtml(route.description)}" />`
  );

  // Replace root JSON-LD with per-route @graph (WebApplication + BreadcrumbList + FAQPage)
  const ldJson = JSON.stringify(buildJsonLd(route, canonical));
  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${ldJson}</script>`
  );

  const stepsHtml =
    Array.isArray(route.steps) && route.steps.length > 0
      ? `<h2>How to use ${escapeHtml(route.breadcrumbLabel)}</h2><ol>${route.steps
          .map((s) => `<li>${escapeHtml(s)}</li>`)
          .join('')}</ol>`
      : '';

  const faqHtml =
    Array.isArray(route.faqs) && route.faqs.length > 0
      ? `<h2>Frequently asked questions</h2>${route.faqs
          .map((f) => `<h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p>`)
          .join('')}`
      : '';

  const relatedHtml =
    Array.isArray(route.relatedSlugs) && route.relatedSlugs.length > 0
      ? `<h2>Related tools</h2><ul>${route.relatedSlugs
          .map((slug) => {
            const target = mergedMap[slug];
            if (!target || target.redirectOnly) return '';
            return `<li><a href="${escapeHtml(slug)}">${escapeHtml(target.breadcrumbLabel)}</a></li>`;
          })
          .filter(Boolean)
          .join('')}</ul>`
      : '';

  // Static HTML follows exact template order: H1 -> short answer -> steps -> FAQs -> related links
  const staticContent = `<main style="max-width:780px;margin:0 auto;padding:40px 20px;font-family:system-ui,sans-serif;color:#0f172a"><h1>${escapeHtml(
    route.h1
  )}</h1><p>${escapeHtml(route.shortAnswer || route.summary || route.description)}</p>${stepsHtml}${faqHtml}${relatedHtml}<nav style="margin-top:24px;font-size:14px"><a href="/">Raybeans Home</a> · ${allToolLinksHtml}</nav></main>`;

  html = html.replace('<div id="root"></div>', `<div id="root">${staticContent}</div>`);

  const targetDir =
    route.path === '/' ? distDir : path.join(distDir, route.path.replace(/^\//, ''));
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf8');
}

// Generate sitemap.xml strictly from real non-redirect routes (sync both dist/ and public/)
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map((r) => {
    const loc = `${SITE_URL}${r.path === '/' ? '/' : r.path}`;
    const isTool = r.path.startsWith('/tools/') || r.path.startsWith('/convert/');
    const priority = r.priority || (isTool ? '0.9' : '0.6');
    const changefreq = r.path === '/' || isTool ? 'weekly' : 'monthly';
    return `  <url><loc>${escapeHtml(loc)}</loc><lastmod>${TODAY}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
  })
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf8');

// Emit a clean static 404.html with noindex, nofollow so Cloudflare Pages serves a real HTTP 404
let notFoundHtml = template;
notFoundHtml = notFoundHtml.replace(/<title>.*?<\/title>/s, '<title>Page Not Found | Raybeans</title>');
notFoundHtml = notFoundHtml.replace(
  /<meta name="robots" content=".*?" \/>/,
  '<meta name="robots" content="noindex, nofollow" />'
);
notFoundHtml = notFoundHtml.replace(
  /<meta\s+name="description"[\s\S]*?\/>/,
  '<meta name="description" content="The requested page could not be found on Raybeans." />'
);
notFoundHtml = notFoundHtml.replace(
  '<div id="root"></div>',
  '<div id="root"><main style="max-width:600px;margin:0 auto;padding:80px 20px;text-align:center;font-family:system-ui,sans-serif"><h1>Page not found</h1><p>This page does not exist or may have moved.</p><p><a href="/">Back Home</a></p></main></div>'
);
fs.writeFileSync(path.join(distDir, '404.html'), notFoundHtml, 'utf8');

console.log(
  `Prerendered ${routes.length} canonical routes (${SEO_TOOLS.length} from seoTools.ts), 404.html, and synced dist/ + public/ sitemap.xml.`
);
