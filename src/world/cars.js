import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { climate } from '../core/climate.js';
import { wetness } from '../core/weather.js';
import { NOISE_GLSL } from './glsl.js';
// Parked cars of no make: a compact hatchback, an estate, a small SUV and a van. The body is one smooth shell: `p` runs around it (0 front, 1 corner,
// 2 side, 3 corner, 4 rear), `y` up. Lamps, glass and plates are patches on the same shell. Only one half is computed and then mirrored.
const PAINT = 0, GLASS = 1, DARK = 2, METAL = 3, LAMP = 4, TAIL = 5, PLATE = 6;
const SHAPES = [
  { f: 1.98, r: -1.96, axles: [1.24, -1.22], cab: [1.02, -1.90], roof: [.22, -1.42], top: 1.48, line: [[2, .72], [1.5, .84], [1, .93], [0, .95], [-2, 1.0]], tail: [.66, .98] },
  { f: 2.24, r: -2.24, axles: [1.38, -1.34], cab: [1.08, -2.18], roof: [.26, -1.86], top: 1.47, line: [[2.3, .70], [1.7, .82], [1.1, .92], [0, .94], [-2.3, .98]], tail: [.62, .95] },
  { f: 1.96, r: -1.94, axles: [1.22, -1.20], cab: [1.04, -1.90], roof: [.26, -1.50], top: 1.54, line: [[2, .80], [1.6, .91], [1, .97], [0, .98], [-2, 1.03]], tail: [.70, .96], size: 1.09 },
  { f: 2.30, r: -2.30, axles: [1.42, -1.38], cab: [1.72, -2.27], roof: [.92, -2.20], top: 1.86, line: [[2.3, .80], [1.95, .92], [1.6, .98], [0, 1.0], [-2.3, 1.0]], tail: [.62, 1.12], size: 1.06, van: true, head: .76 },
];
const W = .88, WHEEL = .315, ARCH = .375, SILL = .23, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const curve = (l, x) => { if (x >= l[0][0]) return l[0][1]; for (let i = 1; i < l.length; i++) if (x >= l[i][0]) { const t = (x - l[i][0]) / (l[i - 1][0] - l[i][0]); return lerp(l[i][1], l[i - 1][1], t * t * (3 - 2 * t)); } return l.at(-1)[1]; };
// Point p on a rounded outline from the front edge f to the rear edge r, half width w, corner c, bent by bow
function outline(p, f, r, w, c, bow) {
  const k = Math.min(4, Math.floor(p)), t = p - k, e = w - c, b = bow * (e / w) ** 2; let x, z;
  if (k === 0) { z = lerp(0, e, (t - .5) * 2); x = f - bow * (z / w) ** 2; } else if (k === 1) { x = f - b - c + c * Math.cos(t * Math.PI / 2); z = e + c * Math.sin(t * Math.PI / 2); } else if (k === 2) { x = lerp(f - b - c, r + b + c, t); z = w; }
  else if (k === 3) { x = r + b + c - c * Math.sin(t * Math.PI / 2); z = e + c * Math.cos(t * Math.PI / 2); } else { z = lerp(e, 0, t * 2); x = r + bow * (z / w) ** 2; }
  return [x, z * (1 - .06 * (x / 2.2) ** 2)];
}
function build(o, fine) {
  const parts = [], ends = [outline(2, o.f, o.r, W, .34, .10)[0], outline(2.9999, o.f, o.r, W, .34, .10)[0]], sideX = (x) => 2 + clamp((ends[0] - x) / (ends[0] - ends[1]), 0, 1);
  const low = (x) => { let y = SILL + .03 * Math.max(0, Math.abs(x) - 1.7); for (const a of o.axles) { const d = Math.abs(x - a); if (d < ARCH) y = Math.max(y, WHEEL + Math.sqrt(ARCH * ARCH - d * d)); } return y; };
  const body = (p, y, out = 0) => { // a point on the shell; y may be a height or, as a string-free pair, a share of it
    const x0 = p >= 2 && p < 3 ? lerp(...ends, p - 2) : outline(p, o.f, o.r, W, .34, .10)[0], lo = p >= 2 && p < 3 ? low(x0) : SILL, hi = curve(o.line, x0), Y = Array.isArray(y) ? lerp(lo, hi, y[0]) : y, t = (Y - SILL) / (hi - SILL);
    const in_ = .07 * clamp((.48 - Y) / .28, 0, 1) ** 2 + .055 * clamp((Y - .62) / .34, 0, 1) + (t > .9 ? .055 * ((t - .9) / .1) ** 2 : 0), nose = .16 * clamp((Y - .52) / .4, 0, 1) ** 1.5 + .05 * clamp((.40 - Y) / .2, 0, 1), stern = .10 * clamp((Y - .55) / .45, 0, 1) + .06 * clamp((.42 - Y) / .2, 0, 1);
    const [x, z] = outline(p, o.f - nose + out, o.r + stern - out, W - in_ + out, .34, .10), k = p >= 2 && p < 3 ? clamp(Math.min(p - 2, 3 - p) * 9, 0, 1) : 0; return [lerp(x, x0, k), Y, z];
  };
  const cabin = (p, t, out = 0) => {
    const r = t > .92 ? .05 * ((t - .92) / .08) ** 2 : 0, bulge = .10 * t * (1 - t), [x, z] = outline(p, lerp(o.cab[0], o.roof[0], t) - r + bulge + out, lerp(o.cab[1], o.roof[1], t) + r - bulge - out, lerp(.80, o.head ?? .60, t) - r * .7 + bulge + out, lerp(.30, .20, t), lerp(.20, .10, t));
    return [x, lerp(curve(o.line, x) - .02, o.top - .05 - .035 * Math.abs((x - (o.roof[0] + o.roof[1]) / 2) / .9) ** 2, t), z];
  };
  // Triangles of one half, mirrored, welded, with smooth normals
  const solid = (part, make, { twin = true, flat = false, faceOut = true } = {}) => {
    const P = [], tri = (a, b, c) => { if (faceOut) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (Math.hypot(...n) < 1e-7) return; const m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3]; if (n[0] * m[0] * .3 + n[1] * (m[1] - .5) + n[2] * m[2] < 0) [b, c] = [c, b]; }
      P.push(...a, ...b, ...c); if (twin) for (const q of [a, c, b]) P.push(q[0], q[1], -q[2]); };
    const grid = (us, vs, f) => { const g = us.map((u) => vs.map((v) => f(u, v))); for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) { const a = g[i - 1][j - 1], b = g[i][j - 1], c = g[i][j], d = g[i - 1][j]; tri(a, b, c); tri(a, c, d); } };
    make(grid, tri); let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (!flat) g = mergeVertices(g, 1e-4); g.computeVertexNormals(); if (g.index) g = g.toNonIndexed();
    g.setAttribute('part', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(part), 1)); parts.push(g);
  };
  const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n), arch = (x) => (fine ? [1.03, .995, .86, .5, 0, -.5, -.86, -.995, -1.03] : [1.03, .98, .6, -.6, -.98, -1.03]).map((k) => sideX(x + k * ARCH));
  const loop = [...span(.5, 1, fine ? 2 : 1), ...span(1, 2, fine ? 4 : 2).slice(1), ...arch(o.axles[0]), ...(fine ? [2.42, 2.58] : []), ...arch(o.axles[1]), ...span(3, 4, fine ? 4 : 2), ...span(4, 4.5, fine ? 2 : 1).slice(1)].sort((a, b) => a - b).filter((v, i, l) => !i || v - l[i - 1] > 1e-3);
  solid(PAINT, (grid) => { grid(loop, fine ? [0, .30, .62, .90, 1] : [0, .5, 1], (p, t) => body(p, [t]));
    grid(loop, fine ? [1, .62, 0] : [1, 0], (p, u) => { const [x, y, z] = body(p, [1]); return [x, y + .05 * (1 - u * u) * clamp((Math.min(o.f - x, x - o.r)) / .5, 0, 1), z * u]; }); });
  const ring = [...span(.5, 1, 1), ...span(1, 2, fine ? 3 : 1).slice(1), ...span(2, 3, fine ? 3 : 1).slice(1), ...span(3, 4, fine ? 3 : 1).slice(1), 4.5];
  solid(PAINT, (grid) => { grid(ring, fine ? [0, .92, 1] : [0, 1], (p, t) => cabin(p, t)); grid(ring, fine ? [1, .5, 0] : [1, 0], (p, u) => { const [x, y, z] = cabin(p, 1); return [x, y + .035 * (1 - u * u), z * u]; }); });
  const g0 = .012, side = (a, b) => (fine ? span(a, b, 3) : [a, b]); // glass
  solid(GLASS, (grid) => grid(fine ? [.5, .8, 1, 1.35, 1.62] : [.5, 1, 1.6], fine ? [.07, .5, .91] : [.07, .9], (p, t) => cabin(p, t, g0)));
  solid(GLASS, (grid) => grid(fine ? [3.42, 3.7, 4, 4.5] : [3.45, 4, 4.5], fine ? [.16, .5, .90] : [.16, .9], (p, t) => cabin(p, t, g0)));
  solid(GLASS, (grid) => grid(side(2.02, o.van ? 2.27 : 2.97), fine ? [.09, .5, .88] : [.09, .88], (p, t) => cabin(p, t, g0)));
  const post = (d, t) => { const a = cabin(2, t, 0)[0], b = cabin(2.9999, t, 0)[0]; return 2 + (a - (-.12 - .16 * t + d)) / (a - b); };
  solid(DARK, (grid) => { for (const [x, w] of fine ? [[0, .07], [o.f > 2.1 ? -1.02 : 9, .05]] : [[0, .07]]) if (x < 5 && !o.van) grid([x, x - w], [.05, .5, .90], (d, t) => cabin(post(d, t), t, g0 + .006)); });
  // Lamps, grille, plates
  const patch = (part, ps, ys, out = .008) => solid(part, (grid) => grid(ps, ys, (p, y) => body(p, y, out)));
  patch(LAMP, fine ? [.80, 1, 1.25, 1.5, 1.72] : [.80, 1.2, 1.7], [.565, .68]); patch(DARK, [.5, .79], [.575, .665]); patch(DARK, fine ? [.5, .75, 1, 1.2, 1.4] : [.5, 1, 1.3], fine ? [.30, .345, .39] : [.30, .39], .014);
  patch(TAIL, fine ? [3.40, 3.62, 3.85, 4.06] : [3.4, 3.7, 4.05], fine ? [o.tail[0], lerp(...o.tail, .5), o.tail[1]] : o.tail, .02); patch(DARK, [3.6, 3.8, 4, 4.25, 4.5], [.295, .37], .014);
  solid(PLATE, (grid) => { grid([.5, .5 + .26 / 1.08], [.415, .525], (p, y) => body(p, y, .02)); grid([4.5 - .26 / 1.08, 4.5], [.50, .61], (p, y) => body(p, y, .02)); });
  if (fine) {
    solid(DARK, (grid) => { for (const x of [.02, -.98]) grid([sideX(x), sideX(x - .18)], [.785, .815], (p, y) => body(p, y, .022)); }); // handles
    solid(PAINT, (grid) => { const x = o.cab[0] - .36, z0 = .885, z1 = 1.02, c = (a, b, d) => [x + a * (d ? .035 : .05) - .015 * (1 - d), 1.02 + b * (d ? .045 : .062), d ? z1 : z0], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; grid([0, 1, 2, 3, 4], [0, 1], (i, d) => c(...q[i % 4], d)); grid([-1, 1], [-1, 1], (a, b) => c(a, b, 1)); });
    solid(DARK, (grid) => { const x = o.cab[0] - .37; grid([x - .03, x + .03], [.95, 1.0], (a, y) => [a, y, .80 + (y - .95) * 1.9]); grid([x - .03, x + .03], [.80, .90], (a, z) => [a, .995, z]); });
  }
  // Wheels in dark arches
  const N = fine ? 14 : 8, at = (x, r, a, z) => [x + Math.cos(a) * r, WHEEL + Math.sin(a) * r, z], turn = (i) => i / N * 6.2832;
  for (const x of o.axles) {
    const z = W - .035 - .06 * (x / 2.2) ** 2 * W;
    solid(DARK, (grid, tri) => { for (let i = 0; i < N; i++) { const a = turn(i), b = turn(i + 1); tri(at(x, WHEEL, a, z), at(x, WHEEL, b, z), at(x, .21, b, z + .005)); tri(at(x, WHEEL, a, z), at(x, .21, b, z + .005), at(x, .21, a, z + .005)); if (fine) { tri(at(x, WHEEL, b, z), at(x, WHEEL, a, z), at(x, WHEEL, a, z - .2)); tri(at(x, WHEEL, b, z), at(x, WHEEL, a, z - .2), at(x, WHEEL, b, z - .2)); } } }, { flat: true, faceOut: false });
    const M = fine ? 20 : 8; solid(METAL, (grid, tri) => { for (let i = 0; i < M; i++) if (!fine || i % 4 < 2) tri(at(x, .045, i / M * 6.2832, z - .012), at(x, .21, i / M * 6.2832, z + .002), at(x, .21, (i + 1) / M * 6.2832, z + .002)); if (fine) for (let i = 0; i < 6; i++) tri(at(x, 0, 0, z), at(x, .06, i * 1.0472, z - .006), at(x, .06, (i + 1) * 1.0472, z - .006)); }, { flat: true, faceOut: false });
    solid(DARK, (grid, tri) => { const s = fine ? 8 : 4, y = (i) => { const a = i / s * Math.PI; return [x + Math.cos(a) * ARCH, WHEEL + Math.sin(a) * ARCH]; }; for (let i = 0; i < s; i++) { const a = y(i), b = y(i + 1), zi = z - .24, zo = z + .02; tri([...a, zo], [...a, zi], [...b, zi]); tri([...a, zo], [...b, zi], [...b, zo]); tri([x, SILL - .05, z - .13], [...a, z - .13], [...b, z - .13]); } }, { flat: true, faceOut: false });
  }
  solid(DARK, (grid, tri) => { const x0 = o.r + .25, x1 = o.f - .25; tri([x0, SILL + .02, 0], [x0, SILL + .02, .74], [x1, SILL + .02, .74]); tri([x0, SILL + .02, 0], [x1, SILL + .02, .74], [x1, SILL + .02, 0]); }, { flat: true, faceOut: false });
  const g = mergeGeometries(parts); if (o.size) { g.scale(o.size, o.size, o.size); const p = g.attributes.part.array; for (let i = 0; i < p.length; i++) if (p[i] === PLATE) p[i] += o.size - 1; } return g; // the plate remembers the size
}
function paintwork(low) {
  const m = new THREE.MeshStandardMaterial({ roughness: .3, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.gWet = wetness; s.uniforms.plates = { value: plateTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; varying float vPart, vPlate; varying vec3 cP, cN;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vPart = part; vPlate = part > 5.5 ? part - 5.0 : 1.0; cP = position; cN = normal;${climate.snow ? ' if (part < 1.5) transformed.y += 0.055 * smoothstep(0.75, 0.95, normal.y);' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vPart; varying vec3 cP, cN; uniform float gWet; uniform sampler2D plates; float cR = 0.3, cM = 0.0, cShine = 1.0;${climate.snow ? NOISE_GLSL : ''}
      varying float vPlate; float gPlate(float fr){ return vPlate * (fr > 0.0 ? 0.415 : 0.50); }
      float gap(float d){ float w = fwidth(d) + 0.0035; return (1.0 - smoothstep(0.0, w, abs(d))) * min(1.0, 0.007 / w); }`)
      .replace('#include <color_fragment>', `
        { int k = int(vPart + 0.5); vec3 n = normalize(cN); float side = step(0.6, abs(n.z));
          if (k == 0) { diffuseColor.rgb = vColor.rgb; cR = 0.34; // doors, bonnet and boot are drawn as gaps
            float door = max(max(gap(cP.x - 0.95 + cP.y * 0.12), gap(cP.x + 0.12)), gap(cP.x + 1.10 - max(0.0, cP.y - 0.55) * 0.35)) * step(0.30, cP.y) * step(cP.y, 0.95) * side, lid = gap(abs(cP.z) - 0.66) * step(0.75, n.y) * step(1.0, cP.x);
            diffuseColor.rgb *= 1.0 - 0.8 * max(door, lid); diffuseColor.rgb *= mix(0.62, 1.0, smoothstep(0.24, 0.62, cP.y)); float trim = 1.0 - smoothstep(0.285, 0.295, cP.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018), trim); cR = mix(cR, 0.8, trim); cShine = 1.0 - 0.9 * trim; }
          else if (k == 1) { diffuseColor.rgb = vec3(0.010, 0.012, 0.015); cR = 0.10; cShine = 1.6; }
          else if (k == 2) { diffuseColor.rgb = vec3(0.016); cR = 0.85; cShine = 0.1; }
          else if (k == 3) { diffuseColor.rgb = vec3(0.42, 0.43, 0.45); cR = 0.42; cM = 0.5; }
          else if (k == 4) { float b = fract(cP.y * 18.0); diffuseColor.rgb = vec3(0.20, 0.215, 0.235) * (0.6 + 0.4 * smoothstep(0.1, 0.5, abs(b - 0.5) * 2.0)); cR = 0.16; cShine = 1.6; }
          else if (k == 5) { diffuseColor.rgb = vec3(0.13, 0.006, 0.007) * (0.6 + 0.4 * step(0.5, fract(cP.y * 22.0))); cR = 0.12; cShine = 1.4; }
          else { float fr = cP.x > 0.0 ? 1.0 : -1.0; vec2 q = vec2(0.5 - cP.z * fr / (0.52 * vPlate), (cP.y - gPlate(fr)) / (0.11 * vPlate)); q.y = (q.y + floor(fract(vColor.r * 97.0 + vColor.b * 31.0) * 4.0)) / 4.0; diffuseColor.rgb = texture2D(plates, q).rgb * 0.75; cR = 0.6; cShine = 0.3; }
          ${climate.snow ? `float sn = vPart < 1.5 || vPart > 3.5 ? smoothstep(0.58, 0.80, n.y + (fbm(cP.xz * 2.7 + vColor.rg * 9.0) - 0.5) * 0.7) : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.70, 0.74, 0.80) * (0.86 + 0.2 * vnoise(cP.xz * 17.0)), sn); cR = mix(cR, 0.95, sn); cShine *= 1.0 - sn;` : 'cR *= 1.0 - 0.45 * gWet;'} }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = cR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = cM;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec3 V = normalize(vViewPosition), r = inverseTransformDirection(reflect(-V, normal), viewMatrix); float f = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(V, normal)), 5.0); // the night sky in the paint
          vec3 sky = mix(vec3(0.115, 0.135, 0.175), vec3(0.030, 0.042, 0.075), smoothstep(0.0, 0.55, r.y)) * smoothstep(-0.12, 0.04, r.y) + vec3(0.012); totalEmissiveRadiance += sky * f * cShine${low ? '' : `
          #ifdef USE_ENVMAP
          * 0.25
          #endif
          `}; }`);
  };
  return m;
}
// Colours as in the Austrian car fleet (Statistik Austria 2023: grey 33 %, black 23 %, white 17 %, blue and red 10 % each), with less red.
const COLOURS = ['#8f959b', '#6d737a', '#5e646b', '#a2a7ab', '#3a4149', '#474d54', '#7c8288', '#15171a', '#1c1f23', '#24282d', '#101214', '#1a1d21', '#b4b6b5', '#adb0b0', '#babab7', '#a9acac', '#2a3d58', '#1c2b46', '#34506f', '#5a2022', '#5a4f45', '#34463f'];
// Number plates: white, red lines above and below, blue field, AB for Auenbruck, a district that does not exist. The letter Q is never issued, so no plate is a real one.
function plateTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 4 * 108; const g = c.getContext('2d'); ['000 CQ', '123 QQ', '404 QX', '777 QO'].forEach((n, i) => { const y = i * 108; g.fillStyle = '#eceded'; g.fillRect(0, y, 512, 108); g.fillStyle = '#c4161c'; for (const [a, h] of [[4, 5], [13, 5], [90, 5], [99, 5]]) g.fillRect(44, y + a, 468, h); g.fillStyle = '#1b3f94'; g.fillRect(0, y, 42, 108); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('A', 21, y + 94); g.fillStyle = '#111'; g.font = 'bold 72px "DejaVu Sans Condensed", "Arial Narrow", sans-serif'; g.fillText('AB', 96, y + 80); g.fillText(n, 320, y + 80, 330); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.anisotropy = 4; return t;
}
/** Parked cars near the player. o = { x, z, y, a, c (0..1), ... }: place() adds shape, colour and the tilt of the ground. */
export function createCars(ctx, terrain, CAP = 700) {
  const q = ctx.quality.name, NEAR = { low: 26, medium: 42, high: 70 }[q], mat = paintwork(q === 'low'), scene = ctx.scene;
  const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; scene.add(o); return o; }, white = new THREE.Color();
  const near = SHAPES.map((s) => inst(build(s, true), mat, 90)), far = SHAPES.map((s) => inst(build(s, false), mat, CAP)); for (const o of [...near, ...far]) { o.setColorAt(0, white); o.receiveShadow = true; } for (const o of near) o.castShadow = true; if (q !== 'low') for (const o of far) o.castShadow = true;
  const dark = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  dark.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <color_fragment>', 'vec2 e = abs(vQ) - vec2(1.75, 0.50); float d = length(max(e, 0.0)); diffuseColor.a = 0.88 * pow(1.0 - clamp(d / 0.85, 0.0, 1.0), 1.7);'); };
  const contact = inst(new THREE.PlaneGeometry(5.4, 2.8).rotateX(-Math.PI / 2), dark, CAP); contact.renderOrder = 1;
  const M = new THREE.Matrix4(), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), col = new THREE.Color();
  return {
    all: [...near, ...far, contact], NEAR,
    place(o) { // four wheels on the ground
      const pick = o.c * 97 % 1; o.shape = pick < .44 ? 0 : pick < .70 ? 1 : pick < .92 ? 2 : 3; o.paint = COLOURS[(o.c * 31 % 1) * COLOURS.length | 0]; const s = SHAPES[o.shape], cx = Math.cos(o.a), cz = -Math.sin(o.a), h = (a, b) => terrain.heightAt(o.x + cx * a - cz * b, o.z + cz * a + cx * b), f = h(1.35, 0), r = h(-1.35, 0), l = h(0, -.8), t = h(0, .8);
      o.hx = s.f * (s.size ?? 1); X.set(cx, (f - r) / 2.7, cz).normalize(); Z.set(-cz, (t - l) / 1.6, cx).normalize(); Y.crossVectors(Z, X).normalize(); Z.crossVectors(X, Y); o.q = new THREE.Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)); o.y = (f + r + l + t) / 4 + .085; return o;
    },
    fill(map, p, reach) {
      for (const m of near) m.count = 0; for (const m of far) m.count = 0; let n = 0;
      for (const l of map.values()) for (const o of l) { const d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; if (d > reach * reach || n >= CAP) continue; const m = d < NEAR * NEAR && near[o.shape].count < 90 ? near[o.shape] : far[o.shape]; M.compose(V.set(o.x, o.y, o.z), o.q, S); m.setMatrixAt(m.count, M); m.setColorAt(m.count++, col.set(o.paint)); M.elements[13] -= .02; contact.setMatrixAt(n++, M); }
      contact.count = n; contact.instanceMatrix.needsUpdate = true; for (const m of [...near, ...far]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
    },
  };
}
export const carTriangles = () => SHAPES.map((s) => [build(s, true), build(s, false)].map((g) => g.attributes.position.count / 3));
