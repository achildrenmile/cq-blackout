// Offline converter: Microsoft Rocketbox FBX + TGA -> compact files in public/models/people.
// Not part of the browser bundle. Needs ImageMagick ("magick").
//   node src/people/tools/build-models.ts <downloadDir> <outDir> [onlyModel]
// <downloadDir>/src holds the avatar .fbx/.tga files, <downloadDir>/anim the animation .fbx files.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import type * as T from 'three';
import { MODELS, type Look } from './models.ts';
import { MODEL, PAD } from '../wardrobe.ts';

/** Two genders have their own clips. */
type Sex = Look['g'];
type Clip = { name: string; fps: number; frames: number; q: T.Quaternion[][]; p: T.Vector3[]; speed: number; p0: number };
/** One corner of a triangle. w: how much each bone of BONES moves it, s: the texture u and v belong to. */
type Vert = { p: T.Vector3; n: T.Vector3; w: Float32Array; u: number; v: number; s: string; push?: T.Vector3 };
type Tri = Vert[];
type Model = { bindPos: T.Vector3[]; pelvisY: number; offset: T.Vector3[]; bindQ: T.Quaternion[]; head: object; cfg: Look };

const page = globalThis as unknown as Record<string, unknown>; // the loader looks for a browser
page.self = globalThis;
page.window = globalThis;
page.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {}, style: {}, set src(v: string) {} }) };
const THREE = await import('three');
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
const { MeshoptSimplifier } = await import('three/examples/jsm/libs/meshopt_simplifier.module.js');
await MeshoptSimplifier.ready;

const [, , IN, OUT, ONLY] = process.argv;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function loadFbx(file: string) {
  const b = fs.readFileSync(file);
  const warn = console.warn; console.warn = () => {};
  const o = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  console.warn = warn;
  o.updateMatrixWorld(true);
  return o;
}

