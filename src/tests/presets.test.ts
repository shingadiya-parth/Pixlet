import { describe, expect, it } from 'vitest';
import { DIMENSION_PRESETS, PHOTO_PRESETS, SIGNATURE_PRESETS, getPresetById } from '../data/presets';
import { ADS_ENABLED } from '../config/site';

describe('presets and config', () => {
  it('defines six presets including social media and passport dimensions', () => {
    expect(DIMENSION_PRESETS).toHaveLength(6);
    expect(PHOTO_PRESETS).toHaveLength(5);
    expect(SIGNATURE_PRESETS).toHaveLength(1);
  });

  it('retrieves known presets by id', () => {
    expect(getPresetById('passport-portrait')?.width).toBe(413);
    expect(getPresetById('instagram-post')?.width).toBe(1080);
    expect(getPresetById('standard-signature')?.height).toBe(100);
    expect(getPresetById('unknown-id')).toBeUndefined();
  });

  it('enables labeled ad-ready placeholder slots', () => {
    expect(ADS_ENABLED).toBe(true);
  });
});
