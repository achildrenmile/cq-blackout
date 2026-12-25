import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { climate } from '../core/climate.js';
import { NOISE_GLSL } from './glsl.js';
import { surface } from './look-materials.js';
import { CLEARINGS } from './places.js';
import { paved, PAVE } from './streets.js';
// Hedges, picket fences and low walls between the pavement and the gardens. For the eye only, nobody bumps into them, so they stay clear of every way.
const LEN = 2, hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// The way from the yard to the hill and back, as core/guide.js finds it
const WAY = [[-1351, -43], [-1376, -80], [-1392, -137], [-1406, -211], [-1398, -255], [-1404, -285], [-1425, -324], [-1423, -338], [-1399, -375], [-1402, -405], [-1392, -464], [-1402, -552], [-1430, -600], [-1413, -561], [-1412, -471], [-1398, -383], [-1426, -331], [-1403, -277], [-1402, -233], [-1385, -100], [-1351, -43]];
const WAY_BOX = [[-1351, -45, 42], ...CLEARINGS, ...WAY.map(([x, z]) => [x, z, 9])].reduce((q, [x, z, r]) => [Math.min(q[0], x - r), Math.min(q[1], z - r), Math.max(q[2], x + r), Math.max(q[3], z + r)], [1e9, 1e9, -1e9, -1e9]); // nearly all of the town lies outside
const onWay = (x, z) => x > WAY_BOX[0] && z > WAY_BOX[1] && x < WAY_BOX[2] && z < WAY_BOX[3] && (Math.hypot(x + 1351, z + 45) < 42 || CLEARINGS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || WAY.some((b, i) => { if (!i) return false; const a = WAY[i - 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - u * t, z - a[1] - v * t) < 9; }));
const painted = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const box = (w, h, d, x, y, z, c) => painted(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c);

/** Pieces of one chunk: { kind 0 hedge | 1 picket | 2 wall, x, z, ux, uz, seed }. Pure, so the test can walk along them. */
export function plotLine(data, d, streets, coverAt = () => 1) {
  const out = [];
  for (const r of d.roads) {
    if (!paved(r) || r.width > 9.5) continue; const off = r.width / 2 + PAVE + .38, own = [r];
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / LEN); if (!n) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
      for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
        const s = (k + .5) * l / n, x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side, c = coverAt(x, z); if (c === 3 || c === 4 || c === 5 || onWay(x, z)) continue;
        if (streets.edge(x, z, own) < PAVE + 1.4 || streets.edge(x, z, own, 2) < 1.5) continue;
        let house = null, best = 19, tight = false; for (const b of data.near(x, z, 19)) { const cx = Math.max(b.box[0], Math.min(b.box[2], x)), cz = Math.max(b.box[1], Math.min(b.box[3], z)), e = Math.hypot(cx - x, cz - z); if (e < 1.5) { tight = true; break; } if (b.cls === 1 && e < best && ((cx - x) * -uz + (cz - z) * ux) * side > 0) { best = e; house = b; } }
        if (tight || !house) continue; const seed = house.seed, style = hash(seed * 255, 3); if (style < .2) continue;
        const at = ((house.box[0] + house.box[2]) / 2 - x) * ux + ((house.box[1] + house.box[3]) / 2 - z) * uz; if (Math.abs(at) < 2.1 || Math.abs(at - 8 - 3 * seed) < 2.4) continue; // garden gate and drive
        out.push({ kind: style < .62 ? 0 : style < .84 ? 1 : 2, x, z, ux, uz, seed });
      }
    }
  }
  return out.filter((o) => { let k = 0; for (const e of out) if (e.kind === o.kind && Math.abs(e.x - o.x) + Math.abs(e.z - o.z) < 6.2 && e.seed === o.seed) k++; return k > 2; }); // no lonely pieces
}
function hedge(low) {
  let g = new THREE.BoxGeometry(LEN + .16, 1.2, .62, low ? 5 : 9, low ? 3 : 6, low ? 1 : 3); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-3); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), end = Math.abs(x) > LEN / 2, a = hash(x * 3.7 + y * 1.3, z * 2.1) - .5, b = hash(y * 5.1 + x, z + 4) - .5, r = y > .5 ? .86 : 1; p.setXYZ(i, x + (end ? 0 : a * .10), y + .6 + (y > .5 ? a * .10 : b * .06), z * r + (Math.abs(z) > .2 ? b * .13 : 0)); }
  g.computeVertexNormals(); return g;
}
function hedgeMaterial(low) {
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
export function createPlots(ctx, terrain, data, streets) {
  const q = ctx.quality.name, low = q === 'low', R = { low: 70, medium: 150, high: 240 }[q], CAP = { low: 220, medium: 700, high: 1500 }[q], chunks = new Map(), M = new THREE.Matrix4(), col = new THREE.Color();
  const meshes = [[hedge(low), hedgeMaterial(low)], [picket(), surface('planks', { vertexColors: true, roughness: .85, snow: .8 })], [lowWall(), surface('concrete', { vertexColors: true, snow: .9 })]].map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, CAP); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; ctx.scene.add(o); return o; });
  const TONES = [['#ffffff', '#e2f0d2', '#f3e6cf'], ['#ffffff', '#8a6a50', '#c8d0d2', '#6f7f70'], ['#ffffff', '#efe4cf', '#d9dadc']]; let lx = 1e9, lz = 1e9, dirty = false;
  function lineOf(c) { const l = plotLine(data, c.d, streets, terrain.coverAt); for (const o of l) { const h = (s) => terrain.heightAt(o.x + o.ux * s, o.z + o.uz * s); o.y = (h(-1) + h(1)) / 2 - .06; o.tilt = (h(1) - h(-1)) / 2; } return l; }
  function flush(p) {
    lx = p.x; lz = p.z; dirty = false; const n = [0, 0, 0];
    for (const c of chunks.values()) if (Math.hypot(Math.max(0, c.ox - p.x, p.x - c.ox - data.size), Math.max(0, c.oz - p.z, p.z - c.oz - data.size)) < R + 30) for (const o of (c.line ??= lineOf(c))) { // laid out when the player comes near: farther away nobody sees them
      const i = n[o.kind]; if (i >= CAP || (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > R * R) continue; n[o.kind]++; const m = meshes[o.kind], t = o.kind ? 1 : 1 + (o.seed - .5) * .5; // hedges grow to different heights
      M.set(o.ux, 0, -o.uz, o.x, o.tilt, t, 0, o.y, o.uz, 0, o.ux, o.z, 0, 0, 0, 1); m.setMatrixAt(i, M); const c = TONES[o.kind]; m.setColorAt(i, col.set(c[(o.seed * 255 | 0) % c.length]));
    }
    meshes.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }
  return {
    meshes, flush,
    /** c: the chunk of the city data; the streets around it must be known. */
    addChunk(key, c) { chunks.set(key, { ox: c.ox, oz: c.oz, d: data.read(c), line: null }); dirty = true; },
    removeChunk(key) { chunks.delete(key); dirty = true; },
    update(p) { if (dirty || Math.hypot(p.x - lx, p.z - lz) > R * .12) flush(p); },
  };
}
