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
  const S = g.canvas.width, T = g.canvas.height, first = g.getImageData(0, 0, S, T).data, base = new Uint8Array(first.buffer.slice(0)), parts = W, share = [], levels = [{ data: base, width: S, height: T }], hist = new Uint32Array(256);
  for (let i = 0; i < base.length; i += 4) if (base[i + 3] < 8) { base[i] = blank[0]; base[i + 1] = blank[1]; base[i + 2] = blank[2]; base[i + 3] = 0; } // colour under the clear pixels, or the edges turn black
  const count = (d, w, h, k) => { hist.fill(0); const x0 = k * w / parts | 0, x1 = (k + 1) * w / parts | 0; for (let y = 0; y < h; y++) for (let x = x0; x < x1; x++) hist[d[(y * w + x) * 4 + 3]]++; return (x1 - x0) * h; };
  for (let k = 0; k < parts; k++) { const n = count(base, S, T, k); let s = 0; for (let a = Math.ceil(cut * 255); a < 256; a++) s += hist[a]; share.push(s / n); }
  for (let a = levels[0]; a.width > 1 || a.height > 1;) { const w = Math.max(1, a.width >> 1), h = Math.max(1, a.height >> 1), d = new Uint8Array(w * h * 4), s = a.raw ?? a.data, fx = a.width > 1 ? 1 : 0, fy = a.height > 1 ? a.width : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4, i = ((fy ? y * 2 : 0) * a.width + (fx ? x * 2 : 0)) * 4; let r = 0, gr = 0, b = 0, al = 0; for (const j of [i, i + fx * 4, i + fy * 4, i + fx * 4 + fy * 4]) { const v = s[j + 3] + .5; r += s[j] * v; gr += s[j + 1] * v; b += s[j + 2] * v; al += v; } d[o] = r / al; d[o + 1] = gr / al; d[o + 2] = b / al; d[o + 3] = al / 4; }
    const out = d.slice(); if (w >= parts) for (let k = 0; k < parts; k++) { const n = count(d, w, h, k); let s2 = 0, q = 255; while (q > 1 && s2 + hist[q] < share[k] * n) s2 += hist[q--]; const f = Math.min(4, cut * 255 / q); for (let y = 0; y < h; y++) for (let x = k * w / parts | 0; x < ((k + 1) * w / parts | 0); x++) { const o = (y * w + x) * 4 + 3; out[o] = Math.min(255, d[o] * f); } }
    levels.push(a = { data: out, raw: d, width: w, height: h }); }
  const t = new THREE.DataTexture(base, S, T); t.mipmaps = levels.map(({ data, width, height }) => ({ data, width, height })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 1 : 4; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
export const TWIGS = [[130, 362, 312, 356, 165, 350], [432, 412, 300, 354, 145, 350], [450, 34, 268, 308, 145, 302], [22, 40, 226, 250, 110, 244]]; // x, y, w, h in the picture, foot of the twig
/** Three pictures side by side: a spray of leaves, a whole broadleaf tree for the distance (bare in winter), a whole Scots pine. */
export function leafTexture(low) {
  const S = low ? 256 : 512, c = document.createElement('canvas'); c.width = S * 3; c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), r = createRng(77); g.scale(S / 512, S / 512); g.lineCap = 'round';
  const leaf = (x, y, l, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${240 * k | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(-l * .1, -l * .72, l, 0); g.quadraticCurveTo(-l * .1, l * .72, -l, 0); g.fill(); g.strokeStyle = `rgba(0,0,0,.18)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-l, 0); g.lineTo(l * .8, 0); g.stroke(); g.restore(); };
  const stem = (x0, y0, x1, y1, w) => { g.strokeStyle = '#3a322b'; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  if (climate.snow) stem(256, 500, 256, 40, 5);
  for (let i = 0; i < 11; i++) { // twigs fan out from the foot, of uneven length: a ragged edge, no ball
    const a = -Math.PI / 2 + (i / 10 - .5) * 2.7 + (r() - .5) * .2, L = 190 + r() * 210 - 70 * Math.abs(i / 5 - 1), x0 = 256, y0 = 400, n = 15; let x = x0, y = y0, b = a; for (let j = 1; j <= n; j++) { const nx = x + Math.cos(b) * L / n, ny = y + Math.sin(b) * L / n; stem(x, y, nx, ny, 4 * (1 - j / n) + 1); x = nx; y = ny; b += (r() - .5) * .22; for (let k = 0; k < 2; k++) { const f = b + (k ? 1 : -1) * (.6 + r() * .7), l = 13 + r() * 12; leaf(Math.min(490, Math.max(22, x + Math.cos(f) * l)), Math.min(490, Math.max(22, y + Math.sin(f) * l)), l, f, .55 + .45 * r()); } }
  }
  // The whole tree, 512 pixels = 12 m
  g.save(); g.translate(512, 0); const tips = [], grow = (x, y, a, l, w, d) => { const nx = x + Math.cos(a) * l, ny = y + Math.sin(a) * l; stem(x, y, nx, ny, w); if (climate.snow && d < 4 && Math.abs(Math.cos(a)) > .35) { g.strokeStyle = 'rgba(214,222,234,.8)'; g.lineWidth = Math.max(1, w * .45); g.beginPath(); g.moveTo(x, y - w * .35); g.lineTo(nx, ny - w * .35); g.stroke(); } if (!d) { tips.push([nx, ny]); return; } if (d < 3) tips.push([nx, ny]); for (let i = 0; i < (d > 3 ? 4 : 3); i++) grow(nx, ny, a + (r() - .5) * (d > 3 ? 1.9 : 1.5), l * (.6 + r() * .2), w * .6, d - 1); };
  grow(256, 512, -Math.PI / 2, 135, 15, 4);
  if (!climate.snow) for (const [x, y] of tips.sort((a, b) => b[1] - a[1])) for (let i = 0; i < (climate.season === 'autumn' ? 5 : 8); i++) { const a = r() * 6.283, d = 26 * Math.sqrt(r()), X = Math.min(500, Math.max(12, x + Math.cos(a) * d)), Y = Math.max(10, y + Math.sin(a) * d * .8); leaf(X, Y, 6 + r() * 5, r() * 6.283, (.40 + .60 * (1 - Y / 430)) * (.7 + .3 * r()) + .08); }
  g.restore(); g.save(); g.translate(1024, 0); const img = lookTexture('twigs').image, limb = [[262, 210], [205, 170], [318, 160], [240, 120], [290, 95], [262, 60], [175, 215], [350, 205], [225, 255]]; // pine: long bare trunk, high open crown
  for (const [w, y, c] of [[17, 512, '#4b3d33'], [13, 330, '#6a432c'], [9, 200, '#80492b']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(256, y); g.lineTo(262, y - (y > 500 ? 190 : 140)); g.stroke(); } for (const [x, y] of limb) stem(261, y + 45, x, y, 4);
  for (const [x, y] of limb) for (let i = 0; i < 17; i++) { const t = TWIGS[r() * 4 | 0], k = (26 + r() * 24) / t[3], a = -Math.PI / 2 + (r() - .5) * 3.6; g.save(); g.translate(x + (r() - .5) * 72, y + (r() - .5) * 26); g.rotate(a + Math.PI / 2); g.scale(k, k); g.drawImage(img, t[0], t[1], t[2], t[3], -t[4], -t[5], t[2], t[3]); if (r() < .4) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = climate.snow && r() < .7 ? 'rgba(214,222,234,.8)' : 'rgba(6,9,8,.45)'; g.fillRect(-t[4], -t[5], t[2], t[3]); } g.restore(); }
  g.restore(); return foliageTexture(g, 3, 0, low, .35, climate.snow ? [70, 66, 64] : [120, 120, 112]);
}
const FORMS = [{ trunk: 2.5, spread: 1.55, lift: .45, len: 2.3, seed: 7 }, { trunk: 3.7, spread: 1.25, lift: .8, len: 3.5, seed: 21, slim: .85 }, { trunk: 2.0, spread: 1.75, lift: .55, len: 2.3, seed: 40 }, { trunk: 8.2, spread: 1.9, lift: .5, len: 2.0, seed: 12, pine: true }]; // lime; beech, hornbeam and birch of the wood; oak, maple and chestnut; Scots pine
/** One form of tree: { wood, crown }. The crown hangs on the ends of the real branches. */
export function broadleaf(form, low) {
  const o = FORMS[form], bare = climate.snow && !o.pine, r = createRng(o.seed), P = [], N = [], U = [], C = [], I = [], tips = [], T = new THREE.Vector3(), B = new THREE.Vector3(), K = new THREE.Vector3(), DEPTH = o.pine ? 2 : bare ? 4 : 3;
  const tube = (a, dir, rings, n, tone) => { T.set(dir.y, -dir.x, .01).normalize(); T.addScaledVector(dir, -T.dot(dir)).normalize(); B.crossVectors(dir, T); const b = P.length / 3, side = 2 * Math.PI * rings[0][1];
    rings.forEach(([l, w], k) => { for (let i = 0; i <= n; i++) { const t = i / n * 6.2832, foot = k ? 1 : 1 + .22 * Math.sin(t * 3 + 1) * (rings.length > 2 ? 1 : 0); K.copy(T).multiplyScalar(Math.cos(t)).addScaledVector(B, Math.sin(t)); P.push(a.x + dir.x * l + K.x * w * foot, a.y + dir.y * l + K.y * w * foot, a.z + dir.z * l + K.z * w * foot); N.push(K.x, K.y, K.z); U.push(i / n * Math.max(1, Math.round(side / .35)) * .35, a.y + l); const snow = bare && rings.length < 3 && K.y > .45; const red = o.pine ? Math.min(1, Math.max(0, (a.y + dir.y * l - 4) / 3)) : 0; C.push(...(snow ? [.50, .54, .60] : red ? [tone[0] + (.200 - tone[0]) * red, tone[1] + (.098 - tone[1]) * red, tone[2] + (.050 - tone[2]) * red] : tone)); } });
    for (let k = 1; k < rings.length; k++) for (let i = 0; i < n; i++) { const p = b + (k - 1) * (n + 1) + i, q = p + n + 1; I.push(p, p + 1, q, p + 1, q + 1, q); } };
  const limb = (from, dir, len, w, d) => {
    if (d === DEPTH) tube(from, dir, [[0, w * 1.9], [.16, w * 1.42], [.5, w * 1.12], [len * .6, w * (o.pine ? .82 : .92)], [len, w * (o.pine ? .5 : .74)]], 8, [.075, .062, .050]); else tube(from, dir, [[-w * .4, w], [len, w * .6]], d > 1 ? 6 : d ? 4 : 3, d > 1 ? [.065, .054, .045] : [.05, .042, .036]);
    const end = from.clone().addScaledVector(dir, len); if (d < DEPTH - 1) tips.push(end); if (!d) return; const n = d === DEPTH ? 4 : 3, a0 = r() * 6.283;
    for (let i = 0; i < n; i++) { const a = a0 + (i + (r() - .5) * .5) / n * 6.283, k = o.spread * (.35 + .35 * r()); limb(end, dir.clone().add(new THREE.Vector3(Math.cos(a) * k, o.lift * (.3 + r() * .5), Math.sin(a) * k)).normalize(), (d === DEPTH ? o.len : len) * (.62 + r() * .2), w * (d === DEPTH ? .5 : .58), d - 1); }
  };
  limb(new THREE.Vector3(), new THREE.Vector3((r() - .5) * .08, 1, (r() - .5) * .08).normalize(), o.trunk, .165 * (o.slim ?? 1), DEPTH); const wood = pack(P, N, U, C, I); if (bare) return { wood };
  const box = new THREE.Box3().setFromPoints(tips), mid = box.getCenter(new THREE.Vector3()), half = box.getSize(new THREE.Vector3()).multiplyScalar(.5).addScalar(.6), n = (low ? 84 : 170) * (o.pine ? .62 : climate.season === 'autumn' ? .74 : climate.season === 'spring' ? .86 : 1) | 0, X = new THREE.Vector3(), Y = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Vector3(); mid.y -= half.y * .35;
  for (const a of [P, N, U, C, I]) a.length = 0;
  for (let i = 0; i < n; i++) { // sprays point outwards and droop a little; dark inside and below
    const tip = tips[i * 7 % tips.length], inside = i % 4 === 0 ? .15 + r() * .4 : 0; Q.copy(tip).lerp(mid, inside).add(D.set(r() - .5, (r() - .5) * (o.pine ? .4 : .8), r() - .5).multiplyScalar(o.pine ? 1.5 : 1.1)); D.copy(Q).sub(mid).divide(half); const far = Math.min(1, D.length()); D.normalize();
    Y.copy(D).add(X.set(r() - .5, r() * .7 - .45, r() - .5).multiplyScalar(1.3)).normalize(); X.set(r() - .5, r() - .5, r() - .5).cross(Y).normalize(); const s = (low ? .98 : .78) + r() * .42, l = (.42 + .58 * far) * (.70 + .36 * Math.max(0, D.y + .35)) * (.82 + .3 * r()), b = P.length / 3, side = K.crossVectors(X, Y);
    for (const [u, v] of [[-1, -.55], [1, -.55], [1, 1.25], [-1, 1.25]]) { const f = Math.abs(u) * .22 * s; P.push(Q.x + X.x * u * s + Y.x * v * s - side.x * f, Q.y + X.y * u * s + Y.y * v * s - side.y * f, Q.z + X.z * u * s + Y.z * v * s - side.z * f); N.push(D.x + X.x * u * .25, D.y + .30 + X.y * u * .25, D.z + X.z * u * .25); U.push((u * .5 + .5) * (o.pine ? .5 : 1 / 3), 1 - (v + .55) / 1.8); C.push(l, l, l); } I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return { wood, crown: pack(P, N, U, C, I) };
}
export const pack = (P, N, U, C, I) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex([...I]); return g; };
/** Two or three crossed cards with the picture of a whole tree. Normals turn outwards, so one side catches the moon and the other stays dark. */
export function cards(n, H, W, u0, u1, light) {
  const P = [], N = [], U = [], C = [], I = [];
  for (let k = 0; k < n; k++) { const a = k * Math.PI / n + .3, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; for (const y of [0, .5, 1]) for (const e of [-1, 0, 1]) { P.push(c * W * e, y * H, s * W * e); N.push(c * e * .85 - s * .25, .30 + .25 * y, s * e * .85 + c * .25); U.push(u0 + (u1 - u0) * (e * .5 + .5), .995 - y * .99); const l = light * (.5 + .5 * y) * (e ? 1 : .8); C.push(l, l, l); } for (const o of [0, 1, 3, 4]) I.push(b + o, b + o + 1, b + o + 4, b + o, b + o + 4, b + o + 3); }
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
