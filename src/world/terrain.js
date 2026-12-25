import * as THREE from 'three';
import { loadBin } from '../core/files.js';
import { climate } from '../core/climate.js';
import { parseTerrain } from './terrain-data.js';
import { around } from './lists.js';
import { NOISE_GLSL } from './glsl.js';
import { loadLook } from './look-materials.js';
import { groundGLSL, groundUniforms, setLand } from './look-ground.js';

const BASE = import.meta.env.BASE_URL;
// Land cover class: open, garden, field, forest floor, ice, paved, park -> tint and how much people walk there (alpha)
const COVER = [[236, 238, 242, 90], [240, 243, 248, 45], [252, 253, 255, 6], [178, 172, 164, 26], [120, 138, 158, 0], [206, 208, 212, 205], [240, 243, 248, 60]];

// The same classes without snow: fields are paler, forest floor is brown, the lake is dark open water.
const BARE = { spring: [[238, 240, 230, 90], [240, 248, 230, 45], [226, 214, 178, 6], [176, 150, 122, 26], [58, 74, 92, 0], [206, 206, 206, 205], [240, 248, 230, 60]], summer: [[238, 236, 220, 90], [240, 246, 226, 45], [255, 232, 160, 6], [168, 146, 120, 26], [58, 74, 92, 0], [206, 206, 206, 205], [240, 246, 226, 60]], autumn: [[238, 232, 216, 90], [240, 236, 220, 45], [206, 178, 142, 6], [214, 162, 112, 26], [58, 74, 92, 0], [206, 206, 206, 205], [240, 236, 220, 60]] };

// Paved ground: clinker and stone slabs in the old town, worn asphalt in yards elsewhere
const PAVE_GLSL = `
void paveAt(vec2 p, float wear, float dist){
  float n = vnoise(p * 0.45), pv = smoothstep(0.62, 0.72, wear + (n - 0.5) * 0.08); if (pv <= 0.0) return; float k = 1.0 - smoothstep(8.0, 32.0, dist), big = vnoise(p * 0.12), old = smoothstep(425.0, 395.0, length(p)); vec3 as = texture2D(gAsphalt, p / 1.8).rgb;
  vec3 c = vec3(0.078, 0.077, 0.077) * (0.45 + 1.1 * as.b) * (0.75 + 0.5 * big) * (0.9 + 0.2 * n);
  vec2 q = p / vec2(0.40, 0.20); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 f = abs(fract(q) - 0.5); float r = hash21(floor(q)), joint = smoothstep(0.44, 0.49, max(f.x + 0.02, f.y - 0.01)); vec2 m = abs(fract(p / 5.0) - 0.5) * 5.0; float strip = step(2.26, max(m.x, m.y));
  vec3 s = mix(mix(vec3(0.165, 0.108, 0.088), vec3(0.150, 0.128, 0.115), mix(0.5, r, k)), vec3(0.185, 0.180, 0.170), strip) * (0.62 + 0.62 * as.b) * mix(1.0, 0.82 + 0.36 * r, k) * (0.8 + 0.4 * big); s *= 1.0 - 0.45 * joint * k;
  gCol = mix(gCol, mix(c, s, old), pv); gSlope = mix(gSlope, slopeOf(as) * 0.6, pv); gRough = mix(gRough, mix(0.86, mix(0.42, 0.10, smoothstep(0.45, 0.65, big * 0.6 + n * 0.4)), gWet), pv);
}`;

export async function loadTerrain(ctx) {
  const low = ctx.quality.name === 'low', TILE = low ? 40 : 20 /* grid cells per tile: larger ones cost triangles, but save draw calls on phones */, look = loadLook(ctx.quality), [buf, img] = await Promise.all([
    loadBin(BASE + 'data/terrain.bin'),
    new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('landcover')); i.src = BASE + 'data/landcover.png'; }),
  ]);
  const t = parseTerrain(buf), { nx, nz, x0, z0, cell, h } = t;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const N = cv.width, M = cv.height, px = new Uint32Array(g.getImageData(0, 0, N, M).data.buffer), cover = new Uint8Array(N * M), lcSize = (t.bounds.maxX - x0) / N;
  const tint = new Uint8Array(N * M * 4), tint32 = new Uint32Array(tint.buffer), classes = climate.snow ? COVER : BARE[climate.season], word = new Uint32Array(new Uint8Array(Array.from({ length: 256 }, (_, c) => classes[c] ?? classes[0]).flat()).buffer); // four bytes at once
  for (let i = 0; i < cover.length; i++) tint32[i] = word[cover[i] = px[i] & 255];
  const from = (v, o) => Math.max(0, Math.floor((v - o) / lcSize - 1)); // squares and courts of the old town are paved, not grown over
  for (let j = from(-400, z0), je = Math.min(M, from(400, z0) + 3); j < je; j++) for (let k = from(-400, x0), ke = Math.min(N, from(400, x0) + 3); k < ke; k++) {
    const i = j * N + k, X = x0 + (k + .5) * lcSize, Z = z0 + (j + .5) * lcSize, d = X * X + Z * Z; if (d < 400 * 400 && (cover[i] < 2 || d < 30 * 30)) { cover[i] = 5; tint32[i] = word[5]; } }
  const map = new THREE.DataTexture(tint, N, M); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const coverAt = (x, z) => cover[Math.min(N - 1, Math.max(0, ((x - x0) / lcSize) | 0)) + N * Math.min(M - 1, Math.max(0, ((z - z0) / lcSize) | 0))];

  setLand(cover, N, M, x0, z0, lcSize);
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
  };
  const group = new THREE.Group(); group.name = 'terrain';
  const grid = (w, d) => { // tiles of one size share their triangles
    const idx = new Uint16Array(w * d * 6); for (let j = 0, q = 0; j < d; j++) for (let i = 0; i < w; i++) { const k = i + j * (w + 1), n = k + w + 1; idx[q++] = k; idx[q++] = n; idx[q++] = k + 1; idx[q++] = k + 1; idx[q++] = n; idx[q++] = n + 1; } return new THREE.BufferAttribute(idx, 1); }, grids = new Map();
  for (let tj = 0; tj < nz - 1; tj += TILE) for (let ti = 0; ti < nx - 1; ti += TILE) {
    const w = Math.min(TILE, nx - 1 - ti), d = Math.min(TILE, nz - 1 - tj), n = (w + 1) * (d + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    for (let j = 0, o = 0; j <= d; j++) for (let i = 0; i <= w; i++, o++) {
      const gi = ti + i, gj = tj + j, k = gi + gj * nx;
      pos[o * 3] = x0 + gi * cell; pos[o * 3 + 1] = h[k]; pos[o * 3 + 2] = z0 + gj * cell; uv[o * 2] = gi / (nx - 1); uv[o * 2 + 1] = gj / (nz - 1);
      const a = (h[gi ? k - 1 : k] - h[gi < nx - 1 ? k + 1 : k]) / (2 * cell), c = (h[gj ? k - nx : k] - h[gj < nz - 1 ? k + nx : k]) / (2 * cell), l = Math.sqrt(a * a + 1 + c * c); // smooth normals across tiles
      nor[o * 3] = a / l; nor[o * 3 + 1] = 1 / l; nor[o * 3 + 2] = c / l;
    }
    const geo = new THREE.BufferGeometry(), key = w * 1000 + d; if (!grids.has(key)) grids.set(key, grid(w, d));
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(grids.get(key)); geo.boundingSphere = around(pos, new THREE.Sphere());
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m);
  }
  ctx.scene.add(group); await look; // the pictures may still be on their way while the ground is built
  return { ...t, group, coverAt };
}
