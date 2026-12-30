import { Breadcrumbs } from '../components/Breadcrumbs';
import { siteConfig } from '../config/site';

export function PrivacyPolicy() {
  return (
    <article className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Privacy Policy' }]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <header className="lg:col-span-4">
          <h1 className="text-[30px] sm:text-[40px] font-bold leading-[1.1] text-[var(--color-text)]">
            Privacy Policy
          </h1>
          <p className="mt-2.5 text-[13px] text-[var(--color-text-secondary)]">
            Updated December 2026
          </p>
        </header>

        <div className="lg:col-span-8 divide-y divide-[var(--color-border)] border-t border-b border-[var(--color-border)] text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Files stay on your device</h2>
            <p>
              Every photo, signature, and PDF you open on {siteConfig.name} (raybeans.co.in) is edited right inside your browser. We do not upload, store, or view your files on any server.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">No accounts</h2>
            <p>
              You do not need to sign in or share personal information to use {siteConfig.name}.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Temporary memory</h2>
            <p>
              Your browser clears temporary file previews when you replace a file, leave the tool, or close the tab.
            </p>
          </section>

          <section className="py-5 space-y-1.5">
            <h2 className="text-base font-semibold text-[var(--color-text)]">Cookies and ads</h2>
            <p>
              Layout placeholders for future ad slots are shown on selected pages, but no third-party ad tracking scripts or ad cookies currently run on this site. If live ads are enabled later, this page will be updated first.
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