// ---- Skeleton: 23 of the 81 bones survive ----
const side = (s: string) => ['Clavicle', 'UpperArm', 'Forearm', 'Hand'].map((n) => `${s}_${n}`);
const leg = (s: string) => ['Thigh', 'Calf', 'Foot', 'Toe0'].map((n) => `${s}_${n}`);
const BONES = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'MJaw', ...side('L'), ...side('R'), ...leg('L'), ...leg('R')];
const PARENT: Record<string, string> = { Spine: 'Pelvis', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck', MJaw: 'Head' };
for (const s of ['L', 'R']) {
  Object.assign(PARENT, {
    [`${s}_Clavicle`]: 'Neck', [`${s}_UpperArm`]: `${s}_Clavicle`, [`${s}_Forearm`]: `${s}_UpperArm`, [`${s}_Hand`]: `${s}_Forearm`,
    [`${s}_Thigh`]: 'Spine', [`${s}_Calf`]: `${s}_Thigh`, [`${s}_Foot`]: `${s}_Calf`, [`${s}_Toe0`]: `${s}_Foot`,
  });
}
const BI: Record<string, number> = Object.fromEntries(BONES.map((n, i) => [n, i]));
const parents = BONES.map((n) => (PARENT[n] ? BI[PARENT[n]] : -1));
const short = (n: string) => n.replace('Bip01_', '');
function keptBone(bone: T.Object3D) {
  let b: T.Object3D | null = bone;
  while (b && BI[short(b.name)] === undefined) b = b.parent;
  return b ? BI[short(b.name)] : 0;
}

// ---- Animations ----
const CLIPS: { name: string; file: string; fps: number; max?: number; blend?: number; trimLast?: boolean }[] = [
  { name: 'walk', file: 'walk_neutral', fps: 30, trimLast: true },
  { name: 'idle', file: 'idle_neutral_01', fps: 12, blend: 0.8 },
  { name: 'look', file: 'idle_look_around_01', fps: 12, blend: 0.4 },
  { name: 'talk', file: 'gestic_talk_neutral_01', fps: 15, max: 15, blend: 0.8 },
];
const fingerPose: Record<string, Record<string, T.Quaternion>> = {}; // per gender: finger bone -> local quaternion in the idle clip
function bakeClip(g: Sex, c: (typeof CLIPS)[number]): Clip {
  const o = loadFbx(path.join(IN, 'anim', `${g}_${c.file}.max.fbx`));
  const clip = o.animations[0];
  const mixer = new THREE.AnimationMixer(o);
  mixer.clipAction(clip).play();
  const nodes = BONES.map((n) => o.getObjectByName(`Bip01_${n}`)!);
  const dur = Math.min(c.max ?? 1e9, clip.duration);
  const n = c.trimLast ? Math.round(dur * c.fps) : Math.floor(dur * c.fps);
  const q: T.Quaternion[][] = []; const p = [];
  const sample = (time: number) => {
    mixer.setTime(Math.min(time, clip.duration - 1e-4)); o.updateMatrixWorld(true);
    const fq = [];
    for (let i = 0; i < nodes.length; i++) {
      const w = nodes[i].getWorldQuaternion(new THREE.Quaternion());
      if (parents[i] >= 0) w.premultiply(nodes[parents[i]].getWorldQuaternion(new THREE.Quaternion()).invert());
      fq.push(w);
    }
    return { q: fq, p: nodes[0].getWorldPosition(V()).multiplyScalar(0.01) };
  };
  for (let f = 0; f < n; f++) { const s = sample(f / c.fps); q.push(s.q); p.push(s.p); }
  let speed = 0;
  if (c.trimLast) { // the clip travels one stride: remove the drift, keep it as ground speed
    const d = sample(n / c.fps).p.sub(p[0]);
    speed = d.z / (n / c.fps);
    p.forEach((v, f) => { v.x -= d.x * f / n; v.z -= d.z * f / n; });
  }
  if (c.name === 'idle') {
    fingerPose[g] = {};
    mixer.setTime(1); o.updateMatrixWorld(true);
    o.traverse((b) => { if (/Finger\d+$/.test(b.name)) fingerPose[g][b.name] = b.quaternion.clone(); });
  }
  if (c.blend) { // make the loop seamless: fade the tail into the pose before frame 0
    const k = Math.round(c.blend * c.fps);
    for (let i = 0; i < k; i++) {
      const f = n - k + i; const t = smooth(0, k, i + 1);
      q[f].forEach((x, b) => x.slerp(q[0][b], t)); p[f].lerp(p[0], t);
    }
  }
  return { name: `${g}_${c.name}`, fps: c.fps, frames: n, q, p, speed, p0: 0 }; // p0 follows below
}
const clips: Clip[] = [];
for (const g of ['m', 'f'] as const) for (const c of CLIPS) clips.push(bakeClip(g, c));

// World matrices of a character for one clip frame.
function pose(model: Model, clip: Clip, f: number) {
  const out: T.Matrix4[] = [];
  const s = model.pelvisY / clip.p0;
  for (let i = 0; i < BONES.length; i++) {
    const pos = i === 0 ? clip.p[f].clone().multiplyScalar(s) : model.offset[i].clone();
    const m = new THREE.Matrix4().compose(pos, clip.q[f][i], V(1, 1, 1));
    out.push(i === 0 ? m : m.premultiply(out[parents[i]]));
  }
  return out;
}
for (const c of clips) c.p0 = c.p.reduce((a, v) => a + v.y, 0) / c.frames;

// Quaternions as xyz int16 with w >= 0; root positions in 0.1 mm.
function packClips() {
  const meta = []; const bufs = []; let off = 0;
  for (const c of clips) {
    const a = new Int16Array(c.frames * (BONES.length * 3 + 3)); let k = 0;
    for (let f = 0; f < c.frames; f++) {
      a[k++] = Math.round(c.p[f].x * 1e4); a[k++] = Math.round(c.p[f].y * 1e4); a[k++] = Math.round(c.p[f].z * 1e4);
      for (const q of c.q[f]) { const s = q.w < 0 ? -32767 : 32767; a[k++] = Math.round(q.x * s); a[k++] = Math.round(q.y * s); a[k++] = Math.round(q.z * s); }
    }
    meta.push({ name: c.name, fps: c.fps, frames: c.frames, p0: +c.p0.toFixed(4), offset: off });
    bufs.push(Buffer.from(a.buffer)); off += a.length;
  }
  return { meta, buf: Buffer.concat(bufs) };
}

// Two-bone IK pose for carrying a box in front of the body (used by both genders).
function carryPose(model: Model, clip: Clip) {
  const w = pose(model, clip, 0);
  const res: Record<string, number[][]> = {};
  const pelvis = V().setFromMatrixPosition(w[0]);
  for (const s of ['L', 'R']) {
    const sg = s === 'L' ? 1 : -1;
    const [ci, ui, fi, hi] = side(s).map((n) => BI[n]);
    const S = V().setFromMatrixPosition(w[ui]); const E = V().setFromMatrixPosition(w[fi]); const H = V().setFromMatrixPosition(w[hi]);
    const a = S.distanceTo(E); const b = E.distanceTo(H);
    const T = V(pelvis.x + sg * 0.185, pelvis.y + 0.13, pelvis.z + 0.30);
    const d = T.clone().sub(S); const L = Math.min(d.length(), a + b - 0.002); d.normalize();
    const pole = V(sg * 0.35, -0.6, -1); pole.addScaledVector(d, -pole.dot(d)).normalize();
    const x = (a * a - b * b + L * L) / (2 * L);
    const E2 = S.clone().addScaledVector(d, x).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - x * x)));
    const T2 = S.clone().addScaledVector(d, L);
    const wq = (i: number) => new THREE.Quaternion().setFromRotationMatrix(w[i]);
    const r1 = new THREE.Quaternion().setFromUnitVectors(E.clone().sub(S).normalize(), E2.clone().sub(S).normalize());
    const uq = r1.clone().multiply(wq(ui));
    const f1 = H.clone().sub(E).applyQuaternion(r1).normalize();
    const r2 = new THREE.Quaternion().setFromUnitVectors(f1, T2.clone().sub(E2).normalize());
    const fq = r2.clone().multiply(r1).multiply(wq(fi));
    const hq = r2.clone().multiply(r1).multiply(wq(hi));
    // Fingers point forward and slightly inward, along the box edge.
    const fingers = V(1, 0, 0).applyQuaternion(hq);
    hq.premultiply(new THREE.Quaternion().setFromUnitVectors(fingers, V(-sg * 0.25, 0.05, 1).normalize()));
    res[s] = [
      wq(ci).invert().multiply(uq), uq.clone().invert().multiply(fq), fq.clone().invert().multiply(hq),
    ].map((q) => q.toArray().map((v) => +v.toFixed(4)));
  }
  return res;
}

