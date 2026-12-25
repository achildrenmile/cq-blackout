import { climate } from '../core/climate.js';
import { pushBox, pushRound } from '../core/push.js';
import { inYard } from './look-ground.js';
import { CLEARINGS } from './places.js';
import { createRng } from '../core/rng.js';
import * as THREE from 'three';
import { lookTexture, surface } from './look-materials.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCars } from './cars.js';
import { createGrass } from './grass.js';
import { FAR_UV, PINE, TWIGS, banded, barkMaterial, broadleaf, cards, foliageTexture, leafTexture, leafy, pack, picked, tall, treeUniforms } from './trees.js';
const hash = (x, z, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };

// Drawn once from photographed fir twigs: left half a whole branch seen from above, right half a whole tree for the distance.
export function spruceTexture(low) {
  const S = low ? 512 : 1024, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S / 1024, S / 1024); const r = createRng(11), img = lookTexture('twigs').image;
  const white = TWIGS.map((t) => { const k = document.createElement('canvas'); k.width = t[2]; k.height = t[3]; const w = k.getContext('2d', { willReadFrequently: true }); w.drawImage(img, t[0], t[1], t[2], t[3], 0, 0, t[2], t[3]); w.globalCompositeOperation = 'source-atop'; w.fillStyle = '#d5dce6'; w.fillRect(0, 0, t[2], t[3]); return g.createPattern(k, 'no-repeat'); });
  // One twig from (x, y) in direction a, l pixels long, with snow lying along its middle
  const twig = (x, y, a, l, shade, snow) => { if (!climate.snow) snow = 0; const n = r() * 4 | 0, t = TWIGS[n], k = l / t[3]; g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2); g.scale(k * (r() < .5 ? -1 : 1), k); g.filter = 'none'; g.drawImage(img, t[0], t[1], t[2], t[3], -t[4], -t[5], t[2], t[3]);
    if (shade > 0) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(6,9,8,${shade})`; g.fillRect(-t[4], -t[5], t[2], t[3]); g.globalCompositeOperation = 'source-over'; }
    if (snow > 0) { g.translate(-t[4], -t[5]); g.beginPath(); for (let i = 0; i < 9; i++) { const q = r(), px = t[4] + (r() - .5) * t[2] * .75 * q, py = t[5] - t[5] * (.12 + .8 * q) + (r() - .5) * 30; g.moveTo(px + 40, py); g.ellipse(px, py, (16 + r() * 40) * snow, (12 + r() * 34) * snow, r() * 3, 0, 7); } g.globalAlpha = .92; g.fillStyle = white[n]; g.fill(); } g.restore(); };
  // Branch: stem from the bottom to the top of the left half
  const stem = (x0, y0, x1, y1, w) => { g.strokeStyle = '#2a211b'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  stem(256, 1020, 256, 90, 9);
  for (let i = 0; i < 17; i++) { const y = 1000 - i * 52, w = 215 * Math.min(1, (i + 2.4) / 6) * (1 - (i / 17) ** 2.4) + 26; for (const d of [-1, 1]) { const x1 = 256 + d * w, y1 = y - w * .55; stem(256, y, x1, y1, 3.5); const n = Math.max(2, Math.round(w / 34)); for (let j = 0; j < n; j++) { const f = (j + .4) / n; twig(256 + d * w * f, y - w * .55 * f, Math.atan2(-.55, d) + (r() - .5) * 1.5, 96 + r() * 46, .28 * (1 - f), 1); } twig(x1 - d * 20, y1 + 11, Math.atan2(-.62, d), 104, 0, 1); } }
  for (let i = 0; i < 9; i++) twig(256, 960 - i * 100, -Math.PI / 2 + (r() - .5) * .5, 130, 0, 1);
  // Distant tree: branches hang over each other from bottom to top, dark near the trunk
  stem(768, 1015, 768, 60, 11);
  for (let i = 44; i >= 0; i--) { const t = i / 44, y = 36 + t * 900, w = 12 + t ** .82 * 212 * (.80 + .28 * r()); for (const d of [-1, 1]) for (let f = .15; f <= 1; f += Math.max(.10, 22 / w)) twig(768 + d * w * f * .86, y + w * .26 * f, Math.PI / 2 - d * (1.32 - .30 * t) + (r() - .5) * .6, Math.min(58 + 46 * t, 20 + w * .62), .72 * (1 - f) + .10, f > .3 ? 1.25 : .5); if (i % 3 === 0) twig(768 + (r() - .5) * w * .6, y + 14, Math.PI / 2 + (r() - .5) * .9, 62, .3, 1.2); }
  twig(768, 66, -Math.PI / 2, 62, 0, .8);
  return { map: foliageTexture(g, 2, 0, low, .30, [62, 70, 66]), canvas: c };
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
function lamp() {
  const parts = [paint(new THREE.CylinderGeometry(.045, .075, 6.2, 6).translate(0, 3.1, 0), '#4b5157'), paint(new THREE.CylinderGeometry(.03, .03, 1.2, 5).rotateZ(Math.PI / 2).translate(.55, 6.15, 0), '#4b5157'), paint(new THREE.BoxGeometry(.62, .10, .24).translate(1.2, 6.12, 0), '#33383d'), paint(new THREE.BoxGeometry(.56, .06, .22).translate(1.2, 6.2, 0), climate.snow ? '#c5cedb' : '#33383d')];
  const g = mergeGeometries(parts); g.computeVertexNormals(); return g;
}
// What grows here (sources in docs/assets.md): the Föhrenkogel is a mixed wood, Scots pine and oak with hornbeam on the dry sunny side, beech and spruce on the shady one.
// form: 0 lime, 1 tall in the wood (oaks and maples take it there), 2 round, 3 pine, 4 birch; bark: factor on brown bark, high values are white birch.
const KINDS = {
  pine: { form: 3, bark: [1.05, .95, .85], spring: ['#9fae97', '#8d9f8b'], summer: ['#93a68c', '#879a84'], autumn: ['#97a68c', '#879a84'] },
  beech: { form: 1, bark: [1.15, 1.32, 1.5], spring: ['#83964f', '#91a05c'], summer: ['#3a4f28', '#435a2e'], autumn: ['#94552a', '#a5682f', '#824322'] },
  birch: { form: 4, bark: [6.2, 7.4, 8.8], spring: ['#8d9c58'], summer: ['#4f6335'], autumn: ['#ad8f35', '#b89a45'] },
  oak: { form: 2, bark: [.95, 1, 1], spring: ['#7c7f48'], summer: ['#3f5229', '#475a30'], autumn: ['#7a5a2e', '#8a6a34', '#6c4a28'] },
  lime: { form: 0, bark: [1, 1.05, 1.1], spring: ['#7b9150', '#718a48'], summer: ['#3f5529', '#4a5f31'], autumn: ['#a08836', '#8a8238'] },
  maple: { form: 2, bark: [1.2, 1.25, 1.3], spring: ['#88964e'], summer: ['#3d5029', '#46592f'], autumn: ['#a9702c', '#97472a', '#b08a36'] },
  fruit: { form: 2, bark: [1, .95, .95], spring: ['#7f9152'], summer: ['#4a5e33'], autumn: ['#96823a', '#9a6330'] },
};
export function createProps(ctx, terrain, data) {
  const q = ctx.quality.name, low = q === 'low', HERO = { low: 16, medium: 30, high: 52 }[q], THINGS = { low: 170, medium: 330, high: 560 }[q], R = { low: 150, medium: 290, high: 450 }[q], NEAR = { low: 33, medium: 68, high: 90 }[q], CAP = { low: 1900, medium: 8000, high: 17000 }[q];
  const STEP = low ? 6 : 8, WALK = low ? 22 : 35, SWAP = low ? 7 : 10; // metres until the versions are sorted again, until the wood is planted again, width of the change
  const Foliage = low ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial; // leaves cover each other many times: no shine on phones
  const { map, canvas: fir } = spruceTexture(low), needles = (band) => banded(new Foliage({ map, vertexColors: true, alphaTest: .30, alphaToCoverage: !low, side: THREE.DoubleSide, ...(low ? {} : { roughness: 1 }), color: climate.snow ? '#ffffff' : '#a9b698' }), band, leafy);
  const leafMap = leafTexture(low, fir), leaves = (band, before = leafy) => banded(new Foliage({ map: leafMap, vertexColors: true, alphaTest: .35, alphaToCoverage: !low, side: THREE.DoubleSide, ...(low ? {} : { roughness: .9 }) }), band, before);
  const ALL = [0, 0, 1e6, 2e6], first = [0, 0, HERO - SWAP * .6, HERO], second = [HERO - SWAP * .6, HERO, NEAR - SWAP, NEAR], close = [0, 0, NEAR - SWAP, NEAR], last = [NEAR - SWAP, NEAR, R - WALK - 26, R - WALK - 2], BUSH = low ? 48 : 120;
  const inst = (g, m, n, shadow) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; ctx.scene.add(o); return o; };
  const pickedLeaves = (band) => { const m = leaves(band, picked); m.customProgramCacheKey = () => 'picked'; return m; };
  const T = { hero: inst(conifer(low ? 15 : 19, low ? 6 : 8), needles(first), 300, true), con: inst(conifer(low ? 13 : 15, 6), needles(second), Math.min(CAP, 2600), true), far: inst(cards(low ? 2 : 3, 13, 3.3, .505, .995, climate.snow ? .85 : .55), needles(last), CAP, false), farLeaf: inst(cards(2, 10, 3.7, ...FAR_UV, .95, .35), pickedLeaves(last), CAP, false) };
  const [barkMat, bark] = barkMaterial(), wood = banded(barkMat, close, bark), crownMat = leaves(close), pineMat = needles(close), SHAPES = low ? [1, 2, 3] : [0, 1, 2, 3, 4], FORM = low ? [1, 0, 1, 2, 0] : SHAPES, forms = SHAPES.map((f) => { const g = broadleaf(f, low), n = q === 'high' ? 900 : 420; return { wood: inst(g.wood, wood, n, true), crown: inst(g.crown, f === PINE ? pineMat : crownMat, n, !climate.snow || f === PINE) }; });
  const pick = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1); T.farLeaf.geometry.setAttribute('pick', pick); T.far.renderOrder = T.farLeaf.renderOrder = 1; // after everything that may hide them
  const bushes = inst(shrub(), needles([0, 0, BUSH - 20, BUSH - 9]), 1500, true), chunkBushes = new Map(), cars = createCars(ctx, terrain), lamps = inst(lamp(), surface('paint', { vertexColors: true, roughness: .5, metalness: .4 }), 1400, false);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), chunkCars = new Map(), chunkLamps = new Map(), col = new THREE.Color();
  const BLOSSOM = new THREE.Color('#b9a2a6'), kinds = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, { form: v.form, bark: new THREE.Color().setRGB(...v.bark), tones: (v[climate.season] ?? ['#ffffff']).map((c) => new THREE.Color(c)) }]));
  for (const o of [T.farLeaf, ...forms.flatMap((f) => [f.wood, f.crown])]) o?.setColorAt(0, col.set('#ffffff'));
  const roadCells = new Set(), kerbs = new Map(), known = new Set(); const cellKey = (x, z) => ((x + 9000) / 4 | 0) * 65536 + ((z + 9000) / 4 | 0), kerbKey = (x, z) => ((x + 9000) / 8 | 0) * 65536 + ((z + 9000) / 8 | 0);
  function kerb(ax, az, bx, bz, l, half) { // which stretch of road is near which 8 m square
    const e = half + 1; let old = -1; for (let s = 0; s <= l + 3; s += 3) { const k = Math.min(1, s / l), x = ax + (bx - ax) * k, z = az + (bz - az) * k; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const key = kerbKey(x + i * e, z + j * e); if (key === old) continue; old = key; let list = kerbs.get(key); if (!list) kerbs.set(key, (list = [])); const n = list.length; if (n && list[n - 5] === ax && list[n - 4] === az && list[n - 3] === bx && list[n - 2] === bz) continue; list.push(ax, az, bx, bz, half); } }
  }
  function roadGap(x, z) { const l = kerbs.get(kerbKey(x, z)); let best = 9; if (l) for (let i = 0; i < l.length; i += 5) { const ex = l[i + 2] - l[i], ez = l[i + 3] - l[i + 1], t = Math.min(1, Math.max(0, ((x - l[i]) * ex + (z - l[i + 1]) * ez) / (ex * ex + ez * ez || 1))), dx = x - l[i] - ex * t, dz = z - l[i + 1] - ez * t; best = Math.min(best, Math.sqrt(dx * dx + dz * dz) - l[i + 4]); } return best; }
  const grass = createGrass(ctx, { coverAt: terrain.coverAt, heightAt: terrain.heightAt, roadGap, blocked: (x, z) => inYard(x, z) || !!data.buildingAt(x, z) });
  let tx = 1e9, tz = 1e9, sx = 1e9, sz = 1e9, dirty = false; const cells = new Map(), stand = []; // stand: the trees around the player
  const put = (mesh, o, s, c) => { const i = mesh.count; if (i >= mesh.instanceMatrix.count) return; M.compose(V.set(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.r), S.set(s * o.w, s, s * o.w)); mesh.setMatrixAt(i, M); if (c) mesh.setColorAt(i, c); mesh.count = i + 1; }, sent = (mesh) => { for (const [a, n] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) if (a && mesh.count) { a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * n); a.needsUpdate = true; } }; // only what is used goes to the card
  function tree(i, j) { // what stands in this square of the wood, always the same
    const G = 6.5, h = hash(i, j), x = (i + hash(i, j, 1)) * G, z = (j + hash(i, j, 2)) * G, cover = terrain.coverAt(x, z); if (!(cover === 3 ? h < .80 : cover === 6 ? h < .16 : cover === 1 ? h < .035 : false)) return null;
    if (CLEARINGS.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r) || roadCells.has(cellKey(x, z)) || data.buildingAt(x, z)) return null; const y = terrain.heightAt(x, z) - .15, u = hash(i, j, 3), v = hash(i, j, 5), wild = cover === 3; let kind;
    if (wild) { const patch = Math.sin(x * .021 + 1.3) * Math.sin(z * .026) + .5 * Math.sin(x * .07 + z * .05), dry = Math.min(1, Math.max(0, .5 + (terrain.heightAt(x, z - 10) - terrain.heightAt(x, z + 10)) * .11 + patch * .3)); let k = u; kind = (k -= .40 - .22 * dry) < 0 ? 'spruce' : (k -= .10 + .32 * dry) < 0 ? 'pine' : (k -= .36 - .24 * dry) < 0 ? 'beech' : (k -= .08 + .14 * dry) < 0 ? 'oak' : 'birch'; } // sun from the south
    else kind = cover === 1 ? (u < .20 ? 'spruce' : u < .52 ? 'fruit' : u < .70 ? 'maple' : u < .82 ? 'birch' : 'lime') : u < .08 ? 'spruce' : u < .16 ? 'pine' : u < .55 ? 'lime' : 'maple';
    const t = kinds[kind], s = (.72 + hash(i, j, 4) * .75) * (wild ? (kind === 'spruce' ? 1.15 : kind === 'pine' ? 1.08 : 1.02) : kind === 'fruit' ? .56 : .86), c = kind === 'fruit' && climate.season === 'spring' && v < .45 ? BLOSSOM : t ? t.tones[hash(i, j, 6) * t.tones.length | 0].clone().multiplyScalar(.82 + .36 * hash(i, j, 7)) : null;
    return { x, y, z, r: h * 400, s, w: (low && kind === 'birch' ? .75 : 1) * (.90 + .22 * hash(i, j, 8)), kind, form: t && FORM[wild && t.form === 2 ? 1 : t.form], bark: t?.bark, c };
  }
  function plant(p) {
    tx = p.x; tz = p.z; const G = 6.5; stand.length = 0; if (cells.size > 60000) cells.clear();
    for (let j = Math.floor((p.z - R) / G); j <= Math.ceil((p.z + R) / G); j++) for (let i = Math.floor((p.x - R) / G); i <= Math.ceil((p.x + R) / G); i++) { const k = (i + 5000) * 16384 + j + 5000; let o = cells.get(k); if (o === undefined) cells.set(k, (o = tree(i, j))); if (o && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < R * R) stand.push(o); }
    if (low) { for (const o of stand) o.d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; stand.sort((a, b) => a.d - b.d); } // near ones first: they hide the rest, and phones save the shading
    T.far.count = T.farLeaf.count = 0; for (const o of stand) if ((o.x - p.x) ** 2 + (o.z - p.z) ** 2 > (NEAR - SWAP - WALK - 2) ** 2) { if (o.kind === 'spruce') { put(T.far, o, o.s); continue; } const f = SHAPES[o.form]; pick.array[T.farLeaf.count] = f; put(T.farLeaf, o, o.s * tall(f) / 10, o.c); } pick.needsUpdate = true; sent(T.far); sent(T.farLeaf);
    sort(p); things(p);
  }
  function sort(p) { // near versions, with some margin: the shader decides by the metre who is seen
    sx = p.x; sz = p.z; T.hero.count = T.con.count = 0; for (const f of forms) { f.wood.count = 0; f.crown.count = 0; }
    for (const o of stand) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d > NEAR + STEP + 1) continue; if (o.kind !== 'spruce') { const f = forms[o.form]; put(f.wood, o, o.s, o.bark); put(f.crown, o, o.s, o.c); continue; } if (d < HERO + STEP + 1) put(T.hero, o, o.s); if (d > HERO - SWAP * .6 - STEP - 1) put(T.con, o, o.s); }
    sent(T.hero); sent(T.con); for (const f of forms) { sent(f.wood); sent(f.crown); }
  }
  function things(p) { // bushes, cars and street lamps near the player
    const fill = (mesh, map, cap, reach) => { let i = 0; for (const l of map.values()) for (const o of l) if (i < cap && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < reach * reach) { M.compose(V.set(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.a), S.setScalar(o.s ?? 1)); mesh.setMatrixAt(i++, M); } mesh.count = i; sent(mesh); };
    cars.fill(chunkCars, p, THINGS); fill(lamps, chunkLamps, 1400, THINGS); fill(bushes, chunkBushes, 1500, BUSH);
  }
  function flush(p) { dirty = false; if (p) plant(p); else things({ x: tx, z: tz }); }
  const props = [...Object.values(T), ...forms.flatMap((f) => [f.wood, f.crown]), bushes, ...cars.all, lamps], trunks = [T.hero, T.con, ...forms.map((f) => f.wood)];
  return {
    trees: T, forms, grass, all: props, flush,
    collide(pos, radius) { // trunks only, near trees; parked cars and lamp posts
      for (const l of chunkCars.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 4 && Math.abs(o.z - pos.z) < 4) pushBox(pos, radius, o, Math.cos(o.a), -Math.sin(o.a), o.hx, .88);
      for (const l of chunkLamps.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 1 && Math.abs(o.z - pos.z) < 1) pushRound(pos, radius, o, .08);
      for (const m of trunks) { const e = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const dx = pos.x - e[i * 16 + 12], dz = pos.z - e[i * 16 + 14], k = radius + .22; if (dx > k || dx < -k || dz > k || dz < -k) continue; const d = Math.hypot(dx, dz) || .001; if (d < k) { pos.x += dx / d * (k - d); pos.z += dz / d * (k - d); } } }
      return pos;
    },
    addChunk(key, c, d) {
      const L = [], K = [], fresh = !known.has(key); known.add(key);
      for (const r of d.roads) {
        const walk = r.cls === 0 && r.lit && r.width >= 5, side = walk ? 3 : 1; // streets of the town have pavements, two metres wide
        let run = hash(r.pts[0][0], r.pts[0][1]) * 20, lampAt = 12 + run;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
          if (fresh) { for (let s = 0; s <= l; s += 2) for (let w = -r.width / 2 - side; w <= r.width / 2 + side; w += 2) roadCells.add(cellKey(ax + ux * s - uz * w, az + uz * s + ux * w)); kerb(ax, az, bx, bz, l, r.width / 2 * (r.cls === 0 ? 1 : .85) + (walk ? 2 : 0)); }
          if (r.cls === 0 && r.lit) {
            while (lampAt < l) { const o = r.width / 2 + .8, x = ax + ux * lampAt - uz * o, z = az + uz * lampAt + ux * o; if (!data.buildingAt(x, z)) L.push({ x, z, y: terrain.heightAt(x, z), a: Math.atan2(-ux, -uz) }); lampAt += 34; }
            lampAt -= l;
            if (r.width < 7) for (let s = 3; s < l - 3; s += 6.2) { const h = hash((ax + s) * 3, az * 3 + s, 5); if (h > .20) continue; const k = hash(ax * 7 + s, bz * 7, 8) < .55 ? 1 : -1, o = Math.max(r.width / 2 - 1, 2.15) * k, x = ax + ux * s - uz * o, z = az + uz * s + ux * o; if (!data.buildingAt(x, z)) K.push(cars.place({ x, z, a: Math.atan2(-uz * k, ux * k), c: hash(x * 10, z * 10, 6) })); } // at the right-hand kerb, facing the way they drive
          }
        }
      }
      const B = []; // bushes along some house walls, clear of roads and doors
      for (const b of d.buildings) { if (b.cls !== 1) continue; const p = b.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const l = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]); if (l < 5 || hash(p[i][0] * 10, p[i][1] * 10, 7) > .42) continue; const ux = (p[i][0] - p[j][0]) / l, uz = (p[i][1] - p[j][1]) / l;
        for (let s = 1; s < l - 1; s += .85) { const h = hash((p[j][0] + ux * s) * 20, (p[j][1] + uz * s) * 20, 9); if (h > .62) continue; const x = p[j][0] + ux * s - uz * -(.9 + h * .5), z = p[j][1] + uz * s + ux * -(.9 + h * .5); if (roadCells.has(cellKey(x, z)) || CLEARINGS.some(([a, c, r]) => (x - a) ** 2 + (z - c) ** 2 < r * r) || data.buildingAt(x, z)) continue; B.push({ x, z, y: terrain.heightAt(x, z) - .05, a: h * 60, s: .75 + h * .9 }); } } }
      chunkBushes.set(key, B);
      chunkLamps.set(key, L); chunkCars.set(key, K); dirty = true; if (fresh) { cells.clear(); if (Math.hypot(c.ox + data.size / 2 - sx, c.oz + data.size / 2 - sz) < data.size) grass?.reset(); }
    },
    removeChunk(key) { chunkBushes.delete(key); chunkLamps.delete(key); chunkCars.delete(key); dirty = true; },
    update(dt, t, p) {
      treeUniforms(t, p); if (dirty) flush(null); if (Math.hypot(p.x - tx, p.z - tz) > WALK) plant(p); else if (Math.hypot(p.x - sx, p.z - sz) > STEP) { sort(p); things(p); }
      grass?.update(t, p, lamps.visible);
    },
    lampList: () => [...chunkLamps.values()].flat(), standing: () => stand, carList: () => [...chunkCars.values()].flat(),
  };
}
