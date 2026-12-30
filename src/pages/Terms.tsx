import { Breadcrumbs } from '../components/Breadcrumbs';
import { siteConfig } from '../config/site';

export function Terms() {
  return (
    <article className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Terms' }]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <header className="lg:col-span-4">
          <h1 className="text-[30px] sm:text-[40px] font-bold leading-[1.1] text-[var(--color-text)]">
            Terms and Conditions
          </h1>
          <p className="mt-2.5 text-[13px] text-[var(--color-text-secondary)]">
            Updated December 2026
          </p>
        </header>

        <div className="lg:col-span-8 divide-y divide-[var(--color-border)] border-t border-b border-[var(--color-border)] text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Using {siteConfig.name}</h2>
            <p>
              Use {siteConfig.name} (raybeans.co.in) only with files you have permission to edit. Keep a backup of your original file.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Check your output</h2>
            <p>
              Preset dimensions are sample sizes only, not official rules. Always check your final file before uploading or printing it elsewhere.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Limits</h2>
            <p>
              Very large files, locked PDFs, or HEIC images may not open in your browser. Image-mode PDF compression turns pages into pictures, so text cannot be selected.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Contact</h2>
            <p>
              Questions? Email{' '}
              <a href={`mailto:${siteConfig.contactEmail}`} className="font-semibold text-[var(--color-primary)] hover:underline">
                {siteConfig.contactEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
