// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Header } from '../components/Header';
import { SearchProvider } from '../context/SearchContext';

afterEach(cleanup);

describe('Header mobile side navigation drawer', () => {
  it('opens in a body portal outside the header, toggles tools accordion, and closes smoothly on Escape', async () => {
    render(
      <SearchProvider>
        <MemoryRouter initialEntries={['/']}>
          <Header />
        </MemoryRouter>
      </SearchProvider>
    );

    const openBtn = screen.getByRole('button', { name: 'Open navigation menu' });
    expect(openBtn.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(openBtn);
    expect(openBtn.getAttribute('aria-expanded')).toBe('true');

    const drawer = document.getElementById('mobile-nav-drawer');
    expect(drawer).not.toBeNull();
    // Crucial regression guard: drawer MUST live outside <header> so backdrop-blur cannot clip position: fixed
    expect(drawer?.closest('header')).toBeNull();
    expect(drawer?.closest('[role="dialog"]')?.parentElement).toBe(document.body);

    const toolsToggle = screen.getByRole('button', { name: 'Tools' });
    expect(toolsToggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toolsToggle);
    expect(toolsToggle.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(openBtn.getAttribute('aria-expanded')).toBe('false');
    await waitFor(() => {
      expect(document.getElementById('mobile-nav-drawer')).toBeNull();
    });
  });

  it('shows live matching tools and logos directly below the mobile drawer search input', () => {
    render(
      <SearchProvider>
        <MemoryRouter initialEntries={['/']}>
          <Header />
        </MemoryRouter>
      </SearchProvider>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open navigation menu' }));
    const drawer = document.getElementById('mobile-nav-drawer')!;
    const searchInput = drawer.querySelector('input[type="search"]') as HTMLInputElement;

    // Typing "image" immediately reveals matching tools inside the drawer
    fireEvent.change(searchInput, { target: { value: 'image' } });
    expect(drawer.querySelector('[role="region"][aria-label="Search results"]')).not.toBeNull();
    expect(drawer.textContent).toContain('Image Converter');
    expect(drawer.textContent).toContain('Image Compressor');
    // Static menu items hidden while actively searching so results appear right at the top
    expect(drawer.querySelector('#mobile-tools-accordion')).toBeNull();

    // Clearing search restores the default drawer navigation
    fireEvent.click(drawer.querySelector('button[aria-label="Clear search"]')!);
    expect(drawer.querySelector('#mobile-tools-accordion')).not.toBeNull();

    // Non-matching query displays clean empty state
    fireEvent.change(searchInput, { target: { value: 'zzzz-no-match' } });
    expect(drawer.textContent).toContain('No tools or logos found');
  });
});
