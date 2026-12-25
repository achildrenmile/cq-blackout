import * as THREE from 'three';
import { air } from '../core/weather.js';
import { climate } from '../core/climate.js';
import { createRng } from '../core/rng.js';
import { lookTexture } from './look-materials.js';
// Broadleaf trees, bark, the texture of all foliage, and the soft change between near and far versions.
const FLAKE = 'fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))))';
const shared = { tAt: { value: new THREE.Vector2(1e6, 0) }, tTime: { value: 0 }, tWind: { value: 0 } };
export const treeUniforms = (t, p) => { shared.tAt.value.set(p.x, p.z); shared.tTime.value = t; shared.tWind.value = air.wind; };
/** Instances of this material appear between a and b metres from the player and vanish between c and d; two materials with the same band swap pixel by pixel. */
export function banded(m, [a, b, c, d], before) {
  const band = { value: new THREE.Vector4(a, b, c, d) };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { tBand: band });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform vec2 tAt; uniform vec4 tBand; uniform float tTime, tWind; varying vec2 vBand;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec4 at = instanceMatrix[3]; float d = distance(at.xz, tAt); vBand = vec2(tBand.y > 0.0 ? smoothstep(tBand.x, tBand.y, d) : 1.0, 1.0 - smoothstep(tBand.z, tBand.w, d)); if (vBand.x * vBand.y <= 0.0) transformed = vec3(0.0);
        float h = transformed.y * 0.09, sway = h * h * (0.02 + 0.22 * tWind) * (sin(tTime * (0.8 + 0.7 * tWind) + at.x * 0.31 + at.z * 0.17) + 0.6 * tWind); transformed.xz += vec2(sway, sway * 0.4) + 0.012 * (0.3 + tWind) * sin(tTime * 2.3 + transformed.yx * 3.1) * min(1.0, length(transformed.xz)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vBand;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{ float q = ${FLAKE}; if (vBand.y < 1.0 && q >= vBand.y || vBand.x < 1.0 && q < 1.0 - vBand.x) discard; }`);
    before?.(s);
  };
  return m;
}
/** Normals of leaves and needles are chosen by hand: no flip on back faces. Close to the eye they dissolve. */
export const leafy = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n{ float d = length(vViewPosition); if (d < 2.6 && ${FLAKE} > smoothstep(0.9, 2.6, d)) discard; }`).replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <aomap_fragment>', 'reflectedLight.directSpecular *= 0.25; reflectedLight.indirectSpecular *= 0.3;'); };
/** Canvas to texture with its own mipmaps: every level keeps as many solid pixels as the first, so trees do not fill up or thin out in the distance. */
export function foliageTexture(g, W, H, low, cut, blank) {
  const S = g.canvas.width, T = g.canvas.height, first = g.getImageData(0, 0, S, T).data, base = new Uint8Array(first.buffer, first.byteOffset, first.length), parts = W, share = [], hist = new Uint32Array(256 * parts), levels = [{ data: base, width: S, height: T }];
  // Whole pixels as one number (alpha is the top byte): a million pixels are read here, on phones too
  const words = (d) => new Uint32Array(d.buffer, d.byteOffset, d.length >> 2), clear = (blank[2] << 16 | blank[1] << 8 | blank[0]) >>> 0; { const v = words(base); for (let i = 0; i < v.length; i++) if (v[i] < 0x8000000) v[i] = clear; } // colour under the clear pixels, or the edges turn black
  const edge = (k, w) => k * w / parts | 0, count = (d, w, h) => { const v = words(d); hist.fill(0); for (let y = 0; y < h; y++) for (let k = 0; k < parts; k++) for (let i = y * w + edge(k, w), e = y * w + edge(k + 1, w), at = k << 8; i < e; i++) hist[at + (v[i] >>> 24)]++; };
  count(base, S, T); for (let k = 0; k < parts; k++) { let s = 0; for (let a = Math.ceil(cut * 255); a < 256; a++) s += hist[k * 256 + a]; share.push(s / ((edge(k + 1, S) - edge(k, S)) * T)); }
  for (let a = levels[0]; a.width > 1 || a.height > 1;) { const w = Math.max(1, a.width >> 1), h = Math.max(1, a.height >> 1), d = new Uint8Array(w * h * 4), s = a.raw ?? a.data, vs = words(s), vd = words(d), fx = a.width > 1 ? 1 : 0, fy = a.height > 1 ? a.width : 0;
    for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q++) { const p = (fy ? y * 2 : 0) * a.width + (fx ? x * 2 : 0), first = vs[p]; if (first === clear && vs[p + fx] === clear && vs[p + fy] === clear && vs[p + fx + fy] === clear) { vd[q] = clear; continue; } // half of the picture is empty
      const o = q * 4, i = p * 4, j = i + fx * 4, m = i + fy * 4, n = m + fx * 4, vi = s[i + 3] + .5, vj = s[j + 3] + .5, vm = s[m + 3] + .5, vn = s[n + 3] + .5, al = vi + vj + vm + vn; d[o] = (s[i] * vi + s[j] * vj + s[m] * vm + s[n] * vn) / al; d[o + 1] = (s[i + 1] * vi + s[j + 1] * vj + s[m + 1] * vm + s[n + 1] * vn) / al; d[o + 2] = (s[i + 2] * vi + s[j + 2] * vj + s[m + 2] * vm + s[n + 2] * vn) / al; d[o + 3] = al / 4; }
    const out = d.slice(); if (w >= parts) { count(d, w, h); for (let k = 0; k < parts; k++) { const x0 = edge(k, w), x1 = edge(k + 1, w), n = (x1 - x0) * h, at = k * 256; let s2 = 0, q = 255; while (q > 1 && s2 + hist[at + q] < share[k] * n) s2 += hist[at + q--]; const f = Math.min(4, cut * 255 / q); for (let y = 0; y < h; y++) for (let o = (y * w + x0) * 4 + 3, e = (y * w + x1) * 4; o < e; o += 4) out[o] = Math.min(255, d[o] * f); } }
    levels.push(a = { data: out, raw: d, width: w, height: h }); }
  const t = new THREE.DataTexture(base, S, T); t.mipmaps = levels.map(({ data, width, height }) => ({ data, width, height })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 1 : 4; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const TWIGS = [[130, 362, 312, 356, 165, 350], [432, 412, 300, 354, 145, 350], [450, 34, 268, 308, 145, 302], [22, 40, 226, 250, 110, 244]]; // x, y, w, h in the picture, foot of the twig
// Growth of the five forms, in metres: height, where the crown starts, radius, number of leaf masses, height of the widest part, how steeply the branches rise.
// Garden trees carry the crown from about a quarter of their height, trees of the wood from about half; a Scots pine holds a few flat tiers high up.
const FORMS = [
  { H: 10, base: 2.5, R: 3.4, m: 18, peak: .40, puff: .45, rise: .8, w: .17, seed: 7 }, // lime: egg
  { H: 13, base: 6.0, R: 3.1, m: 15, peak: .48, puff: .47, rise: 1.1, w: .17, seed: 21 }, // beech, hornbeam and oak of the wood
  { H: 9.6, base: 2.5, R: 3.6, m: 19, peak: .46, puff: .43, rise: .65, w: .19, seed: 40 }, // maple, fruit trees: round
  { H: 13.6, base: 7.4, R: 2.7, m: 12, peak: .40, puff: .37, rise: .30, w: .17, seed: 12, pine: true }, // Scots pine
  { H: 11.5, base: 3.4, R: 2.4, m: 17, peak: .38, puff: .46, rise: 1.5, w: .12, seed: 33, droop: 1 }, // birch: slender, twigs hang
];
const PX = 480; // height of a whole tree in its picture of 512 pixels
export const PINE = 3, tall = (form) => FORMS[form].H * 512 / PX;
const grown = new Map();
/** The plan of a tree: { limbs: [{ path, radii, sides }], sprays: [{ at, x, y, s, n, l }] }. The model close by and the picture for the distance are both made from it. */
function plan(form, low) {
  const key = form + (low ? 'l' : ''); if (grown.has(key)) return grown.get(key);
  const o = FORMS[form], bare = climate.snow && !o.pine, r = createRng(o.seed), limbs = [], sprays = [], v3 = (x, y, z) => new THREE.Vector3(x, y, z), top = o.H * (o.pine ? .93 : .86), a1 = r() * 6.283, bend = o.pine ? .22 : .16;
  const stemAt = (y) => { const k = y / o.H; return v3(Math.cos(a1) * bend * Math.sin(k * 5) + Math.cos(a1 + 2) * k * k * .5, y, Math.sin(a1) * bend * Math.sin(k * 5) + Math.sin(a1 + 2) * k * k * .5); }, thick = (y) => o.w * (1 - .86 * (y / top) ** (o.pine ? 1.6 : 1.1));
  const ys = [0, .16, .55, ...Array.from({ length: low ? 4 : 7 }, (_, i, n = low ? 4 : 7) => .55 + (top - .55) * (i + 1) / n)]; limbs.push({ path: ys.map(stemAt), radii: ys.map((y, i) => thick(y) * [1.75, 1.35, 1.1][i] || thick(y)), sides: low ? 6 : 8, trunk: true });
  const wide = Math.log(.5) / Math.log(o.peak), prof = (t) => Math.sin(Math.PI * Math.min(.97, Math.max(.05, t)) ** wide) ** .6, pr = o.R * o.puff, flat = o.pine ? .46 : o.droop ? 1.25 : .92, y0 = o.base + pr * flat * .7, y1 = o.H - pr * flat * .9;
  const bez = (a, c, b, n) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return v3().addScaledVector(a, (1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(b, t * t); });
  const per = (low ? 5 : o.pine ? 8 : bare ? 11 : climate.season === 'autumn' ? 9 : 11), mid = stemAt((o.base + o.H) / 2 - (o.H - o.base) * .1);
  for (let i = 0; i < o.m; i++) { // one leaf mass and the branch that carries it
    const t = (i + .5) / o.m, last = i === o.m - 1, a = i * 2.39996 + (r() - .5) * .7, y = y0 + (y1 - y0) * t, out = last ? .12 : o.R * prof(t) * (1 - o.puff) * (o.pine ? .35 + 1.0 * r() : .86 + .24 * r()), size = pr * (.82 + .36 * r()) * (last ? .85 : 1), S = stemAt(y), c = v3(S.x + Math.cos(a) * out, y + (r() - .5) * .4, S.z + Math.sin(a) * out);
    const from = stemAt(Math.max(o.base * (o.pine ? .96 : .86) + t * .8, Math.min(top - .1, y - o.rise * out - .2))), ctl = v3(from.x + (c.x - from.x) * .62, from.y + (c.y - from.y) * (o.pine ? .75 : .38), from.z + (c.z - from.z) * .62), n = low ? 2 : 3, w = Math.max(.018, thick(from.y) * (o.pine ? .40 : .46)); limbs.push({ path: bez(from, ctl, c, n), radii: Array.from({ length: n + 1 }, (_, k) => w * (1 - .66 * k / n)), sides: low ? 3 : 5 });
    const twigs = bare ? (low ? 4 : 6) : low ? 2 : 4, lift = (d) => { d.y = d.y * flat; return d; };
    for (let k = 0; k < twigs; k++) { const b = k * 2.4 + r() * 1.5, e = -.15 + r() * 1.1, d = lift(v3(Math.cos(b) * Math.cos(e), Math.sin(e), Math.sin(b) * Math.cos(e))), A = ctl.clone().lerp(c, .55 + .45 * r()), E = c.clone().addScaledVector(d, size * .85); limbs.push({ path: [A, E], radii: [w * .34, w * .12], sides: 3 }); if (bare && !low) { const M = A.clone().lerp(E, .45); limbs.push({ path: [M, M.clone().addScaledVector(d, size * .5).add(v3((r() - .5) * size, r() * size * .4, (r() - .5) * size))], radii: [w * .2, w * .08], sides: 3 }); } }
    for (let k = 0; k < per; k++) { // sprays cover the mass, thickest outside and on top; some fill it, dark
      const inner = !bare && k % 5 === 4, z = 1 - 2 * (k + .5) / per * (o.pine ? .75 : .94), b = k * 2.39996 + i * 1.7 + r() * .6, q = Math.sqrt(Math.max(0, 1 - z * z)), d = lift(v3(Math.cos(b) * q, z, Math.sin(b) * q)), at = c.clone().addScaledVector(d, size * (inner ? .25 : .62 + .2 * r()));
      const whole = at.clone().sub(mid).divide(v3(o.R, (o.H - o.base) * .55, o.R)), far = Math.min(1, whole.length()); whole.normalize(); d.normalize();
      const Y = d.clone().multiplyScalar(.9).addScaledVector(whole, .5).add(v3((r() - .5) * .9, (r() - .5) * .7 - (o.droop ? 1.5 : .12), (r() - .5) * .9)).normalize(), X = v3(r() - .5, r() - .5, r() - .5).cross(Y).normalize(), n2 = d.clone().multiplyScalar(.65).addScaledVector(whole, .8).add(v3(0, .28, 0)).normalize();
      const l = bare ? .85 + .3 * r() : (inner ? .42 : 1) * (.38 + .62 * far) * (.66 + .36 * Math.max(-.6, d.y) + .16 * whole.y) * (.88 + .24 * r()); sprays.push({ at, x: X, y: Y, s: size * (low ? .86 : .62) * (.85 + .4 * r()) * (o.pine ? 1.12 : 1), n: n2, l: o.pine ? Math.min(1.5, Math.max(.45, l * 1.55)) : Math.min(1.05, Math.max(.16, l)) }); }
  }
  const res = { limbs, sprays, o, bare }; grown.set(key, res); return res;
}
const COLS = 6; // the picture of all foliage: a spray, then every form as a whole tree
/** A spray of leaves (bare twigs in winter) and the five forms of tree for the distance. `needles` is the canvas with the fir branch in its left half. */
export function leafTexture(low, needles) {
  const S = low ? 256 : 512, c = document.createElement('canvas'); c.width = S * COLS; c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), r = createRng(77); g.scale(S / 512, S / 512); g.lineCap = 'round';
  const leaf = (x, y, l, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${240 * k | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .1, -l * .72, l, 0); g.quadraticCurveTo(-l * .1, l * .72, -l, 0); g.fill(); g.strokeStyle = `rgba(0,0,0,.18)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); };
  const stem = (x0, y0, x1, y1, w, tone = climate.snow ? '#6b5d50' : '#3a322b') => { g.strokeStyle = tone; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  for (let i = 0; i < 11; i++) { // twigs fan out from the foot, of uneven length: a ragged edge, no ball
    const a = -Math.PI / 2 + (i / 10 - .5) * 2.7 + (r() - .5) * .2, L = 190 + r() * 210 - 70 * Math.abs(i / 5 - 1), x0 = 256, y0 = 400, n = 15; let x = x0, y = y0, b = a; for (let j = 1; j <= n; j++) { const nx = x + Math.cos(b) * L / n, ny = y + Math.sin(b) * L / n; stem(x, y, nx, ny, (climate.snow ? 5 : 4) * (1 - j / n) + (climate.snow ? 3 : 1)); x = nx; y = ny; b += (r() - .5) * .22;
      if (climate.snow) { if (j > 2) { const f = b + (j % 2 ? 1 : -1) * (.5 + r() * .4), l = (26 + r() * 46) * (1.2 - j / n); stem(x, y, x + Math.cos(f) * l, y + Math.sin(f) * l, 3.2); if (r() < .3) stem(x, y - 1.5, x + Math.cos(f) * l * .7, y + Math.sin(f) * l * .7 - 1.5, 1.6, 'rgba(214,222,234,.75)'); } } else for (let k = 0; k < 2; k++) { const f = b + (k ? 1 : -1) * (.6 + r() * .7), l = 13 + r() * 12; leaf(Math.min(490, Math.max(22, x + Math.cos(f) * l)), Math.min(490, Math.max(22, y + Math.sin(f) * l)), l, f, .55 + .45 * r()); } }
  }
  // Tinted copies of the spray and of the fir branch, dark to light
  const copy = (src, sx, sw, w, h, snow) => Array.from({ length: 7 }, (_, i) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(src, sx, 0, sw, src.height, 0, 0, w, h); x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(10,11,9,${.88 - .88 * (i + 1) / 7})`; x.fillRect(0, 0, w, h); return k; });
  const D = S / 512 * 128, leafy_ = copy(c, 0, S, D, D), fir = needles && copy(needles, 0, needles.width / 2, D, D * 2);
  FORMS.forEach((o, f) => { const { limbs, sprays } = plan(f, low), k = PX / o.H, X = (p) => 512 * (f + 1) + 256 + p.x * k, Y = (p) => 510 - p.y * k; g.save(); g.beginPath(); g.rect(512 * (f + 1) + 3, 0, 506, 512); g.clip();
    const wood = (l) => { for (let i = 1; i < l.path.length; i++) { const a = l.path[i - 1], b = l.path[i], red = o.pine ? Math.min(1, Math.max(0, (b.y - 4) / 3)) : 0; stem(X(a), Y(a), X(b), Y(b), Math.max(1.3, (l.radii[i - 1] + l.radii[i]) * k), f === 4 && l.radii[i] > .02 ? '#d5d2c8' : `rgb(${74 + 51 * red},${64 + 10 * red},${55 - 8 * red})`); } }; limbs.forEach(wood);
    for (const q of [...sprays].sort((a, b) => a.at.z - b.at.z)) { const tone = Math.min(6, Math.max(0, Math.round(q.l * (o.pine ? .66 : 1) * 6))), n = o.pine && fir ? fir[tone] : leafy_[tone], flat = Math.max(.45, Math.hypot(q.y.x, q.y.y)), w = q.s * 2 * k * Math.max(.6, Math.hypot(q.x.x, q.x.y)), h = q.s * 1.8 * k * flat; g.save(); g.translate(X(q.at), Y(q.at)); g.rotate(Math.atan2(q.y.x, q.y.y)); g.drawImage(n, -w / 2, -h * .7, w, h); g.restore(); }
    g.restore(); });
  return foliageTexture(g, COLS, 0, low, .35, climate.snow ? [70, 66, 64] : [120, 120, 112]);
}
/** One form of tree close by: { wood, crown }. */
export function broadleaf(form, low) {
  const { limbs, sprays, o, bare } = plan(form, low), P = [], N = [], U = [], C = [], I = [], D = new THREE.Vector3(), T = new THREE.Vector3(), B = new THREE.Vector3(), K = new THREE.Vector3();
  for (const { path, radii, sides, trunk } of limbs) { // a tube along the path
    D.copy(path.at(-1)).sub(path[0]).normalize(); T.set(D.y, -D.x, .01).normalize(); T.addScaledVector(D, -T.dot(D)).normalize(); B.crossVectors(D, T); const b = P.length / 3, around = Math.max(1, Math.round(2 * Math.PI * radii[0] / .35)) * .35; let along = path[0].y;
    path.forEach((a, k) => { if (k) along += a.distanceTo(path[k - 1]); const red = o.pine ? Math.min(1, Math.max(0, (a.y - 4) / 3)) : 0, base = trunk ? [.075, .062, .050] : o.droop && radii[0] < .03 ? [.016, .012, .009] : [.062, .052, .043];
      for (let i = 0; i <= sides; i++) { const t = i / sides * 6.2832, w = radii[k] * (trunk && k < 2 ? 1 + .2 * Math.sin(t * 3 + 1) : 1); K.copy(T).multiplyScalar(Math.cos(t)).addScaledVector(B, Math.sin(t)); P.push(a.x + K.x * w, a.y + K.y * w, a.z + K.z * w); N.push(K.x, K.y, K.z); U.push(i / sides * around, along); C.push(...(climate.snow && !trunk && radii[0] > .025 && K.y > .45 ? (o.droop ? [.07, .066, .062] : [.36, .39, .44]) : base.map((v, j) => v + ([.200, .098, .050][j] - v) * red))); } });
    for (let k = 1; k < path.length; k++) for (let i = 0; i < sides; i++) { const p = b + (k - 1) * (sides + 1) + i, q = p + sides + 1; I.push(p, p + 1, q, p + 1, q + 1, q); } }
  const wood = pack(P, N, U, C, I); for (const a of [P, N, U, C, I]) a.length = 0;
  for (const { at: Q, x: X, y: Y, s, n, l } of sprays) { const b = P.length / 3, side = K.crossVectors(X, Y);
    for (const [u, v] of [[-1, -.55], [1, -.55], [1, 1.25], [-1, 1.25]]) { const f = Math.abs(u) * .22 * s; P.push(Q.x + X.x * u * s + Y.x * v * s - side.x * f, Q.y + X.y * u * s + Y.y * v * s - side.y * f, Q.z + X.z * u * s + Y.z * v * s - side.z * f); N.push(n.x + X.x * u * .25, n.y + X.y * u * .25, n.z + X.z * u * .25); U.push((u * .5 + .5) * (o.pine ? .5 : 1 / COLS), 1 - (v + .55) / 1.8); C.push(l, l, l); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  return { wood, crown: pack(P, N, U, C, I), bare };
}
/** Picks the picture of a form for every instance of the far cards: attribute `pick`, 0 to 4. */
export const picked = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float pick;').replace('#include <uv_vertex>', `#include <uv_vertex>\nvMapUv.x += pick / ${COLS.toFixed(1)};`); leafy(s); };
export const FAR_UV = [1.13 / COLS, 1.87 / COLS]; // no form fills the sides of its picture: narrower cards cost less
export const pack = (P, N, U, C, I) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex([...I]); return g; };
/** Two or three crossed cards with the picture of a whole tree. Normals turn outwards, so one side catches the moon and the other stays dark. */
export function cards(n, H, W, u0, u1, light, round = .85) {
  const P = [], N = [], U = [], C = [], I = [];
  for (let k = 0; k < n; k++) { const a = k * Math.PI / n + .3, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (const y of [0, .5, 1]) for (const e of [-1, 0, 1]) { P.push(c * W * e, y * H, s * W * e); N.push(c * e * round - s * .25, .30 + .25 * y, s * e * round + c * .25); U.push(u0 + (u1 - u0) * (e * .5 + .5), .995 - y * .99); const l = light * (.5 + .5 * y) * (e ? 1 : .8); C.push(l, l, l); } for (const o of [0, 1, 3, 4]) I.push(b + o, b + o + 1, b + o + 4, b + o, b + o + 4, b + o + 3); }
  return pack(P, N, U, C, I);
}
/** Bark: grain and furrows run along the trunk (u around, v up, in metres). */
export function barkMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 });
  return [m, (s) => {
    s.uniforms.barkMap = { value: lookTexture('planks') };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vBark;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvBark = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vBark; uniform sampler2D barkMap; float bh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 9137.7); } float bn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bh(i), bh(i + vec2(1, 0)), f.x), mix(bh(i + vec2(0, 1)), bh(i + vec2(1, 1)), f.x), f.y); } vec2 barkS = vec2(0.0);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { if (vColor.g > 0.30 && vColor.g < 0.499) { float m = bn(vec2(vBark.x * 7.0 + 2.0, vBark.y * 21.0)); diffuseColor.rgb = vColor.rgb * mix(1.0, 0.16, smoothstep(0.70, 0.80, m) * smoothstep(0.2, 0.5, bn(vBark * 2.3))) * (0.85 + 0.2 * bn(vBark * 30.0)); } else { // birch: white with dark dashes
          vec3 t = texture2D(barkMap, vBark.yx * vec2(0.55, 0.35) + vec2(0.0, 0.02)).rgb; float far = smoothstep(4.0, 22.0, length(vViewPosition)), w = vBark.x * 40.0 + 3.5 * bn(vec2(vBark.x * 5.0, vBark.y * 2.6)), f = abs(fract(w * 0.5 + 0.5 * bn(vec2(floor(w * 0.5) * 7.0, vBark.y * 5.0))) - 0.5) * 2.0, ridge = mix(smoothstep(0.05, 0.6, f), 0.65, far);
          diffuseColor.rgb *= (0.35 + 1.05 * ridge) * (0.65 + 0.9 * t.b) * mix(1.0, 1.25, bn(vBark * vec2(6.0, 1.3))); barkS = vec2((0.5 - f) * (1.0 - far) * 0.6, t.x - 0.5); } }`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + vec3(barkS.x, barkS.y * 0.3, 0.0));');
  }];
}
