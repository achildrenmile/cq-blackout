// Animated people. Models: Microsoft Rocketbox (MIT), converted by tools/build-models.ts, see docs/assets.md.
// One skinned mesh, one atlas texture and one draw call per person; all levels of detail share the vertex buffers.
import { DAY2 } from '../core/flags.ts';
import * as THREE from 'three';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { QualityName } from '../core/quality.ts';
import type { BodyHead, Clip, ClipsHead } from './pack.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { loadBody, loadClips, preloadPeople } from './early.ts';
import { climate } from '../core/climate.ts';
import { DAY3 } from '../core/flags.ts';
import { ROOM_FACES, dressShader, headgear, coat, lookUniforms, softLight, variant, type Look, type Rgb } from './looks.ts';
import { den } from './den.ts';

export type Role = 'resident' | 'helper' | 'dispatcher' | 'firefighter' | 'police' | 'medic' | 'patrol' | 'crowd';
export type Pose = 'warm' | 'cup' | 'radio' | 'listen' | 'text' | 'fold' | 'greet';
export type Action = 'idle' | 'walk' | 'talk' | 'carry';
export type Load = 'box' | 'can' | 'cool' | 'crate' | THREE.Mesh; // or a thing of one's own, its middle between the hands
export type Spawn = { id: string; role?: Role; x: number; z: number; facing?: number; room?: Rgb | null; scale?: number; model?: string | null; look?: Look | null; load?: Load };
type Model = { name: string; head: BodyHead; geometries: THREE.BufferGeometry[]; map: THREE.Texture; inverses: THREE.Matrix4[]; sphere: THREE.Sphere; box: THREE.Box3; headForward: THREE.Vector3; plain: THREE.Material };
type Anims = Omit<ClipsHead, 'clips'> & { clips: Record<string, Clip>; data: Int16Array; index: Record<string, number> };
type ClipName = 'idle' | 'walk' | 'talk' | 'look';
/** Everybody who was spawned. pose0 and poseK: the pose the arms are in and how far, wish: the one they shall take. */
type Somebody = {
  id: string; role: Role; model: string; load: Load; x: number; z: number; y: number; facing: number; want: number; speed: number; target: Point | null; action: Action; carry: boolean; seed: number;
  clip: ClipName; time: number; fade: number; acc: number; headYaw: number; headPitch: number; jaw: number; nextLook: number; onDone: (() => void) | null; carryK: number; lod: number;
  scale: number; girth: number; tint: number[] | null; root: THREE.Group; room: Rgb | null; sit: number; hidden: boolean; look0: Look; pose0: Pose | null; poseK: number;
  child?: boolean; late?: boolean; show?: number; wish?: Pose | null; held?: boolean; attend?: boolean; mood?: number; look?: boolean; last?: number; stepping?: boolean | Point; stepAcc?: number; life?: number; calm?: number;
  propKind?: Pose | null; prop?: THREE.Mesh | null; box?: THREE.Mesh; bx?: number; bz?: number; slope?: THREE.Quaternion;
  /** Only while sparing: where he stood when his bones were last worked out; still: they are as they were in the last picture; fresh: the graphics card does not have them yet. */ at?: number[]; still?: boolean; fresh?: boolean;
};
/** What build() adds once the files are there. */
type Body = { m: Model; bones: THREE.Bone[]; mesh: THREE.SkinnedMesh; ownMaterial: THREE.Material | null; gear?: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; pose: Float32Array; from: Float32Array; live: Float32Array; carryQ: [number, number[]][] };
type Built = Somebody & Body & { ready: true };
type Person = Built | (Somebody & Partial<Body> & { ready: false });
export type People = ReturnType<typeof createPeople>;