// ---- Images ----
const readImg = (f: string, w: number, h: number) => new Uint8Array(execFileSync('magick', [f, '-resize', `${w}x${h}!`, '-depth', '8', 'rgba:-'], { maxBuffer: 1 << 28 }));
const text = (str: string, w: number, h: number, color: string) => new Uint8Array(execFileSync('magick', ['-size', `${w}x${h}`, '-background', 'none', '-fill', color, '-font', 'Liberation-Sans-Bold', '-gravity', 'center', `label:${str}`, '-extent', `${w}x${h}`, '-depth', '8', 'rgba:-'], { maxBuffer: 1 << 28 }));
function rgb2hsv(r: number, g: number, b: number) {
  const mx = Math.max(r, g, b); const d = mx - Math.min(r, g, b); let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx ? d / mx : 0, mx / 255];
}
const isSkin = (r: number, g: number, b: number) => { const [h, s, v] = rgb2hsv(r, g, b); return h < 38 && s > 0.2 && s < 0.7 && v > 0.42; };
const hex = (c: number) => [c >> 16, (c >> 8) & 255, c & 255];

const A = 1024; // atlas edge
const REG = { body: [0, 512, 1024, 512], head: [0, 0, 512, 512], x0: [512, 0, 512, 448], x1: null, knit: [512, 448, 512, 64] };

