import { IconCopy, IconMail } from '@tabler/icons-react';
import { Breadcrumbs } from '../components/Breadcrumbs';
import { useToast } from '../components/Toast';
import { siteConfig } from '../config/site';

export function Contact() {
  const { showToast } = useToast();

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.contactEmail);
      showToast({ message: `Copied ${siteConfig.contactEmail}`, tone: 'success' });
    } catch {
      showToast({ message: 'Could not copy automatically. Please copy the address manually.', tone: 'error' });
    }
  };

  return (
    <article className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Contact' }]} />

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
        <header className="lg:col-span-4">
          <h1 className="text-[30px] sm:text-[40px] font-bold leading-[1.1] text-[var(--color-text)]">
            Contact
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
            Found a bug or have an idea for {siteConfig.name} (raybeans.co.in)? Send us an email directly.
          </p>
        </header>

        <div className="lg:col-span-8 border-t border-[var(--color-border)] pt-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-primary)]">
              <IconMail size={20} stroke={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[var(--color-text)]">Email</h2>
              <p className="mt-1 text-[15px] text-[var(--color-text-secondary)]">
                Write to{' '}
                <a
                  href={`mailto:${siteConfig.contactEmail}`}
                  className="font-semibold text-[var(--color-primary)] hover:underline"
                >
                  {siteConfig.contactEmail}
                </a>
                .
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                <a
                  href={`mailto:${siteConfig.contactEmail}?subject=Raybeans%20Support`}
                  className="raybeans-btn-primary"
                >
                  Open Email App
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="raybeans-btn-secondary"
                >
                  <IconCopy size={16} stroke={1.75} aria-hidden="true" />
                  Copy Email
                </button>
              </div>
            </div>
          </div>

          <p className="border-t border-[var(--color-border)] pt-4 text-sm text-[var(--color-text-secondary)]">
            There is no contact form on this site. Please do not attach private ID documents when you write.
          </p>
        </div>
      </div>
    </article>
  );
}
