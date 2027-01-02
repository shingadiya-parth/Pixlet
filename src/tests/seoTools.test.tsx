// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SEO_TOOLS } from '../data/seoTools';
import { SEO_TOOL_SLUGS } from '../data/seoToolSlugs';
import { SeoToolPage } from '../components/SeoToolPage';
import { buildJsonLdGraph, getRouteMeta } from '../utils/seo';

afterEach(cleanup);

describe('Programmatic SEO data validation (src/data/seoTools.ts)', () => {
  it('enforces unique slugs, title < 60 chars, meta 120–155 chars, 3 steps, 3–4 FAQs, and valid relatedSlugs', () => {
    const slugs = new Set<string>();
    const titles = new Set<string>();
    const descriptions = new Set<string>();

    for (const tool of SEO_TOOLS) {
      expect(slugs.has(tool.slug), `duplicate slug: ${tool.slug}`).toBe(false);
      slugs.add(tool.slug);

      expect(tool.seoTitle.length, `${tool.slug} title too long`).toBeLessThan(60);
      expect(titles.has(tool.seoTitle), `duplicate title: ${tool.slug}`).toBe(false);
      titles.add(tool.seoTitle);

      expect(tool.metaDescription.length, `${tool.slug} meta too short`).toBeGreaterThanOrEqual(120);
      expect(tool.metaDescription.length, `${tool.slug} meta too long`).toBeLessThanOrEqual(155);
      expect(descriptions.has(tool.metaDescription), `duplicate description: ${tool.slug}`).toBe(false);
      descriptions.add(tool.metaDescription);

      expect(tool.h1.trim().length).toBeGreaterThan(3);
      expect(tool.shortAnswer.trim().length).toBeGreaterThan(40);
      expect(tool.steps).toHaveLength(3);
      expect(tool.faqs.length).toBeGreaterThanOrEqual(3);
      expect(tool.faqs.length).toBeLessThanOrEqual(4);

      for (const rel of tool.relatedSlugs) {
        expect(getRouteMeta(rel).isNotFound, `${tool.slug} broken related slug: ${rel}`).toBeFalsy();
      }

      const meta = getRouteMeta(tool.slug);
      const ld = buildJsonLdGraph(meta, `https://raybeans.co.in${tool.slug}`) as {
        '@graph': Array<{ '@type': string }>;
      };
      const types = ld['@graph'].map((node) => node['@type']);
      expect(types).toContain('WebApplication');
      expect(types).toContain('BreadcrumbList');
      expect(types).toContain('FAQPage');
    }
  });

  it('renders every programmatic SEO page in exact order: H1 -> short answer -> tool -> steps -> FAQs -> related links', () => {
    for (const tool of SEO_TOOLS) {
      const { container, unmount } = render(
        <MemoryRouter initialEntries={[tool.slug]}>
          <SeoToolPage slug={tool.slug} />
        </MemoryRouter>
      );

      const h1 = screen.getByRole('heading', { level: 1, name: tool.h1 });
      const shortAnswer = screen.getByText(tool.shortAnswer);
      const stepsHeading = screen.getByText(`How to use ${tool.breadcrumbLabel}`);
      const faqHeading = screen.getByText('Frequently asked questions');
      const relatedHeading = screen.getByText('Related tools');

      expect(h1.compareDocumentPosition(shortAnswer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(shortAnswer.compareDocumentPosition(stepsHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(stepsHeading.compareDocumentPosition(faqHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(faqHeading.compareDocumentPosition(relatedHeading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(container.querySelectorAll('h1')).toHaveLength(1);

      unmount();
    }
  });
});
