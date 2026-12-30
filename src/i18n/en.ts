export const en = {
  nav: {
    home: 'Home',
    allTools: 'Tools',
    about: 'About',
    contact: 'Contact',
  },
  hero: {
    title: 'Quick photo, signature, and PDF tools',
    description: 'Simple tools that run right in your browser.',
  },
  sections: {
    toolsTitle: 'Tools',
    presetsTitle: 'Common sizes',
    presetsDisclaimer: 'Sample sizes, not official.',
    faqTitle: 'FAQ',
  },
  upload: {
    privacyNotice: 'Files stay on your device.',
  },
} as const;

export type TranslationDictionary = typeof en;
