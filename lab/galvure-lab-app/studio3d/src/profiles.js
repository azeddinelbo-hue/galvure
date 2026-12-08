/* Rendering profiles. Economy is the default so older hardware stays responsive. Final exports never use these limits. */
export const PROFILES = {
  economy: {
    label: 'Economy', hint: 'Lowest cost. Reduced preview resolution, ~15 FPS playback, no shadows, limited effects.',
    scale: 0.75, dpr: 1, fps: 15, shadows: false, shadowRes: 512, tex: 512, detail: 0.5, samples: 0,
  },
  balanced: {
    label: 'Balanced', hint: 'About 30 FPS playback, selective shadows, moderate textures and geometry.',
    scale: 1, dpr: 1.5, fps: 30, shadows: true, shadowRes: 1024, maxShadowLights: 2, tex: 1024, detail: 0.75, samples: 2,
  },
  high: {
    label: 'High quality', hint: 'Full compatible materials, detailed shadows and all effects. Use on capable hardware.',
    scale: 1, dpr: 2, fps: 60, shadows: true, shadowRes: 2048, maxShadowLights: 4, tex: 2048, detail: 1, samples: 4,
  },
};
export const PROFILE_ORDER = ['economy', 'balanced', 'high'];
/* What an export uses regardless of the preview profile. */
export const EXPORT_QUALITY = { detail: 1, tex: 2048, shadowRes: 2048, maxShadowLights: 8, shadows: true };
export const MAX_EXPORT_EDGE = 8192;
