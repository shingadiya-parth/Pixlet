# Deploying Raybeans to Cloudflare Pages

Raybeans builds to a static `dist/` directory containing prerendered HTML for every public route, bundled JavaScript/CSS assets, a local `pdf.js` worker, `_headers`, `_redirects`, `robots.txt`, and `sitemap.xml`.

## Build Settings

| Setting | Value |
|---------|-------|
| Framework preset | None (or Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | `20` or newer |

## Environment Variables

No secret environment variables or API keys are required. Raybeans does not call any backend or paid AI API.

## Security & Routing Configuration

- **`public/_headers`** is copied to `dist/_headers` and applies:
  - `Content-Security-Policy` locked to `'self'` for scripts and connections (zero hidden third-party uploads)
  - `X-Frame-Options: DENY`
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy` disabling camera, microphone, geolocation, payment, and USB
  - `Strict-Transport-Security` (HTTPS enforcement)
  - Immutable caching for `/assets/*` and revalidation for HTML documents
- **`public/_redirects`** provides SPA fallback (`/* /index.html 200`) for unmatched routes while Cloudflare serves the static prerendered `dist/<route>/index.html` for every real route automatically.
- **HTTP/3 & TLS** are enabled automatically by Cloudflare Pages on your custom domain or `*.pages.dev` URL.

## Custom Domain Checklist

1. Connect your repository in **Cloudflare Dashboard → Workers & Pages → Create → Pages**.
2. Configure the build command (`npm run build`) and output directory (`dist`).
3. After deployment, update `siteConfig.url` in `src/config/site.ts`, `public/sitemap.xml`, `public/robots.txt`, `index.html`, and `scripts/prerender.mjs` if deploying on a domain other than `https://raybeans.co.in`.
4. Verify headers via browser DevTools Network tab on your deployed HTTPS URL.
5. Run Lighthouse on desktop and mobile throttling to measure real LCP, INP, and CLS values.
