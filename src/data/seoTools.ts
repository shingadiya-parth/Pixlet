export type SeoToolType =
  | 'image-compressor'
  | 'photo-resizer'
  | 'image-to-pdf'
  | 'smart-converter';

export interface SeoToolFaq {
  q: string;
  a: string;
}

export interface SeoToolPreset {
  defaultMaxKb?: string;
  defaultTargetKb?: string;
  defaultFormat?: 'jpeg' | 'webp' | 'png';
  defaultPresetId?: string;
  defaultWidth?: number;
  defaultHeight?: number;
  defaultPair?: string;
  defaultTargetFormat?: 'jpeg' | 'png' | 'webp' | 'svg' | 'pdf';
  defaultTargetPdfKb?: number;
  heicOnlyHint?: boolean;
}

export interface SeoToolEntry {
  slug: string;
  keyword: string;
  seoTitle: string;
  h1: string;
  breadcrumbLabel: string;
  metaDescription: string;
  shortAnswer: string;
  category: 'MultimediaApplication' | 'BusinessApplication' | 'UtilitiesApplication';
  priority: string;
  steps: [string, string, string];
  faqs: SeoToolFaq[];
  toolType: SeoToolType;
  preset: SeoToolPreset;
  relatedSlugs: string[];
}

export const SEO_TOOLS: SeoToolEntry[] = [
  {
    slug: '/tools/image-compressor',
    keyword: 'compress image',
    seoTitle: 'Compress Image Online Free — JPG & PNG | Raybeans',
    h1: 'Image Compressor',
    breadcrumbLabel: 'Image Compressor',
    metaDescription:
      'Compress JPG, PNG, WebP, and AVIF images right in your browser. Set a target KB size, compare quality side by side, and download free.',
    shortAnswer:
      'Raybeans shrinks large JPG, PNG, WebP, and AVIF images directly inside your browser with zero uploads. Enter an optional target KB size for JPG or WebP output, adjust quality or max width, and inspect the before-and-after comparison before saving.',
    category: 'MultimediaApplication',
    priority: '0.95',
    steps: [
      'Upload a JPG, PNG, WebP, or AVIF photo (up to 25 MB) into the compressor above.',
      'Select JPG, WebP, or lossless PNG, then enter a target Max KB or move the quality slider.',
      'Check the actual byte savings, click Compare to inspect sharpness, and tap Download.',
    ],
    faqs: [
      {
        q: 'How do I compress an image to a specific KB size?',
        a: 'Choose JPG or WebP output and enter your limit in Target Max KB. Raybeans binary-searches quality between 8% and 96% to find the highest clarity that fits.',
      },
      {
        q: 'Will compressing PNG files reduce their size?',
        a: 'PNG export is lossless, so it keeps every pixel sharp but skips the target KB cap. Switch output to JPG or WebP when you need dramatic size reductions.',
      },
      {
        q: 'What should I do if the file is still above my target KB?',
        a: 'Open Advanced settings and lower Max width (for example to 1280, 800, or 600 px). Reducing pixel dimensions makes it much easier to hit tight size caps.',
      },
      {
        q: 'Are my photos uploaded to any server?',
        a: 'No. Compression runs completely in your browser using HTML5 Canvas, so your images stay private on your device.',
      },
    ],
    toolType: 'image-compressor',
    preset: { defaultFormat: 'jpeg', defaultTargetKb: '' },
    relatedSlugs: [
      '/tools/compress-image-to-50kb',
      '/tools/photo-resizer',
      '/tools/resize-image-to-100kb',
      '/tools/resize-image-to-20kb',
    ],
  },
  {
    slug: '/tools/photo-resizer',
    keyword: 'resize image',
    seoTitle: 'Resize Image Free — Exact Pixels & KB | Raybeans',
    h1: 'Photo Resizer',
    breadcrumbLabel: 'Photo Resizer',
    metaDescription:
      'Resize and crop JPG or PNG photos to exact pixel or cm dimensions with optional KB targeting directly in your browser. Zero uploads.',
    shortAnswer:
      'Resize JPG, JPEG, or PNG photos to exact pixel or centimeter dimensions (at 300 DPI) without leaving your browser. Drag the preview to reposition your crop, rotate if needed, and export a verified JPG matching both your dimensions and Max KB target.',
    category: 'MultimediaApplication',
    priority: '0.95',
    steps: [
      'Upload a JPG, JPEG, or PNG image up to 25 MB from your phone or computer.',
      'Choose a sample preset or type your exact width, height (px or cm), and optional Max KB limit.',
      'Drag the preview frame to center your subject, compare quality if you like, and tap Download JPG.',
    ],
    faqs: [
      {
        q: 'Can I resize a photo in centimeters instead of pixels?',
        a: 'Yes. Toggle the unit switch between px and cm inside Size Settings. Centimeter values convert automatically at 300 DPI for print-ready proportions.',
      },
      {
        q: 'How does the optional Min KB and Max KB control work?',
        a: 'When you enter a Max KB (and optional Min KB in Advanced settings), Raybeans searches JPG quality from 5% to 100% and re-verifies the downloaded blob size.',
      },
      {
        q: 'Are the built-in presets official government dimensions?',
        a: 'No. They are convenient starting sizes you can customize whenever a form lists exact pixel, centimeter, or file-size rules.',
      },
      {
        q: 'Is my photo kept private while resizing?',
        a: 'Yes. All cropping, rotation, and JPG encoding happen locally inside your browser without uploading files.',
      },
    ],
    toolType: 'photo-resizer',
    preset: { defaultMaxKb: '50' },
    relatedSlugs: [
      '/tools/resize-image-to-20kb',
      '/tools/resize-image-to-100kb',
      '/tools/passport-size-photo',
      '/tools/signature-resize',
    ],
  },
  {
    slug: '/tools/resize-image-to-20kb',
    keyword: 'resize image to 20kb',
    seoTitle: 'Resize Image to 20KB Online Free | Raybeans',
    h1: 'Resize Image to 20KB',
    breadcrumbLabel: 'Resize Image to 20KB',
    metaDescription:
      'Resize and compress image to 20KB free in your browser. Compress JPEG to 20KB with custom pixel size, live preview, and no uploads.',
    shortAnswer:
      'This preset opens the Photo Resizer with Max KB already locked to 20 KB so you can resize or compress image to 20KB quickly. Drag to crop tight framing, adjust pixel width and height, and compress JPEG to 20KB with real byte verification before saving.',
    category: 'MultimediaApplication',
    priority: '0.95',
    steps: [
      'Upload a JPG, JPEG, or PNG photo (up to 25 MB) using the uploader above.',
      'Leave Max KB at 20 (already pre-filled) and tune width, height, or crop position by dragging the preview.',
      'Confirm the verified output reads 20 KB or under, optionally open Compare, and tap Download JPG.',
    ],
    faqs: [
      {
        q: 'How do I compress image to 20KB without losing clarity?',
        a: 'Upload your photo and keep Max KB set to 20. Raybeans picks the highest JPG quality (up to 99%, or down to 5% if needed) that fits at or under 20 KB for your pixel size.',
      },
      {
        q: 'What if I cannot compress JPEG to 20KB at my current dimensions?',
        a: 'Very large or detailed photos may exceed 20 KB even at low JPG quality. When Raybeans shows a Check KB warning, lower width and height (in px or cm) or zoom in to crop busy background.',
      },
      {
        q: 'Which input formats are supported and what format is downloaded?',
        a: 'You can upload JPG, JPEG, or PNG files up to 25 MB. The tool always exports a verified JPG file at your exact requested pixel dimensions.',
      },
      {
        q: 'Are my photos uploaded to a server when resizing to 20 KB?',
        a: 'No. Resizing, cropping, and JPG compression run locally in your browser on your own device.',
      },
    ],
    toolType: 'photo-resizer',
    preset: { defaultMaxKb: '20' },
    relatedSlugs: [
      '/tools/signature-resize',
      '/tools/compress-image-to-50kb',
      '/tools/resize-image-to-100kb',
      '/tools/photo-resizer',
    ],
  },
  {
    slug: '/tools/resize-image-to-100kb',
    keyword: 'resize image to 100kb',
    seoTitle: 'Resize Image to 100KB Online Free | Raybeans',
    h1: 'Resize Image to 100KB',
    breadcrumbLabel: 'Resize Image to 100KB',
    metaDescription:
      'Need a sharper photo under 100KB? Resize images to 100KB locally with custom width, height, crop preview, and verified JPG output.',
    shortAnswer:
      'A 100 KB cap gives you room for crisp portraits, document scans, and website thumbnails without blowing past upload limits. This tool starts with Max KB preset to 100 so you can resize pixel dimensions and export a verified JPG that stays at or under 100 KB.',
    category: 'MultimediaApplication',
    priority: '0.92',
    steps: [
      'Select a JPG, JPEG, or PNG image from your device to load it into the workspace.',
      'Set your target width and height (px or cm) while keeping Max KB preset at 100.',
      'Check the verified KB readout, inspect Compare if desired, and click Download JPG.',
    ],
    faqs: [
      {
        q: 'How much sharper is a 100 KB photo compared to 20 KB or 50 KB?',
        a: 'A 100 KB budget lets Raybeans keep significantly higher JPG quality or larger pixel dimensions, which helps preserve small text on scanned cards and facial detail on portraits.',
      },
      {
        q: 'Can I keep a minimum size like 50 KB to 100 KB?',
        a: 'Yes. Open Advanced settings and enter 50 in Min KB while Max KB stays at 100. Raybeans adjusts JPG quality to hit that window and warns honestly if the photo is too simple to reach 50 KB.',
      },
      {
        q: 'Does resizing to 100 KB work on mobile phones?',
        a: 'Yes. Upload straight from your phone gallery, pinch or tap zoom controls, drag to frame your photo, and download the finished JPG directly.',
      },
      {
        q: 'Can I resize a photo above 100 KB into a smaller JPG without changing pixels?',
        a: 'Often yes. If your dimensions are moderate (such as 413×531 or 800×800 px), automatic JPG quality tuning fits under 100 KB while preserving your exact pixel size.',
      },
    ],
    toolType: 'photo-resizer',
    preset: { defaultMaxKb: '100' },
    relatedSlugs: [
      '/tools/compress-image-to-50kb',
      '/tools/resize-image-to-20kb',
      '/tools/jpg-to-pdf-100kb',
      '/tools/passport-size-photo',
    ],
  },
  {
    slug: '/tools/compress-image-to-50kb',
    keyword: 'compress image to 50kb',
    seoTitle: 'Compress Image to 50KB — JPG Compressor | Raybeans',
    h1: 'Compress Image to 50KB',
    breadcrumbLabel: 'Compress to 50KB',
    metaDescription:
      'Use this free JPG compressor to 50KB to shrink large photos without uploading files. Adjust width or quality and verify exact output size.',
    shortAnswer:
      'Designed for quick size reduction without cropping, this JPG compressor to 50KB starts with JPG output and a 50 KB target already selected. It keeps your original aspect ratio intact, supports JPG, PNG, WebP, and AVIF inputs, and lets you lower max width whenever a photo is too large for quality adjustment alone.',
    category: 'MultimediaApplication',
    priority: '0.92',
    steps: [
      'Drop any JPG, PNG, WebP, or AVIF photo up to 25 MB into the upload area.',
      'Keep JPG selected with Target Max KB set to 50, or switch to WebP for even smaller files.',
      'If an Above target KB warning appears, reduce Max width in Advanced settings, then click Download JPG.',
    ],
    faqs: [
      {
        q: 'How is this JPG compressor to 50KB different from Photo Resizer?',
        a: 'This tool keeps your original aspect ratio without forcing a crop frame and accepts WebP and AVIF inputs too. Use Photo Resizer instead when you need exact custom width and height.',
      },
      {
        q: 'Should I choose JPG or WebP to hit 50 KB?',
        a: 'Choose JPG if a portal or app specifically asks for JPG files. Choose WebP for websites and blogs because WebP usually delivers sharper results inside 50 KB.',
      },
      {
        q: 'Why does a 4000-pixel photo sometimes stay over 50 KB?',
        a: 'High-megapixel images contain too much pixel data to fit in 50 KB via compression alone. Lowering Max width to 800 or 600 px inside Advanced settings brings the file under 50 KB cleanly.',
      },
      {
        q: 'Does Raybeans add watermarks to compressed images?',
        a: 'Never. Your downloaded file is clean, watermark-free, and processed entirely on your own device.',
      },
    ],
    toolType: 'image-compressor',
    preset: { defaultFormat: 'jpeg', defaultTargetKb: '50' },
    relatedSlugs: [
      '/tools/image-compressor',
      '/tools/resize-image-to-20kb',
      '/tools/resize-image-to-100kb',
      '/tools/photo-resizer',
    ],
  },
  {
    slug: '/tools/signature-resize',
    keyword: 'signature resize 20kb',
    seoTitle: 'Signature Resize 20KB — Exact px & JPG | Raybeans',
    h1: 'Signature Resize to 20KB',
    breadcrumbLabel: 'Signature Resize',
    metaDescription:
      'Resize your signature scan to 300x100 px and under 20KB as a verified JPG in your browser. Drag to center, adjust dimensions, zero uploads.',
    shortAnswer:
      'Resize an existing signature image to clean landscape proportions (300×100 px by default) and fit it under 20 KB as a verified JPG. Drag inside the preview to center your signature, edit pixel dimensions for your portal, and use Signature Cleaner if you also need to remove dark paper shadows.',
    category: 'MultimediaApplication',
    priority: '0.92',
    steps: [
      'Upload a clear JPG or PNG photo of your signature on white paper.',
      'Adjust width and height if needed (starts at 300×100 px with Max KB set to 20) and drag the preview to center your ink.',
      'Confirm the verified output is at or under 20 KB, then click Download JPG.',
    ],
    faqs: [
      {
        q: 'When should I use Signature Cleaner instead of Signature Resize?',
        a: 'Use Signature Resize when your signature background is already white and you just need exact pixel dimensions and a 20 KB cap. Use Signature Cleaner if your photo has gray paper shadows, dim lighting, or faint ink that needs threshold cleanup.',
      },
      {
        q: 'Can I change 300×100 px to another signature size like 140×60 px?',
        a: 'Yes. Type any width and height in pixels or centimeters inside Size Settings, and the 20 KB target adjusts automatically.',
      },
      {
        q: 'Why does my signature end up well below 20 KB (like 5 KB or 8 KB)?',
        a: 'Simple ink strokes on a plain white background compress very efficiently in JPG format. As long as your portal has no minimum KB rule, a smaller clean file is normal and crisp.',
      },
      {
        q: 'Is it safe to resize my personal signature in this browser tool?',
        a: 'Yes. Your signature never leaves your device because cropping and JPG compression happen completely locally.',
      },
    ],
    toolType: 'photo-resizer',
    preset: { defaultWidth: 300, defaultHeight: 100, defaultMaxKb: '20' },
    relatedSlugs: [
      '/tools/signature-cleaner',
      '/tools/resize-image-to-20kb',
      '/tools/passport-size-photo',
      '/tools/name-date-photo',
    ],
  },
  {
    slug: '/tools/passport-size-photo',
    keyword: 'passport photo size maker',
    seoTitle: 'Passport Photo Size Maker — 3.5x4.5 cm | Raybeans',
    h1: 'Passport Photo Size Maker',
    breadcrumbLabel: 'Passport Photo Size',
    metaDescription:
      'Create a 3.5x4.5 cm (413x531 px at 300 DPI) passport photo size online for free. Crop, center, rotate, and export a JPG under your KB cap.',
    shortAnswer:
      'Start immediately with the standard 3.5 × 4.5 cm passport portrait frame (413 × 531 px at 300 DPI) and a 50 KB default JPG limit. Drag to align your face, zoom or straighten tilted shots inside Advanced settings, and switch between cm and px anytime to match custom upload rules.',
    category: 'MultimediaApplication',
    priority: '0.94',
    steps: [
      'Upload a front-facing JPG or PNG headshot taken against a plain, evenly lit background.',
      'Drag the 413×531 px (3.5×4.5 cm) crop frame to center your face and leave balanced headroom.',
      'Adjust Max KB if needed (starts at 50 KB), verify output dimensions, and click Download JPG.',
    ],
    faqs: [
      {
        q: 'What exact pixel dimensions match a 3.5 × 4.5 cm passport photo?',
        a: 'At 300 DPI, 3.5 × 4.5 cm equals 413 × 531 pixels. This page pre-fills those exact dimensions, and you can switch to cm view to verify or change them.',
      },
      {
        q: 'Can I also make a US 2 × 2 inch square photo here?',
        a: 'Yes. Enter 600 px width and 600 px height (2×2 inches at 300 DPI) inside Size Settings to frame a square passport portrait.',
      },
      {
        q: 'Does this tool change my background color automatically?',
        a: 'No—this page handles framing, cropping, rotation, and KB sizing. If you need a solid white background first, open Background Remover and then return here.',
      },
      {
        q: 'Are these dimensions guaranteed official for every embassy or portal?',
        a: 'No. Always double-check the exact pixel, cm, background, and KB requirements listed by the specific passport authority or form before submitting.',
      },
    ],
    toolType: 'photo-resizer',
    preset: { defaultPresetId: 'passport-portrait', defaultMaxKb: '50' },
    relatedSlugs: [
      '/tools/name-date-photo',
      '/tools/background-remover',
      '/tools/resize-image-to-20kb',
      '/tools/resize-image-to-100kb',
    ],
  },
  {
    slug: '/tools/image-to-pdf',
    keyword: 'image to pdf',
    seoTitle: 'JPG to PDF: Combine Images into One PDF Free | Raybeans',
    h1: 'Image to PDF',
    breadcrumbLabel: 'Image to PDF',
    metaDescription:
      'Turn JPG or PNG photos into one multi-page PDF free in your browser. Reorder pages, choose A4 or Letter size, preview, and keep full quality.',
    shortAnswer:
      'Combine up to 40 JPG or PNG photos into a single, clean PDF document right inside your browser. Choose A4, Letter, or custom page dimensions, reorder pages via drag or mobile arrow buttons, and embed original image bytes losslessly without uploading files anywhere.',
    category: 'BusinessApplication',
    priority: '0.95',
    steps: [
      'Upload one or more JPG or PNG images (up to 40 pages total) from your device.',
      'Choose A4, Letter, or Custom size (40–1000 mm) and reorder pages with drag or arrow buttons.',
      'Tap Create & Download PDF, then preview the finished document inline or save another copy.',
    ],
    faqs: [
      {
        q: 'Can I use this JPG to PDF tool on my phone?',
        a: 'Yes. It runs directly in mobile browsers with no app install. Reorder pages using the up and down arrow buttons, swipe left on a row to remove it (with Undo), preview the PDF, and download straight to your device.',
      },
      {
        q: 'Are my images uploaded to a server?',
        a: 'No. Your images stay on your device—the PDF is built locally in your browser using pdf-lib, and temporary previews are cleared when you remove items or close the page.',
      },
      {
        q: 'Which page sizes and layout options are supported?',
        a: 'Choose A4 (default), Letter, or a custom size from 40 to 1000 mm wide and tall. Under Advanced settings, you can pick Portrait or Landscape orientation, adjust margins (0–35 mm, default 10 mm), and toggle Fit image cleanly to page.',
      },
      {
        q: 'Does converting images to PDF reduce image quality?',
        a: 'No. Original JPG and PNG bytes are embedded directly with no re-encoding or lossy recompression. Larger images are scaled to fit page bounds and margins only when needed.',
      },
    ],
    toolType: 'image-to-pdf',
    preset: {},
    relatedSlugs: [
      '/tools/jpg-to-pdf-100kb',
      '/tools/merge-pdf',
      '/tools/pdf-compressor',
      '/tools/split-pdf',
    ],
  },
  {
    slug: '/tools/jpg-to-pdf-100kb',
    keyword: 'jpg to pdf 100 kb',
    seoTitle: 'JPG to PDF 100 KB — Compress PDF Size Free | Raybeans',
    h1: 'JPG to PDF Under 100 KB',
    breadcrumbLabel: 'JPG to PDF 100KB',
    metaDescription:
      'Convert a JPG or PNG image into a single-page PDF under 100 KB right in your browser. Auto-tunes quality and size with honest byte checks.',
    shortAnswer:
      'Turn any single JPG, PNG, WebP, or HEIC image into a compact PDF targeting 100 KB or less directly inside your browser. Raybeans automatically binary-searches JPEG quality and steps down pixel width only when needed, checking the exact serialized PDF file size before presenting your download.',
    category: 'BusinessApplication',
    priority: '0.92',
    steps: [
      'Drop your JPG, PNG, WebP, or HEIC document photo into the smart converter above.',
      'Confirm Target PDF Max KB is set to 100 (you can adjust it anytime if a form wants a different limit).',
      'Review the verified PDF byte size in the result card, then tap Download PDF.',
    ],
    faqs: [
      {
        q: 'How does Raybeans keep the PDF under 100 KB?',
        a: 'It encodes the image as a JPEG inside a pdf-lib document, binary-searching quality from 94% down to 8%. Only if the smallest quality still exceeds 100 KB does it gradually step down resolution until the actual saved PDF fits.',
      },
      {
        q: 'What happens if an image still cannot fit under 100 KB?',
        a: 'Raybeans never fakes success. If the smallest generated PDF is still over 100 KB, the card turns amber, displays the exact byte count, and suggests lowering Max Width or cropping closer.',
      },
      {
        q: 'Can I merge multiple photos into one PDF under 100 KB here?',
        a: 'This page optimizes one image into a single-page PDF. To combine multiple pages into one PDF, use Image to PDF first and then run PDF Compressor.',
      },
      {
        q: 'Is my scanned ID or document uploaded anywhere?',
        a: 'No. Every JPEG encoding pass and PDF build executes locally in your browser without sending your document to external servers.',
      },
    ],
    toolType: 'smart-converter',
    preset: {
      defaultPair: 'image-to-pdf',
      defaultTargetFormat: 'pdf',
      defaultTargetPdfKb: 100,
    },
    relatedSlugs: [
      '/tools/image-to-pdf',
      '/tools/pdf-compressor',
      '/tools/resize-image-to-100kb',
      '/tools/compress-image-to-50kb',
    ],
  },
  {
    slug: '/convert/jpg-to-png',
    keyword: 'jpg to png',
    seoTitle: 'JPG to PNG Converter — Lossless Online Tool | Raybeans',
    h1: 'JPG to PNG Converter',
    breadcrumbLabel: 'JPG to PNG',
    metaDescription:
      'Convert JPG and JPEG photos to lossless PNG files inside your browser. Check dimensions, compare before and after, and download instantly.',
    shortAnswer:
      'Convert any JPG or JPEG photo into a lossless PNG image with exact original dimensions and zero re-compression artifacts. Everything runs locally in your browser with side-by-side comparison and instant format switching to WebP, SVG, or PDF.',
    category: 'MultimediaApplication',
    priority: '0.95',
    steps: [
      'Upload, drop, or paste a JPG/JPEG file into the converter area above.',
      'Verify PNG is selected as the output format and optionally cap Max Width.',
      'Check the output pixel dimensions and file size, then tap Download PNG.',
    ],
    faqs: [
      {
        q: 'Does converting JPG to PNG lose any visual quality?',
        a: 'No. PNG uses lossless compression, so your converted file preserves the exact pixels decoded from the JPG without adding fresh artifacts.',
      },
      {
        q: 'Why is the PNG file larger than the original JPG?',
        a: 'Lossless PNG compression stores far more detail than lossy JPG for complex photographs. Switch to WebP or JPG if smaller file size matters more.',
      },
      {
        q: 'Will converting JPG to PNG make the background transparent?',
        a: 'No. JPG files do not store transparency data, so the PNG keeps the original solid background. Use Background Remover afterward to cut out a backdrop.',
      },
      {
        q: 'Are converted files kept private?',
        a: 'Yes. Conversion happens locally on your device through HTML5 Canvas with no server upload.',
      },
    ],
    toolType: 'smart-converter',
    preset: { defaultPair: 'jpg-to-png', defaultTargetFormat: 'png' },
    relatedSlugs: [
      '/convert/webp-to-jpg',
      '/convert/svg-to-png',
      '/convert/heic-to-jpg',
      '/tools/image-compressor',
    ],
  },
  {
    slug: '/convert/heic-to-jpg',
    keyword: 'heic to jpg',
    seoTitle: 'HEIC to JPG Converter — Free iPhone Photo Tool | Raybeans',
    h1: 'HEIC to JPG Converter',
    breadcrumbLabel: 'HEIC to JPG',
    metaDescription:
      'Convert iPhone HEIC and HEIF photos to standard JPG, PNG, or WebP right in your browser. Private local decoding with no server uploads.',
    shortAnswer:
      'Open iPhone and iPad HEIC/HEIF photos directly in Chrome, Edge, Firefox, or Safari and convert them into universal JPG files. Raybeans loads a local browser decoder only when you drop a HEIC file, keeping every photo private on your device with optional quality and max-width controls.',
    category: 'MultimediaApplication',
    priority: '0.94',
    steps: [
      'Drop or pick your .heic or .heif photo (up to 25 MB) using the uploader above.',
      'Wait briefly while the browser decodes the HEIC image locally, then keep JPG selected (or pick PNG/WebP/PDF).',
      'Tune quality or background fill if desired, preview the result, and tap Download JPG.',
    ],
    faqs: [
      {
        q: 'Do I need to install an app to convert iPhone HEIC photos?',
        a: 'No. Raybeans decodes HEIC and HEIF files locally inside your browser using WebAssembly—no desktop software, accounts, or server uploads needed.',
      },
      {
        q: 'Why does the first HEIC photo take a moment to decode?',
        a: 'To keep regular pages fast, Raybeans downloads the HEIC decoder library only the first time you pick a HEIC file. Decoding runs locally right after.',
      },
      {
        q: 'Can I convert HEIC to PNG or WebP instead of JPG?',
        a: 'Yes. Once your HEIC file is decoded, switch the Output Format dropdown to PNG, WebP, SVG, or PDF anytime before downloading.',
      },
      {
        q: 'Does converting HEIC to JPG stay private?',
        a: 'Yes. Both the HEIC decoding step and JPG export run on your own device without sending photos to any external server.',
      },
    ],
    toolType: 'smart-converter',
    preset: {
      defaultPair: 'heic-to-jpg',
      defaultTargetFormat: 'jpeg',
      heicOnlyHint: true,
    },
    relatedSlugs: [
      '/convert/jpg-to-png',
      '/convert/webp-to-jpg',
      '/tools/image-compressor',
      '/tools/photo-resizer',
    ],
  },
  {
    slug: '/convert/webp-to-jpg',
    keyword: 'webp to jpg',
    seoTitle: 'WebP to JPG Converter — Free Online Tool | Raybeans',
    h1: 'WebP to JPG Converter',
    breadcrumbLabel: 'WebP to JPG',
    metaDescription:
      'Turn WebP images into widely accepted JPG files with custom quality and background fill directly in your browser. Fast, private, free.',
    shortAnswer:
      'Convert web-saved WebP downloads into standard JPG files that open smoothly in older editors, print tools, and upload portals. Pick a background fill color for transparent WebP graphics, adjust JPG quality, and compare sharpness side by side before saving.',
    category: 'MultimediaApplication',
    priority: '0.92',
    steps: [
      'Select or drop a WebP image saved from a website or messaging app.',
      'Keep JPG selected, choose a background fill color for any transparent pixels, and tune quality.',
      'Inspect the converted preview and file size, then tap Download JPG.',
    ],
    faqs: [
      {
        q: 'What happens if my WebP image has a transparent background?',
        a: 'Because JPG does not support transparency, Raybeans fills transparent pixels cleanly with your chosen fill color (white by default). Switch output to PNG if you need transparency kept.',
      },
      {
        q: 'Does WebP to JPG preserve original pixel width and height?',
        a: 'Yes. Output dimensions match the original WebP file unless you enter a positive value in Max Width.',
      },
      {
        q: 'Can I convert several WebP files at once?',
        a: 'For batches of up to 10 WebP images, open Batch Processor to convert and download them all inside one ZIP file.',
      },
      {
        q: 'Why do some portals reject WebP uploads?',
        a: 'Older form systems and desktop programs only accept JPG or PNG, making JPG the safest universal format.',
      },
    ],
    toolType: 'smart-converter',
    preset: { defaultPair: 'webp-to-jpg', defaultTargetFormat: 'jpeg' },
    relatedSlugs: [
      '/convert/jpg-to-png',
      '/convert/heic-to-jpg',
      '/tools/batch-processor',
      '/tools/image-compressor',
    ],
  },
  {
    slug: '/convert/svg-to-png',
    keyword: 'svg to png',
    seoTitle: 'SVG to PNG Converter — Transparent Export | Raybeans',
    h1: 'SVG to PNG Converter',
    breadcrumbLabel: 'SVG to PNG',
    metaDescription:
      'Export SVG vector graphics and icons as sharp transparent PNG files in your browser. Optional max-width control and instant local download.',
    shortAnswer:
      'Rasterize SVG logos, icons, and vector illustrations into clean PNG images while preserving transparent backgrounds and sharp edges. Everything converts locally in your browser so brand assets never leave your computer, with quick switching to JPG, WebP, or PDF.',
    category: 'MultimediaApplication',
    priority: '0.92',
    steps: [
      'Upload your .svg vector file (up to 25 MB) into the converter above.',
      'Keep PNG selected to preserve transparency and crisp edges, and adjust Max Width if needed.',
      'Preview the rasterized graphic over the transparency checkerboard and click Download PNG.',
    ],
    faqs: [
      {
        q: 'Does SVG to PNG preserve transparent backgrounds?',
        a: 'Yes. Exporting to PNG keeps transparent pixels around logos and UI icons intact, visible immediately on the checkerboard preview.',
      },
      {
        q: 'Can I export an SVG logo directly as JPG with a white backdrop?',
        a: 'Yes. Switch Output Format to JPG and pick white (or any custom hex color) in Background Fill before downloading.',
      },
      {
        q: 'Where can I customize SVG icons before exporting PNG?',
        a: 'Open Logo & Icon Finder to search built-in brand marks and icons, recolor them live, and export at exact pixel sizes like 512×512 px.',
      },
      {
        q: 'Do my SVG brand files get uploaded anywhere?',
        a: 'No. SVG rendering and PNG encoding run locally inside your browser using HTML5 Canvas.',
      },
    ],
    toolType: 'smart-converter',
    preset: { defaultPair: 'svg-to-png', defaultTargetFormat: 'png' },
    relatedSlugs: [
      '/tools/logo-finder',
      '/convert/jpg-to-png',
      '/tools/watermark',
      '/convert/webp-to-jpg',
    ],
  },
];

export const SEO_TOOLS_BY_SLUG: Record<string, SeoToolEntry> = Object.fromEntries(
  SEO_TOOLS.map((entry) => [entry.slug, entry])
);

export function getSeoToolBySlug(slug: string): SeoToolEntry | undefined {
  const clean = slug === '/' ? '/' : slug.replace(/\/+$/, '');
  return SEO_TOOLS_BY_SLUG[clean];
}
