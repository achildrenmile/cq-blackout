import { DAY2 } from '../core/flags.ts';
import { climate } from '../core/climate.ts';
import { pushBox, pushRound } from '../core/push.ts';
import { inYard } from './look-ground.ts';
import { CLEARINGS, GLADE, inView } from './places.ts';
import { wayGap } from './plot-line.ts';
import { createRng } from '../core/rng.ts';
import * as THREE from 'three';
import { surface } from './look-materials.ts';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createCars, type ParkedCar, type Shell } from './cars.ts';
import type { Context } from '../core/context.ts';
import type { Point, Season } from '../core/events.ts';
import type { ChunkData, ChunkInfo, CityData } from './city-data.ts';
import type { Terrain } from './terrain.ts';
import { createGrass } from './grass.ts';
import { createRoadCells } from './road-cells.ts';
import { createFoliage } from './foliage.ts';
import { FAR_UV, PINE, banded, barkMaterial, broadleaf, cards, leafy, pack, picked, tall, treeUniforms, type Band } from './trees.ts';
const hash = (x: number, z: number, k = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ Math.imul(k, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const paint = (g: THREE.BufferGeometry, hex: THREE.ColorRepresentation) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };

// Whorls of branches, each a folded card that arches down under its snow. v runs from the trunk to the tip; row 0 of the texture is the tip.
function conifer(layers: number, per: number) {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], H = 13; const r = createRng(5 + layers);
  for (let k = 0; k < layers; k++) {
    const t = k / (layers - 1), n = k > layers - 3 ? 5 : per, top = k > layers - 3 ? .55 : 0; // the leader stands up
    for (let i = 0; i < n; i++) {
      const y = 1.3 + (t + (r() - .5) / layers) * (H - 2.2), L = (3.3 * (1 - t) ** .86 + .5) * (.72 + r() * .45), a = (i + (k % 2) * .5 + r() * .55) / n * 6.283, cx = Math.cos(a), cz = Math.sin(a), w = L * (top ? .13 : .36), rise = .30 * t - .12 + top * 1.1 + (r() - .5) * .2, sag = .30 + .22 * (1 - t) + r() * .12, b = P.length / 3;
      for (const v of [0, .45, 1]) { const d = .05 + L * v * (1 - .06 * v), Y = y + L * (rise * v - sag * v * v); for (const e of [-1, 0, 1]) { const o = w * e * (v ? 1 : .55); P.push(cx * d - cz * o, Y - Math.abs(e) * .42 * w * (v ? 1 : .5), cz * d + cx * o); N.push(cx * .5 - cz * e * .45, .8, cz * .5 + cx * e * .45); U.push(.25 + e * (top ? .10 : .245), 1 - (top ? .45 + v * .54 : .02 + v * .97)); const s = .42 + .58 * Math.min(1, v * 1.5); C.push(s, s, s); } }
      for (const o of [0, 3]) for (const q of [0, 1]) I.push(b + o + q, b + o + q + 1, b + o + q + 3, b + o + q + 1, b + o + q + 4, b + o + q + 3);
    }
  }
  const trunk = new THREE.CylinderGeometry(.03, .17, H - 1.0, 6, 1, true).translate(0, H / 2 - .5, 0), b = P.length / 3, q = trunk.attributes; for (let i = 0; i < q.position.count; i++) { P.push(q.position.getX(i), q.position.getY(i), q.position.getZ(i)); N.push(q.normal.getX(i), 0, q.normal.getZ(i)); U.push(.25, .5); C.push(.8, .7, .6); } for (const i of trunk.index!.array) I.push(b + i);
  return pack(P, N, U, C, I);
}
function shrub() { // evergreen bush under snow, waist to shoulder high
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], r = createRng(23);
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
type Kind = 'pine' | 'beech' | 'birch' | 'oak' | 'lime' | 'maple' | 'fruit';
const KINDS: Record<Kind, { form: number; bark: [number, number, number] } & Partial<Record<Season, string[]>>> = {
  pine: { form: 3, bark: [1.05, .95, .85], spring: ['#9fae97', '#8d9f8b'], summer: ['#93a68c', '#879a84'], autumn: ['#97a68c', '#879a84'] },
  beech: { form: 1, bark: [1.15, 1.32, 1.5], spring: ['#83964f', '#91a05c'], summer: ['#3a4f28', '#435a2e'], autumn: ['#94552a', '#a5682f', '#824322'] },
  birch: { form: 4, bark: [6.2, 7.4, 8.8], spring: ['#8d9c58'], summer: ['#4f6335'], autumn: ['#ad8f35', '#b89a45'] },
  oak: { form: 2, bark: [.95, 1, 1], spring: ['#7c7f48'], summer: ['#3f5229', '#475a30'], autumn: ['#7a5a2e', '#8a6a34', '#6c4a28'] },
  lime: { form: 0, bark: [1, 1.05, 1.1], spring: ['#7b9150', '#718a48'], summer: ['#3f5529', '#4a5f31'], autumn: ['#a08836', '#8a8238'] },
  maple: { form: 2, bark: [1.2, 1.25, 1.3], spring: ['#88964e'], summer: ['#3d5029', '#46592f'], autumn: ['#a9702c', '#97472a', '#b08a36'] },
  fruit: { form: 2, bark: [1, .95, .95], spring: ['#7f9152'], summer: ['#4a5e33'], autumn: ['#96823a', '#9a6330'] },
};
/** r: turned by; s: height, 1 is 13 metres; w: width; form: which broadleaf tree, only a spruce has none; d: distance, only on phones. */
export type Tree = Point & { y: number; r: number; s: number; w: number; kind: Kind | 'spruce'; form?: number; bark?: THREE.Color; c: THREE.Color | null; d?: number };
/** A bush or a street lamp, turned by a. */
export type Thing = Point & { y: number; a: number; s?: number };
export type Props = ReturnType<typeof createProps>;
const BARE = [...CLEARINGS, GLADE];
export function createProps(ctx: Context, terrain: Pick<Terrain, 'coverAt' | 'heightAt'>, data: CityData, shells: Shell[][]) {
  const q = ctx.quality.name, low = q === 'low', HERO = { low: 16, medium: 30, high: 52 }[q], THINGS = { low: 170, medium: 330, high: 560 }[q], R = { low: 150, medium: 290, high: 450 }[q], NEAR = { low: 33, medium: 68, high: 90 }[q], CAP = { low: 1900, medium: 8000, high: 17000 }[q];
  const STEP = low ? 6 : 8, WALK = low ? 22 : 35, SWAP = low ? 7 : 10; // metres until the versions are sorted again, until the wood is planted again, width of the change
  const Foliage = low ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial; // leaves cover each other many times: no shine on phones
  const { spruce: map, leaf: leafMap, ready } = createFoliage(low), needles = (band: Band) => banded(new Foliage({ map, vertexColors: true, alphaTest: .30, alphaToCoverage: !low, side: THREE.DoubleSide, ...(low ? {} : { roughness: 1 }), color: climate.snow ? '#ffffff' : '#a9b698' }), band, leafy);
  const leaves = (band: Band, before = leafy) => banded(new Foliage({ map: leafMap, vertexColors: true, alphaTest: .35, alphaToCoverage: !low, side: THREE.DoubleSide, ...(low ? {} : { roughness: .9 }) }), band, before);
  const ALL = [0, 0, 1e6, 2e6], first: Band = [0, 0, HERO - SWAP * .6, HERO], second: Band = [HERO - SWAP * .6, HERO, NEAR - SWAP, NEAR], close: Band = [0, 0, NEAR - SWAP, NEAR], last: Band = [NEAR - SWAP, NEAR, R - WALK - 26, R - WALK - 2], BUSH = low ? 48 : 120;
  const inst = (g: THREE.BufferGeometry, m: THREE.Material, n: number, shadow: boolean) => { const o = new THREE.InstancedMesh(g, m, n); o.count = 0; o.frustumCulled = false; o.castShadow = shadow; o.receiveShadow = true; ctx.scene.add(o); return o; };
  const pickedLeaves = (band: Band) => { const m = leaves(band, picked); m.customProgramCacheKey = () => 'picked'; return m; };
  const T = { hero: inst(conifer(low ? 15 : 19, low ? 6 : 8), needles(first), 300, true), con: inst(conifer(low ? 13 : 15, 6), needles(second), Math.min(CAP, 2600), true), far: inst(cards(low ? 2 : 3, 13, 3.3, .505, .995, climate.snow ? .85 : .55), needles(last), CAP, false), farLeaf: inst(cards(2, 10, 3.7, ...FAR_UV, .95, .35), pickedLeaves(last), CAP, false) };
  const [barkMat, bark] = barkMaterial(), wood = banded(barkMat, close, bark), crownMat = leaves(close), pineMat = needles(close), SHAPES = low ? [1, 2, 3] : [0, 1, 2, 3, 4], FORM = low ? [1, 0, 1, 2, 0] : SHAPES, forms = SHAPES.map((f) => { const g = broadleaf(f, low), n = q === 'high' ? 900 : 420; return { wood: inst(g.wood, wood, n, true), crown: inst(g.crown, f === PINE ? pineMat : crownMat, n, !climate.snow || f === PINE) }; });
  const pick = new THREE.InstancedBufferAttribute(new Float32Array(CAP), 1); T.farLeaf.geometry.setAttribute('pick', pick); T.far.renderOrder = T.farLeaf.renderOrder = 1; // after everything that may hide them
  const bushes = inst(shrub(), needles([0, 0, BUSH - 20, BUSH - 9]), 1500, true), chunkBushes = new Map<number, Thing[]>(), cars = createCars(ctx, terrain, shells), lamps = inst(lamp(), surface('paint', { vertexColors: true, roughness: .5, metalness: .4 }), 1400, false);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), chunkCars = new Map<number, ParkedCar[]>(), chunkLamps = new Map<number, Thing[]>(), col = new THREE.Color();
  const BLOSSOM = new THREE.Color('#b9a2a6'), kinds = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, { form: v.form, bark: new THREE.Color().setRGB(...v.bark), tones: (v[climate.season] ?? ['#ffffff']).map((c) => new THREE.Color(c)) }])) as Partial<Record<Tree['kind'], { form: number; bark: THREE.Color; tones: THREE.Color[] }>>;
  for (const o of [T.farLeaf, ...forms.flatMap((f) => [f.wood, f.crown])]) o?.setColorAt(0, col.set('#ffffff'));
  const roads = createRoadCells(), known = new Set<number>();
  const grass = createGrass(ctx, { coverAt: terrain.coverAt, heightAt: terrain.heightAt, roadGap: roads.gap, blocked: (x: number, z: number) => inYard(x, z) || !!data.buildingAt(x, z) });
  let tx = 1e9, tz = 1e9, sx = 1e9, sz = 1e9, dirty = false, near = false; const cells = new Map<number, Tree | null>(), stand: Tree[] = []; // stand: the trees around the player
  const put = (mesh: THREE.InstancedMesh, o: Tree, s: number, c?: THREE.Color | null) => { const i = mesh.count; if (i >= mesh.instanceMatrix.count) return; M.compose(V.set(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.r), S.set(s * o.w, s, s * o.w)); mesh.setMatrixAt(i, M); if (c) mesh.setColorAt(i, c); mesh.count = i + 1; }, sent = (mesh: THREE.InstancedMesh) => { for (const [a, n] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]] as [THREE.InstancedBufferAttribute | null, number][]) if (a && mesh.count) { a.clearUpdateRanges(); a.addUpdateRange(0, mesh.count * n); a.needsUpdate = true; } }; // only what is used goes to the card
  function tree(i: number, j: number): Tree | null { // what stands in this square of the wood, always the same
    const G = 6.5, h = hash(i, j), x = (i + hash(i, j, 1)) * G, z = (j + hash(i, j, 2)) * G, cover = terrain.coverAt(x, z); if (!(cover === 3 ? h < .80 : cover === 6 ? h < .16 : cover === 1 ? h < .035 : false)) return null;
    if (BARE.some(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 < r * r) || roads.has(x, z) || data.buildingAt(x, z) || (DAY2 && ctx.bare?.(x, z))) return null; const y = terrain.heightAt(x, z) - .15, u = hash(i, j, 3), v = hash(i, j, 5), wild = cover === 3; let kind: Kind | 'spruce';
    if (wild) { const patch = Math.sin(x * .021 + 1.3) * Math.sin(z * .026) + .5 * Math.sin(x * .07 + z * .05), dry = Math.min(1, Math.max(0, .5 + (terrain.heightAt(x, z - 10) - terrain.heightAt(x, z + 10)) * .11 + patch * .3)); let k = u; kind = (k -= .40 - .22 * dry) < 0 ? 'spruce' : (k -= .10 + .32 * dry) < 0 ? 'pine' : (k -= .36 - .24 * dry) < 0 ? 'beech' : (k -= .08 + .14 * dry) < 0 ? 'oak' : 'birch'; } // sun from the south
    else kind = cover === 1 ? (u < .20 ? 'spruce' : u < .52 ? 'fruit' : u < .70 ? 'maple' : u < .82 ? 'birch' : 'lime') : u < .08 ? 'spruce' : u < .16 ? 'pine' : u < .55 ? 'lime' : 'maple';
    const t = kinds[kind], s = (.72 + hash(i, j, 4) * .75) * (wild ? (kind === 'spruce' ? 1.15 : kind === 'pine' ? 1.08 : 1.02) : kind === 'fruit' ? .56 : .86), c = kind === 'fruit' && climate.season === 'spring' && v < .45 ? BLOSSOM : t ? t.tones[hash(i, j, 6) * t.tones.length | 0].clone().multiplyScalar(.82 + .36 * hash(i, j, 7)) : null;
    if (wild && inView(x, z, y + 15 * s)) return null;
    if (kind === 'spruce' && wayGap(x, z) < 3.6 * s + 1.2) return null; // its lowest branches would hang over the way to the hill
    return { x, y, z, r: h * 400, s, w: (low && kind === 'birch' ? .75 : 1) * (.90 + .22 * hash(i, j, 8)), kind, form: t && FORM[wild && t.form === 2 ? 1 : t.form], bark: t?.bark, c };
  }
  function plant(p: Point) {
    tx = p.x; tz = p.z; const G = 6.5; stand.length = 0; if (cells.size > 60000) cells.clear();
    for (let j = Math.floor((p.z - R) / G); j <= Math.ceil((p.z + R) / G); j++) for (let i = Math.floor((p.x - R) / G); i <= Math.ceil((p.x + R) / G); i++) { const k = (i + 5000) * 16384 + j + 5000; let o = cells.get(k); if (o === undefined) cells.set(k, (o = tree(i, j))); if (o && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < R * R) stand.push(o); }
    if (low) { for (const o of stand) o.d = (o.x - p.x) ** 2 + (o.z - p.z) ** 2; stand.sort((a, b) => a.d! - b.d!); } // near ones first: they hide the rest, and phones save the shading
    T.far.count = T.farLeaf.count = 0; for (const o of stand) if ((o.x - p.x) ** 2 + (o.z - p.z) ** 2 > (NEAR - SWAP - WALK - 2) ** 2) { if (o.kind === 'spruce') { put(T.far, o, o.s); continue; } const f = SHAPES[o.form!]; pick.array[T.farLeaf.count] = f; put(T.farLeaf, o, o.s * tall(f) / 10, o.c); } pick.needsUpdate = true; sent(T.far); sent(T.farLeaf);
    sort(p); things(p);
  }
  function sort(p: Point) { // near versions, with some margin: the shader decides by the metre who is seen
    sx = p.x; sz = p.z; T.hero.count = T.con.count = 0; for (const f of forms) { f.wood.count = 0; f.crown.count = 0; }
    for (const o of stand) { const d = Math.hypot(o.x - p.x, o.z - p.z); if (d > NEAR + STEP + 1) continue; if (o.kind !== 'spruce') { const f = forms[o.form!]; put(f.wood, o, o.s, o.bark); put(f.crown, o, o.s, o.c); continue; } if (d < HERO + STEP + 1) put(T.hero, o, o.s); if (d > HERO - SWAP * .6 - STEP - 1) put(T.con, o, o.s); }
    sent(T.hero); sent(T.con); for (const f of forms) { sent(f.wood); sent(f.crown); }
  }
  function things(p: Point) { // bushes, cars and street lamps near the player
    dirty = near = false; const fill = (mesh: THREE.InstancedMesh, map: Map<number, Thing[]>, cap: number, reach: number) => { let i = 0; for (const l of map.values()) for (const o of l) if (i < cap && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 < reach * reach) { M.compose(V.set(o.x, o.y, o.z), Q.setFromAxisAngle(UP, o.a), S.setScalar(o.s ?? 1)); mesh.setMatrixAt(i++, M); } mesh.count = i; sent(mesh); };
    cars.fill(chunkCars, p, THINGS); fill(lamps, chunkLamps, 1400, THINGS); fill(bushes, chunkBushes, 1500, BUSH);
  }
  function flush(p: Point | null) { if (p) plant(p); else things({ x: tx, z: tz }); }
  function clear(box: number[]) { // a new road only takes trees away, so the plan of the wood stays and loses what stands on that road
    for (const [k, o] of cells) if (o && o.x > box[0] && o.x < box[2] && o.z > box[1] && o.z < box[3] && roads.has(o.x, o.z)) cells.set(k, null);
  }
  const props = [...Object.values(T), ...forms.flatMap((f) => [f.wood, f.crown]), bushes, ...cars.all, lamps], trunks = [T.hero, T.con, ...forms.map((f) => f.wood)];
  return {
    trees: T, forms, grass, all: props, flush, ready, // ready: the foliage has its pictures
    collide(pos: Point, radius: number) { // trunks only, near trees; parked cars and lamp posts
      for (const l of chunkCars.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 4 && Math.abs(o.z - pos.z) < 4) pushBox(pos, radius, o, Math.cos(o.a), -Math.sin(o.a), o.hx, .88);
      for (const l of chunkLamps.values()) for (const o of l) if (Math.abs(o.x - pos.x) < 1 && Math.abs(o.z - pos.z) < 1) pushRound(pos, radius, o, .08);
      for (const m of trunks) { const e = m.instanceMatrix.array; for (let i = 0; i < m.count; i++) { const dx = pos.x - e[i * 16 + 12], dz = pos.z - e[i * 16 + 14], k = radius + .22; if (dx > k || dx < -k || dz > k || dz < -k) continue; const d = Math.hypot(dx, dz) || .001; if (d < k) { pos.x += dx / d * (k - d); pos.z += dz / d * (k - d); } } }
      return pos;
    },
    addChunk(key: number, c: ChunkInfo, d: ChunkData) {
      const L: Thing[] = [], K: ParkedCar[] = [], fresh = !known.has(key), box = [1e9, 1e9, -1e9, -1e9]; known.add(key);
      for (const r of d.roads) {
        const walk = r.cls === 0 && r.lit && r.width >= 5, side = walk ? 3 : 1; // streets of the town have pavements, two metres wide
        let run = hash(r.pts[0][0], r.pts[0][1]) * 20, lampAt = 12 + run;
        for (let i = 1; i < r.pts.length; i++) {
          const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az); if (l < .1) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
          if (fresh) { const m = r.width + 12; box[0] = Math.min(box[0], ax - m, bx - m); box[1] = Math.min(box[1], az - m, bz - m); box[2] = Math.max(box[2], ax + m, bx + m); box[3] = Math.max(box[3], az + m, bz + m); roads.add(ax, az, bx, bz, l, r.width, side, r.width / 2 * (r.cls === 0 ? 1 : .85) + (walk ? 2 : 0)); }
          if (r.cls === 0 && r.lit) {
            while (lampAt < l) { const o = r.width / 2 + .8, x = ax + ux * lampAt - uz * o, z = az + uz * lampAt + ux * o; if (!data.buildingAt(x, z)) L.push({ x, z, y: terrain.heightAt(x, z), a: Math.atan2(-ux, -uz) }); lampAt += 34; }
            lampAt -= l;
            if (r.width < 7) for (let s = 3; s < l - 3; s += 6.2) { const h = hash((ax + s) * 3, az * 3 + s, 5); if (h > .20) continue; const k = hash(ax * 7 + s, bz * 7, 8) < .55 ? 1 : -1, o = Math.max(r.width / 2 - 1, 2.15) * k, x = ax + ux * s - uz * o, z = az + uz * s + ux * o; if (!data.buildingAt(x, z)) K.push(cars.place({ x, z, a: Math.atan2(-uz * k, ux * k), c: hash(x * 10, z * 10, 6) })); } // at the right-hand kerb, facing the way they drive
          }
        }
      }
      const B: Thing[] = []; // bushes along some house walls, clear of roads and doors
      for (const b of d.buildings) { if (b.cls !== 1) continue; const p = b.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const l = Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]); if (l < 5 || hash(p[i][0] * 10, p[i][1] * 10, 7) > .42) continue; const ux = (p[i][0] - p[j][0]) / l, uz = (p[i][1] - p[j][1]) / l;
        for (let s = 1; s < l - 1; s += .85) { const h = hash((p[j][0] + ux * s) * 20, (p[j][1] + uz * s) * 20, 9); if (h > .62) continue; const x = p[j][0] + ux * s - uz * -(.9 + h * .5), z = p[j][1] + uz * s + ux * -(.9 + h * .5); if (roads.has(x, z) || CLEARINGS.some(([a, c, r]) => (x - a) ** 2 + (z - c) ** 2 < r * r) || data.buildingAt(x, z)) continue; B.push({ x, z, y: terrain.heightAt(x, z) - .05, a: h * 60, s: .75 + h * .9 }); } } }
      chunkBushes.set(key, B);
      chunkLamps.set(key, L); chunkCars.set(key, K); dirty = true; near ||= [L, K, B].some((l: Point[]) => l.some((o) => Math.hypot(o.x - tx, o.z - tz) < THINGS)); if (fresh) { clear(box); if (Math.hypot(c.ox + data.size / 2 - sx, c.oz + data.size / 2 - sz) < data.size) grass?.reset(); }
    },
    removeChunk(key: number) { chunkBushes.delete(key); chunkLamps.delete(key); chunkCars.delete(key); dirty = true; },
    update(dt: number, t: number, p: Point, busy = false, me = p) { // p: the trees stand around it, me: the player, with the grass at his feet. busy: more chunks are on their way; those out of sight wait for each other, and all are put down once
      treeUniforms(t, p); if (Math.hypot(p.x - tx, p.z - tz) > WALK) plant(p); else if (Math.hypot(p.x - sx, p.z - sz) > STEP) { sort(p); things(p); } if (near || (dirty && !busy)) flush(null);
      grass?.update(t, me, lamps.visible);
    },
    lampList: () => [...chunkLamps.values()].flat(), standing: () => stand, carList: () => [...chunkCars.values()].flat(),
  };
}