const ROLES: Record<Role, string[]> = {
  resident: ['resident'], helper: ['helper'], dispatcher: ['dispatcher'], firefighter: ['firefighter'], police: ['police'], medic: ['medic'],
  patrol: ['man4'],
  crowd: ['man1', 'woman2', 'man4', 'woman1', 'man3', 'man2'],
};
const TINTS = [[1, 1, 1], [0.75, 0.85, 1.15], [1.15, 0.9, 0.75], [0.8, 1.02, 0.8], [0.7, 0.7, 0.74], [1.2, 1.15, 1.05], [1.05, 0.72, 0.72]];
const LOD: Record<QualityName, number[]> = { low: [7, 24], medium: [11, 36], high: [18, 60] };
const FADE = 0.32;
const WOOL = new Set(['helper', 'man2', 'man3', 'man4', 'woman1', 'woman2']); // have a knitted hat of their own
const TAU = Math.PI * 2;
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function createPeople(ctx: Context, terrain: { heightAt: HeightAt }) {
  const { scene, camera } = ctx;
  const q = () => ctx.quality;
  const level = LOD[q().name] ?? LOD.medium;
  const rng = ctx.rng ? mulberry(Math.floor(ctx.rng() * 2 ** 31)) : mulberry(7);
  const group = new THREE.Group(); group.name = 'people'; scene.add(group);
  const people = new Map<string, Person>();
  let gone: readonly string[] = [], quiet: Set<string> | null = null; const models = new Map<string, Promise<Model>>(), here = new Set<string>();
  let anims: Anims = null!; /* there before the first body is built */ let frame = 0; let crowdNo = 0; let disposed = false;

  const animReady = loadClips().then(({ head, data }) => {
    anims = { ...head, clips: Object.fromEntries(head.clips.map((c) => [c.name, c])), data, index: Object.fromEntries(head.bones.map((n, i) => [n, i])) };
  });

  function loadModel(name: string) { // files, clothes and texture: body.ts, mostly in a worker
    if (models.has(name)) return models.get(name)!;
    const p = Promise.all([loadBody(name, q().name), animReady]).then(([{ head, image, index, pos, uv, si, sw, nor, arm }]) => {
      const attrs = {
        position: new THREE.BufferAttribute(pos, 3), uv: new THREE.BufferAttribute(uv, 2, true), normal: new THREE.BufferAttribute(nor, 4, true),
        aArm: new THREE.BufferAttribute(arm, 2, true), skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true),
      };
      const sphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
      const box = new THREE.Box3(new THREE.Vector3(-0.8, -0.1, -0.8), new THREE.Vector3(0.8, 2.1, 0.8));
      const geometries = index.map((ix: THREE.TypedArray) => {
        const g = new THREE.BufferGeometry(); for (const k in attrs) g.setAttribute(k, attrs[k as keyof typeof attrs]);
        g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = sphere; g.boundingBox = box; return g;
      });
      const map = new THREE.Texture(image); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = q().name === 'low' ? 1 : 4; map.needsUpdate = true; ctx.renderer?.initTexture(map); // one at a time instead of all in the first picture
      const inverses = anims.bones.map((_, i: number) => new THREE.Matrix4().compose(
        new THREE.Vector3().fromArray(head.bindP, i * 3), new THREE.Quaternion().fromArray(head.bindQ, i * 4), new THREE.Vector3(1, 1, 1)).invert());
      const headForward = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().fromArray(head.bindQ, anims.index.Head * 4).invert());
      const m = { name, head, geometries, map, inverses, sphere, box, headForward } as Model; m.plain = makeMaterial(m, {}); here.add(name); return m;
    });
    models.set(name, p);
    return p;
  }

  /** Makes these bodies ready before anybody needs them, so that nobody has to fade in. */
  const prepare = (names: string[]) => { for (const n of names) loadModel(n).catch(() => {}); };

  const RETRO = new Set(['helper', 'medic', 'firefighter']); // reflective tape is part of their texture
  function makeMaterial(m: Model, look: Look, tint?: number[] | null, room?: Rgb | null) {
    const Mat = q().name === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const mat = new Mat({ map: m.map, alphaTest: 0.4, side: THREE.DoubleSide }) as THREE.MeshStandardMaterial; // or its simpler brother
    if (mat.isMeshStandardMaterial) { mat.roughness = 0.86; mat.metalness = 0; }
    // Clothes sit in the lower half of the atlas, faces and hair in the upper half; only clothes are tinted.
    const u = lookUniforms(look, { tint, room, head: m.head, joint: m.head.bindP.slice(anims.index.Head * 3, anims.index.Head * 3 + 3), shoulder: m.head.bindP[anims.index.L_UpperArm * 3], retroCloth: RETRO.has(m.name), lamps: ctx.lamps });
    mat.onBeforeCompile = (s) => dressShader(s, u); mat.customProgramCacheKey = () => 'cq-person'; mat.userData.show = u.uShow; mat.userData.mood = u.uMood; if (DAY3) mat.userData.room = u.uRoom;
    return mat;
  }
  const gearMat = new (q().name === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ vertexColors: true, side: THREE.DoubleSide, ...(q().name === 'low' ? {} : { roughness: 0.9 }) }); gearMat.onBeforeCompile = softLight; gearMat.customProgramCacheKey = () => 'cq-gear';

  // Soft contact shadow under every person, one draw call for all.
  const blobs = blobShadows(192); blobs.material.opacity = q().shadows ? 0.42 : 0.58; group.add(blobs);
  const loads = { box: carryBox(), can: carryCan(), cool: carryCool(), crate: carryCrate() };

  // room: light colour for people indoors, who do not count as crowd. A small scale means a child: it is only hinted at, by a cave of blankets (den.ts).
  function spawn({ id, role = 'crowd', x, z, facing = 0, room = null, scale = 0, model: wish = null, look = null, load = 'box' }: Spawn) {
    if (people.has(id)) remove(id);
    if (role === 'crowd' && !room && [...people.values()].filter((p) => p.role === 'crowd' && !p.room).length >= q().people) return null;
    const list = ROLES[role] ?? ROLES.crowd;
    const n = role !== 'crowd' ? 0 : room ? [...id].reduce((a, c) => a + c.charCodeAt(0), 0) : crowdNo++;
    const model = wish ?? list[n % list.length];
    const p = {
      id, role, model, load, x, z, y: terrain.heightAt(x, z), facing, want: facing, speed: 0, target: null, action: 'idle', carry: false, seed: rng(),
      clip: 'idle', time: rng() * 9, fade: 1, acc: 0, headYaw: 0, headPitch: 0, jaw: 0, nextLook: 4 + rng() * 14, ready: false, onDone: null, carryK: 0, lod: -1,
      scale: role === 'resident' ? 0.97 : 0.955 + rng() * 0.085, girth: role === 'crowd' ? 0.97 + rng() * 0.09 : 1,
      tint: role === 'crowd' ? TINTS[(Math.floor(n / list.length) * 3 + n) % TINTS.length] : null,
      root: new THREE.Group(), room, sit: 0, hidden: false,
    } as Person; // the rest follows below and in build()
    p.look0 = look ? { ...(look.face === undefined ? {} : variant(model, look.face)), ...look } : role === 'crowd' && !scale ? variant(model, room ? ROOM_FACES[id] ?? n : Math.floor(n / list.length) + n) : {};
    if (!room && (role === 'crowd' || role === 'patrol')) p.look0 = { ...coat(model, climate.season, [...id].reduce((a, c) => a * 3 + c.charCodeAt(0), 0)), ...p.look0 }; // a jacket of one's own comes first
    if (climate.snow && p.look0.cap !== undefined && WOOL.has(model)) p.look0 = { ...p.look0, cap: undefined }; // woolly hats in winter
    if (role === 'resident' && climate.season !== 'summer') p.look0 = { ...p.look0, kerchief: true };
    if (scale) { p.scale = scale; p.child = scale < 0.85; p.girth = 1; }
    p.pose0 = null; p.poseK = 0; p.root.userData.warm = !!room; people.set(id, p); group.add(p.root); placeRoot(p);
    if (p.child) { p.scale = p.girth = 1; placeRoot(p); p.root.add(...den(gearMat, room)); return p.root; }
    const waits = !here.has(model); loadModel(model).then((m) => { p.late = waits && frame > 0; if (people.get(id) === p && !disposed) build(p as Built, m); });
    return p.root;
  }

  function build(p: Built, m: Model) {
    p.m = m;
    p.bones = anims.bones.map((n: string, i: number) => { const b = new THREE.Bone(); b.name = n; b.position.fromArray(m.head.offset, i * 3); return b; });
    anims.parents.forEach((q0: number, i: number) => { if (q0 >= 0) p.bones[q0].add(p.bones[i]); });
    const tint = p.tint && m.head.tint && !p.look0.vest ? p.tint : null, material = p.late || p.room || tint || p.role === 'resident' || Object.values(p.look0).some((v) => v !== undefined) ? makeMaterial(m, p.look0, tint, p.room) : m.plain;
    p.ownMaterial = material !== m.plain ? material : null;
    p.mesh = new THREE.SkinnedMesh(m.geometries[1], material);
    p.mesh.boundingSphere = m.sphere; p.mesh.boundingBox = m.box;
    p.root.add(p.bones[0], p.mesh);
    p.mesh.bind(new THREE.Skeleton(p.bones, m.inverses), new THREE.Matrix4());
    const gear = headgear(p.look0, p.model.startsWith('woman')); if (gear) { const h = new THREE.Mesh(gear, p.room ? warmGear(p.room) : gearMat); h.quaternion.fromArray(m.head.bindQ, anims.index.Head * 4).invert(); h.castShadow = !!q().shadows && !p.room; p.gear = h; p.bones[anims.index.Head].add(h); }
    const n = anims.bones.length;
    p.pose = new Float32Array(n * 4 + 3); p.from = new Float32Array(n * 4 + 3); p.live = new Float32Array(n * 4 + 3);
    p.carryQ = carryQuats(m.head.g);
    p.ready = true; if (p.carry) p.carryK = 1; if (p.late) show(p, 0);
    sample(p, p.pose); p.live.set(p.pose); apply(p);
  }

  /** Bones and skin are worked out again only when he has moved. The picture is the same, the processor of a phone has less to do. */
  function thrifty(p: Built) {
    const hips = p.bones[0], skin = p.mesh.skeleton, world = hips.updateMatrixWorld, send = skin.update; p.at = [];
    hips.updateMatrixWorld = function (force) { if (!p.still) world.call(this, force); }; skin.update = function () { if (p.fresh === false) return; p.fresh = false; send.call(this); };
  }
  function show(p: Person, k: number) { p.show = k; p.ownMaterial!.userData.show.value = k; if (p.gear) p.gear.visible = k > 0.6; } // somebody whose files came after the first picture
  function warmGear(room: Rgb) { return new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: new THREE.Color(...room).multiplyScalar(0.8) }); }

  function carryQuats(g: string) {
    const out: [number, number[]][] = []; for (const s of ['L', 'R']) ['UpperArm', 'Forearm', 'Hand'].forEach((n, i) => out.push([anims.index[`${s}_${n}`], anims.carry[g][s][i]]));
    return out;
  }

  function setClip(p: Built, clip: ClipName, time: number) {
    if (p.clip === clip) return;
    if (p.ready) p.from.set(p.live);
    p.clip = clip; p.time = time ?? 0; p.fade = p.ready ? 0 : 1;
  }

  // Reads the current clip at p.time into out: quaternions, then root position.
  function sample(p: Built, out: Float32Array) {
    const c = anims.clips[`${p.m.head.g}_${p.clip}`]; const n = anims.bones.length; const stride = n * 3 + 3; const D = anims.data;
    const f = ((p.time * c.fps) % c.frames + c.frames) % c.frames; const i0 = Math.floor(f) % c.frames; const i1 = (i0 + 1) % c.frames; const t = f - Math.floor(f);
    let a = c.offset + i0 * stride; let b = c.offset + i1 * stride; const s = p.m.head.pelvisY / c.p0;
    for (let k = 0; k < 3; k++) out[n * 4 + k] = (D[a + k] * (1 - t) + D[b + k] * t) * 1e-4 * s;
    out[n * 4 + 1] += p.m.head.lift[p.clip];
    a += 3; b += 3;
    for (let i = 0; i < n; i++, a += 3, b += 3) {
      const ax = D[a] / 32767; const ay = D[a + 1] / 32767; const az = D[a + 2] / 32767; const aw = Math.sqrt(Math.max(0, 1 - ax * ax - ay * ay - az * az));
      const bx = D[b] / 32767; const by = D[b + 1] / 32767; const bz = D[b + 2] / 32767; const bw = Math.sqrt(Math.max(0, 1 - bx * bx - by * by - bz * bz));
      mix(out, i * 4, ax, ay, az, aw, bx, by, bz, bw, t);
    }
  }

  function apply(p: Built) {
    const n = anims.bones.length; const L = p.live; const ix = anims.index;
    if (p.carryK > 0) for (const [i, qv] of p.carryQ) mix(L, i * 4, L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3], qv[0], qv[1], qv[2], qv[3], p.carryK);
    for (let i = 0; i < n; i++) p.bones[i].quaternion.set(L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3]);
    p.bones[0].position.set(L[n * 4], L[n * 4 + 1], L[n * 4 + 2]);
    if (!p.sit) stand(p);
    if (p.jaw > 0.001) p.bones[ix.MJaw].quaternion.multiply(tq.setFromAxisAngle(AZ, -p.jaw));
    tr.identity();
    if (Math.abs(p.headYaw) > 0.01 || Math.abs(p.headPitch) > 0.01) {
      // Rest axes of the spine chain: local x runs up the neck, local z is the nodding axis.
      for (const [name, k] of [['Spine2', 0.22], ['Neck', 0.32], ['Head', 0.46]] as const) { tq.setFromAxisAngle(AX, p.headYaw * k).multiply(qa.setFromAxisAngle(AZ, -p.headPitch * k)); p.bones[ix[name]].quaternion.multiply(tq); if (name === 'Neck') tr.copy(tq).invert(); }
    }
    // The shoulders hang on the neck bone, but a turned head leaves them where they are: otherwise they pull vest and coat through their own collar.
    for (const n of ['L_Clavicle', 'R_Clavicle']) { const b = p.bones[ix[n]]; b.position.fromArray(p.m.head.offset, ix[n] * 3).applyQuaternion(tr); b.quaternion.premultiply(tr); }
    if (!p.sit && p.poseK > 0.01 && ARMS[p.pose0!]) armPose(p);
    if (p.sit) sitDown(p); // last, the arms hang on the neck bone
  }

  // Sitting: legs and arms get fixed directions in the space of the model, the clip keeps moving the upper body.
  function sitDown(p: Built) {
    const ix = anims.index, h = p.m.head, s = p.seed - 0.5;
    p.bones[0].position.set(0, p.sit / p.scale + 0.1, -0.02);
    const bind = (n: string) => qa.fromArray(h.bindQ, ix[n] * 4); const at = (n: string, o: THREE.Vector3) => o.fromArray(h.bindP, ix[n] * 3);
    const aim = (n: string, end: string, x: number, y: number, z: number, parentWorld: THREE.Quaternion) => { at(n, va); at(end, vb).sub(va).normalize(); const want = qb.setFromUnitVectors(vb, vn.set(x, y, z).normalize()).multiply(bind(n)); p.bones[ix[n]].quaternion.copy(qs.copy(parentWorld).invert().multiply(want)); parentWorld.copy(want); };
    
    for (const [side, k] of [['L', 1], ['R', -1]] as const) {
      qp.copy(rot('Spine')); aim(`${side}_Thigh`, `${side}_Calf`, k * (0.16 + 0.1 * p.seed), -0.1, 1, qp); aim(`${side}_Calf`, `${side}_Foot`, k * 0.02, -1, (k * s > 0 ? -0.18 : 0.06), qp);
      p.bones[ix[`${side}_Foot`]].quaternion.copy(qs.copy(qp).invert().multiply(bind(`${side}_Foot`)));
      if (p.clip === 'talk') continue;
      qp.copy(rot(`${side}_Clavicle`)); aim(`${side}_UpperArm`, `${side}_Forearm`, k * 0.14, -1, 0.34 + 0.1 * s, qp); aim(`${side}_Forearm`, `${side}_Hand`, -k * (0.42 + 0.2 * s), -0.30, 0.95, qp);
      p.bones[ix[`${side}_Hand`]].quaternion.copy(qa.identity());
    }
    function rot(n: string) { const chain = []; for (let i = ix[n]; i >= 0; i = anims.parents[i]) chain.push(i); qa.identity(); while (chain.length) qa.multiply(p.bones[chain.pop()!].quaternion); return qa; }
  }

  // Weight from one leg to the other: the hips move sideways, the feet stay where they are. And breath in the chest.
  function stand(p: Built) {
    const ix = anims.index, t = p.life ?? 0, b = p.bones, calm = p.calm ?? 0; if (calm < 0.01) { b[ix.Spine2].quaternion.multiply(tq.setFromAxisAngle(AZ, 0.010 * Math.sin(t * 1.7))); return; }
    const w = Math.sin(t * 0.21 + p.seed * 40) + 0.45 * Math.sin(t * 0.47 + p.seed * 17), dx = calm * 0.034 * Math.max(-1, Math.min(1, w * 1.5)), a = dx / 0.86; b[0].position.x += dx;
    qr.setFromAxisAngle(AZ, -a);
    for (const s of ['L', 'R']) {
      const thigh = b[ix[`${s}_Thigh`]].quaternion, foot = b[ix[`${s}_Foot`]].quaternion; qs.copy(b[0].quaternion); qp.copy(qs).multiply(thigh).multiply(b[ix[`${s}_Calf`]].quaternion);
      thigh.premultiply(qs).premultiply(qr).premultiply(qs.invert()); foot.premultiply(qp).premultiply(qa.copy(qr).invert()).premultiply(qp.invert());
    }
    qs.copy(b[0].quaternion); b[ix.Spine].quaternion.premultiply(qs).premultiply(qa.setFromAxisAngle(AZ, a * 1.5)).premultiply(qs.invert());
    b[ix.Spine2].quaternion.multiply(tq.setFromAxisAngle(AZ, 0.014 * Math.sin(t * 1.7)));
  }
  // Arms towards something: over the fire, a cup, a radio at the mouth. Directions of upper arm and forearm in the space of the model, x outwards.
  const ARMS: Record<Pose, { L?: number[][]; R?: number[][] }> = { warm: { L: [[0.20, -1, 0.42], [-0.10, 0.02, 1]], R: [[0.24, -1, 0.36], [-0.14, -0.02, 1]] }, cup: { R: [[0.16, -1, 0.22], [-0.42, 0.42, 1]] }, radio: { R: [[0.34, -0.85, 0.55], [-0.62, 1, 0.42]] }, listen: { R: [[0.20, -1, 0.30], [-0.48, 0.55, 0.9]] }, text: { R: [[0.16, -1, 0.26], [-0.46, 0.50, 1]] }, greet: { R: [[0.62, -0.42, 0.42], [0.22, 1, 0.24]] }, fold: { L: [[0.10, -1, 0.34], [-1, 0.10, 0.52]], R: [[0.12, -1, 0.36], [-1, 0.22, 0.30]] } };
  function armPose(p: Built) {
    const ix = anims.index, h = p.m.head, t = p.life ?? 0, k0 = p.poseK * p.poseK * (3 - 2 * p.poseK), world = (n: string, o: THREE.Quaternion) => { o.identity(); const c = []; for (let i = ix[n]; i >= 0; i = anims.parents[i]) c.push(i); while (c.length) o.multiply(p.bones[c.pop()!].quaternion); return o; };
    for (const side of ['L', 'R'] as const) {
      const A = ARMS[p.pose0!][side]; if (!A) continue; const m = side === 'L' ? 1 : -1, live = p.pose0 === 'warm' ? 0.05 * Math.sin(t * 1.3 + m + p.seed * 9) : p.pose0 === 'greet' ? 0 : p.pose0 === 'cup' ? 0.22 * Math.max(0, Math.sin(t * 0.5 + p.seed * 9) - 0.6) * 2.5 : 0; world(`${side}_Clavicle`, qp);
      [['UpperArm', 'Forearm'], ['Forearm', 'Hand']].forEach(([n, end], i) => {
        const d = A[i], q0 = p.bones[ix[`${side}_${n}`]].quaternion; va.fromArray(h.bindP, ix[`${side}_${n}`] * 3); vb.fromArray(h.bindP, ix[`${side}_${end}`] * 3).sub(va).normalize();
        qb.setFromUnitVectors(vb, vn.set(m * d[0] + (i && p.pose0 === 'greet' ? 0.24 * Math.sin(t * 8) : 0), d[1] + live * (i ? 1.6 : 0.4), d[2]).normalize()).multiply(qa.fromArray(h.bindQ, ix[`${side}_${n}`] * 4)); q0.slerp(qs.copy(qp).invert().multiply(qb), k0); qp.multiply(q0);
      });
      const hand = p.bones[ix[`${side}_Hand`]].quaternion; hand.slerp(qa.identity(), k0 * 0.8);
    }
  }
  const PROPS: Partial<Record<Pose, () => THREE.BufferGeometry>> = { cup: cupProp, radio: radioProp, listen: receiverProp, text: phoneProp };
  const TURN: Partial<Record<Pose, [number, number, number]>> = { radio: [-0.15, 2.7, 0.35], listen: [0, 0.35, -0.08], text: [0.75, Math.PI, 0] };
  function propUpdate(p: Built) { // held things follow the hand, upright
    const kind = p.poseK > 0.25 && PROPS[p.pose0!] ? p.pose0 : null; if ((p.propKind ?? null) !== kind) { if (p.prop) { p.root.remove(p.prop); p.prop = null; } p.propKind = kind; if (kind) { p.prop = new THREE.Mesh(PROPS[kind]!(), p.room ? warmGear(p.room) : gearMat); p.root.add(p.prop); } }
    if (!p.prop) return; p.root.updateMatrixWorld(true); const ix = anims.index; va.setFromMatrixPosition(p.bones[ix.R_Hand].matrixWorld); vb.setFromMatrixPosition(p.bones[ix.R_Forearm].matrixWorld); p.root.worldToLocal(va); p.root.worldToLocal(vb); vn.copy(va).sub(vb).normalize(); p.prop.position.copy(va).addScaledVector(vn, 0.085); p.prop.position.x += kind === 'cup' ? 0.035 : 0.03; p.prop.position.z += 0.012; p.prop.rotation.set(...(TURN[kind!] ?? [0, 0, 0]));
  }

  function placeRoot(p: Person) {
    p.root.position.set(p.x, p.y, p.z); p.root.rotation.y = p.facing; p.root.scale.set(p.scale * p.girth, p.scale, p.scale * p.girth);
  }

  function setAction(id: string, action: Action) {
    const p = people.get(id); if (!p) return;
    p.carry = action === 'carry' || (action === 'walk' && p.carry);
    p.action = action === 'carry' ? 'idle' : action;
    if (action === 'idle' || action === 'talk') p.target = null;
  }
  function walkTo(id: string, x: number, z: number, onDone?: () => void) { const p = people.get(id); if (!p) return; p.target = { x, z }; p.onDone = onDone ?? null; }
  function sit(id: string, height: number) { const p = people.get(id); if (p) p.sit = height; }
  /** Day two: who is somewhere else for now, whatever the rooms and the yard say about him. The whole list each time. */
  function setAway(ids: readonly string[]) { gone = ids; }
  /** For a yard full of people on a weak phone: nobody's bones are worked out twice, and these, who only stand there, move in every second or third picture. Whoever talks, walks or is spoken to does so in every picture. null: as always. */
  function spare(ids: readonly string[] | null) { quiet = ids && q().name === 'low' ? new Set(ids) : null; }
  const isAway = (id: string) => gone.includes(id);
  function setHidden(id: string, on: boolean) { const p = people.get(id); if (p) p.hidden = on; }
  /** 'warm', 'cup', 'radio' (PMR set at the mouth), 'listen' (broadcast receiver), 'text' (phone with a mesh tag), 'fold', 'greet' or null. */
  function setPose(id: string, pose: Pose | null) { const p = people.get(id); if (p) p.wish = ARMS[pose!] ? pose : null; }
  function hold(id: string, on: boolean) { const p = people.get(id); if (p) p.held = on; }
  function face(id: string, angle: number) { const p = people.get(id); if (p) p.want = angle; }
  /** She looks at the player and stays with him: no glance around, the head follows sooner. */
  function attend(id: string, on: boolean) { const p = people.get(id); if (p) p.attend = on; }
  /** 0 worried as the face is, 1 relieved: a small smile. Only for whoever has a material of her own, as residents do. */
  function mood(id: string, k: number) { const p = people.get(id); if (p) p.mood = k; }
  function lookAt(id: string, on = true) { const p = people.get(id); if (p) p.look = on; }

  function remove(id: string) {
    const p = people.get(id); if (!p) return;
    people.delete(id); group.remove(p.root); p.mesh?.skeleton.dispose(); p.ownMaterial?.dispose(); if (p.gear) { p.gear.geometry.dispose(); if (p.gear.material !== gearMat) p.gear.material.dispose(); }
    if (p.box) p.box.visible = false;
  }

  function move(p: Person, dt: number) {
    const stroll = !p.target && p.action === 'walk'; // walking without a goal: small circles
    let goal = 0;
    if (p.target) {
      const dx = p.target.x - p.x; const dz = p.target.z - p.z; const d = Math.hypot(dx, dz);
      if (d < 0.12 || (d < 0.5 && p.last !== undefined && d > p.last + 0.002)) {
        p.target = null; p.last = undefined; if (p.action === 'walk') p.action = 'idle';
        const f = p.onDone; p.onDone = null; f?.();
      } else {
        p.want = Math.atan2(dx, dz); p.last = d;
        goal = Math.max(0.35, Math.min(1, 0.25 + d * 0.9)) * Math.max(0, Math.cos(wrap(p.want - p.facing))) ** 1.5; if (p.held) goal = 0;
      }
    } else if (stroll) { p.want = p.facing + 0.35; goal = 0.85; }
    const natural = (p.m?.head.walkSpeed ?? 1.3) * p.scale * (0.92 + p.seed * 0.14);
    const v = goal * natural; p.speed += clamp(v - p.speed, -3.2 * dt, 2.2 * dt);
    const turn = wrap(p.want - p.facing); p.facing = wrap(p.facing + clamp(turn * Math.min(1, dt * 5), -2.6 * dt, 2.6 * dt));
    const step = p.speed * dt;
    if (step > 1e-5) {
      p.x += Math.sin(p.facing) * step; p.z += Math.cos(p.facing) * step;
      const y = terrain.heightAt(p.x, p.z); p.y += (y - p.y) * Math.min(1, dt * 14);
    }
    p.stepping = p.speed > 0.06 || (Math.abs(turn) > 0.35 && (p.target || stroll));
    return step;
  }

  function animate(p: Built, dt: number, step: number, dist: number) {
    const wantClip = p.stepping ? 'walk' : p.action === 'talk' ? 'talk' : 'idle';
    if (wantClip === 'walk') { if (p.clip !== 'walk') setClip(p, 'walk', p.seed); } else if (wantClip === 'talk') { if (p.clip !== 'talk') setClip(p, 'talk', p.seed * 14); } else if (p.clip !== 'idle' && p.clip !== 'look') setClip(p, 'idle', p.seed * 9);
    // The walk cycle advances with the distance covered, so planted feet stay planted.
    p.time += p.clip === 'walk' ? Math.max(step / (p.m.head.walkSpeed * p.scale), p.speed < 0.06 ? dt * 0.35 : 0) : dt * (0.94 + p.seed * 0.12);
    if (p.clip === 'idle' && !p.attend && (p.nextLook -= dt) < 0) { setClip(p, 'look', 0); p.nextLook = 9 + p.seed * 16; }
    else if (p.clip === 'look') { const c = anims.clips[`${p.m.head.g}_look`]; if (p.time > c.frames / c.fps - FADE) setClip(p, 'idle', p.seed * 5); }
    sample(p, p.pose);
    if (p.fade < 1) {
      p.fade = Math.min(1, p.fade + dt / FADE); const k = p.fade * p.fade * (3 - 2 * p.fade); const F = p.from; const T = p.pose; const n = anims.bones.length;
      for (let i = 0; i < n; i++) { const j = i * 4; mix(p.live, j, F[j], F[j + 1], F[j + 2], F[j + 3], T[j], T[j + 1], T[j + 2], T[j + 3], k); }
      for (let k3 = n * 4; k3 < n * 4 + 3; k3++) p.live[k3] = F[k3] + (T[k3] - F[k3]) * k;
    } else p.live.set(p.pose);
    p.life = (p.life ?? p.seed * 60) + dt; p.calm = clamp((p.calm ?? 0) + (p.clip === 'walk' ? -dt * 4 : dt * 0.8), 0, 1);
    if ((p.wish ?? null) !== p.pose0) { p.poseK -= dt * 2.4; if (p.poseK <= 0) { p.poseK = 0; p.pose0 = p.wish ?? null; } } else if (p.pose0) p.poseK = Math.min(1, p.poseK + dt * 1.8);
    p.carryK = clamp(p.carryK + (p.carry ? dt : -dt) * 3, 0, 1);
    // Mouth and eyes-front only matter close up.
    const talking = p.clip === 'talk' && dist < 14; const tt = p.time * 7 + p.seed * 20;
    p.jaw += ((talking ? Math.max(0, 0.05 + 0.07 * Math.sin(tt) + 0.05 * Math.sin(tt * 2.3 + 1)) * (Math.sin(tt * 0.21) > -0.55 ? 1 : 0) : 0) - p.jaw) * Math.min(1, dt * 18);
    // Eye contact: steer the head from where it really points towards the camera, on top of the clip.
    let yaw = 0; let pitch = 0; let k = 2.5;
    if (dist < (p.role === 'patrol' ? 7 : 5) && (p.look ?? true)) {
      const dx = camera.position.x - p.x; const dz = camera.position.z - p.z; const a = wrap(Math.atan2(dx, dz) - p.facing);
      if (Math.abs(a) < 1.6) {
        p.bones[anims.index.Head].getWorldQuaternion(tq); va.copy(p.m.headForward).applyQuaternion(tq);
        const up = Math.atan2(camera.position.y - (p.y + 1.6 * p.scale), Math.max(0.6, Math.hypot(dx, dz)));
        yaw = clamp(p.headYaw + wrap(clamp(a, -1.05, 1.05) - wrap(Math.atan2(va.x, va.z) - p.facing)), -1.2, 1.2);
        pitch = clamp(p.headPitch + clamp(up, -0.4, 0.4) - Math.asin(clamp(va.y, -1, 1)), -0.5, 0.5); k = p.attend ? 7 : 4;
      }
    }
    const face = p.ownMaterial?.userData.mood; if (face) face.value += ((p.mood ?? 0) - face.value) * Math.min(1, dt * 1.6);
    const e = Math.min(1, dt * k); p.headYaw += (yaw - p.headYaw) * e; p.headPitch += (pitch - p.headPitch) * e;
    apply(p); if (p.pose0 || p.prop) propUpdate(p);
  }

  function update(dt: number) {
    if (!dt) return;
    dt = Math.min(dt, 0.1); frame++;
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
    let nb = 0;
    for (const p of people.values()) {
      const step = move(p, dt); placeRoot(p);
      const dist = Math.hypot(camera.position.x - p.x, camera.position.y - p.y - 1, camera.position.z - p.z);
      const far = q().viewDistance * 0.45;
      const off = p.hidden || (DAY2 && gone.includes(p.id)); p.root.visible = dist < far && !off; if (off) continue;
      if (p.show! < 1) show(p, Math.min(1, p.show! + dt / 0.8));
      if (p.ready && !(p.show! < 0.5) && nb < blobs.instanceMatrix.count - 3 && dist < 60) {
        setBlob(blobs, nb++, p, terrain, p.x, p.z, 1.0, 0.85); // wide and soft under the body, small and dark under each shoe
        if (dist < 18 && !p.sit) for (const n of FEET) { va.setFromMatrixPosition(p.bones[anims.index[n]].matrixWorld); if (va.y - p.y < 0.2) setBlob(blobs, nb++, p, terrain, va.x + Math.sin(p.facing) * 0.07, va.z + Math.cos(p.facing) * 0.07, 0.30, 0.46); }
      }
      if (!p.ready) continue;
      const lod = dist < level[0] * (p.lod === 0 ? 1.1 : 1) ? 0 : dist < level[1] * (p.lod === 1 ? 1.08 : 1) ? 1 : 2;
      if (lod !== p.lod) { p.lod = lod; p.mesh.geometry = p.m.geometries[lod]; }
      p.mesh.castShadow = !!q().shadows && dist < 32 && !p.room;
      p.acc += dt; p.stepAcc = (p.stepAcc ?? 0) + step;
      sph.center.set(p.x, p.y + 1, p.z); sph.radius = 1.6;
      const calm = quiet?.has(p.id) && !p.stepping && p.action !== 'talk' && !p.attend;
      const seen = p.root.visible && (dist < 12 && !calm || frustum.intersectsSphere(sph));
      const every = !seen ? 10 : dist > 90 ? 6 : dist > 40 ? 3 : calm ? (dist > 9 ? 3 : dist > 4 ? 2 : 1) : q().name === 'low' && dist > 14 ? 2 : 1, turn = (frame + Math.floor(p.seed * 60)) % every === 0;
      if (quiet) { if (!p.at) thrifty(p); const [x, y, z, a] = p.at!; p.still = !turn && x === p.x && y === p.y && z === p.z && a === p.facing; if (!p.still) { p.at = [p.x, p.y, p.z, p.facing]; p.fresh = true; } } else if (p.at) { p.still = false; p.fresh = true; }
      if (turn) { animate(p, p.acc, p.stepAcc, dist); p.acc = 0; p.stepAcc = 0; }
      if (p.carryK > 0.02 && !p.box) { p.box = typeof p.load === 'string' ? loads[p.load].clone() : p.load; p.root.add(p.box); }
      if (p.box) {
        p.box.visible = p.carryK > 0.3;
        if (p.box.visible) {
          p.root.updateMatrixWorld(true);
          va.setFromMatrixPosition(p.bones[anims.index.L_Hand].matrixWorld); vb.setFromMatrixPosition(p.bones[anims.index.R_Hand].matrixWorld);
          p.box.position.copy(p.root.worldToLocal(va.add(vb).multiplyScalar(0.5))); p.box.position.z += 0.10; p.box.position.y += 0.03;
        }
      }
    }
    blobs.count = nb; blobs.instanceMatrix.needsUpdate = true;
  }

  // The first scene needs these two; everybody else is on the way as well (or long here, if preloadPeople() ran early).
  preloadPeople(q().name); const ready = Promise.all(['resident', 'helper'].map(loadModel)).then(() => {});
  return {
    ready, group, spawn, prepare, setAction, setPose, hold, walkTo, face, lookAt, attend, mood, sit, setHidden, setAway, spare, isAway, remove, update,
    position: (id: string) => { const p = people.get(id); return p && { x: p.x, y: p.y, z: p.z, facing: p.facing, walking: !!p.target }; },
    /** Where the eyes are, also of somebody who sits. */
    eyes(id: string) { const p = people.get(id); if (!p) return null; const b = p.ready && p.bones[anims.index.Head]; if (!b) return { x: p.x, y: p.y + (p.sit ? 1.2 : 1.6) * p.scale, z: p.z }; p.root.updateMatrixWorld(true); va.setFromMatrixPosition(b.matrixWorld); return { x: va.x, y: va.y + 0.08, z: va.z }; },
    whenLoaded: () => Promise.all([...models.values()]),
    dispose() { disposed = true; for (const id of [...people.keys()]) remove(id); scene.remove(group); },
  };
}