function buildModel(name: string, cfg: Look) {
  const o = loadFbx(path.join(IN, 'src', `${cfg.src}.fbx`));
  let mesh: T.SkinnedMesh = null!; o.traverse((x) => { if ((x as T.SkinnedMesh).isSkinnedMesh) mesh = x as T.SkinnedMesh; });
  const G = mesh.geometry; const N = G.attributes.position.count;
  const mats = ([] as T.Material[]).concat(mesh.material);
  const bones = mesh.skeleton.bones;
  const bindWorld = BONES.map((n) => o.getObjectByName(`Bip01_${n}`)!.matrixWorld.clone());
  const model = { bindPos: bindWorld.map((m) => V().setFromMatrixPosition(m).multiplyScalar(0.01)) } as Model; // the rest follows below
  model.pelvisY = model.bindPos[0].y;
  model.offset = BONES.map((n, i) => (i === 0 ? V() : V().setFromMatrixPosition(bindWorld[parents[i]].clone().invert().multiply(bindWorld[i])).multiplyScalar(0.01)));
  model.bindQ = bindWorld.map((m) => new THREE.Quaternion().setFromRotationMatrix(m));

  // Relaxed fingers: finger bones get the idle rotation, expressed relative to the bind-pose hand.
  const bent = new Map<T.Object3D, T.Matrix4>();
  const inv = new Map<T.Object3D, T.Matrix4>(bones.map((b) => [b, b.matrixWorld.clone().invert()]));
  const bend = (b: T.Object3D, parentM: T.Matrix4) => {
    for (const c of b.children) if (/Finger/.test(c.name)) {
      const q = fingerPose[cfg.g][c.name] ?? c.quaternion;
      const m = parentM.clone().multiply(new THREE.Matrix4().compose(c.position, q, V(1, 1, 1)));
      bent.set(c, m.clone().multiply(inv.get(c) ?? c.matrixWorld.clone().invert())); bend(c, m);
    }
  };
  for (const s of ['L', 'R']) { const h = o.getObjectByName(`Bip01_${s}_Hand`)!; bend(h, h.matrixWorld); }

  // Expand to an unwelded vertex list in metres, model space (+z is forward).
  const slot = mats.map((m) => { const k = m.name.replace(/^[fm]\d+_/, ''); return k; });
  const vMat = new Uint8Array(N); for (const g of G.groups) vMat.fill(g.materialIndex!, g.start, g.start + g.count);
  const verts: Vert[] = [];
  const nm = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < N; i++) {
    const p0 = V().fromBufferAttribute(G.attributes.position, i); mesh.applyBoneTransform(i, p0); p0.applyMatrix4(mesh.matrixWorld);
    const n0 = V().fromBufferAttribute(G.attributes.normal, i).applyMatrix3(nm).normalize();
    const p = V(); const n = V(); const w = new Float32Array(BONES.length); let sum = 0;
    for (let k = 0; k < 4; k++) {
      const ww = G.attributes.skinWeight.getComponent(i, k); if (!ww) continue;
      const b = bones[G.attributes.skinIndex.getComponent(i, k)]; const m = bent.get(b); sum += ww;
      p.addScaledVector(m ? p0.clone().applyMatrix4(m) : p0, ww);
      n.addScaledVector(m ? n0.clone().transformDirection(m) : n0, ww);
      w[keptBone(b)] += ww;
    }
    p.multiplyScalar(0.01 / sum); n.normalize();
    verts.push({ p, n, w, u: G.attributes.uv.getX(i), v: 1 - G.attributes.uv.getY(i), s: slot[vMat[i]] });
  }
  let tris: Tri[] = [];
  for (let i = 0; i < N; i += 3) {
    if (cfg.drop?.includes(verts[i].s)) continue;
    tris.push([verts[i], verts[i + 1], verts[i + 2]]);
  }

  // Puffer padding along position-averaged normals.
  const key = (p: T.Vector3) => `${Math.round(p.x * 5e3)},${Math.round(p.y * 5e3)},${Math.round(p.z * 5e3)}`;
  const avg = new Map<string, T.Vector3>();
  for (const t of tris) for (const v of t) { const k = key(v.p); if (!avg.has(k)) avg.set(k, V()); avg.get(k)!.add(v.n); }
  const torso = ['Spine', 'Spine1', 'Spine2', 'L_Clavicle', 'R_Clavicle', 'L_UpperArm', 'R_UpperArm', 'L_Forearm', 'R_Forearm'].map((n) => BI[n]);
  const waist = model.bindPos[BI.Pelvis].y;
  for (const v of new Set(tris.flat())) {
    if (v.s !== 'body') continue;
    const n = avg.get(key(v.p))!.clone().normalize();
    const t = torso.reduce((a, b) => a + v.w[b], 0) * smooth(waist - 0.12, waist + 0.04, v.p.y);
    v.push = n.multiplyScalar((cfg.puff ?? 0) * t);
  }
  for (const v of new Set(tris.flat())) if (v.push) v.p.add(v.push);

  const extra: Tri[] = [];
  const eye = model.bindPos[BI.Head].clone(); eye.y += 0.099;
  if (cfg.beanie) addBeanie(tris, extra, model, eye);
  if (cfg.scarf) addScarf(tris, extra, model, eye);

  // ---- Atlas ----
  const slots = [...new Set(tris.map((t) => t[0].s))];
  const extras = slots.filter((s) => s !== 'body' && s !== 'head');
  const regions: Record<string, number[]> = { body: REG.body, head: REG.head };
  extras.forEach((s, i) => { const H = REG.x0[3]; const big = extras.length === 1 ? H : i === 0 ? H - 128 : 128; regions[s] = [512, i === 0 ? 0 : H - 128, 512, big]; });
  const atlas = new Uint8Array(A * A * 4);
  const prefix = mats[0].name.match(/^[fm]\d+_/)![0];
  for (const s of slots) {
    let file = path.join(IN, 'src', `${prefix}${s}_color.tga`);
    if (!fs.existsSync(file)) file = path.join(IN, 'src', `${prefix}${s}_color_blue.tga`);
    if (!fs.existsSync(file)) file = path.join(IN, 'src', `${prefix}${s.replace('_opacity', '')}_opacity_color.tga`);
    const W = 1024; let img = readImg(file, W, W);
    paint(img, W, s, tris, cfg, model);
    const [x, y, w, h] = regions[s];
    img = execFileSync('magick', ['-size', `${W}x${W}`, '-depth', '8', 'rgba:-', '-filter', 'Lanczos', '-resize', `${w}x${h}!`, 'rgba:-'], { input: Buffer.from(img), maxBuffer: 1 << 28 });
    for (let j = 0; j < h; j++) atlas.set(img.subarray(j * w * 4, (j + 1) * w * 4), ((y + j) * A + x) * 4);
  }
  knit(atlas, cfg);
  regions.knit = REG.knit;
  const place = (v: Vert) => {
    const [x, y, w, h] = regions[v.s];
    const u = clamp(v.u, 0, 1); const t = clamp(v.v, 0, 1);
    return [(x + 1 + u * (w - 2)) / A, (y + 1 + t * (h - 2)) / A];
  };
  tris = tris.concat(extra);

  // ---- Weld ----
  const map = new Map<string, number>(); const pos: number[] = []; const nor: number[] = []; const uv: number[] = []; const si: number[] = []; const sw: number[] = []; const pad: number[] = []; const index: number[] = [];
  for (const t of tris) for (const v of t) {
    const [u, w2] = place(v);
    const k = `${key(v.p)}|${Math.round(u * 4096)},${Math.round(w2 * 4096)}|${Math.round(v.n.x * 3)},${Math.round(v.n.y * 3)},${Math.round(v.n.z * 3)}`;
    let id = map.get(k);
    if (id === undefined) {
      id = pos.length / 3; map.set(k, id);
      pos.push(v.p.x, v.p.y, v.p.z); nor.push(v.n.x, v.n.y, v.n.z); uv.push(u, w2); pad.push(...(v.push ?? V()).toArray());
      const o4 = [...v.w].map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]).slice(0, 4);
      const s = o4.reduce((a, x) => a + x[0], 0); const q = o4.map((x) => Math.round((x[0] / s) * 255)); q[0] += 255 - q.reduce((a, b) => a + b, 0);
      for (let k4 = 0; k4 < 4; k4++) { si.push(o4[k4][1]); sw.push(q[k4]); }
    }
    index.push(id);
  }
  // ---- LODs: each level indexes into the same vertices ----
  const P = new Float32Array(pos);
  const attr = new Float32Array(P.length / 3 * 5);
  for (let i = 0; i < P.length / 3; i++) attr.set([nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2], uv[i * 2] * 4, uv[i * 2 + 1] * 4], i * 5);
  const full = new Uint32Array(index);
  const lods = [cfg.tris ?? 4200, 1400, 600].map((n, l) => {
    let [ix, err] = MeshoptSimplifier.simplifyWithAttributes(full, P, 3, attr, 5, [0.25, 0.25, 0.25, 0.4, 0.4], null, n * 3, 1, []);
    if (ix.length > n * 3 * 1.35) { const r = MeshoptSimplifier.simplify(full, P, 3, n * 3, 1, []); if (r[0].length < ix.length) [ix, err] = r; }
    if (ix.length > n * 3 * 2.2 && l === 2) [ix, err] = MeshoptSimplifier.simplifySloppy(full, P, 3, null, n * 3, 1);
    return ix;
  });
  // Drop unused vertices, LOD2 vertices first is not needed: buffers are small.
  const remap = new Map(); for (const l of lods) for (const i of l) if (!remap.has(i)) remap.set(i, remap.size);
  const order = [...remap.keys()]; const n = order.length;
  const bp = new Int16Array(n * 3); const bn = new Int8Array(n * 3); const bu = new Uint16Array(n * 2); const bi = new Uint8Array(n * 4); const bw = new Uint8Array(n * 4);
  order.forEach((s, d) => {
    for (let k = 0; k < 3; k++) { bp[d * 3 + k] = Math.round(P[s * 3 + k] * 1e4); bn[d * 3 + k] = Math.round(nor[s * 3 + k] * 127); }
    for (let k = 0; k < 2; k++) bu[d * 2 + k] = Math.round(uv[s * 2 + k] * 65535);
    for (let k = 0; k < 4; k++) { bi[d * 4 + k] = si[s * 4 + k]; bw[d * 4 + k] = sw[s * 4 + k]; }
  });
  const thick = MODEL[name] && cfg.puff ? Int8Array.from(order.flatMap((s) => pad.slice(s * 3, s * 3 + 3)), (v) => Math.round(v / PAD)) : null; // the padding of every point, so that wardrobe.ts can take exactly this off again
  const idx = lods.map((l) => Uint16Array.from(l, (i) => remap.get(i)));

  // Sole height per clip, so the lowest point of the walk/idle touches the ground.
  const lift: Record<string, number> = {}; const feet: number[] = [];
  for (let i = 0; i < n; i++) { const y = bp[i * 3 + 1] * 1e-4; if (y < 0.12) feet.push(i); }
  const invB = bindWorld.map((m, i) => new THREE.Matrix4().compose(model.bindPos[i], model.bindQ[i], V(1, 1, 1)).invert());
  for (const c of clips.filter((x) => x.name.startsWith(cfg.g))) {
    const mins: number[] = [];
    for (let f = 0; f < c.frames; f += c.name.endsWith('walk') ? 1 : 12) {
      const w = pose(model, c, f).map((m, i) => m.multiply(invB[i])); let mn = 9;
      for (const i of feet) {
        const p = V(bp[i * 3], bp[i * 3 + 1], bp[i * 3 + 2]).multiplyScalar(1e-4); let y = 0;
        for (let k = 0; k < 4; k++) if (bw[i * 4 + k]) y += p.clone().applyMatrix4(w[bi[i * 4 + k]]).y * bw[i * 4 + k] / 255;
        mn = Math.min(mn, y);
      }
      mins.push(mn);
    }
    mins.sort((a, b) => a - b);
    lift[c.name.slice(2)] = +(-mins[mins.length >> 1]).toFixed(4);
  }
  const walk = clips.find((c) => c.name === `${cfg.g}_walk`)!;
  const head = {
    lods: idx.map((l) => l.length), verts: n, g: cfg.g, pelvisY: +model.pelvisY.toFixed(4), lift, walkSpeed: +(walk.speed * model.pelvisY / walk.p0).toFixed(3),
    bindP: model.bindPos.flatMap((v) => v.toArray().map((x) => +x.toFixed(5))), bindQ: model.bindQ.flatMap((q) => q.toArray().map((x: number) => +x.toFixed(6))),
    offset: model.offset.flatMap((v) => v.toArray().map((x: number) => +x.toFixed(5))), tint: cfg.tint ? 1 : 0, ...(thick ? { pad: 1 } : {}),
  };
  model.head = head; model.cfg = cfg;
  writePack(path.join(OUT, `${name}.bin`), head, [bp, bu, ...idx, bn, bi, bw, ...(thick ? [thick] : [])]);
  const png = execFileSync('magick', ['-size', `${A}x${A}`, '-depth', '8', 'rgba:-', 'png:-'], { input: Buffer.from(atlas), maxBuffer: 1 << 28 });
  execFileSync('magick', ['png:-', '-quality', String(cfg.quality ?? 72), '-define', 'webp:alpha-quality=60', '-define', 'webp:method=6', '-define', 'webp:exact=true', path.join(OUT, `${name}.webp`)], { input: png });
  console.log(name, 'verts', n, 'tris', idx.map((l) => l.length / 3).join('/'), 'speed', head.walkSpeed, 'lift', JSON.stringify(lift), 'slots', slots.join(','),
    'bytes', fs.statSync(path.join(OUT, `${name}.bin`)).size, fs.statSync(path.join(OUT, `${name}.webp`)).size);
  return model;
}

