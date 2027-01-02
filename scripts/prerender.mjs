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

let template = fs.readFileSync(templatePath, 'utf8');

// Inline the main Vite CSS bundle (~13 KiB gzipped) into <head> so there are zero
// render-blocking external stylesheets during initial mobile paint and React hydration.
const cssLinkRe = /<link\s+rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/;
const cssMatch = template.match(cssLinkRe);
if (cssMatch) {
  const cssRelPath = cssMatch[1].replace(/^\//, '');
  const cssAbsPath = path.join(distDir, cssRelPath);
  if (fs.existsSync(cssAbsPath)) {
    const cssText = fs.readFileSync(cssAbsPath, 'utf8').replace(/<\/style/gi, '<\\/style');
    template = template.replace(cssMatch[0], () => `<style id="rb-app-css">${cssText}</style>`);
    console.log(`Inlined ${cssMatch[1]} (${(Buffer.byteLength(cssText, 'utf8') / 1024).toFixed(1)} KiB raw) into HTML <head>.`);
  }
}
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

  const ssrHeader = `<header class="rb-ssr-header"><div class="rb-ssr-header-in"><a href="/" class="rb-ssr-brand"><img src="/favicon.svg" alt="" width="28" height="28" style="border-radius:8px" aria-hidden="true" /><span>Raybeans</span></a><nav class="rb-ssr-nav-links" aria-label="Primary"><a href="/#tools">Tools</a><a href="/convert/jpg-to-png">Converter</a><a href="/tools/image-to-pdf">PDF Tools</a><a href="/tools/logo-finder">Logos</a></nav></div></header>`;
  const toolRoutesForGrid = routes.filter((r) => r.path.startsWith('/tools/') || r.path.startsWith('/convert/'));
  let staticContent;
  if (route.path === '/') {
    const cardsHtml = toolRoutesForGrid
      .slice(0, 12)
      .map(
        (r) =>
          `<a href="${escapeHtml(r.path)}" class="rb-ssr-card"><strong>${escapeHtml(r.breadcrumbLabel)}</strong><span>${escapeHtml((r.summary || r.description || '').slice(0, 78))}</span></a>`
      )
      .join('');
    staticContent = `${ssrHeader}<main class="rb-ssr-wrap"><section><h1 class="rb-ssr-h1">${escapeHtml(route.h1)}</h1><p class="rb-ssr-lead">Raybeans brings together fast image conversion, exact KB compression, resizing, watermarking, batch ZIP exports, client-side AI editing, PDF utilities, and customizable SVG logos — with every file processed locally on your device.</p><div class="rb-ssr-cta"><a href="#tools" class="rb-ssr-btn-p">Explore All Tools →</a><a href="/convert/jpg-to-png" class="rb-ssr-btn-s">Open Converter</a></div><p class="rb-ssr-trust">Free to use · No sign-up required · Files stay on your device</p></section><section id="tools"><h2 class="rb-ssr-h2">Choose a tool to open its workspace</h2><p class="rb-ssr-sub">Every tool has its own dedicated page with an instant uploader, simple controls, before/after comparison, and full guide.</p><div class="rb-ssr-grid">${cardsHtml}</div></section><nav class="rb-ssr-nav" aria-label="All tools"><a href="/">Raybeans Home</a>${toolRoutesForGrid.map((r) => `<a href="${escapeHtml(r.path)}">${escapeHtml(r.breadcrumbLabel)}</a>`).join('')}</nav></main>`;
  } else {
    // Static HTML follows exact template order: H1 -> short answer -> steps -> FAQs -> related links
    staticContent = `${ssrHeader}<main class="rb-ssr-doc"><h1 class="rb-ssr-h1" style="font-size:32px">${escapeHtml(
      route.h1
    )}</h1><p class="rb-ssr-lead" style="margin-top:14px">${escapeHtml(route.shortAnswer || route.summary || route.description)}</p>${stepsHtml}${faqHtml}${relatedHtml}<nav class="rb-ssr-nav" aria-label="All tools"><a href="/">Raybeans Home</a>${toolRoutesForGrid.map((r) => `<a href="${escapeHtml(r.path)}">${escapeHtml(r.breadcrumbLabel)}</a>`).join('')}</nav></main>`;
  }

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