const tq = new THREE.Quaternion(); const qa = new THREE.Quaternion(); const qb = new THREE.Quaternion(); const qs = new THREE.Quaternion(); const qp = new THREE.Quaternion(); const qr = new THREE.Quaternion(); const tr = new THREE.Quaternion(); const AX = new THREE.Vector3(1, 0, 0); const AZ = new THREE.Vector3(0, 0, 1);
const pv = new THREE.Matrix4(); const frustum = new THREE.Frustum(); const sph = new THREE.Sphere();
const va = new THREE.Vector3(); const vb = new THREE.Vector3(); const vn = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0); const bm = new THREE.Matrix4();

// Normalised lerp along the short arc.
function mix(out: Float32Array, o: number, ax: number, ay: number, az: number, aw: number, bx: number, by: number, bz: number, bw: number, t: number) {
  const s = ax * bx + ay * by + az * bz + aw * bw < 0 ? -t : t; const r = 1 - t;
  const x = ax * r + bx * s; const y = ay * r + by * s; const z = az * r + bz * s; const w = aw * r + bw * s; const l = 1 / Math.hypot(x, y, z, w);
  out[o] = x * l; out[o + 1] = y * l; out[o + 2] = z * l; out[o + 3] = w * l;
}
function mulberry(a: number) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function blobShadows(max: number) {
  const n = 32; const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 15.5, y - 15.5) / 15.5; const a = Math.max(0, 1 - r); d[(y * n + x) * 4 + 3] = 255 * a * a * (3 - 2 * a); }
  const map = new THREE.DataTexture(d, n, n); map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, map, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), max);
  m.frustumCulled = false; m.count = 0; m.renderOrder = 1; return m;
}
const FEET = ['L_Foot', 'R_Foot'], yq = new THREE.Quaternion();
function setBlob(mesh: THREE.InstancedMesh, i: number, p: Person, terrain: { heightAt: HeightAt }, x: number, z: number, w: number, l: number) {
  if (p.bx !== p.x || p.bz !== p.z) { // slope only changes when the person moves
    const e = 0.4; const h = terrain.heightAt;
    p.slope = (p.slope ?? new THREE.Quaternion()).setFromUnitVectors(UP, vn.set(h(p.x - e, p.z) - h(p.x + e, p.z), 2 * e, h(p.x, p.z - e) - h(p.x, p.z + e)).normalize()); p.bx = p.x; p.bz = p.z;
  }
  mesh.setMatrixAt(i, bm.compose(va.set(x, p.y + 0.02 + (w < 0.5 ? 0.004 : 0), z), yq.setFromAxisAngle(UP, p.facing).premultiply(p.slope!), vb.set(w, 1, l)));
}

