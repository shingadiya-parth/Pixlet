import React from 'react';
import { getSeoToolBySlug, type SeoToolEntry } from '../data/seoTools';
import { PhotoResizer } from '../pages/PhotoResizer';
import { ImageCompressor } from '../pages/ImageCompressor';
import { ImageToPdf } from '../pages/ImageToPdf';
import { SmartConverter } from '../pages/SmartConverter';
import { NotFound } from '../pages/NotFound';

interface SeoToolPageProps {
  slug: string;
}

/**
 * Single reusable programmatic SEO template component.
 * Renders H1 -> shortAnswer -> working tool -> 3 steps -> FAQs -> related tool links
 * purely from `src/data/seoTools.ts` without duplicating page components.
 */
export function SeoToolPage({ slug }: SeoToolPageProps) {
  const entry: SeoToolEntry | undefined = getSeoToolBySlug(slug);
  if (!entry) return <NotFound />;

  switch (entry.toolType) {
    case 'photo-resizer':
      return (
        <PhotoResizer
          key={entry.slug}
          defaultMaxKb={entry.preset.defaultMaxKb}
          defaultPresetId={entry.preset.defaultPresetId}
          defaultWidth={entry.preset.defaultWidth}
          defaultHeight={entry.preset.defaultHeight}
          title={entry.h1}
          breadcrumbLabel={entry.breadcrumbLabel}
          description={entry.metaDescription}
          shortAnswer={entry.shortAnswer}
          seoSlug={entry.slug}
          quickLink={
            entry.slug === '/tools/photo-resizer'
              ? { to: '/tools/resize-image-to-20kb', label: 'Resize image to 20KB →' }
              : entry.slug === '/tools/signature-resize'
              ? { to: '/tools/signature-cleaner', label: 'Need white background cleanup? Signature Cleaner →' }
              : undefined
          }
        />
      );
    case 'image-compressor':
      return (
        <ImageCompressor
          key={entry.slug}
          defaultFormat={entry.preset.defaultFormat}
          defaultTargetKb={entry.preset.defaultTargetKb}
          title={entry.h1}
          breadcrumbLabel={entry.breadcrumbLabel}
          description={entry.metaDescription}
          shortAnswer={entry.shortAnswer}
          seoSlug={entry.slug}
        />
      );
    case 'image-to-pdf':
      return (
        <ImageToPdf
          key={entry.slug}
          title={entry.h1}
          breadcrumbLabel={entry.breadcrumbLabel}
          description={entry.metaDescription}
          shortAnswer={entry.shortAnswer}
          seoSlug={entry.slug}
        />
      );
    case 'smart-converter':
      return (
        <SmartConverter
          key={entry.slug}
          defaultPair={entry.preset.defaultPair}
          defaultTargetFormat={entry.preset.defaultTargetFormat}
          defaultTargetPdfKb={entry.preset.defaultTargetPdfKb}
          heicOnlyHint={entry.preset.heicOnlyHint}
          title={entry.h1}
          breadcrumbLabel={entry.breadcrumbLabel}
          description={entry.metaDescription}
          shortAnswer={entry.shortAnswer}
          seoSlug={entry.slug}
        />
      );
    default:
      return <NotFound />;
  }
}
