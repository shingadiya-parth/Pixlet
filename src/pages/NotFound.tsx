import { Link } from 'react-router-dom';
import { IconArrowLeft } from '@tabler/icons-react';

export function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60svh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <p className="font-mono-spec text-sm font-medium text-[var(--color-primary)]">404</p>
      <h1 className="mt-2 text-[30px] sm:text-[40px] font-bold leading-[1.12] tracking-tight text-[var(--color-text)]">
        Page not found
      </h1>
      <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
        This page does not exist or may have moved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="raybeans-btn-primary px-4 text-sm h-10">
          <IconArrowLeft size={16} stroke={1.75} aria-hidden="true" />
          Back Home
        </Link>
        <Link to="/tools/photo-resizer" className="raybeans-btn-secondary px-4 text-sm h-10">
          Open Photo Resizer
        </Link>
      </div>
    </section>
  );
}
