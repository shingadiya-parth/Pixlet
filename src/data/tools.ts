import {
  IconAdjustmentsHorizontal,
  IconArrowsMinimize,
  IconCalendar,
  IconCrop,
  IconCut,
  IconDropletHalf2,
  IconEraser,
  IconFileDownload,
  IconFilePlus,
  IconFiles,
  IconLayersSubtract,
  IconPhoto,
  IconRotateClockwise,
  IconScan,
  IconShape,
  IconSparkles,
  IconTypography,
  IconWritingSign,
} from '@tabler/icons-react';

export type ToolCategory = 'all' | 'convert' | 'compress-resize' | 'ai' | 'logos';

export interface ToolCatalogItem {
  to: string;
  slug: string;
  label: string;
  shortLabel: string;
  description: string;
  category: Exclude<ToolCategory, 'all'>;
  keywords: string;
  Icon: typeof IconCrop;
  iconBg: string;
  iconColor: string;
  isAi?: boolean;
  popular?: boolean;
}

export const TOOL_CATEGORIES: Array<{ id: ToolCategory; label: string }> = [
  { id: 'all', label: 'All Tools' },
  { id: 'convert', label: 'Convert' },
  { id: 'compress-resize', label: 'Compress & Resize' },
  { id: 'ai', label: 'AI Tools' },
  { id: 'logos', label: 'Logo & Brand Assets' },
];

