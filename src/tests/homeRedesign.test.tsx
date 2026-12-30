// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Home } from '../pages/Home';
import { AgeCalculator } from '../pages/AgeCalculator';
import { SearchProvider } from '../context/SearchContext';
import { TOOL_LIST } from '../data/tools';
import { cmToPx, pxToCm } from '../services/imageProcessor';
import { parsePageRanges } from '../utils/pdfTools';
import { ToolSeoContent } from '../components/ToolSeoContent';
import { buildJsonLdGraph, getRouteMeta } from '../utils/seo';

afterEach(cleanup);

describe('Raybeans SaaS Home directory', () => {
  it('renders informative hero split without forced uploader, filter tabs, tool grid, workflows, presets, and FAQ', () => {
    const { container } = render(
      <SearchProvider>
        <MemoryRouter initialEntries={['/']}>
          <Home />
        </MemoryRouter>
      </SearchProvider>
    );

    // Informative hero split with CTAs and studio artwork (no upload dropzone on /)
    expect(
      screen.getByRole('heading', { level: 1, name: /All-in-one image, AI & brand studio/i })
    ).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Explore All Tools' })).toBeTruthy();
    expect(screen.getAllByRole('link', { name: 'Open Converter' }).length).toBeGreaterThanOrEqual(1);
    expect(container.querySelector('[data-ad-slot="home-hero-rectangle"]')).not.toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('input[type="file"]')).toBeNull();

    // Value pillars, How Raybeans works, Common workflows sections
    expect(screen.getByText('How Raybeans works')).toBeTruthy();
    expect(screen.getByText('Common workflows')).toBeTruthy();

    // All 5 category filter tabs rendered
    expect(screen.getByRole('tab', { name: 'All Tools' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Convert' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Compress & Resize' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'AI Tools' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Logo & Brand Assets' })).toBeTruthy();

    // All catalog tools visible by default
    expect(container.querySelectorAll('#tools a')).toHaveLength(TOOL_LIST.length);

    // AI Tools filter shows 3 AI tools
    fireEvent.click(screen.getByRole('tab', { name: 'AI Tools' }));
    expect(container.querySelectorAll('#tools a')).toHaveLength(3);

    // Back to All Tools and search filters instantly
    fireEvent.click(screen.getByRole('tab', { name: 'All Tools' }));
    fireEvent.change(screen.getByLabelText('Filter tools'), { target: { value: 'watermark' } });
    expect(container.querySelectorAll('#tools a')).toHaveLength(1);
    fireEvent.click(screen.getByLabelText('Clear filter'));
    expect(container.querySelectorAll('#tools a')).toHaveLength(TOOL_LIST.length);

    // Presets and 3 FAQs exist
    expect(container.querySelectorAll('#presets button')).toHaveLength(6);
    const faqButtons = Array.from(container.querySelectorAll('#faq button[aria-expanded]'));
    expect(faqButtons).toHaveLength(3);
    fireEvent.click(faqButtons[0]);
    expect(faqButtons[0].getAttribute('aria-expanded')).toBe('true');
  });
});

describe('Age Calculator empty state', () => {
  it('shows no result box until a date of birth is entered', () => {
    render(
      <MemoryRouter initialEntries={['/tools/age-calculator']}>
        <AgeCalculator />
      </MemoryRouter>
    );

    expect(screen.queryByText('Exact age')).toBeNull();
    const dobInput = screen.getByLabelText('Date of birth');
    fireEvent.change(dobInput, { target: { value: '2000-01-01' } });
    expect(screen.getByText('Exact age')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open calendar for Date of birth' }));
    expect(screen.getByRole('dialog', { name: 'Date of birth calendar' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '15' }));
    expect((dobInput as HTMLInputElement).value).toBe('2000-01-15');
    expect(screen.queryByRole('dialog', { name: 'Date of birth calendar' })).toBeNull();
  });
});

describe('Dimension unit conversion (px ↔ cm at 300 DPI)', () => {
  it('converts passport 3.5x4.5 cm cleanly to ~413x531 px and back', () => {
    expect(cmToPx(3.5, 300)).toBe(413);
    expect(cmToPx(4.5, 300)).toBe(531);
    expect(pxToCm(413, 300)).toBeCloseTo(3.5, 1);
  });
});

describe('Split PDF page range parser', () => {
  it('parses single pages, ranges, deduplicates, and rejects out-of-range inputs', () => {
    expect(parsePageRanges('1-3, 5, 2', 6)).toEqual({ indices: [0, 1, 2, 4] });
    expect(parsePageRanges('4-2', 6)).toEqual({ indices: [1, 2, 3] });
    expect(parsePageRanges('1, 9', 6).error).toBeTruthy();
    expect(parsePageRanges('abc', 6).error).toBeTruthy();
    expect(parsePageRanges('', 6).error).toBeTruthy();
  });
});

describe('Per-route SEO metadata & dynamic /convert/:pair JSON-LD', () => {
  it('returns dedicated title, FAQPage, and BreadcrumbList schema for enriched tool and /convert/* routes', () => {
    const convertMeta = getRouteMeta('/convert/jpg-to-webp');
    expect(convertMeta.title).toContain('JPG to WebP');

    const convertLd = buildJsonLdGraph(convertMeta, 'https://raybeans.co.in/convert/jpg-to-webp') as {
      '@graph': Array<{ '@type': string }>;
    };
    const convertTypes = convertLd['@graph'].map((entry) => entry['@type']);
    expect(convertTypes).toContain('WebApplication');
    expect(convertTypes).toContain('BreadcrumbList');
    expect(convertTypes).toContain('FAQPage');

    const bgMeta = getRouteMeta('/tools/background-remover');
    expect(bgMeta.steps?.length).toBeGreaterThanOrEqual(3);
    expect(bgMeta.faqs?.length).toBeGreaterThanOrEqual(2);

    render(
      <MemoryRouter initialEntries={['/tools/background-remover']}>
        <ToolSeoContent pathname="/tools/background-remover" />
      </MemoryRouter>
    );
    expect(screen.getByText('How to use Background Remover')).toBeTruthy();
    expect(screen.getByText('Helpful tips')).toBeTruthy();
    expect(screen.getByText('More tools you may need')).toBeTruthy();
    expect(screen.getByText('Frequently asked questions')).toBeTruthy();
  });
});
