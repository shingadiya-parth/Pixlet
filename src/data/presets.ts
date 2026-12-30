import type { DimensionPreset } from '../types';

/**
 * High-value presets for social media, print, and form uploads.
 * Sample starting sizes — users can edit any pixel or cm value anytime.
 */
export const DIMENSION_PRESETS: DimensionPreset[] = [
  {
    id: 'instagram-post',
    name: 'Instagram Post',
    category: 'photo',
    width: 1080,
    height: 1080,
    unit: 'px',
    description: 'Square 1:1 feed post frame.',
    type: 'square',
  },
  {
    id: 'instagram-story',
    name: 'Instagram Story',
    category: 'photo',
    width: 1080,
    height: 1920,
    unit: 'px',
    description: 'Vertical 9:16 story & reel cover.',
    type: 'portrait',
  },
  {
    id: 'youtube-thumbnail',
    name: 'YouTube Thumbnail',
    category: 'photo',
    width: 1280,
    height: 720,
    unit: 'px',
    description: 'Crisp 16:9 video thumbnail.',
    type: 'landscape',
  },
  {
    id: 'passport-portrait',
    name: 'Passport Photo',
    category: 'photo',
    width: 413,
    height: 531,
    unit: 'px',
    description: 'Standard 3.5 × 4.5 cm portrait at 300 DPI.',
    type: 'portrait',
  },
  {
    id: 'application-portrait',
    name: 'Profile Portrait',
    category: 'photo',
    width: 300,
    height: 400,
    unit: 'px',
    description: 'Balanced 3:4 portrait frame for general uploads.',
    type: 'portrait',
  },
  {
    id: 'standard-signature',
    name: 'Standard Signature',
    category: 'signature',
    width: 300,
    height: 100,
    unit: 'px',
    description: 'Clear 3:1 canvas preserving natural pen loops.',
    type: 'landscape',
  },
];

export const PHOTO_PRESETS = DIMENSION_PRESETS.filter((p) => p.category === 'photo');
export const SIGNATURE_PRESETS = DIMENSION_PRESETS.filter((p) => p.category === 'signature');

export function getPresetById(id: string | null): DimensionPreset | undefined {
  if (!id) return undefined;
  return DIMENSION_PRESETS.find((preset) => preset.id === id);
}
