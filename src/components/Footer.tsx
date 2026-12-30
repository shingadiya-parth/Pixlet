import { Link } from 'react-router-dom';
import { siteConfig } from '../config/site';

const CORE_LINKS = [
  { to: '/convert/jpg-to-png', label: 'Image Converter' },
  { to: '/tools/image-compressor', label: 'Image Compressor' },
  { to: '/tools/photo-resizer', label: 'Resize & Crop' },
  { to: '/tools/watermark', label: 'Watermark Tool' },
  { to: '/tools/batch-processor', label: 'Batch Processor' },
  { to: '/tools/logo-finder', label: 'Logo & Icon Finder' },
];

const AI_PDF_LINKS = [
  { to: '/tools/background-remover', label: 'Background Remover' },
  { to: '/tools/image-upscaler', label: 'Image Upscaler' },
  { to: '/tools/image-to-text', label: 'Image to Text (OCR)' },
  { to: '/tools/image-to-pdf', label: 'Image to PDF' },
  { to: '/tools/pdf-compressor', label: 'PDF Compressor' },
  { to: '/tools/merge-pdf', label: 'Merge PDF' },
  { to: '/tools/split-pdf', label: 'Split PDF' },
];

const INFO_LINKS = [
  { to: '/tools/signature-cleaner', label: 'Signature Cleaner' },
  { to: '/tools/name-date-photo', label: 'Name & Date' },
  { to: '/tools/age-calculator', label: 'Age Calculator' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms', label: 'Terms' },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-12 bg-[#0F172A] text-white border-t border-slate-800">
      <div className="mx-auto max-w-[1280px] px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 text-white">
              <img
                src={siteConfig.logo.markPath}
                alt=""
                width={24}
                height={24}
                className="h-6 w-6 rounded-md"
                aria-hidden="true"
              />
              <span
                className="text-base font-bold tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {siteConfig.name}
              </span>
            </Link>
            <p className="mt-2.5 max-w-xs text-sm text-slate-300">
              {siteConfig.tagline}
            </p>
            <a
              href={`mailto:${siteConfig.contactEmail}`}
              className="mt-2.5 inline-block text-sm font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
            >
              {siteConfig.contactEmail}
            </a>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold text-white">Core Studio</h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
              {CORE_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="inline-block py-0.5 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold text-white">AI &amp; PDF</h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
              {AI_PDF_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="inline-block py-0.5 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-[13px] font-semibold text-white">More &amp; Info</h2>
            <ul className="mt-2.5 space-y-1.5 text-sm text-slate-300">
              {INFO_LINKS.map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className="inline-block py-0.5 hover:text-white transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-8 border-t border-slate-800 pt-4 text-xs text-slate-400">
          © {currentYear} {siteConfig.name}. All rights reserved. · Files stay on your device.
        </p>
      </div>
    </footer>
  );
}
