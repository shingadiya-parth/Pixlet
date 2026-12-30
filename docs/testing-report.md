# Raybeans Testing & Verification Report

## Executed Checks

| Check | Command | Result |
|-------|---------|--------|
| TypeScript typecheck | `tsc --noEmit` (`lint_applet`) | Passed (0 errors) |
| Production build & prerender | `npm run build` (`vite build && node scripts/prerender.mjs`) | Passed |
| Unit tests (Vitest) | `npm test` (`vitest run`) | Passed — 5 test files, 17 tests passed |
| Brand & copy hygiene check | `grep` across `src`, `index.html`, `public`, `scripts` | Zero `FormReady`, zero stock image refs, zero technical jargon in UI copy |

### Unit & Component Test Coverage Executed
- **`src/tests/ageCalculator.test.ts`** (6 tests): leap years, days per month, invalid date rejection (`2025-02-29`), leap-year/month-boundary borrowing (`2000-02-29` → `2026-03-01` & `2026-03-02`), future birth date rejection, same-day birth date.
- **`src/tests/fileValidation.test.ts`** (6 tests): byte formatting, filename sanitization, extension extraction, HEIC rejection with user guidance, spoofed JPG magic-byte rejection, valid PDF header check.
- **`src/tests/presets.test.ts`** (3 tests): 6 total presets (3 photo + 3 signature), ID lookup, `ADS_ENABLED === false` default state.
- **`src/tests/headerDrawer.test.tsx`** (1 test): mobile side navigation renders via body portal outside `<header>`, toggles `Tools` accordion, closes on Escape.
- **`src/tests/homeRedesign.test.tsx`** (1 test): `Photo | Signature | PDF` tabs switch upload labels, single privacy note on Home, 6 clickable tool cards without `01–06` numbers or `JPG output`, zero `<img>` stock photos, 6-row presets table, 5 toggleable FAQ items.

## Not Executed in This Environment

- **Live browser QA on mobile & 1366×768 desktop**: Playwright/headless Chromium is not installed in this build container. Please manually test dropping/selecting real files from the Home upload box into Photo Resizer, Signature Cleaner, Image to PDF, and PDF Compressor, plus checking spacing on a `1366×768` laptop at 100% zoom and a mobile screen.
- **HEIC conversion**: Browsers without native HEIC decoders cannot decode HEIC locally; Raybeans detects HEIC/HEIF headers and instructs users to export as JPG/PNG on their device instead.