export const TOOL_LIST: ToolCatalogItem[] = [
  // Core High-Traffic: Convert
  {
    to: '/convert/jpg-to-png',
    slug: 'smart-converter',
    label: 'Image Converter',
    shortLabel: 'Image Converter',
    description: 'JPG, PNG, WebP, SVG & PDF.',
    category: 'convert',
    keywords: 'convert image jpg png webp svg pdf avif tiff bmp eps format',
    Icon: IconPhoto,
    iconBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-300',
    popular: true,
  },
  {
    to: '/tools/image-to-pdf',
    slug: 'image-to-pdf',
    label: 'Image to PDF',
    shortLabel: 'Image to PDF',
    description: 'Combine photos into one PDF.',
    category: 'convert',
    keywords: 'image jpg png to pdf maker combine',
    Icon: IconFiles,
    iconBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-300',
    popular: true,
  },
  {
    to: '/tools/merge-pdf',
    slug: 'merge-pdf',
    label: 'Merge PDF',
    shortLabel: 'Merge PDF',
    description: 'Join multiple PDFs in order.',
    category: 'convert',
    keywords: 'merge pdf join combine multiple pdf',
    Icon: IconFilePlus,
    iconBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-300',
  },
  {
    to: '/tools/split-pdf',
    slug: 'split-pdf',
    label: 'Split PDF',
    shortLabel: 'Split PDF',
    description: 'Extract chosen PDF pages.',
    category: 'convert',
    keywords: 'split pdf extract pages range remove',
    Icon: IconCut,
    iconBg: 'bg-indigo-50 dark:bg-indigo-500/15',
    iconColor: 'text-indigo-600 dark:text-indigo-300',
  },

  // Compress & Resize + Edit
  {
    to: '/tools/image-compressor',
    slug: 'image-compressor',
    label: 'Image Compressor',
    shortLabel: 'Image Compressor',
    description: 'Shrink MB to exact target KB.',
    category: 'compress-resize',
    keywords: 'compress image reduce photo mb to kb size reducer',
    Icon: IconArrowsMinimize,
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
    popular: true,
  },
  {
    to: '/tools/photo-resizer',
    slug: 'photo-resizer',
    label: 'Resize & Crop',
    shortLabel: 'Resize & Crop',
    description: 'Social presets & px/cm sizing.',
    category: 'compress-resize',
    keywords: 'resize crop photo pixels cm instagram youtube passport',
    Icon: IconCrop,
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
    popular: true,
  },
  {
    to: '/tools/batch-processor',
    slug: 'batch-processor',
    label: 'Batch Processor',
    shortLabel: 'Batch Processor',
    description: 'Edit up to 10 images to ZIP.',
    category: 'compress-resize',
    keywords: 'batch bulk multiple zip compress resize convert 10 images',
    Icon: IconLayersSubtract,
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
    popular: true,
  },
  {
    to: '/tools/watermark',
    slug: 'watermark',
    label: 'Watermark Tool',
    shortLabel: 'Watermark Tool',
    description: 'Add text or logo watermark.',
    category: 'compress-resize',
    keywords: 'watermark logo text opacity position brand protect',
    Icon: IconDropletHalf2,
    iconBg: 'bg-amber-50 dark:bg-amber-500/15',
    iconColor: 'text-amber-600 dark:text-amber-300',
    popular: true,
  },
  {
    to: '/tools/pdf-compressor',
    slug: 'pdf-compressor',
    label: 'PDF Compressor',
    shortLabel: 'PDF Compressor',
    description: 'Reduce PDF file size locally.',
    category: 'compress-resize',
    keywords: 'compress pdf reduce pdf size kb mb',
    Icon: IconFileDownload,
    iconBg: 'bg-emerald-50 dark:bg-emerald-500/15',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
  },
  {
    to: '/tools/rotate-image',
    slug: 'rotate-image',
    label: 'Rotate & Flip',
    shortLabel: 'Rotate & Flip',
    description: 'Turn angles or mirror image.',
    category: 'compress-resize',
    keywords: 'rotate flip mirror image 90 180 degrees',
    Icon: IconRotateClockwise,
    iconBg: 'bg-slate-100 dark:bg-slate-700/50',
    iconColor: 'text-slate-700 dark:text-slate-200',
  },
  {
    to: '/tools/image-filters',
    slug: 'image-filters',
    label: 'Image Filters',
    shortLabel: 'Image Filters',
    description: 'B&W, contrast & brightness.',
    category: 'compress-resize',
    keywords: 'black and white grayscale sepia brightness contrast filter',
    Icon: IconAdjustmentsHorizontal,
    iconBg: 'bg-slate-100 dark:bg-slate-700/50',
    iconColor: 'text-slate-700 dark:text-slate-200',
  },
  {
    to: '/tools/signature-cleaner',
    slug: 'signature-cleaner',
    label: 'Signature Cleaner',
    shortLabel: 'Signature Cleaner',
    description: 'Clean ink on white paper.',
    category: 'compress-resize',
    keywords: 'signature cleaner white background scan kb',
    Icon: IconWritingSign,
    iconBg: 'bg-slate-100 dark:bg-slate-700/50',
    iconColor: 'text-slate-700 dark:text-slate-200',
  },
  {
    to: '/tools/name-date-photo',
    slug: 'name-date-photo',
    label: 'Name & Date',
    shortLabel: 'Name & Date',
    description: 'Stamp name and date strip.',
    category: 'compress-resize',
    keywords: 'name and date on photo dop caption strip',
    Icon: IconTypography,
    iconBg: 'bg-slate-100 dark:bg-slate-700/50',
    iconColor: 'text-slate-700 dark:text-slate-200',
  },

  // AI Suite (Electric Cyan accents)
  {
    to: '/tools/background-remover',
    slug: 'background-remover',
    label: 'Background Remover',
    shortLabel: 'BG Remover',
    description: 'Make transparent or solid bg.',
    category: 'ai',
    keywords: 'ai remove background transparent cutout png white',
    Icon: IconEraser,
    iconBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    iconColor: 'text-cyan-600 dark:text-cyan-300',
    isAi: true,
    popular: true,
  },
  {
    to: '/tools/image-upscaler',
    slug: 'image-upscaler',
    label: 'Image Upscaler',
    shortLabel: 'Image Upscaler',
    description: 'Upscale 2x–4x and sharpen.',
    category: 'ai',
    keywords: 'ai upscale enhance sharpen enlarge hd photo',
    Icon: IconSparkles,
    iconBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    iconColor: 'text-cyan-600 dark:text-cyan-300',
    isAi: true,
    popular: true,
  },
  {
    to: '/tools/image-to-text',
    slug: 'image-to-text',
    label: 'Image to Text',
    shortLabel: 'Image OCR',
    description: 'Extract text from screenshots.',
    category: 'ai',
    keywords: 'ai ocr image to text extract copy scan gujarati hindi',
    Icon: IconScan,
    iconBg: 'bg-cyan-50 dark:bg-cyan-500/15',
    iconColor: 'text-cyan-600 dark:text-cyan-300',
    isAi: true,
    popular: true,
  },

  // Logo & Brand Assets
  {
    to: '/tools/logo-finder',
    slug: 'logo-finder',
    label: 'Logo & Icon Finder',
    shortLabel: 'Logo Finder',
    description: 'Search & customize SVG/PNG.',
    category: 'logos',
    keywords: 'logo icon finder svg png brand assets search customize',
    Icon: IconShape,
    iconBg: 'bg-violet-50 dark:bg-violet-500/15',
    iconColor: 'text-violet-600 dark:text-violet-300',
    popular: true,
  },
];

export const UTILITY_ROUTES = [
  {
    to: '/tools/age-calculator',
    slug: 'age-calculator',
    label: 'Age Calculator',
    shortLabel: 'Age Calculator',
    description: 'Exact years, months and days.',
    Icon: IconCalendar,
  },
];

export function getToolBySlug(slug: string): ToolCatalogItem | undefined {
  return TOOL_LIST.find((item) => item.slug === slug);
}

export function getToolByPath(pathname: string): ToolCatalogItem | undefined {
  const clean = pathname.replace(/\/+$/, '');
  if (clean.startsWith('/convert/')) {
    return TOOL_LIST.find((item) => item.slug === 'smart-converter');
  }
  return TOOL_LIST.find((item) => item.to === clean);
}
