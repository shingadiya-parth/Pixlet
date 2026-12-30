export const siteConfig = {
  name: 'Raybeans',
  tagline: 'Fast, private photo & PDF tools.',
  description:
    'Free browser-based image converter, compressor, resizer, AI background remover, upscaler, OCR, batch processor, logo finder, and PDF tools — all on your device.',
  url: 'https://raybeans.co.in',
  version: '3.0.0',
  contactEmail: 'support@raybeans.co.in',
  defaultLocale: 'en' as const,
  supportedLocales: ['en'] as const,
  plannedLocales: ['gu', 'hi'] as const,
  logo: {
    markPath: '/favicon.svg',
    alt: 'Raybeans',
  },
  theme: {
    primary: '#4f46e5',
    primaryHover: '#4338ca',
    primarySoft: '#eef2ff',
    accent: '#06b6d4',
    accentSoft: '#ecfeff',
    background: '#f8fafc',
    surface: '#ffffff',
    textMain: '#0f172a',
    textSecondary: '#475569',
    success: '#10b981',
    successSoft: '#ecfdf5',
    error: '#ef4444',
    errorSoft: '#fef2f2',
    warning: '#f59e0b',
    border: '#e2e8f0',
  },
  ads: {
    enabled: true as boolean,
    adClientId: '' as string, // Add your Google AdSense publisher ID (e.g. ca-pub-XXXXXXXXXXXXXXXX) when approved
    slots: {
      headerBanner: 'header-banner',
      homeHeroRectangle: 'home-hero-rectangle',
      workspaceLeft: 'workspace-left',
      workspaceRight: 'workspace-right',
      afterResult: 'after-result',
      belowToolResults: 'below-tool-results',
      homeBetweenSections: 'home-between-sections',
      desktopSidebar: 'desktop-sidebar',
    },
  },
  seo: {
    defaultTitle: 'Raybeans — Free Image Converter, AI Photo Studio & Brand Assets',
    defaultDescription:
      'Convert, compress, resize, crop, watermark, batch process images, remove backgrounds, upscale photos, extract text with OCR, and download SVG logos in your browser.',
    ogImage: '/og-image.jpg',
    twitterCard: 'summary_large_image' as const,
  },
  limits: {
    maxImageBytes: 25 * 1024 * 1024, // 25 MB
    maxPdfBytes: 50 * 1024 * 1024, // 50 MB
    maxPdfImages: 40,
    maxMergePdfs: 20,
    maxCanvasDimension: 4096,
    maxPdfRenderPages: 60,
  },
} as const;

export const ADS_ENABLED = siteConfig.ads.enabled;
export type SiteConfig = typeof siteConfig;
