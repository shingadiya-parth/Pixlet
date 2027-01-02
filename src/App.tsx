import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { SearchProvider } from './context/SearchContext';
import { useDocumentMeta } from './hooks/useDocumentMeta';
import { Home } from './pages/Home';
import { SEO_TOOLS } from './data/seoTools';

const SeoToolPage = lazy(() =>
  import('./components/SeoToolPage').then((m) => ({ default: m.SeoToolPage }))
);
const SmartConverter = lazy(() =>
  import('./pages/SmartConverter').then((m) => ({ default: m.SmartConverter }))
);
const ImageCropper = lazy(() =>
  import('./pages/ImageCropper').then((m) => ({ default: m.ImageCropper }))
);
const RotateImage = lazy(() =>
  import('./pages/RotateImage').then((m) => ({ default: m.RotateImage }))
);
const ImageFilters = lazy(() =>
  import('./pages/ImageFilters').then((m) => ({ default: m.ImageFilters }))
);
const WatermarkTool = lazy(() =>
  import('./pages/WatermarkTool').then((m) => ({ default: m.WatermarkTool }))
);
const BatchProcessor = lazy(() =>
  import('./pages/BatchProcessor').then((m) => ({ default: m.BatchProcessor }))
);
const LogoFinder = lazy(() =>
  import('./pages/LogoFinder').then((m) => ({ default: m.LogoFinder }))
);
const BackgroundRemover = lazy(() =>
  import('./pages/BackgroundRemover').then((m) => ({ default: m.BackgroundRemover }))
);
const ImageUpscaler = lazy(() =>
  import('./pages/ImageUpscaler').then((m) => ({ default: m.ImageUpscaler }))
);
const ImageToText = lazy(() =>
  import('./pages/ImageToText').then((m) => ({ default: m.ImageToText }))
);
const SignatureCleaner = lazy(() =>
  import('./pages/SignatureCleaner').then((m) => ({ default: m.SignatureCleaner }))
);
const NameDatePhoto = lazy(() =>
  import('./pages/NameDatePhoto').then((m) => ({ default: m.NameDatePhoto }))
);
const PdfCompressor = lazy(() =>
  import('./pages/PdfCompressor').then((m) => ({ default: m.PdfCompressor }))
);
const MergePdf = lazy(() =>
  import('./pages/MergePdf').then((m) => ({ default: m.MergePdf }))
);
const SplitPdf = lazy(() =>
  import('./pages/SplitPdf').then((m) => ({ default: m.SplitPdf }))
);
const AgeCalculator = lazy(() =>
  import('./pages/AgeCalculator').then((m) => ({ default: m.AgeCalculator }))
);
const About = lazy(() => import('./pages/About').then((m) => ({ default: m.About })));
const Contact = lazy(() => import('./pages/Contact').then((m) => ({ default: m.Contact })));
const PrivacyPolicy = lazy(() =>
  import('./pages/PrivacyPolicy').then((m) => ({ default: m.PrivacyPolicy }))
);
const Terms = lazy(() => import('./pages/Terms').then((m) => ({ default: m.Terms })));
const NotFound = lazy(() => import('./pages/NotFound').then((m) => ({ default: m.NotFound })));

function RouteEffects() {
  useDocumentMeta();
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname, hash]);

  return null;
}

function RouteFallback() {
  return (
    <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6" aria-busy="true" aria-label="Loading page">
      <div className="skeleton-shimmer h-8 w-56 rounded-lg" />
      <div className="skeleton-shimmer mt-3 h-4 w-96 max-w-full rounded-md" />
      <div className="skeleton-shimmer mt-8 h-64 w-full rounded-xl" />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ToastProvider>
        <SearchProvider>
          <BrowserRouter>
            <RouteEffects />
            <div className="flex min-h-[100svh] flex-col bg-[var(--color-bg)] text-[var(--color-text)]">
              <a
                href="#main-content"
                className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[var(--color-primary)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
              >
                Skip to main content
              </a>
              <Header />
              <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
                <Suspense fallback={<RouteFallback />}>
                  <Routes>
                    <Route path="/" element={<Home />} />

                    {/* Programmatic SEO tool pages (single reusable template driven by src/data/seoTools.ts) */}
                    {SEO_TOOLS.map((tool) => (
                      <Route
                        key={tool.slug}
                        path={tool.slug}
                        element={<SeoToolPage slug={tool.slug} />}
                      />
                    ))}

                    {/* Dynamic Smart Converter routes (fallback for other pairs) */}
                    <Route path="/convert" element={<Navigate to="/convert/jpg-to-png" replace />} />
                    <Route path="/convert/image-to-pdf" element={<Navigate to="/tools/image-to-pdf" replace />} />
                    <Route path="/convert/:pair" element={<SmartConverter />} />

                    {/* Backward-compatible redirects from legacy individual converter routes */}
                    <Route path="/tools/jpg-to-png" element={<Navigate to="/convert/jpg-to-png" replace />} />
                    <Route path="/tools/png-to-jpg" element={<Navigate to="/convert/png-to-jpg" replace />} />
                    <Route path="/tools/webp-to-jpg" element={<Navigate to="/convert/webp-to-jpg" replace />} />
                    <Route path="/tools/image-to-webp" element={<Navigate to="/convert/jpg-to-webp" replace />} />
                    <Route path="/tools/avif-to-jpg" element={<Navigate to="/convert/avif-to-jpg" replace />} />

                    {/* Core Image & Batch Tools */}
                    <Route path="/tools/watermark" element={<WatermarkTool />} />
                    <Route path="/tools/batch-processor" element={<BatchProcessor />} />
                    <Route path="/tools/image-cropper" element={<ImageCropper />} />
                    <Route path="/tools/rotate-image" element={<RotateImage />} />
                    <Route path="/tools/image-filters" element={<ImageFilters />} />
                    <Route path="/tools/signature-cleaner" element={<SignatureCleaner />} />
                    <Route path="/tools/name-date-photo" element={<NameDatePhoto />} />

                    {/* AI Suite (Client-side real processing) */}
                    <Route path="/tools/background-remover" element={<BackgroundRemover />} />
                    <Route path="/tools/image-upscaler" element={<ImageUpscaler />} />
                    <Route path="/tools/image-to-text" element={<ImageToText />} />

                    {/* Logo & Brand Assets */}
                    <Route path="/tools/logo-finder" element={<LogoFinder />} />

                    {/* PDF Tools */}
                    <Route path="/tools/pdf-compressor" element={<PdfCompressor />} />
                    <Route path="/tools/merge-pdf" element={<MergePdf />} />
                    <Route path="/tools/split-pdf" element={<SplitPdf />} />

                    {/* Utility */}
                    <Route path="/tools/age-calculator" element={<AgeCalculator />} />

                    {/* Info Pages */}
                    <Route path="/about" element={<About />} />
                    <Route path="/contact" element={<Contact />} />
                    <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                    <Route path="/terms" element={<Terms />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </SearchProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
}