// Container: uint32 JSON length, JSON (space padded to 4), then the arrays, each padded to 4; gzip.
function writePack(file: string, head: object, arrays: ArrayBufferView[]) {
  let j = Buffer.from(JSON.stringify(head)); j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
  const len = Buffer.alloc(4); len.writeUInt32LE(j.length);
  const parts: Buffer[] = [len, j];
  for (const a of arrays) { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); parts.push(b, Buffer.alloc((4 - (b.length % 4)) % 4)); }
  fs.writeFileSync(file, zlib.gzipSync(Buffer.concat(parts), { level: 9 }));
}

// Texel edits: logo removal, gloves, hair colour, recolouring, hi-vis vest.
function paint(img: Uint8Array, W: number, s: string, tris: Tri[], cfg: Look, model: Model) {
  const px = (x: number, y: number) => (y * W + x) * 4;
  for (const r of cfg.erase?.filter((e) => e.s === s) ?? []) { // fill by interpolating between left and right border columns
    const [x0, y0, x1, y1] = r.r.map((v: number) => Math.round(v * W));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const t = (x - x0) / (x1 - x0); const a = px(x0 - 3 - ((x * 7) % 5), y); const b = px(x1 + 3 + ((x * 5) % 6), y);
      for (let k = 0; k < 3; k++) img[px(x, y) + k] = r.c ? hex(r.c)[k] : img[a + k] * (1 - t) + img[b + k] * t;
    }
  }
  for (const t of cfg.text?.filter((e) => e.s === s) ?? []) {
    const [x0, y0, x1, y1] = t.r.map((v: number) => Math.round(v * W)); const w = x1 - x0; const h = y1 - y0;
    const im = text(t.t, w, h, t.c ?? '#d8dad8');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const q = ((t.flip ? h - 1 - y : y) * w + (t.flip ? w - 1 - x : x)) * 4; const a = im[q + 3] / 255; const d = px(x0 + x, y0 + y);
      for (let k = 0; k < 3; k++) img[d + k] = img[d + k] * (1 - a) + im[q + k] * a;
    }
  }
  // Rasterise bone groups and rest position into texture space.
  const info = new Float32Array(W * W * 5).fill(-1);
  if (s === 'body') for (const t of tris) {
    if (t[0].s !== s) continue;
    const P = t.map((v) => [clamp(v.u, 0, 1) * W, clamp(v.v, 0, 1) * W]);
    const area = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]); if (!area) continue;
    const hand = t.reduce((a, v) => a + v.w[BI.L_Hand] + v.w[BI.R_Hand], 0) / 3;
    const arm = t.reduce((a, v) => a + v.w[BI.L_UpperArm] + v.w[BI.R_UpperArm] + v.w[BI.L_Forearm] + v.w[BI.R_Forearm], 0) / 3;
    const foot = t.reduce((a, v) => a + v.w[BI.L_Foot] + v.w[BI.R_Foot] + v.w[BI.L_Toe0] + v.w[BI.R_Toe0], 0) / 3;
    const xs = P.map((p) => p[0]); const ys = P.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys)) - 2); y <= Math.min(W - 1, Math.max(...ys) + 2); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs)) - 2); x <= Math.min(W - 1, Math.max(...xs) + 2); x++) {
      const a = ((P[1][0] - x) * (P[2][1] - y) - (P[2][0] - x) * (P[1][1] - y)) / area;
      const b = ((P[2][0] - x) * (P[0][1] - y) - (P[0][0] - x) * (P[2][1] - y)) / area; const c = 1 - a - b;
      const inside = a >= -0.001 && b >= -0.001 && c >= -0.001; const i = (y * W + x) * 5;
      const near = Math.min(a, b, c) > -4 / Math.sqrt(Math.abs(area));
      if (!inside && !(near && info[i] < 0)) continue;
      info[i] = hand; info[i + 1] = arm; info[i + 2] = foot;
      info[i + 3] = a * t[0].p.y + b * t[1].p.y + c * t[2].p.y; info[i + 4] = a * t[0].p.x + b * t[1].p.x + c * t[2].p.x;
    }
  }
  const gl = cfg.gloves && hex(cfg.gloves);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const d = px(x, y); const i = (y * W + x) * 5; let [r, g, b] = [img[d], img[d + 1], img[d + 2]]; const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255;
    if (s === 'body') {
      if (gl && info[i] > 0.4 && isSkin(r, g, b)) { const k = 0.55 + lum * 0.75 + ((x + y) % 4 < 2 ? 0.05 : 0); [r, g, b] = gl.map((v: number) => v * k); }
      if (info[i + 2] > 0.3 && isSkin(r, g, b) && cfg.socks) [r, g, b] = [30 + lum * 14, 28 + lum * 14, 28 + lum * 14];
      if (cfg.chest && info[i + 3] > model.bindPos[BI.Spine1].y && info[i] < 0.2 && isSkin(r, g, b)) [r, g, b] = hex(cfg.chest).map((v) => v * (0.5 + lum));
      if (cfg.white && lum > 0.45 && rgb2hsv(r, g, b)[1] < 0.16) [r, g, b] = hex(cfg.white).map((v) => v * lum);
      if (cfg.vest && info[i] >= 0 && info[i + 1] < 0.55 && info[i + 3] > model.bindPos[BI.Pelvis].y - 0.12) {
        const [h, sat] = rgb2hsv(r, g, b);
        if (h > 22 && h < 48 && sat > 0.2 && lum > 0.22) {
          const k = clamp(lum * 1.45, 0.25, 1.12); [r, g, b] = [205 * k, 226 * k, 38 * k];
          const yy = info[i + 3] - model.bindPos[BI.Pelvis].y;
          if ((yy > 0.07 && yy < 0.125) || (yy > 0.25 && yy < 0.305)) { const e = 0.72 + lum * 0.35; [r, g, b] = [206 * e, 210 * e, 208 * e]; }
        }
      }
      if (cfg.recolor) for (const c of cfg.recolor) {
        const [h, sat, v] = rgb2hsv(r, g, b);
        if (h >= c.h[0] && h <= c.h[1] && sat >= (c.s ?? 0.15) && v > (c.v ?? 0) && !(info[i] > 0.4)) [r, g, b] = hex(c.to).map((q) => clamp(q * lum * (c.k ?? 2), 0, 255));
      }
    }
    if (cfg.greyHair && s !== 'body' && !/glasses/.test(s)) {
      const [h] = rgb2hsv(r, g, b);
      const u = x / W; const t = y / W; const skin = Math.hypot((u - 0.5) / 0.24, (t - 0.38) / 0.24) < 1 || (t > 0.525 && t < 0.655); // face and neck of this atlas
      const hair = s === 'head' ? (skin ? smooth(27, 32, h) : smooth(14, 19, h)) * (h < 60 ? 1 : 0) * (y < W * 0.86 || x > W * 0.33 ? 1 : 0) : 1;
      const m = clamp(lum * 1.1 + 0.08, 0, 0.86) * 255; r += (m * 1.0 - r) * hair * 0.88; g += (m * 0.985 - g) * hair * 0.88; b += (m * 0.96 - b) * hair * 0.88;
      if (s === 'head' && (h > 340 || h < 12)) if (y > W * 0.36 && y < W * 0.45 && x > W * 0.43 && x < W * 0.57) { r = r * 0.86 + 12; g = g * 0.9 + 26; b = b * 0.9 + 22; }
    }
    if (s === 'head' && cfg.skin) { const [h] = rgb2hsv(r, g, b); if (h < 40) { r *= cfg.skin[0]; g *= cfg.skin[1]; b *= cfg.skin[2]; } }
    img[d] = clamp(r, 0, 255); img[d + 1] = clamp(g, 0, 255); img[d + 2] = clamp(b, 0, 255);
  }
  if (/opacity/.test(s) || /glasses/.test(s)) { // no dark fringe: transparent texels take the mean colour
    let c = [0, 0, 0]; let n = 0;
    for (let i = 0; i < img.length; i += 4) if (img[i + 3] > 200) { c[0] += img[i]; c[1] += img[i + 1]; c[2] += img[i + 2]; n++; }
    c = c.map((v) => v / Math.max(1, n));
    for (let i = 0; i < img.length; i += 4) if (img[i + 3] < 60) for (let k = 0; k < 3; k++) img[i + k] = c[k];
  } else for (let i = 3; i < img.length; i += 4) img[i] = 255;
}

