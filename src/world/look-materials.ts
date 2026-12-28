import { climate } from '../core/climate.ts';
import type { Quality } from '../core/quality.ts';
import * as THREE from 'three';
import { loadPicture } from '../core/files.ts';
import { NOISE_GLSL } from './glsl.ts';
// Shared surfaces. Every texture holds the slope of the normal in red and green and height or brightness (mean 0.5) in blue,
// so one small file gives relief and variation; the colour comes from the material or the vertices.
const BASE = import.meta.env.BASE_URL;
const FILES: Record<string, string[]> = { // full literals: tools/build-site.sh rewrites these paths by text. [medium and high, low]
  trod: ['data/tx_trod.avif', 'data/tx_trod_s.avif'], tracks: ['data/tx_tracks.avif', 'data/tx_tracks_s.avif'], snow: ['data/tx_snow.avif', 'data/tx_snow_s.avif'],
  asphalt: ['data/tx_asphalt.avif', 'data/tx_asphalt_s.avif'], plaster: ['data/tx_plaster.avif', 'data/tx_plaster_s.avif'], roof: ['data/tx_roof.avif', 'data/tx_roof_s.avif'], planks: ['data/tx_planks.avif', 'data/tx_planks_s.avif'],
  paint: ['data/tx_paint.avif'], cloth: ['data/tx_cloth.avif'], parquet: ['data/tx_parquet.avif'], terrazzo: ['data/tx_terrazzo.avif'], twigs: ['data/tx_twigs.webp'],
};
const cache = new Map<string, { tex: THREE.Texture; ready: Promise<THREE.Texture> }>(); let small = false, fine = 4;
/** Loads one shared texture; asking again returns the same one. It is flat grey until the picture is there. */
export function lookTexture(name: string) {
  if (cache.has(name)) return cache.get(name)!.tex;
  const f = FILES[name], tex = new THREE.Texture(); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = fine;
  if (name === 'twigs') tex.colorSpace = THREE.SRGBColorSpace;
  const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('2d')!; g.fillStyle = '#808080'; g.fillRect(0, 0, 2, 2); tex.image = c; tex.needsUpdate = true;
  const old = BASE + (f[1] ?? f[0]), url = small ? old : BASE + f[0], show = () => { tex.dispose(); tex.needsUpdate = true; return tex; };
  const draws = name === 'twigs', get = (u: string) => (draws ? new Promise<void>((ok, no) => { const i = new Image(); i.onload = () => { tex.image = i; ok(); }; i.onerror = no; i.src = u; }) : loadPicture(tex, u)); // the twigs are also drawn on canvases, so they stay a plain picture
  const ready = get(url).catch(() => get(old)).then(show, () => { console.warn('texture missing', name); return tex; }); // no large one: take the small one
  cache.set(name, { tex, ready }); return tex;
}
/** Call once before the world is built. Resolves when the outdoor textures are ready. */
export function loadLook(quality: Pick<Quality, 'name'>) {
  small = quality.name === 'low'; fine = { low: 2, medium: 4, high: 8 }[quality.name]; const names = ['trod', 'tracks', 'snow', 'asphalt', 'plaster', 'roof', 'planks', 'paint', 'twigs'];
  return Promise.all(names.map((n) => (lookTexture(n), cache.get(n)!.ready)));
}
/** Resolves when this one is there. Only after loadLook(). */
export const lookReady = (name: string) => (lookTexture(name), cache.get(name)!.ready);
const KIND: Record<string, [string, number, number, number, number]> = { // texture, metres per tile, relief, brightness variation, roughness
  plaster: ['plaster', 2.2, .7, .35, .92], concrete: ['asphalt', 1.6, .5, .4, .9], asphalt: ['asphalt', 1.8, 1, .7, .9], planks: ['planks', 1.7, 1, .8, .75], wood: ['planks', 2.6, .35, .7, .6],
  parquet: ['parquet', 1.6, .3, .45, .45], terrazzo: ['terrazzo', .9, .2, .4, .35], paint: ['paint', 1.1, .35, .28, .55], cloth: ['cloth', .35, .8, .3, .95], snow: ['snow', 1.3, 1, .2, .95],
};
/** What surface() takes besides everything a MeshStandardMaterial takes. */
type Skin = THREE.MeshStandardMaterialParameters & { snow?: number; grime?: number; tile?: number };
/**
 * MeshStandardMaterial with real surface detail, projected along the main axis in object space, so boxes need no uv.
 * surface('paint' | 'plaster' | 'concrete' | 'asphalt' | 'planks' | 'wood' | 'parquet' | 'terrazzo' | 'cloth' | 'snow', options)
 * options: every MeshStandardMaterial parameter, plus snow 0..1 (lies on upward faces, outdoors only), grime 0..1 (dirt from the
 * floor up, y = 0 is the floor), tile (metres per repeat).
 */
export function surface(kind = 'paint', { snow = 0, grime = 0, tile, ...params }: Skin = {}) {
  if (!climate.snow) { snow = 0; if (kind === 'snow') kind = 'paint'; }
  const [tex, size, relief, vary, rough] = KIND[kind] ?? KIND.paint, m = new THREE.MeshStandardMaterial({ roughness: rough, ...params });
  m.onBeforeCompile = (s) => {
    s.uniforms.lookMap = { value: lookTexture(tex) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lkP, lkN, lkW;').replace('#include <begin_vertex>', `#include <begin_vertex>
      lkP = position; lkN = normal; 
#ifdef USE_INSTANCING
      lkW = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
#else
      lkW = normalize(mat3(modelMatrix) * normal);
#endif
`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 lkP, lkN, lkW; uniform sampler2D lookMap; vec3 lkBump = vec3(0.0); float lkSnow = 0.0;
      ${NOISE_GLSL}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { vec3 an = abs(lkN); vec2 uv = an.y > max(an.x, an.z) ? lkP.xz : an.x > an.z ? lkP.zy : lkP.xy;
          vec3 t = texture2D(lookMap, uv / ${(tile ?? size).toFixed(3)}).rgb; vec2 sl = (t.xy * 2.0 - 1.0) * ${relief.toFixed(3)};
          lkBump = an.y > max(an.x, an.z) ? vec3(sl.x, 0.0, sl.y) : an.x > an.z ? vec3(0.0, sl.y, sl.x) : vec3(sl.x, sl.y, 0.0);
          diffuseColor.rgb *= 1.0 + (t.b - 0.5) * 2.0 * ${vary.toFixed(3)};
          ${grime ? `float gr = fbm(uv * 3.1) * ${grime.toFixed(3)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.115, 0.10), clamp(gr * (0.35 + 1.1 * (1.0 - smoothstep(0.0, 0.7, lkP.y))), 0.0, 0.85));` : ''}
          ${snow ? `lkSnow = smoothstep(0.62, 0.86, normalize(lkW).y + (fbm(uv * 2.3) - 0.5) * 0.5) * ${snow.toFixed(3)}; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.78, 0.84) * (0.86 + 0.24 * t.b), lkSnow);` : ''} }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, lkSnow);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + (viewMatrix * vec4(lkBump, 0.0)).xyz * faceDirection);');
  };
  m.customProgramCacheKey = () => `look-${kind}-${snow}-${grime}-${tile ?? size}`;
  return m;
}
