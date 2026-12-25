import { climate } from '../core/climate.js';
import { pushBox, pushRound } from '../core/push.js';
import { CLEARINGS } from './places.js';
import { createRng } from '../core/rng.js';
import * as THREE from 'three';
import { lookTexture, surface } from './look-materials.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const hash = (x, z, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };

// Drawn once from photographed fir twigs: left half a whole branch seen from above, right half a whole tree for the distance.
const TWIGS = [[130, 362, 312, 356, 165, 350], [432, 412, 300, 354, 145, 350], [450, 34, 268, 308, 145, 302], [22, 40, 226, 250, 110, 244]]; // x, y, w, h in the picture, foot of the twig
function spruceTexture(low) {
  const S = low ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); g.scale(S / 1024, S / 1024); const r = createRng(11), img = lookTexture('twigs').image;
  const white = document.createElement('canvas'); white.width = white.height = 768; { const w = white.getContext('2d'); w.drawImage(img, 0, 0, 768, 768); w.globalCompositeOperation = 'source-atop'; w.fillStyle = '#d5dce6'; w.fillRect(0, 0, 768, 768); }
  // One twig from (x, y) in direction a, l pixels long, with snow lying along its middle
  const twig = (x, y, a, l, shade, snow) => { if (!climate.snow) snow = 0; const t = TWIGS[r() * 4 | 0], k = l / t[3]; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.scale(k * (r() < .5 ? -1 : 1), k); g.filter = 'none'; g.drawImage(img, t[0], t[1], t[2], t[3], -t[4], -t[5], t[2], t[3]);
    if (shade > 0) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(6,9,8,${shade})`; g.fillRect(-t[4], -t[5], t[2], t[3]); g.globalCompositeOperation = 'source-over'; }
    if (snow > 0) { g.beginPath(); for (let i = 0; i < 9; i++) { const q = r(), px = (r() - .5) * t[2] * .75 * q, py = -t[5] * (.12 + .8 * q) + (r() - .5) * 30; g.moveTo(px + 40, py); g.ellipse(px, py, (16 + r() * 40) * snow, (12 + r() * 34) * snow, r() * 3, 0, 7); } g.clip(); g.globalAlpha = .92; g.drawImage(white, t[0], t[1], t[2], t[3], -t[4], -t[5], t[2], t[3]); } g.restore(); };
  // Branch: stem from the bottom to the top of the left half
  const stem = (x0, y0, x1, y1, w) => { g.strokeStyle = '#2a211b'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  stem(256, 1020, 256, 90, 9);
  for (let i = 0; i < 17; i++) { const y = 1000 - i * 52, w = 215 * Math.min(1, (i + 2.4) / 6) * (1 - (i / 17) ** 2.4) + 26; for (const d of [-1, 1]) { const x1 = 256 + d * w, y1 = y - w * .55; stem(256, y, x1, y1, 3.5); const n = Math.max(2, Math.round(w / 34)); for (let j = 0; j < n; j++) { const f = (j + .4) / n; twig(256 + d * w * f, y - w * .55 * f, Math.atan2(-.55, d) + (r() - .5) * 1.5, 96 + r() * 46, .28 * (1 - f), 1); } twig(x1 - d * 20, y1 + 11, Math.atan2(-.62, d), 104, 0, 1); } }
  for (let i = 0; i < 9; i++) twig(256, 960 - i * 100, -Math.PI / 2 + (r() - .5) * .5, 130, 0, 1);
  // Distant tree: branches hang over each other from bottom to top, dark near the trunk
  stem(768, 1015, 768, 60, 11);
  for (let i = 44; i >= 0; i--) { const t = i / 44, y = 36 + t * 900, w = 12 + t ** .82 * 212 * (.80 + .28 * r()); for (const d of [-1, 1]) for (let f = .15; f <= 1; f += Math.max(.10, 22 / w)) twig(768 + d * w * f * .86, y + w * .26 * f, Math.PI / 2 - d * (1.32 - .30 * t) + (r() - .5) * .6, Math.min(58 + 46 * t, 20 + w * .62), .72 * (1 - f) + .10, f > .3 ? 1.25 : .5); if (i % 3 === 0) twig(768 + (r() - .5) * w * .6, y + 14, Math.PI / 2 + (r() - .5) * .9, 62, .3, 1.2); }
  twig(768, 66, -Math.PI / 2, 62, 0, .8);
  // Colour under the clear pixels, or the edges turn black in the distance
  const q = g.getImageData(0, 0, S, S), d = q.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = 62; d[i + 1] = 70; d[i + 2] = 66; d[i + 3] = 0; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), S, S); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = low ? 1 : 4; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// Whorls of branches, each a folded card that arches down under its snow. v runs from the trunk to the tip; row 0 of the texture is the tip.
function conifer(layers, per) {
  const P = [], N = [], U = [], C = [], I = [], H = 13; const r = createRng(5 + layers);
  for (let k = 0; k < layers; k++) {
    const t = k / (layers - 1), n = k > layers - 3 ? 5 : per, top = k > layers - 3 ? .55 : 0; // the leader stands up
    for (let i = 0; i < n; i++) {
      const y = 1.3 + (t + (r() - .5) / layers) * (H - 2.2), L = (3.3 * (1 - t) ** .86 + .5) * (.72 + r() * .45), a = (i + (k % 2) * .5 + r() * .55) / n * 6.283, cx = Math.cos(a), cz = Math.sin(a), w = L * (top ? .13 : .36), rise = .30 * t - .12 + top * 1.1 + (r() - .5) * .2, sag = .30 + .22 * (1 - t) + r() * .12, b = P.length / 3;
      for (const v of [0, .45, 1]) { const d = .05 + L * v * (1 - .06 * v), Y = y + L * (rise * v - sag * v * v); for (const e of [-1, 0, 1]) { const o = w * e * (v ? 1 : .55); P.push(cx * d - cz * o, Y - Math.abs(e) * .42 * w * (v ? 1 : .5), cz * d + cx * o); N.push(cx * .5 - cz * e * .45, .8, cz * .5 + cx * e * .45); U.push(.25 + e * (top ? .10 : .245), 1 - (top ? .45 + v * .54 : .02 + v * .97)); const s = .42 + .58 * Math.min(1, v * 1.5); C.push(s, s, s); } }
      for (const o of [0, 3]) for (const q of [0, 1]) I.push(b + o + q, b + o + q + 1, b + o + q + 3, b + o + q + 1, b + o + q + 4, b + o + q + 3);
    }
  }
  const trunk = new THREE.CylinderGeometry(.03, .17, H - 1.0, 6, 1, true).translate(0, H / 2 - .5, 0), b = P.length / 3, q = trunk.attributes; for (let i = 0; i < q.position.count; i++) { P.push(q.position.getX(i), q.position.getY(i), q.position.getZ(i)); N.push(q.normal.getX(i), 0, q.normal.getZ(i)); U.push(.25, .5); C.push(.8, .7, .6); } for (const i of trunk.index.array) I.push(b + i);
  return pack(P, N, U, C, I);
}
function shrub() { // evergreen bush under snow, waist to shoulder high
  const P = [], N = [], U = [], C = [], I = [], r = createRng(23);
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, e = .15 + r() * 1.25, L = .55 + r() * .35, w = .30, dx = Math.cos(a) * Math.cos(e), dy = Math.sin(e), dz = Math.sin(a) * Math.cos(e), sx = -Math.sin(a), sz = Math.cos(a), ox = (r() - .5) * .5, oz = (r() - .5) * .5, b = P.length / 3;
    for (const [v, y] of [[0, 0], [1, .06]]) for (const s of [-1, 1]) { P.push(ox + dx * L * v + sx * w * s, .10 + dy * L * 1.25 * v + y, oz + dz * L * v + sz * w * s); N.push(dx * .6, .8, dz * .6); U.push(.25 + s * .235, 1 - (.25 + v * .73)); const k = .35 + .6 * v; C.push(k, k, k); } I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  return pack(P, N, U, C, I);
}
const pack = (P, N, U, C, I) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(I); return g; };
function farConifer() {
  const P = [], N = [], U = [], C = [], I = [], H = 13, W = 3.3;
  for (let k = 0; k < 2; k++) { const a = k * 1.5708, c = Math.cos(a) * W, s = Math.sin(a) * W, b = P.length / 3; for (const [e, y] of [[-1, 0], [1, 0], [1, H], [-1, H]]) { P.push(c * e, y, s * e); N.push(c * e * .12, .8, s * e * .12); U.push(.75 + e * .245, y ? .01 : .99); const l = climate.snow ? .9 : .6; C.push(l, l, l); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  return pack(P, N, U, C, I);
}
function broadleaf() {
  const parts = []; let s = 7; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const limb = (from, dir, len, r, depth) => {
    const g = new THREE.CylinderGeometry(r * 0.62, r, len, depth > 1 ? 5 : 3, 1, true).translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)).translate(from.x, from.y, from.z); parts.push(paint(g, depth > 1 ? '#3a322b' : '#4a443f'));
    if (!depth) return; const end = from.clone().addScaledVector(dir, len);
    for (let i = 0; i < 3; i++) { const d = dir.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() * 0.35, rnd() - 0.5).multiplyScalar(1.7)).normalize(); limb(end, d, len * (0.60 + rnd() * 0.2), r * 0.58, depth - 1); }
  };
  limb(new THREE.Vector3(), new THREE.Vector3(0.03, 1, 0).normalize(), 3.4, 0.17, 4); const g = mergeGeometries(parts); g.computeVertexNormals(); const n = g.attributes.normal, c = g.attributes.color; for (let i = 0; i < n.count; i++) if (climate.snow && n.getY(i) > .45) c.setXYZ(i, .50, .54, .60); return g; // snow on the upper side of the limbs
}
// Leaves: folded cards around the crown, drawn with the same matrices as the bare tree.
const LEAVES = ['#dcd6d2', '#ffffff']; // the colour comes per tree
function leafTexture(low) {
  const S = low ? 256 : 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = createRng(77); g.scale(S / 512, S / 512);
  g.strokeStyle = '#3a322b'; g.lineWidth = 4; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(256, 500); g.quadraticCurveTo(256 + (r() - .5) * 120, 300, 256 + (r() - .5) * 420, 60 + r() * 240); g.stroke(); }
  for (let i = 0; i < 300; i++) { const a = r() * 6.283, d = r() ** .6 * 240, x = 256 + Math.cos(a) * d, y = 246 + Math.sin(a) * d, l = 13 + r() * 15, k = .55 + r() * .45; g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.fillStyle = `rgb(${255 * k | 0},${255 * k | 0},${235 * k | 0})`; g.beginPath(); g.moveTo(-l, 0); g.quadraticCurveTo(0, -l * .75, l, 0); g.quadraticCurveTo(0, l * .75, -l, 0); g.fill(); g.restore(); }
  const q = g.getImageData(0, 0, S, S), d = q.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) { d[i] = d[i + 1] = d[i + 2] = 150; d[i + 3] = 0; }
  const t = new THREE.DataTexture(new Uint8Array(d.buffer.slice(0)), S, S); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const CLUMPS = [[0, 8.6, 0, 1.7], [1.5, 7.2, .6, 1.6], [-1.4, 7.0, .9, 1.7], [.3, 6.6, -1.6, 1.6], [2.3, 5.6, -.8, 1.2], [-2.2, 5.5, -.9, 1.3], [-.4, 5.7, 2.1, 1.3], [.9, 9.4, -.6, 1.1]]; // x, y, z, radius
function crown(low) {
  const P = [], N = [], U = [], C = [], I = [], r = createRng(31), tones = LEAVES.map((h) => new THREE.Color(h)), n = (low ? 72 : 150) * (climate.season === 'autumn' ? .62 : climate.season === 'spring' ? .8 : 1) | 0, X = new THREE.Vector3(), Y = new THREE.Vector3(), D = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const [mx, my, mz, mr] = CLUMPS[i % CLUMPS.length], a = i * 2.39996, h = 1 - 2 * r(), q = Math.sqrt(1 - h * h), k = .7 + r() * .3; D.set(Math.cos(a) * q, h, Math.sin(a) * q); const cx = mx + D.x * mr * k, cy = my + D.y * mr * .85 * k, cz = mz + D.z * mr * k, s = .62 + r() * .5, tone = tones[0].clone().lerp(tones[1], r()).multiplyScalar((.55 + .45 * k) * (.78 + .22 * h));
    X.set(r() - .5, r() - .5, r() - .5).cross(D).normalize(); Y.copy(D).cross(X).normalize().lerp(D, r() * .8 - .4).normalize(); const b = P.length / 3;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(cx + (X.x * u + Y.x * v) * s, cy + (X.y * u + Y.y * v) * s, cz + (X.z * u + Y.z * v) * s); N.push(D.x * .8, D.y * .8 + .45, D.z * .8); U.push(u * .5 + .5, .5 - v * .5); C.push(tone.r, tone.g, tone.b); } I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return pack(P, N, U, C, I);
}
function parkedCar() {
  const body = new THREE.Shape(); [[-2.1, .32], [-2.15, .78], [-1.95, .92], [-1.5, .98], [-.95, 1.42], [.75, 1.44], [1.35, .98], [2.0, .88], [2.12, .7], [2.1, .32]].forEach(([x, y], i) => (i ? body.lineTo(x, y) : body.moveTo(x, y)));
  const top = new THREE.Shape(); [[-1.95, .93], [-1.45, 1.10], [-.93, 1.56], [.72, 1.58], [1.36, 1.10], [2.0, .96], [1.9, .86], [-1.9, .9]].forEach(([x, y], i) => (i ? top.lineTo(x, y) : top.moveTo(x, y)));
  const win = new THREE.Shape(); [[-1.32, .98], [-.88, 1.36], [.68, 1.38], [1.14, .98]].forEach(([x, y], i) => (i ? win.lineTo(x, y) : win.moveTo(x, y)));
  const ex = (s, w, b) => new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: !!b, bevelSize: b, bevelThickness: b, bevelSegments: 2 }).translate(0, 0, -w / 2), parts = [paint(ex(body, 1.62, .06), '#ffffff'), ...(climate.snow ? [paint(ex(top, 1.5, .05), '#c3ccd8')] : []), paint(ex(win, 1.77, 0), '#0a0d12')];
  for (const x of [-1.32, 1.32]) for (const z of [-.8, .8]) parts.push(paint(new THREE.CylinderGeometry(.32, .32, .2, 12).rotateX(Math.PI / 2).translate(x, .32, z), '#0c0c0d'));
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g;
}
function lamp() {
  const parts = [paint(new THREE.CylinderGeometry(.045, .075, 6.2, 6).translate(0, 3.1, 0), '#4b5157'), paint(new THREE.CylinderGeometry(.03, .03, 1.2, 5).rotateZ(Math.PI / 2).translate(.55, 6.15, 0), '#4b5157'), paint(new THREE.BoxGeometry(.62, .10, .24).translate(1.2, 6.12, 0), '#33383d'), paint(new THREE.BoxGeometry(.56, .06, .22).translate(1.2, 6.2, 0), climate.snow ? '#c5cedb' : '#33383d')];
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g;
}
export function createProps(ctx, terrain, data) {
  const q = ctx.quality.name, HERO = { low: 16, medium: 34, high: 55 }[q], THINGS = { low: 170, medium: 330, high: 560 }[q], R = { low: 130, medium: 260, high: 420 }[q], near = { low: 40, medium: 72, high: 130 }[q], CAP = { low: 1600, medium: 7000, high: 16000 }[q];
  const mat = surface('planks', { vertexColors: true, roughness: .95, side: THREE.DoubleSide, tile: .8 }), carMat = surface('snow', { vertexColors: true, roughness: .35, metalness: .15, snow: .95 });
  const needle = new THREE.MeshStandardMaterial({ map: spruceTexture(q === 'low'), vertexColors: true, alphaTest: .30, side: THREE.DoubleSide, roughness: 1, color: climate.snow ? '#ffffff' : '#8fa07c' });
  needle.onBeforeCompile = (m) => { m.fragmentShader = m.fragmentShader.replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\n{ float d = length(vViewPosition); if (d < 2.6 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.99, 78.23))) * 43758.5) > smoothstep(0.9, 2.6, d)) discard; }').replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); }; // no flip on back faces
  const inst = (g, m, n, shadow) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; ctx.scene.add(o); return o; };
  const T = { hero: inst(conifer(q === 'low' ? 15 : 19, q === 'low' ? 6 : 8), needle, 260, true), con: inst(conifer(q === 'low' ? 13 : 15, 6), needle, Math.min(CAP, 2600), true), leaf: inst(broadleaf(), mat, Math.min(CAP, 900), true), far: inst(farConifer(), needle, CAP, false) };
  const green = climate.snow ? null : inst(crown(q === 'low'), Object.assign(needle.clone(), { color: new THREE.Color('#ffffff'), map: leafTexture(q === 'low'), alphaTest: .35, onBeforeCompile: needle.onBeforeCompile }), Math.min(CAP, 900), true); if (green) green.instanceMatrix = T.leaf.instanceMatrix; // the same trees
  const bushes = inst(shrub(), needle, 1500, true), chunkBushes = new Map(), cars = inst(parkedCar(), carMat, 900, true), lamps = inst(lamp(), mat, 1400, false);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), chunkCars = new Map(), chunkLamps = new Map(), col = new THREE.Color();
  const paints = ['#7c8288', '#23272c', '#8c1d1d', '#1d3553', '#c9ccd0', '#4d5a4c', '#5b5148'];
  const roadCells = new Set(); const cellKey = (x, z) => ((x + 9000) / 4 | 0) * 65536 + ((z + 9000) / 4 | 0);
  const tones = { spring: ['#6f9440', '#86a84a'], summer: ['#4c6a2c', '#5f7a35', '#55702a'], autumn: ['#a8642a', '#b98b34', '#8f3f22', '#7c7a34'] }[climate.season] ?? ['#ffffff']; // every tree has its own; in April some are in blossom
  let tx = 1e9, tz = 1e9, dirty = false;
  function set(mesh, i, x, y, z, a, sx, sy = sx) { M.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, a), S.set(sx, sy, sx)); mesh.setMatrixAt(i, M); }
  function plant(p) {
    tx = p.x; tz = p.z; const G = 6.5; let a = 0, b = 0, c = 0, h0 = 0;
    const i0 = Math.floor((p.x - R) / G), i1 = Math.ceil((p.x + R) / G), j0 = Math.floor((p.z - R) / G), j1 = Math.ceil((p.z + R) / G);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const h = hash(i, j), x = (i + hash(i, j, 1)) * G, z = (j + hash(i, j, 2)) * G, d = Math.hypot(x - p.x, z - p.z); if (d > R) continue; if (d < 1.2 || CLEARINGS.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r)) continue;
      const cover = terrain.coverAt(x, z); if (!(cover === 3 ? h < .80 : cover === 6 ? h < .16 : cover === 1 ? h < .035 : false)) continue;
      if (roadCells.has(cellKey(x, z)) || data.buildingAt(x, z)) continue;
      const pine = hash(i, j, 3) < (cover === 3 ? .66 : .3), s = (.72 + hash(i, j, 4) * .75) * (cover === 3 ? 1.15 : .8), y = terrain.heightAt(x, z) - .15, r = h * 40;
      if (d < HERO && pine && h0 < 260) set(T.hero, h0++, x, y, z, r, s); else if (d < near && pine && a < T.con.instanceMatrix.count) set(T.con, a++, x, y, z, r, s); else if (!pine && d < near && b < T.leaf.instanceMatrix.count) { if (green) green.setColorAt(b, col.set(climate.season === 'spring' && hash(i, j, 5) < .4 ? '#ffe6ea' : tones[hash(i, j, 6) * tones.length | 0])); set(T.leaf, b++, x, y, z, r, s * 1.15); } else if (pine && c < CAP) set(T.far, c++, x, y, z, r, s);
    }
    T.hero.count = h0; T.con.count = a; T.leaf.count = b; if (green) { green.count = b; if (green.instanceColor) green.instanceColor.needsUpdate = true; } T.far.count = c; for (const m of Object.values(T)) m.instanceMatrix.needsUpdate = true; things(p);
  }
  function things(p) { // cars and street lamps near the player
    const fill = (mesh, map, cap, reach = THINGS) => { let i = 0; for (const l of map.values()) for (const o of l) if (i < cap && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < reach * reach) { M.compose(V.set(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.a), S.setScalar(o.s ?? 1)); mesh.setMatrixAt(i, M); if (o.c) mesh.setColorAt(i, col.set(o.c)); i++; } mesh.count = i; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; };
    fill(cars, chunkCars, 900); fill(lamps, chunkLamps, 1400); fill(bushes, chunkBushes, 1500, q === 'low' ? 45 : 120);
  }
  function flush(p) { dirty = false; if (p) plant(p); else things({ x: tx, z: tz }); }
  return {
    trees: T, all: [...Object.values(T), ...(green ? [green] : []), bushes, cars, lamps], flush,
    collide(pos, radius) { // trunks only, near trees; parked cars and lamp posts
      for (const l of chunkCars.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 4 && Math.abs(o.z - pos.z) < 4) pushBox(pos, radius, o, Math.cos(o.a), -Math.sin(o.a), 2.15, .86);
      for (const l of chunkLamps.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 1 && Math.abs(o.z - pos.z) < 1) pushRound(pos, radius, o, .08);
      for (const [m, tr] of [[T.hero, .22], [T.con, .22], [T.leaf, .2]]) { const e = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const dx = pos.x - e[i * 16 + 12], dz = pos.z - e[i * 16 + 14], k = radius + tr; if (dx > k || dx < -k || dz > k || dz < -k) continue; const d = Math.hypot(dx, dz) || .001; if (d < k) { pos.x += dx / d * (k - d); pos.z += dz / d * (k - d); } } }
      return pos;
    },
    addChunk(key, c, d) {
      const L = [], K = [];
      for (const r of d.roads) {
        let run = hash(r.pts[0][0], r.pts[0][1]) * 20, lampAt = 12 + run;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
          for (let s = 0; s <= l; s += 2) for (let w = -r.width / 2 - 1; w <= r.width / 2 + 1; w += 2) roadCells.add(cellKey(ax + ux * s - uz * w, az + uz * s + ux * w));
          if (r.cls === 0 && r.lit) {
            while (lampAt < l) { const o = r.width / 2 + .8, x = ax + ux * lampAt - uz * o, z = az + uz * lampAt + ux * o; if (!data.buildingAt(x, z)) L.push({ x, z, y: terrain.heightAt(x, z), a: Math.atan2(-ux, -uz) }); lampAt += 34; }
            lampAt -= l;
            if (r.width < 7) for (let s = 3; s < l - 3; s += 6.2) { const h = hash((ax + s) * 3, az * 3 + s, 5); if (h > .20) continue; const o = r.width / 2 - .1, x = ax + ux * s + uz * o, z = az + uz * s - ux * o; if (!data.buildingAt(x, z)) K.push({ x, z, y: terrain.heightAt(x, z) + .1, a: Math.atan2(-uz, ux) + (h > .1 ? Math.PI : 0), c: paints[(h * 35 | 0) % paints.length] }); }
          }
        }
      }
      const B = []; // bushes along some house walls, clear of roads and doors
      for (const b of d.buildings) { if (b.cls !== 1) continue; const p = b.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const l = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]); if (l < 5 || hash(p[i][0] * 10, p[i][1] * 10, 7) > .42) continue; const ux = (p[i][0] - p[j][0]) / l, uz = (p[i][1] - p[j][1]) / l;
        for (let s = 1; s < l - 1; s += .85) { const h = hash((p[j][0] + ux * s) * 20, (p[j][1] + uz * s) * 20, 9); if (h > .62) continue; const x = p[j][0] + ux * s - uz * -(.9 + h * .5), z = p[j][1] + uz * s + ux * -(.9 + h * .5); if (roadCells.has(cellKey(x, z)) || CLEARINGS.some(([a, c, r]) => (x - a) ** 2 + (z - c) ** 2 < r * r) || data.buildingAt(x, z)) continue; B.push({ x, z, y: terrain.heightAt(x, z) - .05, a: h * 60, s: .75 + h * .9 }); } } }
      chunkBushes.set(key, B);
      chunkLamps.set(key, L); chunkCars.set(key, K); dirty = true;
    },
    removeChunk(key) { chunkBushes.delete(key); chunkLamps.delete(key); chunkCars.delete(key); dirty = true; },
    update(dt, t, p) { if (dirty) flush(null); if (Math.hypot(p.x - tx, p.z - tz) > (q === 'low' ? 22 : 35)) plant(p); },
    lampList: () => [...chunkLamps.values()].flat(),
  };
}