// Knitted wool strip: left half beanie, right half scarf.
function knit(atlas: Uint8Array, cfg: Look) {
  const [X, Y, W, H] = REG.knit;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const scarf = x >= W / 2; const c = scarf ? cfg.scarf : cfg.beanie; const col = hex(c?.c ?? 0x222222); const c2 = hex(c?.c2 ?? c?.c ?? 0x222222);
    const rib = 0.8 + 0.2 * Math.abs(Math.sin(x * Math.PI / 4)) + 0.08 * Math.sin((y + (x % 8 < 4 ? 0 : 2)) * Math.PI / 2);
    const use = c?.c2 && (scarf ? (Math.floor(x / 24) % 3 === 0 || Math.floor(y / 12) % 4 === 0) : y > 20 && y < 30) ? c2 : col;
    const d = ((Y + y) * A + X + x) * 4; for (let k = 0; k < 3; k++) atlas[d + k] = clamp(use[k] * rib, 0, 255); atlas[d + 3] = 255;
  }
}

function gridMesh(rows: number, cols: number, at: (i: number, j: number, jr: number) => [p: T.Vector3, u: number, v: number], weight: (p: T.Vector3) => Float32Array, extra: Tri[], closed = true) {
  const g = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols + 1 }, (_, j) => { const [p, u, v] = at(i, closed && j === cols ? 0 : j, j); return { p, n: V(), w: weight(p), u, v, s: 'knit' }; }));
  const add = (a: Vert, b: Vert, c: Vert) => { const n = b.p.clone().sub(a.p).cross(c.p.clone().sub(a.p)); for (const q of [a, b, c]) q.n.add(n); extra.push([a, b, c]); };
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = g[i][j]; const b = g[i + 1][j]; const c = g[i + 1][j + 1]; const d = g[i][j + 1]; add(a, b, c); add(a, c, d); }
  if (closed) for (const r of g) { const s = r[0].n.clone().add(r[cols].n); r[0].n.copy(s); r[cols].n.copy(s); }
  for (const r of g) for (const q of r) q.n.normalize();
}
const only = (...pairs: [bone: string, weight: number][]) => { const w = new Float32Array(BONES.length); for (const [b, v] of pairs) w[BI[b]] = v; return w; };

