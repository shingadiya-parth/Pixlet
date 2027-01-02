/**
 * Lightweight list of programmatic SEO route slugs used by App.tsx route registration
 * so the full SEO copy in `seoTools.ts` stays out of the initial JavaScript bundle.
 * Verified against `SEO_TOOLS` in `src/tests/seoTools.test.tsx`.
 */
export const SEO_TOOL_SLUGS = [
  '/tools/image-compressor',
  '/tools/photo-resizer',
  '/tools/resize-image-to-20kb',
  '/tools/resize-image-to-100kb',
  '/tools/compress-image-to-50kb',
  '/tools/signature-resize',
  '/tools/passport-size-photo',
  '/tools/image-to-pdf',
  '/tools/jpg-to-pdf-100kb',
  '/convert/jpg-to-png',
  '/convert/heic-to-jpg',
  '/convert/webp-to-jpg',
  '/convert/svg-to-png',
] as const;
