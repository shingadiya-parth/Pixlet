import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  IconCrop,
  IconFileDownload,
  IconFiles,
  IconPlus,
  IconWritingSign,
} from '@tabler/icons-react';
import { navigateWithTransition } from '../utils/viewTransition';

const QUICK_TOOLS = [
  { to: '/tools/photo-resizer', label: 'Photo Resizer', Icon: IconCrop },
  { to: '/tools/signature-cleaner', label: 'Signature Cleaner', Icon: IconWritingSign },
  { to: '/tools/image-to-pdf', label: 'Image to PDF', Icon: IconFiles },
  { to: '/tools/pdf-compressor', label: 'PDF Compressor', Icon: IconFileDownload },
];

/**
 * Gooey Effect FAB: Uses an SVG alpha-threshold metaball filter so quick-switch
 * tool circles organically melt out from the main button on mobile/tablet tool pages.
 * Hidden on lg+ where the horizontal tool switcher and desktop header are visible.
 */
export function QuickToolFab() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const actions = QUICK_TOOLS.filter((tool) => tool.to !== pathname).slice(0, 3);

  return (
    <div className="fixed bottom-4 right-4 z-30 lg:hidden">
      {/* Inline SVG gooey filter (zero external assets) */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <filter id="raybeans-goo" x="-60%" y="-380%" width="220%" height="520%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {open && (
        <div
          className="fixed inset-0 z-10 bg-[#131b2e]/15 animate-backdrop-fade"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <div
        className="relative z-20 flex flex-col items-end gap-2"
        style={{ filter: 'url(#raybeans-goo)' }}
      >
        {actions.map(({ to, label, Icon }, idx) => {
          const offsetY = open ? -(idx + 1) * 56 : 0;
          return (
            <button
              key={to}
              type="button"
              onClick={() => {
                setOpen(false);
                navigateWithTransition(navigate, to);
              }}
              tabIndex={open ? 0 : -1}
              aria-hidden={!open}
              aria-label={label}
              title={label}
              style={{
                transform: `translate3d(0, ${offsetY}px, 0) scale(${open ? 1 : 0.6})`,
                transition: `transform 360ms ${idx * 45}ms cubic-bezier(0.34, 1.38, 0.64, 1), opacity 220ms ease`,
              }}
              className={`absolute bottom-0 right-0.5 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-md ${
                open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
              }`}
            >
              <Icon size={18} stroke={1.75} aria-hidden="true" />
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? 'Close quick tools menu' : 'Open quick tools menu'}
          className="relative flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-primary)] text-white shadow-[0_6px_18px_-4px_rgba(29,63,191,0.45)] transition-transform duration-200 active:scale-95"
        >
          <IconPlus
            size={22}
            stroke={2}
            aria-hidden="true"
            className={`transition-transform duration-[240ms] ease-[cubic-bezier(0.34,1.38,0.64,1)] ${
              open ? 'rotate-45' : 'rotate-0'
            }`}
          />
        </button>
      </div>
    </div>
  );
}
