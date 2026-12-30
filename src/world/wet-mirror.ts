import { climate } from '../core/climate.ts';
/** What wet ground mirrors. three.js gives a smooth surface the light of the HemisphereLight as if it were a sky: at night that is ten times as bright as the sky that is drawn, and every puddle looked like a patch of snow. So wet ground mirrors the sky that is drawn just above the horizon, twice as bright, so that a road does not sink into black. All of it, not the puddles alone: beside dark puddles the asphalt between them would look like thawing snow. On high the picture of the sky is added to it, so once is enough. Lamps, moon and torch are lights of their own and glint as before. Ground with snow and dry ground: nothing changes. */
export const MIRROR = `#include <lights_fragment_begin>
  { float smoothWet = gWet * (1.0 - smoothstep(0.45, 0.80, material.roughness));
  #ifdef USE_ENVMAP
    radiance = mix(radiance, gSky, smoothWet);
  #else
    radiance = mix(radiance, gSky * 2.0, smoothWet);
  #endif
  }`;
export const mirrorSky = (code: string, snow = climate.snow) => (snow ? code : code.replace('#include <lights_fragment_begin>', MIRROR));
