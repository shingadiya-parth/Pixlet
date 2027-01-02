import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  IconChevronDown,
  IconMenu2,
  IconMoon,
  IconSearch,
  IconSun,
  IconX,
} from '@tabler/icons-react';
import { siteConfig } from '../config/site';
import { TOOL_LIST } from '../data/tools';
import type { BrandIconItem } from '../data/brandIcons';
import { useGlobalSearch } from '../context/SearchContext';
import { useTheme } from '../hooks/useTheme';

const QUICK_CATEGORIES = [
  {
    label: 'Convert',
    description: 'JPG, PNG, WebP, SVG & PDF',
    to: '/convert/jpg-to-png',
  },
  {
    label: 'Edit',
    description: 'Compress, resize, crop & watermark',
    to: '/tools/photo-resizer',
  },
  {
    label: 'AI Tools',
    description: 'Remove bg, upscale & OCR',
    to: '/tools/background-remover',
  },
  {
    label: 'Logos & Icons',
    description: 'Search & export SVG/PNG',
    to: '/tools/logo-finder',
  },
];

export function Header() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { globalQuery, setGlobalQuery, clearGlobalQuery } = useGlobalSearch();
  const { isDark, toggleTheme } = useTheme();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const [toolsGroupOpen, setToolsGroupOpen] = useState(pathname.startsWith('/tools/') || pathname.startsWith('/convert/'));

  const [catOpen, setCatOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [brandIcons, setBrandIcons] = useState<BrandIconItem[] | null>(null);

  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const catRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const openDrawer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDrawerClosing(false);
    setDrawerMounted(true);
    setDrawerOpen(true);
  };

  const closeDrawer = (restoreFocus = true) => {
    if (!drawerMounted || drawerClosing) return;
    setDrawerOpen(false);
    setDrawerClosing(true);
    if (restoreFocus) {
      window.requestAnimationFrame(() => toggleBtnRef.current?.focus());
    }
    closeTimerRef.current = window.setTimeout(() => {
      setDrawerMounted(false);
      setDrawerClosing(false);
      closeTimerRef.current = null;
    }, 210);
  };

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (drawerMounted) closeDrawer(false);
    setCatOpen(false);
    setSearchFocused(false);
    if (pathname.startsWith('/tools/') || pathname.startsWith('/convert/')) {
      setToolsGroupOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (catRef.current && !catRef.current.contains(target)) {
        setCatOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer(true);
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawerOpen]);

  // Lazy-load the 46-icon library only when search is actively used
  useEffect(() => {
    if (brandIcons || (!searchFocused && !drawerOpen && !globalQuery.trim())) return;
    let active = true;
    import('../data/brandIcons').then((mod) => {
      if (active) setBrandIcons(mod.BRAND_ICONS);
    });
    return () => { active = false; };
  }, [brandIcons, searchFocused, drawerOpen, globalQuery]);

  const autocompleteResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return { tools: [], icons: [] };
    const tools = TOOL_LIST.filter(
      (tool) =>
        tool.label.toLowerCase().includes(q) ||
        tool.shortLabel.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.keywords.toLowerCase().includes(q)
    ).slice(0, 6);
    const icons = (brandIcons ?? []).filter(
      (icon) =>
        icon.name.toLowerCase().includes(q) ||
        icon.keywords.toLowerCase().includes(q) ||
        icon.category.toLowerCase().includes(q)
    ).slice(0, 4);
    return { tools, icons };
  }, [globalQuery, brandIcons]);

  const showDropdown =
    searchFocused &&
    globalQuery.trim().length > 0 &&
    (autocompleteResults.tools.length > 0 || autocompleteResults.icons.length > 0);

  const handleSearchChange = (value: string) => {
    setGlobalQuery(value);
    setSearchFocused(true);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (autocompleteResults.tools.length > 0) {
      navigate(autocompleteResults.tools[0].to);
      setSearchFocused(false);
      closeDrawer(false);
    } else if (autocompleteResults.icons.length > 0) {
      navigate(`/tools/logo-finder?q=${encodeURIComponent(globalQuery.trim())}`);
      setSearchFocused(false);
      closeDrawer(false);
    } else if (pathname !== '/') {
      navigate('/');
      setSearchFocused(false);
      closeDrawer(false);
    }
  };

  const mobileDrawer = drawerMounted
    ? createPortal(
        <div
          className="fixed inset-0 z-[100] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className={`fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] ${
              drawerClosing ? 'animate-backdrop-fade-out' : 'animate-backdrop-fade'
            }`}
            onClick={() => closeDrawer(true)}
          />
          <nav
            id="mobile-nav-drawer"
            aria-label="Mobile navigation"
            className={`fixed left-0 top-0 bottom-0 h-[100svh] w-[min(320px,86vw)] bg-[var(--color-surface)] border-r border-[var(--color-border)] p-5 shadow-2xl flex flex-col justify-between overflow-y-auto ${
              drawerClosing ? 'animate-slide-out-left' : 'animate-slide-in-left'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-4 pb-4 border-b border-[var(--color-border)]">
                <Link
                  to="/"
                  onClick={() => closeDrawer(false)}
                  className="inline-flex items-center gap-2 text-[var(--color-text)]"
                >
                  <img
                    src={siteConfig.logo.markPath}
                    alt=""
                    width={24}
                    height={24}
                    className="h-6 w-6 rounded-md"
                    aria-hidden="true"
                  />
                  <span
                    className="text-lg font-bold tracking-tight"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {siteConfig.name}
                  </span>
                </Link>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => closeDrawer(true)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]"
                >
                  <IconX size={20} stroke={1.75} aria-hidden="true" />
                </button>
              </div>

              {/* Mobile Search inside drawer */}
              <form onSubmit={handleSearchSubmit} className="relative mb-3">
                <IconSearch
                  size={16}
                  stroke={1.75}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
                />
                <input
                  type="search"
                  value={globalQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search tools or logos…"
                  aria-label="Search tools or logos"
                  className="h-10 w-full rounded-lg border border-[var(--color-border-strong)] bg-[var(--color-bg)] pl-9 pr-9 text-sm text-[var(--color-text)] focus:border-[var(--color-primary)] focus:outline-none"
                />
                {globalQuery && (
                  <button
                    type="button"
                    onClick={() => clearGlobalQuery()}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]"
                  >
                    <IconX size={14} stroke={1.75} aria-hidden="true" />
                  </button>
                )}
              </form>

              {globalQuery.trim().length > 0 ? (
                <div
                  role="region"
                  aria-label="Search results"
                  className="space-y-3"
                >
                  {autocompleteResults.tools.length === 0 && autocompleteResults.icons.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4 text-center space-y-2">
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        No tools or logos found for &ldquo;{globalQuery.trim()}&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => clearGlobalQuery()}
                        className="text-xs font-semibold text-[var(--color-primary)] hover:underline"
                      >
                        Clear search
                      </button>
                    </div>
                  ) : (
                    <>
                      {autocompleteResults.tools.length > 0 && (
                        <div>
                          <p className="px-1.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                            Tools ({autocompleteResults.tools.length})
                          </p>
                          <ul className="space-y-1">
                            {autocompleteResults.tools.map((tool) => (
                              <li key={tool.to}>
                                <Link
                                  to={tool.to}
                                  onClick={() => closeDrawer(false)}
                                  className="flex items-center gap-2.5 rounded-xl px-2.5 py-2 hover:bg-[var(--color-primary-soft)] transition-colors"
                                >
                                  <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tool.iconBg} ${tool.iconColor}`}>
                                    <tool.Icon size={17} stroke={1.75} aria-hidden="true" />
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-[var(--color-text)]">
                                      {tool.label}
                                    </span>
                                    <span className="block truncate text-[11px] text-[var(--color-text-secondary)]">
                                      {tool.description}
                                    </span>
                                  </div>
                                  {tool.isAi && (
                                    <span className="shrink-0 text-[10px] font-bold text-[var(--color-accent-text)]">
                                      AI
                                    </span>
                                  )}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {autocompleteResults.icons.length > 0 && (
                        <div className="border-t border-[var(--color-border)] pt-2.5">
                          <div className="flex items-center justify-between px-1.5 pb-1.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--color-text-secondary)]">
                              Logos &amp; Icons
                            </p>
                            <Link
                              to={`/tools/logo-finder?q=${encodeURIComponent(globalQuery.trim())}`}
                              onClick={() => closeDrawer(false)}
                              className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
                            >
                              View all
                            </Link>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {autocompleteResults.icons.map((icon) => (
                              <Link
                                key={icon.id}
                                to={`/tools/logo-finder?q=${encodeURIComponent(icon.name)}`}
                                onClick={() => closeDrawer(false)}
                                className="flex min-w-0 items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-2 text-xs font-medium text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  width="16"
                                  height="16"
                                  className="shrink-0 text-[var(--color-primary)]"
                                  fill={icon.mode === 'fill' ? 'currentColor' : 'none'}
                                  stroke={icon.mode === 'fill' ? 'none' : 'currentColor'}
                                  strokeWidth={1.8}
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  dangerouslySetInnerHTML={{ __html: icon.body }}
                                />
                                <span className="truncate">{icon.name}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <ul className="space-y-1">
                  <li>
                    <Link
                      to="/"
                      onClick={() => closeDrawer(false)}
                      className={`flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium min-h-[42px] transition-colors ${
                        pathname === '/'
                          ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                          : 'text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]'
                      }`}
                    >
                      Home
                    </Link>
                  </li>

                  <li>
                    <button
                      type="button"
                      onClick={() => setToolsGroupOpen((o) => !o)}
                      aria-expanded={toolsGroupOpen}
                      aria-controls="mobile-tools-accordion"
                      className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium min-h-[42px] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                    >
                      <span>Tools</span>
                      <IconChevronDown
                        size={16}
                        stroke={1.75}
                        aria-hidden="true"
                        className={`transition-transform duration-200 ${toolsGroupOpen ? 'rotate-180 text-[var(--color-primary)]' : ''}`}
                      />
                    </button>
                    <div
                      id="mobile-tools-accordion"
                      className="accordion-grid"
                      data-open={toolsGroupOpen ? 'true' : 'false'}
                    >
                      <div className="accordion-inner">
                        <ul className="mt-1 space-y-0.5 pl-2 border-l border-[var(--color-border)] ml-3.5">
                          {TOOL_LIST.map(({ to, shortLabel, Icon, iconBg, iconColor }) => (
                            <li key={to}>
                              <Link
                                to={to}
                                onClick={() => closeDrawer(false)}
                                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm min-h-[38px] transition-colors ${
                                  pathname === to
                                    ? 'bg-[var(--color-primary-soft)] text-[var(--color-primary)] font-semibold'
                                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]'
                                }`}
                              >
                                <span className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${iconBg} ${iconColor}`}>
                                  <Icon size={15} stroke={1.75} aria-hidden="true" />
                                </span>
                                <span>{shortLabel}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </li>

                  <li>
                    <Link
                      to="/tools/logo-finder"
                      onClick={() => closeDrawer(false)}
                      className="flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium min-h-[42px] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                    >
                      Logos &amp; Icons
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/about"
                      onClick={() => closeDrawer(false)}
                      className="flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium min-h-[42px] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                    >
                      About
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/contact"
                      onClick={() => closeDrawer(false)}
                      className="flex items-center rounded-xl px-3.5 py-2.5 text-sm font-medium min-h-[42px] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                    >
                      Contact
                    </Link>
                  </li>
                </ul>
              )}
            </div>

            <div className="pt-4 mt-4 border-t border-[var(--color-border)] flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
              <span>{isDark ? 'Dark mode' : 'Light mode'}</span>
              <button
                type="button"
                onClick={toggleTheme}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-1.5 font-medium text-[var(--color-text)]"
              >
                {isDark ? <IconSun size={15} stroke={1.75} /> : <IconMoon size={15} stroke={1.75} />}
                <span>{isDark ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </nav>
        </div>,
        document.body
      )
    : null;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-[var(--color-surface)]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 md:gap-6 px-4 sm:px-6">
          {/* Left: Brand Logo + Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              ref={toggleBtnRef}
              type="button"
              onClick={openDrawer}
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Open navigation menu"
              className="inline-flex md:hidden h-10 w-10 items-center justify-center rounded-lg border border-[var(--color-border)] text-[var(--color-text)] hover:bg-[var(--color-surface-muted)] transition-colors"
            >
              <IconMenu2 size={20} stroke={1.75} aria-hidden="true" />
            </button>

            <Link
              to="/"
              onClick={() => clearGlobalQuery()}
              className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 text-[var(--color-text)] hover:opacity-90 transition-opacity"
            >
              <img
                src={siteConfig.logo.markPath}
                alt=""
                width={30}
                height={30}
                decoding="async"
                className="h-7.5 w-7.5 rounded-lg shrink-0"
                aria-hidden="true"
              />
              <span
                className="text-lg font-bold tracking-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {siteConfig.name}
              </span>
            </Link>
          </div>

          {/* Center: Global Tool & Logo Search Bar with live autocomplete */}
          <div ref={searchRef} className="relative hidden md:block flex-1 max-w-lg">
            <form onSubmit={handleSearchSubmit}>
              <IconSearch
                size={17}
                stroke={1.75}
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]"
              />
              <input
                type="search"
                value={globalQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search tools, formats, or SVG logos…"
                aria-label="Search tools or logos"
                className="h-10 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] pl-10 pr-9 text-sm text-[var(--color-text)] placeholder:text-[var(--color-text-secondary)] focus:border-[var(--color-primary)] focus:bg-[var(--color-surface)] focus:outline-none transition-colors"
              />
              {globalQuery && (
                <button
                  type="button"
                  onClick={() => clearGlobalQuery()}
                  aria-label="Clear global search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text)]"
                >
                  <IconX size={14} stroke={1.75} aria-hidden="true" />
                </button>
              )}
            </form>

            {showDropdown && (
              <div
                role="listbox"
                aria-label="Search suggestions"
                className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl"
              >
                {autocompleteResults.tools.length > 0 && (
                  <div className="p-2">
                    <p className="px-2.5 py-1 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                      Tools
                    </p>
                    {autocompleteResults.tools.map((tool) => (
                      <Link
                        key={tool.to}
                        to={tool.to}
                        onClick={() => setSearchFocused(false)}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 hover:bg-[var(--color-primary-soft)] transition-colors"
                      >
                        <span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tool.iconBg} ${tool.iconColor}`}>
                          <tool.Icon size={17} stroke={1.75} aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-[var(--color-text)]">
                            {tool.label}
                          </span>
                          <span className="block truncate text-xs text-[var(--color-text-secondary)]">
                            {tool.description}
                          </span>
                        </div>
                        {tool.isAi && (
                          <span className="shrink-0 text-[11px] font-semibold text-[var(--color-accent-text)]">
                            AI
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                )}

                {autocompleteResults.icons.length > 0 && (
                  <div className="border-t border-[var(--color-border)] p-2">
                    <div className="flex items-center justify-between px-2.5 py-1">
                      <p className="text-[11px] font-semibold text-[var(--color-text-secondary)]">
                        Logos &amp; Icons
                      </p>
                      <Link
                        to={`/tools/logo-finder?q=${encodeURIComponent(globalQuery.trim())}`}
                        onClick={() => setSearchFocused(false)}
                        className="text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
                      >
                        View all
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {autocompleteResults.icons.map((icon) => (
                        <Link
                          key={icon.id}
                          to={`/tools/logo-finder?q=${encodeURIComponent(icon.name)}`}
                          onClick={() => setSearchFocused(false)}
                          className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-muted)]"
                        >
                          <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            className="shrink-0 text-[var(--color-primary)]"
                            fill={icon.mode === 'fill' ? 'currentColor' : 'none'}
                            stroke={icon.mode === 'fill' ? 'none' : 'currentColor'}
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            dangerouslySetInnerHTML={{ __html: icon.body }}
                          />
                          <span className="truncate">{icon.name}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Quick Categories Dropdown + Theme Toggle */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div ref={catRef} className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setCatOpen((o) => !o)}
                aria-expanded={catOpen}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-text)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Categories</span>
                <IconChevronDown
                  size={15}
                  stroke={1.75}
                  aria-hidden="true"
                  className={`transition-transform duration-150 ${catOpen ? 'rotate-180' : ''}`}
                />
              </button>

              {catOpen && (
                <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-64 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-xl">
                  {QUICK_CATEGORIES.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setCatOpen(false)}
                      className="block rounded-lg px-3 py-2 hover:bg-[var(--color-primary-soft)] transition-colors"
                    >
                      <span className="block text-sm font-semibold text-[var(--color-text)]">
                        {item.label}
                      </span>
                      <span className="block text-xs text-[var(--color-text-secondary)]">
                        {item.description}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-secondary)] hover:border-[var(--color-accent)] hover:text-[var(--color-text)] transition-colors shrink-0"
            >
              {isDark ? (
                <IconSun size={18} stroke={1.75} aria-hidden="true" />
              ) : (
                <IconMoon size={18} stroke={1.75} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>
      {mobileDrawer}
    </>
  );
}
