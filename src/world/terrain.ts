import * as THREE from 'three';
import type { Context } from '../core/context.ts';
import { climate } from '../core/climate.ts';
import { parseTerrain } from './terrain-data.ts';
import { coverOf } from './terrain-mesh.ts';
import { loadGround } from './crew.ts';
import { NOISE_GLSL } from './glsl.ts';
import { loadLook } from './look-materials.ts';
import { groundGLSL, groundUniforms, setLand } from './look-ground.ts';
import { mirrorSky } from './wet-mirror.ts';

// Paved ground: clinker and stone slabs in the old town, worn asphalt in yards elsewhere
const PAVE_GLSL = `
void paveAt(vec2 p, float wear, float dist){
  float n = vnoise(p * 0.45), pv = smoothstep(0.62, 0.72, wear + (n - 0.5) * 0.08); if (pv <= 0.0) return; float k = 1.0 - smoothstep(8.0, 32.0, dist), big = vnoise(p * 0.12), old = smoothstep(425.0, 395.0, length(p)); vec3 as = texture2D(gAsphalt, p / 1.8).rgb;
  vec3 c = vec3(0.078, 0.077, 0.077) * (0.45 + 1.1 * as.b) * (0.75 + 0.5 * big) * (0.9 + 0.2 * n);
  vec2 q = p / vec2(0.40, 0.20); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q) - 0.5); float r = hash21(floor(q)), joint = smoothstep(0.44, 0.49, max(f.x + 0.02, f.y - 0.01)); vec2 m = abs(fract(p / 5.0) - 0.5) * 5.0; float strip = step(2.26, max(m.x, m.y));
  vec3 s = mix(mix(vec3(0.165, 0.108, 0.088), vec3(0.150, 0.128, 0.115), mix(0.5, r, k)), vec3(0.185, 0.180, 0.170), strip) * (0.62 + 0.62 * as.b) * mix(1.0, 0.82 + 0.36 * r, k) * (0.8 + 0.4 * big); s *= 1.0 - 0.45 * joint * k;
  gCol = mix(gCol, mix(c, s, old), pv); gSlope = mix(gSlope, slopeOf(as) * 0.6, pv); gRough = mix(gRough, mix(0.86, mix(0.42, 0.10, smoothstep(0.45, 0.65, big * 0.6 + n * 0.4)), gWet), pv);
}`;

export type Terrain = Awaited<ReturnType<typeof loadTerrain>>;
export async function loadTerrain(ctx: Context) {
  const low = ctx.quality.name === 'low', pictures = loadLook(ctx.quality), land = await loadGround(ctx.quality.name), t = parseTerrain(land.buf), { N, M, x0, z0, size } = land;
  const map = new THREE.DataTexture(land.tint, N, M); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const coverAt = coverOf(land); setLand(land.wood, N, M, x0, z0, size);
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    groundUniforms(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + NOISE_GLSL + groundGLSL(low) + (climate.snow ? '' : PAVE_GLSL))
      .replace('#include <color_fragment>', `
        { float dist = length(vViewPosition), wear = diffuseColor.a; diffuseColor.a = 1.0;
          snowAt(vW.xz, wear, dist);${climate.snow ? '' : ' paveAt(vW.xz, wear, dist);'} yardAt(vW.xz, 0.0); diffuseColor.rgb *= gCol;
          diffuseColor.rgb *= 1.0 + ${climate.snow ? '6.0' : '0.0'} * glitter(vW.xz, normalize(vViewPosition), dist) * step(0.35, gCol.r); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gRough;')
      .replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(gSlope.x, 0.0, gSlope.y, 0.0)).xyz);');
    s.fragmentShader = mirrorSky(s.fragmentShader);
  };
  const group = new THREE.Group(); group.name = 'terrain';
  const grid = (w: number, d: number) => { // tiles of one size share their triangles
    const idx = new Uint16Array(w * d * 6); for (let j = 0, q = 0; j < d; j++) for (let i = 0; i < w; i++) { const k = i + j * (w + 1), n = k + w + 1; idx[q++] = k; idx[q++] = n; idx[q++] = k + 1; idx[q++] = k + 1; idx[q++] = n; idx[q++] = n + 1; } return new THREE.BufferAttribute(idx, 1); }, grids = new Map<number, THREE.BufferAttribute>();
  for (const { w, d, position, normal, uv, ball } of land.tiles) {
    const geo = new THREE.BufferGeometry(), key = w * 1000 + d; if (!grids.has(key)) grids.set(key, grid(w, d));
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(grids.get(key)!); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(ball[0], ball[1], ball[2]), ball[3]);
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m);
  }
  ctx.scene.add(group); return { ...t, group, coverAt, pictures, mat }; // pictures: resolves when the textures are there; nobody has to wait for them before the first picture
}
