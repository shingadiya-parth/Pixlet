import type { BrandIconItem } from './brandIcons';

/** First 8 brand marks displayed on the homepage preview strip without bundling the full 46-icon library. */
export const BRAND_ICONS_PREVIEW: Pick<BrandIconItem, 'id' | 'name' | 'body' | 'mode'>[] = [
  {
    id: 'prism-mark',
    name: 'Prism Grid',
    mode: 'fill',
    body: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2" opacity="0.55"/><rect x="3" y="13" width="8" height="8" rx="2" opacity="0.55"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  },
  {
    id: 'orbit-mark',
    name: 'Orbit Loop',
    body: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="2"/>',
  },
  {
    id: 'apex-peak',
    name: 'Apex Peak',
    body: '<path d="M3 19l7.5-13l4.5 7.5l2.5-3.5l3.5 9z"/>',
  },
  {
    id: 'hex-core',
    name: 'Hex Core',
    body: '<path d="M12 2l8.5 5v10L12 22l-8.5-5V7z"/><path d="M12 22V12"/><path d="M20.5 7L12 12L3.5 7"/>',
  },
  {
    id: 'pulse-wave',
    name: 'Pulse Wave',
    body: '<path d="M3 12h4l2.5-7l4 14l2.5-7H21"/>',
  },
  {
    id: 'diamond-cut',
    name: 'Diamond Cut',
    body: '<path d="M6 5h12l3 5l-9 10L3 10z"/><path d="M3 10h18"/><path d="M12 20L8.5 10L12 5l3.5 5z"/>',
  },
  {
    id: 'bolt-studio',
    name: 'Bolt Mark',
    mode: 'fill',
    body: '<path d="M13 2L4 14h7l-1 8l9-12h-7l1-8z"/>',
  },
  {
    id: 'leaf-eco',
    name: 'Eco Leaf',
    body: '<path d="M5 19c0-9 6-14 14-14c0 8-5 14-14 14z"/><path d="M5 19l9-9"/>',
  },
];
