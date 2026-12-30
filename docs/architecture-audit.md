# Raybeans Architecture Audit (27 Engineering Improvements)

Raybeans is a **static, browser-only web application** hosted on Cloudflare Pages with zero backend servers, zero databases, zero authentication, and zero external file processing. Each improvement below is evaluated strictly against that real architecture.

| # | Improvement | Classification | Rationale |
|---|-------------|----------------|-----------|
| 1 | DAST scanning | Future upgrade | Can be scheduled against the public Cloudflare Pages URL in CI once deployed; no authenticated APIs exist today. |
| 2 | CORS allowlist | Implement through frontend or Cloudflare | CSP `connect-src 'self'` enforces same-origin isolation; no backend API accepts cross-origin writes. |
| 3 | Webhook replay protection | Not applicable | Raybeans has no webhooks or inbound server endpoints. |
| 4 | Secret redaction | Implement now | No API keys or secrets exist in client code; ErrorBoundary omits file names and user data from logs. |
| 5 | SBOM | Future upgrade | Generate a CycloneDX/SPDX SBOM during CI builds via `npm sbom` before public release tagging. |
| 6 | Transactional Outbox | Not applicable | No database or asynchronous message bus exists. |
| 7 | Saga pattern | Not applicable | All operations run deterministically in-tab inside single browser transactions. |
| 8 | API versioning | Not applicable | No HTTP API exists; client app version is tracked centrally in `src/config/site.ts`. |
| 9 | Request coalescing | Not applicable | No backend data-fetching endpoints exist; image/PDF updates are debounced locally before Canvas encoding. |
| 10 | CDC (Change Data Capture) | Not applicable | No database exists. |
| 11 | BFF (Backend for Frontend) | Not applicable | Intentionally avoided to preserve 100% client-side privacy and zero-server cost. |
| 12 | Graceful degradation | Implement now | Explicit error banners, HEIC guidance, file-size caps, canvas/PDF error boundaries, and zero-broken-image fallbacks. |
| 13 | Expand-and-contract migrations | Not applicable | No persistent database schema exists. |
| 14 | Synthetic monitoring | Future upgrade | Add external uptime checks against the deployed Cloudflare Pages domain after launch. |
| 15 | Disaster recovery drills | Not applicable | Static bundle rebuilds cleanly from Git source; no stateful user database needs backup restoration. |
| 16 | Queue lag monitoring | Not applicable | No server job queues exist. |
| 17 | Data reconciliation | Not applicable | No replicated databases exist; file exports verify actual bytes and dimensions immediately before confirmation. |
| 18 | Core Web Vitals | Implement through frontend or Cloudflare | Lazy route splitting, local PDF worker, `fetchPriority="high"` hero image, explicit aspect ratios, GPU-only transforms. Must be measured on live deployed URL via Lighthouse/CrUX. |
| 19 | Image priority | Implement now | Hero image uses `fetchPriority="high"`; below-the-fold previews use `loading="lazy"`. |
| 20 | Tree shaking | Implement now | ESM imports, Vite production bundler, route-level `React.lazy`, and named Lucide icon imports. |
| 21 | HTTP/3 | Implement through frontend or Cloudflare | Enabled automatically at the edge when deployed on Cloudflare Pages. |
| 22 | Breadcrumbs | Implement now | Accessible `<nav aria-label="Breadcrumb">` rendered on every tool, info, and legal page via `src/components/Breadcrumbs.tsx`. |
| 23 | Keyboard focus restoration | Implement now | Mobile drawer moves focus to Close button on open and restores focus to the hamburger toggle on Escape or close. |
| 24 | Saved table views | Not applicable | Raybeans has no persistent data tables or user accounts. |
| 25 | Internationalization | Implement now | Translation strings isolated in `src/i18n/en.ts` with `src/i18n/index.ts` structured for future `gu` (Gujarati) and `hi` (Hindi) locales. |
| 26 | Granular notification settings | Not applicable | No accounts, email delivery, or push notifications exist. |
| 27 | Live cursors | Not applicable | Single-user local utility; collaborative cursors would add unnecessary complexity and privacy surface. |
