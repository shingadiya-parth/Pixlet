import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { siteConfig } from '../config/site';

export function About() {
  return (
    <article className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'About' }]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <header className="lg:col-span-4">
          <h1 className="text-[30px] sm:text-[40px] font-bold leading-[1.1] text-[var(--color-text)]">
            About {siteConfig.name}
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            {siteConfig.name} (raybeans.co.in) offers simple, free browser tools for photos, signatures, and PDFs. No account, no fuss.
          </p>
        </header>

        <div className="lg:col-span-8 divide-y divide-[var(--color-border)] border-t border-b border-[var(--color-border)] text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Straight to the job</h2>
            <p>
              Pick a tool, drop your file, adjust size or quality, and download the result right away.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Real checks</h2>
            <p>
              Before confirming a download, {siteConfig.name} checks the actual saved width, height, and file size. If a target limit cannot be reached, you get a clear warning instead of a fake checkmark.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Sample sizes</h2>
            <p>
              Preset dimensions are generic samples for convenience. They are not official requirements, so always check your own destination guidelines.
            </p>
          </section>

          <div className="py-5 flex flex-wrap gap-3">
            <Link to="/tools/photo-resizer" className="raybeans-btn-primary">
              Open Photo Resizer
            </Link>
            <Link to="/privacy-policy" className="raybeans-btn-secondary">
              Privacy Policy
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