function addBeanie(tris: Tri[], extra: Tri[], model: Model, eye: T.Vector3) {
  const C = V(0, eye.y + 0.012, model.bindPos[BI.Head].z + 0.016); // centre of the skull
  const headV = [...new Set(tris.flat())].filter((v) => v.w[BI.Head] > 0.5 && v.p.y > eye.y - 0.05);
  const rimY = (z: number) => eye.y + 0.012 + clamp((z - C.z) / 0.1, -1, 1) * 0.034; // higher over the brow, lower at the neck
  const cols = 18; const rows = 7;
  const dirs = (i: number, j: number) => { const a = (j / cols) * Math.PI * 2; const t = i / rows; return { a, t }; };
  const R = (d: T.Vector3) => { // distance of the head surface in this direction, hair capped
    let m = 0.085; for (const v of headV) { const q = v.p.clone().sub(C); const l = q.length(); if (q.dot(d) / l > 0.965) m = Math.max(m, l); }
    return Math.min(m, 0.094 + 0.018 * Math.abs(d.z) + 0.012 * Math.max(0, d.y)) + 0.007;
  };
  const el0: number[] = []; for (let j = 0; j < cols; j++) { const a = (j / cols) * Math.PI * 2; el0.push(Math.asin(clamp((rimY(C.z + Math.cos(a) * 0.1) - C.y) / 0.115, -0.6, 0.6))); }
  const rad = Array.from({ length: rows + 1 }, (_, i) => Array.from({ length: cols }, (_, j) => { const { a, t } = dirs(i, j); const e = el0[j] + (Math.PI / 2 - el0[j]) * (1 - t); return R(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))); }));
  const point = (i: number, j: number, off = 0) => {
    const { a, t } = dirs(i, j); const e = el0[j] + (Math.PI / 2 - el0[j]) * (1 - t); const jj = (k: number) => rad[i][(j + k + cols) % cols];
    const r = i === 0 ? rad[0].reduce((x, y) => x + y) / cols + 0.003 : (jj(-1) + jj(0) * 2 + jj(1)) / 4 + off;
    return C.clone().add(V(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)).multiplyScalar(r));
  };
  const w = () => only(['Head', 1]);
  gridMesh(rows, cols, (i: number, j: number, jr: number) => [point(i, j), jr / cols * 0.48, i / rows * 0.6], w, extra);
  // Folded cuff: outer band with an inner lip.
  gridMesh(3, cols, (i: number, j: number, jr: number) => { const p = point(rows, j, [0.004, 0.011, 0.010, -0.004][i]); p.y += [0.036, 0.030, -0.003, -0.006][i]; return [p, jr / cols * 0.48, 0.62 + i * 0.12]; }, w, extra);
  // Hair under the wool is pressed inside.
  for (const v of headV) { const q = v.p.clone().sub(C); if (v.p.y < rimY(v.p.z) + 0.004) continue; const l = q.length(); const m = R(q.clone().normalize()) - 0.016; if (l > m) v.p.copy(C).add(q.multiplyScalar(m / l)); }
}

