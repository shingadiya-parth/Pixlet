export type BrandIconCategory =
  | 'all'
  | 'brand'
  | 'social'
  | 'commerce'
  | 'media'
  | 'interface'
  | 'arrows';

export interface BrandIconItem {
  id: string;
  name: string;
  category: Exclude<BrandIconCategory, 'all'>;
  keywords: string;
  /** Inner SVG markup inside a 24x24 viewBox using currentColor */
  body: string;
  /** Whether the icon uses fill or stroke styling by default */
  mode?: 'stroke' | 'fill';
}

export const BRAND_ICON_CATEGORIES: Array<{ id: BrandIconCategory; label: string }> = [
  { id: 'all', label: 'All Assets' },
  { id: 'brand', label: 'Brand Marks' },
  { id: 'social', label: 'Social' },
  { id: 'commerce', label: 'Commerce' },
  { id: 'media', label: 'Media' },
  { id: 'interface', label: 'Interface' },
  { id: 'arrows', label: 'Arrows' },
];

export const BRAND_ICONS: BrandIconItem[] = [
  // Brand Marks (clean geometric SVG logos users can customize & download)
  {
    id: 'prism-mark',
    name: 'Prism Grid',
    category: 'brand',
    keywords: 'logo square grid tech startup saas mark',
    mode: 'fill',
    body: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2" opacity="0.55"/><rect x="3" y="13" width="8" height="8" rx="2" opacity="0.55"/><rect x="13" y="13" width="8" height="8" rx="2"/>',
  },
  {
    id: 'orbit-mark',
    name: 'Orbit Loop',
    category: 'brand',
    keywords: 'logo circle ring orbit space global brand',
    body: '<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-30 12 12)"/><circle cx="12" cy="12" r="2"/>',
  },
  {
    id: 'apex-peak',
    name: 'Apex Peak',
    category: 'brand',
    keywords: 'logo mountain triangle peak finance summit',
    body: '<path d="M3 19l7.5-13l4.5 7.5l2.5-3.5l3.5 9z"/>',
  },
  {
    id: 'hex-core',
    name: 'Hex Core',
    category: 'brand',
    keywords: 'logo hexagon cube crypto dev engineering',
    body: '<path d="M12 2l8.5 5v10L12 22l-8.5-5V7z"/><path d="M12 22V12"/><path d="M20.5 7L12 12L3.5 7"/>',
  },
  {
    id: 'pulse-wave',
    name: 'Pulse Wave',
    category: 'brand',
    keywords: 'logo health wave audio signal brand',
    body: '<path d="M3 12h4l2.5-7l4 14l2.5-7H21"/>',
  },
  {
    id: 'diamond-cut',
    name: 'Diamond Cut',
    category: 'brand',
    keywords: 'logo gem diamond luxury studio mark',
    body: '<path d="M6 5h12l3 5l-9 10L3 10z"/><path d="M3 10h18"/><path d="M12 20L8.5 10L12 5l3.5 5z"/>',
  },
  {
    id: 'bolt-studio',
    name: 'Bolt Mark',
    category: 'brand',
    keywords: 'logo lightning fast energy power electric',
    mode: 'fill',
    body: '<path d="M13 2L4 14h7l-1 8l9-12h-7l1-8z"/>',
  },
  {
    id: 'leaf-eco',
    name: 'Eco Leaf',
    category: 'brand',
    keywords: 'logo leaf green nature organic eco',
    body: '<path d="M5 19c0-9 6-14 14-14c0 8-5 14-14 14z"/><path d="M5 19l9-9"/>',
  },
  {
    id: 'shield-trust',
    name: 'Shield Mark',
    category: 'brand',
    keywords: 'logo shield security verify trust badge',
    body: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9c-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2l4-4"/>',
  },
  {
    id: 'layers-stack',
    name: 'Stack Mark',
    category: 'brand',
    keywords: 'logo layers stack cloud platform design',
    body: '<path d="M12 3l9 4.5l-9 4.5L3 7.5z"/><path d="M3 12l9 4.5l9-4.5"/><path d="M3 16.5L12 21l9-4.5"/>',
  },
  {
    id: 'compass-nav',
    name: 'Compass Mark',
    category: 'brand',
    keywords: 'logo compass travel explore direction',
    body: '<circle cx="12" cy="12" r="9"/><path d="M16 8l-2 6l-6 2l2-6z"/>',
  },
  {
    id: 'spark-node',
    name: 'Nova Star',
    category: 'brand',
    keywords: 'logo star spark ai studio emblem',
    mode: 'fill',
    body: '<path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/>',
  },

  // Social
  {
    id: 'globe-web',
    name: 'Website',
    category: 'social',
    keywords: 'globe web internet link world social',
    body: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a14 14 0 0 1 0 18"/><path d="M12 3a14 14 0 0 0 0 18"/>',
  },
  {
    id: 'mail-contact',
    name: 'Email',
    category: 'social',
    keywords: 'email mail message envelope inbox contact',
    body: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6l9-6"/>',
  },
  {
    id: 'phone-call',
    name: 'Phone',
    category: 'social',
    keywords: 'phone call contact support mobile',
    body: '<path d="M5 4h4l2 5l-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  },
  {
    id: 'share-network',
    name: 'Share',
    category: 'social',
    keywords: 'share network social nodes link',
    body: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 10.9l7.4-3.8"/><path d="M8.3 13.1l7.4 3.8"/>',
  },
  {
    id: 'chat-bubble',
    name: 'Chat',
    category: 'social',
    keywords: 'chat comment message support talk',
    body: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8"/><path d="M8 12h5"/>',
  },
  {
    id: 'bell-notify',
    name: 'Notification',
    category: 'social',
    keywords: 'bell alert notify ring subscribe',
    body: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  },
  {
    id: 'users-group',
    name: 'Community',
    category: 'social',
    keywords: 'users team group community people',
    body: '<circle cx="9" cy="8" r="3"/><path d="M3 19a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14a4.5 4.5 0 0 1 4 4.5"/>',
  },
  {
    id: 'at-handle',
    name: 'Mention',
    category: 'social',
    keywords: 'at mention email handle social',
    body: '<circle cx="12" cy="12" r="4"/><path d="M16 12v1a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8"/>',
  },

  // Commerce
  {
    id: 'bag-shop',
    name: 'Shopping Bag',
    category: 'commerce',
    keywords: 'shop store bag ecommerce buy retail',
    body: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  },
  {
    id: 'cart-buy',
    name: 'Cart',
    category: 'commerce',
    keywords: 'cart shopping checkout ecommerce buy',
    body: '<circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/><path d="M3 4h2l2.5 11h10l2-8H6.5"/>',
  },
  {
    id: 'card-pay',
    name: 'Credit Card',
    category: 'commerce',
    keywords: 'payment card billing stripe checkout money',
    body: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/><path d="M7 15h4"/>',
  },
  {
    id: 'tag-price',
    name: 'Price Tag',
    category: 'commerce',
    keywords: 'tag price discount sale offer label',
    body: '<path d="M11 3H4v7l9 9l7-7z"/><circle cx="7.5" cy="7.5" r="1"/>',
  },
  {
    id: 'award-badge',
    name: 'Award Badge',
    category: 'commerce',
    keywords: 'award ribbon quality warranty certified',
    body: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14L7 21l5-3l5 3l-1.5-7"/>',
  },
  {
    id: 'box-package',
    name: 'Package',
    category: 'commerce',
    keywords: 'package box delivery shipping order',
    body: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5"/><path d="M12 12v9"/><path d="M12 12L4 7.5"/>',
  },

  // Media
  {
    id: 'camera-photo',
    name: 'Camera',
    category: 'media',
    keywords: 'camera photo picture photography lens',
    body: '<path d="M4 8h3l2-3h6l2 3h3a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"/><circle cx="12" cy="14" r="3.5"/>',
  },
  {
    id: 'image-frame',
    name: 'Gallery',
    category: 'media',
    keywords: 'image photo gallery landscape picture',
    body: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="M21 15l-5-5L5 20"/>',
  },
  {
    id: 'play-video',
    name: 'Play Button',
    category: 'media',
    keywords: 'play video youtube stream media',
    mode: 'fill',
    body: '<path d="M7 4v16l13-8z"/>',
  },
  {
    id: 'mic-audio',
    name: 'Microphone',
    category: 'media',
    keywords: 'mic audio podcast voice record',
    body: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/><path d="M8 21h8"/>',
  },
  {
    id: 'palette-color',
    name: 'Palette',
    category: 'media',
    keywords: 'palette color design art brush creative',
    body: '<path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1-2-2"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7" r="1"/><circle cx="16" cy="9" r="1"/>',
  },
  {
    id: 'crop-frame',
    name: 'Crop',
    category: 'media',
    keywords: 'crop resize photo edit canvas frame',
    body: '<path d="M6 3v15h15"/><path d="M3 6h15v15"/>',
  },

  // Interface
  {
    id: 'search-lens',
    name: 'Search',
    category: 'interface',
    keywords: 'search find magnifier glass lookup',
    body: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  },
  {
    id: 'settings-gear',
    name: 'Settings',
    category: 'interface',
    keywords: 'settings gear config options preferences',
    body: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  },
  {
    id: 'check-circle',
    name: 'Verified',
    category: 'interface',
    keywords: 'check done verified success approve',
    body: '<circle cx="12" cy="12" r="9"/><path d="M8.5 12.5l2.5 2.5l5-5.5"/>',
  },
  {
    id: 'lock-secure',
    name: 'Lock',
    category: 'interface',
    keywords: 'lock security privacy password safe',
    body: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  },
  {
    id: 'cloud-sync',
    name: 'Cloud',
    category: 'interface',
    keywords: 'cloud upload sync backup storage',
    body: '<path d="M7 18a4 4 0 0 1-.5-7.97A5.5 5.5 0 0 1 17.5 11a3.5 3.5 0 0 1 0 7z"/>',
  },
  {
    id: 'code-brackets',
    name: 'Code',
    category: 'interface',
    keywords: 'code developer bracket html api tech',
    body: '<path d="M8 7l-5 5l5 5"/><path d="M16 7l5 5l-5 5"/><path d="M14 4l-4 16"/>',
  },
  {
    id: 'calendar-date',
    name: 'Calendar',
    category: 'interface',
    keywords: 'calendar date event schedule day',
    body: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4M16 3v4"/>',
  },
  {
    id: 'bookmark-save',
    name: 'Bookmark',
    category: 'interface',
    keywords: 'bookmark save favorite pin',
    body: '<path d="M6 4h12v16l-6-4l-6 4z"/>',
  },

  // Arrows
  {
    id: 'arrow-right',
    name: 'Arrow Right',
    category: 'arrows',
    keywords: 'arrow right next forward direction',
    body: '<path d="M5 12h14"/><path d="M13 6l6 6l-6 6"/>',
  },
  {
    id: 'arrow-up-right',
    name: 'External Link',
    category: 'arrows',
    keywords: 'arrow external open link diagonal',
    body: '<path d="M7 17L17 7"/><path d="M9 7h8v8"/>',
  },
  {
    id: 'download-arrow',
    name: 'Download',
    category: 'arrows',
    keywords: 'download save export file arrow',
    body: '<path d="M12 4v11"/><path d="M7 11l5 5l5-5"/><path d="M5 20h14"/>',
  },
  {
    id: 'upload-arrow',
    name: 'Upload',
    category: 'arrows',
    keywords: 'upload import cloud file arrow',
    body: '<path d="M12 16V5"/><path d="M7 9l5-5l5 5"/><path d="M5 20h14"/>',
  },
  {
    id: 'refresh-loop',
    name: 'Sync Loop',
    category: 'arrows',
    keywords: 'refresh reload sync convert loop',
    body: '<path d="M20 11a8 8 0 0 0-14.5-4.5L3 9"/><path d="M3 4v5h5"/><path d="M4 13a8 8 0 0 0 14.5 4.5L21 15"/><path d="M21 20v-5h-5"/>',
  },
  {
    id: 'swap-arrows',
    name: 'Convert Swap',
    category: 'arrows',
    keywords: 'swap exchange convert switch arrows',
    body: '<path d="M4 8h15l-4-4"/><path d="M20 16H5l4 4"/>',
  },
];

export function buildBrandIconSvg(
  icon: BrandIconItem,
  opts: {
    color: string;
    bgColor: string; // 'transparent' or hex
    strokeWidth: number;
    padding: number; // 0..6 in 24px space
    rounded: number; // 0..12
    size: number;
  }
): string {
  const isFill = icon.mode === 'fill';
  const viewBox = 24;
  const innerSize = Math.max(8, viewBox - opts.padding * 2);
  const scale = innerSize / viewBox;
  const offset = opts.padding;

  const bgRect =
    opts.bgColor !== 'transparent'
      ? `<rect width="24" height="24" rx="${opts.rounded}" fill="${opts.bgColor}" />`
      : '';

  const groupAttrs = isFill
    ? `fill="${opts.color}" stroke="none"`
    : `fill="none" stroke="${opts.color}" stroke-width="${opts.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${opts.size}" height="${opts.size}" viewBox="0 0 24 24" role="img" aria-label="${icon.name}">
  ${bgRect}
  <g transform="translate(${offset} ${offset}) scale(${scale.toFixed(3)})" ${groupAttrs}>
    ${icon.body}
  </g>
</svg>`;
}
