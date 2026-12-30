export type PresetCategory = 'photo' | 'signature';

export interface DimensionPreset {
  id: string;
  name: string;
  category: PresetCategory;
  width: number;
  height: number;
  unit: 'px';
  description: string;
  type: 'portrait' | 'square' | 'landscape';
}

export interface RouteMeta {
  path: string;
  title: string;
  description: string;
  h1: string;
  breadcrumbLabel: string;
}

export interface VerifiedImageOutput {
  blob: Blob;
  url: string;
  width: number;
  height: number;
  bytes: number;
  kb: number;
  quality: number;
  format: 'image/jpeg';
  filename: string;
  targetMinKb?: number;
  targetMaxKb?: number;
  withinTargetRange: boolean;
  message: string;
}

export interface AgeResult {
  years: number;
  months: number;
  days: number;
  totalDays: number;
  nextBirthdayDays: number;
}
