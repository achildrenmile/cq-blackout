import * as THREE from 'three';
import { parseTerrain } from './terrain-data.js';
import { NOISE_GLSL } from './glsl.js';

const BASE = import.meta.env.BASE_URL;
const TILE = 20; // grid cells per tile
// Land cover class -> snow-covered albedo (sRGB): open, garden, field, forest floor, ice, paved, park
const COVER = [[200, 204, 211], [210, 214, 221], [226, 230, 236], [104, 102, 98], [74, 84, 96], [150, 153, 158], [212, 217, 224]];

export async function loadTerrain(ctx) {
  const [buf, img] = await Promise.all([
    fetch(BASE + 'data/terrain.bin').then((r) => { if (!r.ok) throw new Error('terrain ' + r.status); return r.arrayBuffer(); }),
    new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('landcover')); i.src = BASE + 'data/landcover.png'; }),
  ]);
  const t = parseTerrain(buf), { nx, nz, x0, z0, cell, h } = t;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const px = g.getImageData(0, 0, cv.width, cv.height), cover = new Uint8Array(cv.width * cv.height);
  for (let i = 0; i < cover.length; i++) {
    const c = cover[i] = px.data[i * 4], col = COVER[c] ?? COVER[0];
    px.data[i * 4] = col[0]; px.data[i * 4 + 1] = col[1]; px.data[i * 4 + 2] = col[2];
  }
  g.putImageData(px, 0, 0);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
  const lcSize = (t.bounds.maxX - x0) / cv.width;
  const coverAt = (x, z) => cover[Math.min(cv.width - 1, Math.max(0, ((x - x0) / lcSize) | 0)) + cv.width * Math.min(cv.height - 1, Math.max(0, ((z - z0) / lcSize) | 0))];

  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;\n' + NOISE_GLSL)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float dist = length(vViewPosition);
        float drift = fbm(vW.xz * 0.06), grain = vnoise(vW.xz * 5.0);
        diffuseColor.rgb *= 0.80 + 0.32 * drift + 0.10 * (grain - 0.5) * (1.0 - smoothstep(20.0, 90.0, dist));
        float bare = smoothstep(0.62, 0.80, fbm(vW.xz * 0.37 + 7.0)) * smoothstep(0.35, 0.7, vnoise(vW.xz * 3.1));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.10, 0.095, 0.08), bare * 0.30 * smoothstep(0.62, 0.72, max(diffuseColor.r, 0.62)));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float k = 1.0 - smoothstep(8.0, 70.0, length(vViewPosition)); vec2 q = vW.xz * 2.2; float e = 0.12;
          float n0 = fbm(q), nx = fbm(q + vec2(e, 0.0)), nz = fbm(q + vec2(0.0, e));
          vec3 bump = vec3(n0 - nx, 0.0, n0 - nz) * 2.4 * k; normal = normalize(normal + (viewMatrix * vec4(bump, 0.0)).xyz); }`);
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
  ctx.scene.add(group);
  return { ...t, group, coverAt };
}