// Small things in hands, built once.
const tint = (g: THREE.BufferGeometry, hex: THREE.ColorRepresentation) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([k.r, k.g, k.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
let cupGeo: THREE.BufferGeometry | null = null, radioGeo: THREE.BufferGeometry | null = null, receiverGeo: THREE.BufferGeometry | null = null, phoneGeo: THREE.BufferGeometry | null = null;
function cupProp() { return (cupGeo ??= mergeGeometries([tint(new THREE.CylinderGeometry(0.041, 0.035, 0.092, 14, 1, true), 0xb8452a), tint(new THREE.CircleGeometry(0.036, 14).rotateX(-Math.PI / 2).translate(0, 0.036, 0), 0x3a1c0c), tint(new THREE.TorusGeometry(0.024, 0.006, 5, 10).translate(-0.05, 0, 0), 0xb8452a)])); }
/** The small PMR set of the helpers: 56 x 100 x 30 mm, yellow, stub antenna. */
function radioProp() { return (radioGeo ??= mergeGeometries([tint(new THREE.BoxGeometry(0.056, 0.100, 0.030), 0xc98a14), tint(new THREE.BoxGeometry(0.044, 0.080, 0.002).translate(0, 0.001, 0.0155), 0x1b1e20), tint(new THREE.CylinderGeometry(0.0058, 0.0085, 0.05, 8).translate(-0.0165, 0.075, 0), 0x121416), tint(new THREE.CylinderGeometry(0.007, 0.007, 0.011, 8).translate(0.0135, 0.0555, 0), 0x22262a), tint(new THREE.BoxGeometry(0.026, 0.018, 0.002).translate(0, 0.026, 0.0165), 0xb4c878)])); }
/** The battery radio of the man on the street: broadcast, 170 x 95 x 45 mm, handle and telescopic antenna. It only receives. */
function receiverProp() { return (receiverGeo ??= mergeGeometries([tint(new THREE.BoxGeometry(0.17, 0.095, 0.045), 0x7a2f25), tint(new THREE.BoxGeometry(0.085, 0.078, 0.003).translate(-0.036, 0, 0.0235), 0x2a2826), tint(new THREE.BoxGeometry(0.066, 0.024, 0.003).translate(0.044, 0.022, 0.0235), 0xe8d9a8), tint(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 12).rotateX(Math.PI / 2).translate(0.03, -0.022, 0.025), 0xc9c4b6), tint(new THREE.CylinderGeometry(0.011, 0.011, 0.008, 12).rotateX(Math.PI / 2).translate(0.058, -0.022, 0.025), 0xc9c4b6), tint(new THREE.TorusGeometry(0.07, 0.005, 5, 14, Math.PI).scale(1, 0.5, 1).translate(0, 0.045, 0), 0x2a2826), tint(new THREE.CylinderGeometry(0.0015, 0.0025, 0.32, 6).translate(0, 0.16, 0).rotateZ(0.45).translate(-0.075, 0.045, -0.015), 0xb9bdc0)])); }
/** Phone in the hand, the mesh tag hangs from it: the phone shows what the tag receives. */
function phoneProp() { return (phoneGeo ??= mergeGeometries([tint(new THREE.BoxGeometry(0.074, 0.152, 0.008), 0x17191b), tint(new THREE.BoxGeometry(0.066, 0.138, 0.001).translate(0, 0, 0.0045), 0x2f9c8d), tint(new THREE.BoxGeometry(0.059, 0.092, 0.0075).translate(0.012, -0.01, -0.0085), 0x26303a)])); }

// Fuel canister with its three grips, held in front with both hands.
function carryCan() {
  const C = 0x3a3f24, D = 0x2a2e1a, part = (w: number, h: number, d: number, x: number, y: number, z: number, c = C, turn = 0) => tint(new THREE.BoxGeometry(w, h, d).rotateZ(turn).translate(x, y, z), c);
  const g = mergeGeometries([part(0.31, 0.32, 0.14, 0, -0.10, 0), part(0.23, 0.05, 0.13, -0.03, 0.08, 0), ...[-0.045, 0, 0.045].map((z) => part(0.17, 0.016, 0.018, -0.035, 0.142, z, D)), ...[-0.115, 0.045].map((x) => part(0.018, 0.045, 0.11, x, 0.122, 0, D)), part(0.055, 0.05, 0.06, 0.115, 0.09, 0, 0x16181a, -0.5), ...[-0.074, 0.074].flatMap((z) => [0.75, -0.75].map((a) => part(0.32, 0.022, 0.012, 0, -0.10, z, D, a)))]); // the pressed cross on both sides
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}
const crateMat = () => new THREE.MeshLambertMaterial({ vertexColors: true });
/** Cool box: blue, white lid, grip. */
function carryCool() { return new THREE.Mesh(mergeGeometries([tint(new THREE.BoxGeometry(0.36, 0.22, 0.24).translate(0, -0.03, 0), 0x2a6a9c), tint(new THREE.BoxGeometry(0.38, 0.05, 0.26).translate(0, 0.105, 0), 0xdfe3e2), tint(new THREE.BoxGeometry(0.24, 0.018, 0.02).translate(0, 0.02, 0.13), 0xdfe3e2)]), crateMat()); }
/** Crate of water: open at the top, the bottles look out. */
function carryCrate() { return new THREE.Mesh(mergeGeometries([tint(new THREE.BoxGeometry(0.38, 0.17, 0.28).translate(0, -0.05, 0), 0x3f6f9a), ...[-0.12, 0, 0.12].flatMap((x) => [-0.07, 0.07].map((z) => tint(new THREE.CylinderGeometry(0.018, 0.034, 0.14, 8).translate(x, 0.09, z), 0x9fc4cf)))]), crateMat()); }
// Plain cardboard box for the carry action.
function carryBox() {
  const g = new THREE.BoxGeometry(0.34, 0.22, 0.26); const c = []; const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { const k = n.getY(i) > 0.5 ? 1.1 : 0.85; c.push(0.42 * k, 0.29 * k, 0.17 * k); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}