function addScarf(tris: Tri[], extra: Tri[], model: Model, eye: T.Vector3) {
  const neck = model.bindPos[BI.Neck]; const y0 = neck.y + 0.045;
  const near = [...new Set(tris.flat())].filter((v) => Math.abs(v.p.y - y0) < 0.045 && Math.hypot(v.p.x, v.p.z - neck.z) < 0.16 && v.w[BI.L_UpperArm] + v.w[BI.R_UpperArm] < 0.2 && (v.s === 'body' || v.s === 'head'));
  const C = V(0, y0, neck.z + 0.012); const cols = 20;
  const raw = Array.from({ length: cols }, (_, j) => { const a = (j / cols) * Math.PI * 2; let m = 0.066; for (const v of near) { const dx = v.p.x - C.x; const dz = v.p.z - C.z; const l = Math.hypot(dx, dz); if ((dx * Math.sin(a) + dz * Math.cos(a)) / l > 0.95) m = Math.max(m, l); } return Math.min(m, 0.098); });
  const rs = raw.map((_, j) => [-2, -1, 0, 1, 2].reduce((s, k) => s + raw[(j + k + cols) % cols], 0) / 5);
  const w = (p: T.Vector3) => { const t = smooth(-0.05, 0.05, p.y - y0) * 0.55; return only(['Neck', 0.35 + t * 0.65], ['Spine2', 0.65 - t * 0.65]); };
  const ring = (dy: number, dr: number, th: number, hh: number, phase: number) => gridMesh(6, cols, (i: number, j: number, jr: number) => {
    const a = (j / cols) * Math.PI * 2; const b = -(i / 6) * Math.PI * 2; const lump = 1 + 0.1 * Math.sin(a * 3 + phase);
    const r = rs[j] + dr + Math.cos(b) * th * lump + th * 0.4;
    return [V(C.x + Math.sin(a) * r, y0 + dy + Math.sin(b) * hh * lump - Math.cos(a) * 0.014 + 0.006 * Math.sin(a * 2 + phase), C.z + Math.cos(a) * r), 0.52 + (jr / cols) * 0.46, (i / 6) * 0.9 + 0.05];
  }, w, extra);
  ring(-0.012, 0.010, 0.017, 0.026, 0); ring(0.022, 0.000, 0.014, 0.022, 2);
  // Hanging end, laid on the chest.
  const chest = [...new Set(tris.flat())].filter((v) => v.s === 'body' && v.p.z > neck.z);
  const rows = 6; const x0 = 0.045;
  const zAt = (x: number, y: number) => { let m = neck.z + 0.05; for (const v of chest) if (Math.abs(v.p.x - x) < 0.045 && Math.abs(v.p.y - y) < 0.05) m = Math.max(m, v.p.z); return m; };
  const col = Array.from({ length: rows + 1 }, (_, i) => zAt(x0, y0 - 0.03 - i * 0.05));
  gridMesh(rows, 6, (i: number, j: number, jr: number) => {
    const b = (j / 6) * Math.PI * 2; const y = y0 - 0.03 - i * 0.05; const f = i === rows ? 0.7 : 1;
    return [V(x0 + i * 0.004 + Math.cos(b) * 0.036, y, col[i] + 0.008 + Math.sin(b) * 0.011 * f), 0.52 + (jr / 6) * 0.2, i / rows * 0.9 + 0.05];
  }, (p: T.Vector3) => { const t = smooth(y0 - 0.3, y0 - 0.12, p.y); return only(['Spine2', t], ['Spine1', 1 - t]); }, extra);
}

fs.mkdirSync(OUT, { recursive: true });
const built: Record<string, Model> = {};
for (const [name, cfg] of Object.entries(MODELS)) if (!ONLY || ONLY.split(',').includes(name)) built[name] = buildModel(name, cfg);
const any = (g: string) => Object.values(built).find((m) => m.cfg.g === g);
if (any('m') && any('f')) {
  const { meta, buf } = packClips();
  const head = { bones: BONES, parents, clips: meta, carry: { m: carryPose(any('m')!, clips.find((c) => c.name === 'm_idle')!), f: carryPose(any('f')!, clips.find((c) => c.name === 'f_idle')!) } };
  writePack(path.join(OUT, 'anims.bin'), head, [buf]);
  console.log('anims', fs.statSync(path.join(OUT, 'anims.bin')).size);
}
let total = 0; for (const f of fs.readdirSync(OUT)) total += fs.statSync(path.join(OUT, f)).size;
console.log('total bytes', total);
