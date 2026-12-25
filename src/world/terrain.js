import * as THREE from 'three';
import { loadBin } from '../core/files.js';
import { climate } from '../core/climate.js';
import { parseTerrain } from './terrain-data.js';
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
  const px = g.getImageData(0, 0, cv.width, cv.height), cover = new Uint8Array(cv.width * cv.height);
  const tint = new Uint8Array(cover.length * 4), classes = climate.snow ? COVER : BARE[climate.season];
  for (let i = 0; i < cover.length; i++) { const c = cover[i] = px.data[i * 4]; tint.set(classes[c] ?? classes[0], i * 4); }
  for (let j = 0, i = 0; j < cv.height; j++) for (let k = 0; k < cv.width; k++, i++) { // squares and courts of the old town are paved, not grown over
    if ((cover[i] < 2 || Math.hypot(x0 + (k + .5) * (t.bounds.maxX - x0) / cv.width, z0 + (j + .5) * (t.bounds.maxX - x0) / cv.width) < 30) && (x0 + (k + .5) * (t.bounds.maxX - x0) / cv.width) ** 2 + (z0 + (j + .5) * (t.bounds.maxX - x0) / cv.width) ** 2 < 400 ** 2) { cover[i] = 5; tint.set(classes[5], i * 4); } }
  const map = new THREE.DataTexture(tint, cv.width, cv.height); map.colorSpace = THREE.SRGBColorSpace; map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const lcSize = (t.bounds.maxX - x0) / cv.width;
  const coverAt = (x, z) => cover[Math.min(cv.width - 1, Math.max(0, ((x - x0) / lcSize) | 0)) + cv.width * Math.min(cv.height - 1, Math.max(0, ((z - z0) / lcSize) | 0))];

  setLand(cover, cv.width, cv.height, x0, z0, lcSize);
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
  const grad = (i, j) => { // smooth normals across tiles
    const a = h[Math.max(i - 1, 0) + j * nx], b = h[Math.min(i + 1, nx - 1) + j * nx], c = h[i + Math.max(j - 1, 0) * nx], d = h[i + Math.min(j + 1, nz - 1) * nx];
    const n = [(a - b) / (2 * cell), 1, (c - d) / (2 * cell)], l = Math.hypot(...n); return n.map((v) => v / l);
  };
  for (let tj = 0; tj < nz - 1; tj += TILE) for (let ti = 0; ti < nx - 1; ti += TILE) {
    const w = Math.min(TILE, nx - 1 - ti), d = Math.min(TILE, nz - 1 - tj), pos = [], nor = [], uv = [], idx = [];
    for (let j = 0; j <= d; j++) for (let i = 0; i <= w; i++) {
      const gi = ti + i, gj = tj + j, x = x0 + gi * cell, z = z0 + gj * cell;
      pos.push(x, h[gi + gj * nx], z); nor.push(...grad(gi, gj)); uv.push(gi / (nx - 1), gj / (nz - 1));
      if (i < w && j < d) { const k = i + j * (w + 1), n = k + w + 1; idx.push(k, n, k + 1, k + 1, n, n + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; group.add(m);
  }
  ctx.scene.add(group); await look; // the pictures may still be on their way while the ground is built
  return { ...t, group, coverAt };
}
