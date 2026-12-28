import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { climate } from '../core/climate.ts';
import { NOISE_GLSL } from './glsl.ts';
import { surface } from './look-materials.ts';
import { LEN, hash, layLine, type LaidPlot } from './plot-line.ts';
import { DAY2 } from '../core/flags.ts';
import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { ChunkInfo, CityData } from './city-data.ts';
import type { Streets } from './streets.ts';
import type { Terrain } from './terrain.ts';
// Hedges, picket fences and low walls between the pavement and the gardens. For the eye only, nobody bumps into them, so they stay clear of every way.
const painted = (g: THREE.BoxGeometry, hex: THREE.ColorRepresentation) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => painted(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);

function hedge(low: boolean) {
  let g: THREE.BufferGeometry = new THREE.BoxGeometry(LEN + .16, 1.2, .62, low ? 5 : 9, low ? 3 : 6, low ? 1 : 3); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), end = Math.abs(x) > LEN / 2, a = hash(x * 3.7 + y * 1.3, z * 2.1) - .5, b = hash(y * 5.1 + x, z + 4) - .5, r = y > .5 ? .86 : 1; p.setXYZ(i, x + (end ? 0 : a * .10), y + .6 + (y > .5 ? a * .10 : b * .06), z * r + (Math.abs(z) > .2 ? b * .13 : 0)); }
  g.computeVertexNormals(); return g;
}
function hedgeMaterial(low: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 }), [a, b] = { spring: ['0.050, 0.105, 0.022', '0.115, 0.180, 0.050'], summer: ['0.026, 0.062, 0.018', '0.070, 0.115, 0.034'], autumn: ['0.060, 0.062, 0.018', '0.200, 0.100, 0.032'], winter: ['0.018, 0.036, 0.020', '0.045, 0.062, 0.036'] }[climate.season];
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 hP, hN; varying vec2 hL; varying float hY;').replace('#include <begin_vertex>', '#include <begin_vertex>\nhP = (instanceMatrix * vec4(position, 1.0)).xyz; hN = mat3(instanceMatrix) * normal; hY = position.y; hL = vec2(dot(hP.xz, normalize(instanceMatrix[0].xz)), dot(hP.xz, normalize(instanceMatrix[2].xz)));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 hP, hN; varying vec2 hL; varying float hY;\n' + NOISE_GLSL).replace('#include <color_fragment>', `#include <color_fragment>
      vec3 hn = normalize(hN), an = abs(hn); vec2 uv = an.y > 0.75 ? hL : vec2(hL.x + hL.y * 0.8, hP.y * 1.05); float d = length(vViewPosition), k = 1.0 - smoothstep(6.0, 40.0, d);
      float leaf = 0.5; if (k > 0.0) { float lit = 0.12; for (float i = 0.0; i < ${low ? '1.0' : '3.0'}; i++) { vec2 q = mat2(0.88, 0.47, -0.47, 0.88) * uv * (17.0 + 4.0 * i) + i * 7.7; q += 0.55 * vec2(vnoise(q * 0.45), vnoise(q * 0.45 + 40.0)); vec2 c = floor(q), f = fract(q) - 0.5; float r = hash21(c + i * 31.0), t = r * 6.3; f = mat2(cos(t), sin(t), -sin(t), cos(t)) * f; lit = mix(lit, (0.30 + 0.62 * hash21(c + 8.0)) * (0.78 + 0.5 * f.y) * (0.65 + 0.17 * i), smoothstep(0.52, 0.42, length(f * vec2(1.0, 1.55))) * step(0.15, r)); } leaf = mix(0.5, lit, k); }
      float clump = vnoise(uv * 4.3) * 0.6 + vnoise(uv * 1.1) * 0.4; float rim = 1.0 - abs(dot(hn, normalize(cameraPosition - hP)));
      if (k > 0.0 && leaf < smoothstep(0.62, 1.0, rim) * 0.62 * k) discard; // loose leaves along the outline
      diffuseColor.rgb = mix(vec3(${a}), vec3(${b}), clamp(clump * 1.5 - 0.35 + (leaf - 0.5) * 0.6, 0.0, 1.0)) * (0.35 + 1.3 * leaf) * mix(0.45, 1.15, smoothstep(0.0, 1.1, hY));
      ${climate.snow ? 'float sn = smoothstep(0.45, 0.62, hn.y + (clump - 0.5) * 0.6 + (leaf - 0.5) * 0.35); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.66, 0.70, 0.76) * (0.75 + 0.4 * clump), sn);' : ''}
      vec3 hb = vec3(leaf - 0.5, clump - 0.5, 0.5 - leaf) * 1.1 * k;`).replace('#include <normal_fragment_maps>', 'normal = normalize(normal + (viewMatrix * vec4(hb, 0.0)).xyz);');
  };
  return m;
}
function picket() {
  const l = [box(LEN, .07, .03, 0, .28, -.03, '#8a8074'), box(LEN, .07, .03, 0, .78, -.03, '#8a8074'), ...[-1, 1].map((s) => box(.09, 1.08, .09, s * LEN / 2, 0, -.05, '#6f665b'))], n = 13; for (let i = 0; i < n; i++) { const c = ['#9c9184', '#93887b', '#a59a8c'][i % 3]; l.push(box(.095, .92 + .02 * (i % 3), .022, -LEN / 2 + (i + .5) * LEN / n, .08, 0, c)); }
  return mergeGeometries(l);
}
function lowWall() {
  const l = [box(LEN + .01, .55, .2, 0, -.1, 0, '#8f8b82'), box(LEN + .01, .05, .28, 0, .45, 0, '#a5a198'), box(LEN, .03, .035, 0, 1.12, 0, '#2c3032'), box(LEN, .03, .035, 0, .62, 0, '#2c3032'), ...[-1, 1].flatMap((s) => [box(.28, 1.3, .28, s * LEN / 2, -.1, 0, '#99958b'), box(.36, .06, .36, s * LEN / 2, 1.2, 0, '#aaa69c')])], n = 15; for (let i = 1; i < n; i++) l.push(box(.018, .68, .018, -LEN / 2 + i * LEN / n, .5, 0, '#2c3032'));
  return mergeGeometries(l);
}
/** A chunk near the player. line: null until it is laid out. */
type Laid = { ox: number; oz: number; c: ChunkInfo; line: LaidPlot[] | null };
export function createPlots(ctx: Context, terrain: Pick<Terrain, 'coverAt' | 'heightAt'>, data: CityData, streets: Streets) {
  const q = ctx.quality.name, low = q === 'low', R = { low: 70, medium: 150, high: 240 }[q], CAP = { low: 220, medium: 700, high: 1500 }[q], chunks = new Map<number, Laid>(), M = new THREE.Matrix4(), col = new THREE.Color();
  const meshes = ([[hedge(low), hedgeMaterial(low)], [picket(), surface('planks', { vertexColors: true, roughness: .85, snow: .8 })], [lowWall(), surface('concrete', { vertexColors: true, snow: .9 })]] as [THREE.BufferGeometry, THREE.Material][]).map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, CAP); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; ctx.scene.add(o); return o; });
  const TONES = [['#ffffff', '#e2f0d2', '#f3e6cf'], ['#ffffff', '#8a6a50', '#c8d0d2', '#6f7f70'], ['#ffffff', '#efe4cf', '#d9dadc']]; let lx = 1e9, lz = 1e9, dirty = false;
  function lineOf(c: Laid) { streets.around(c.c); return layLine(data, data.read(c.c), streets, terrain); }
  function flush(p: Point) {
    lx = p.x; lz = p.z; dirty = false; const n = [0, 0, 0];
    for (const c of chunks.values()) if (Math.hypot(Math.max(0, c.ox - p.x, p.x - c.ox - data.size), Math.max(0, c.oz - p.z, p.z - c.oz - data.size)) < R + 30) for (const o of (c.line ??= lineOf(c))) { // laid out when the player comes near: farther away nobody sees them
      const i = n[o.kind]; if (i >= CAP || (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > R * R || (DAY2 && ctx.bare?.(o.x, o.z))) continue; n[o.kind]++; const m = meshes[o.kind], t = o.kind ? 1 : 1 + (o.seed - .5) * .5; // hedges grow to different heights
      M.set(o.ux, 0, -o.uz, o.x, o.tilt, t, 0, o.y, o.uz, 0, o.ux, o.z, 0, 0, 0, 1); m.setMatrixAt(i, M); const c = TONES[o.kind]; m.setColorAt(i, col.set(c[(o.seed * 255 | 0) % c.length]));
    }
    meshes.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }
  return {
    meshes, flush,
    reach: R + 30,
    /** c: the chunk of the city data. line: what the worker has already laid out for it. */
    addChunk(key: number, c: ChunkInfo, line: LaidPlot[] | null = null) { chunks.set(key, { ox: c.ox, oz: c.oz, c, line }); dirty = true; },
    removeChunk(key: number) { chunks.delete(key); dirty = true; },
    update(p: Point) { if (dirty || Math.hypot(p.x - lx, p.z - lz) > R * .12) flush(p); },
  };
}
