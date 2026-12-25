// Animated people. Models: Microsoft Rocketbox (MIT), converted by tools/build-models.mjs, see docs/assets.md.
// One skinned mesh, one atlas texture and one draw call per person; all levels of detail share the vertex buffers.
import * as THREE from 'three';
import { unpack, loadBitmap } from './pack.js';
import { climate } from '../core/climate.js';
import { WEAR, repaint, slim, undress } from './wardrobe.js';

const BASE = `${import.meta.env?.BASE_URL ?? '/'}models/people/`;
const ROLES = {
  resident: ['resident'], helper: ['helper'], dispatcher: ['dispatcher'], firefighter: ['firefighter'], police: ['police'], medic: ['medic'],
  crowd: ['man1', 'woman2', 'man4', 'woman1', 'man3', 'man2'],
};
const SHARP = new Set(['resident', 'helper', 'dispatcher', 'medic']); // seen close up in dialogs: full texture even on phones
const TINTS = [[1, 1, 1], [0.75, 0.85, 1.15], [1.15, 0.9, 0.75], [0.8, 1.02, 0.8], [0.7, 0.7, 0.74], [1.2, 1.15, 1.05], [1.05, 0.72, 0.72]];
const LOD = { low: [7, 24], medium: [11, 36], high: [18, 60] };
const FADE = 0.32;
const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.round(a / TAU);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function createPeople(ctx, terrain) {
  const { scene, camera } = ctx;
  const q = () => ctx.quality;
  const level = LOD[q().name] ?? LOD.medium;
  const rng = ctx.rng ? mulberry(Math.floor(ctx.rng() * 2 ** 31)) : mulberry(7);
  const group = new THREE.Group(); group.name = 'people'; scene.add(group);
  const people = new Map();
  const models = new Map();
  let anims = null; let frame = 0; let crowdNo = 0; let disposed = false;

  const animReady = fetch(`${BASE}anims.bin`).then(unpack).then(({ head, view }) => {
    const clips = {};
    let len = 0; for (const c of head.clips) len = Math.max(len, c.offset + c.frames * (head.bones.length * 3 + 3));
    const data = view(Int16Array, len);
    for (const c of head.clips) clips[c.name] = c;
    anims = { ...head, clips, data, index: Object.fromEntries(head.bones.map((n, i) => [n, i])) };
  });

  function loadModel(name) {
    if (models.has(name)) return models.get(name);
    const small = q().name === 'low' && !SHARP.has(name);
    const p = Promise.all([animReady, fetch(`${BASE}${name}.bin`).then(unpack), loadBitmap(`${BASE}${name}.webp`, small ? 512 : 0)]).then(async ([, pack, winter]) => {
      const { head, view } = pack; const n = head.verts;
      const p16 = view(Int16Array, n * 3); const uv = view(Uint16Array, n * 2);
      const lods = head.lods.map((l) => view(Uint16Array, l)); const wear = WEAR[climate.season];
      const nor = view(Int8Array, n * 3); const si = view(Uint8Array, n * 4); const sw = view(Uint8Array, n * 4);
      const pos = Float32Array.from(p16, (v) => v * 1e-4);
      const idx = climate.snow ? lods : lods.map((ix) => undress(ix, uv, wear));
      const image = climate.snow ? winter : await repaint(name, wear, winter, { uv, si, sw, index: idx[0], bones: anims.bones });
      if (!climate.snow) slim(name, wear, { pos, nor, si, sw, uv, bones: anims.bones, pelvisY: head.bindP[1] });
      const attrs = {
        position: new THREE.BufferAttribute(pos, 3), uv: new THREE.BufferAttribute(uv, 2, true), normal: new THREE.BufferAttribute(padded(nor), 4, true),
        skinIndex: new THREE.BufferAttribute(si, 4), skinWeight: new THREE.BufferAttribute(sw, 4, true),
      };
      const sphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.35);
      const box = new THREE.Box3(new THREE.Vector3(-0.8, -0.1, -0.8), new THREE.Vector3(0.8, 2.1, 0.8));
      const geometries = idx.map((ix) => {
        const g = new THREE.BufferGeometry(); for (const k in attrs) g.setAttribute(k, attrs[k]);
        g.setIndex(new THREE.BufferAttribute(ix, 1)); g.boundingSphere = sphere; g.boundingBox = box; return g;
      });
      const map = new THREE.Texture(image); map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = q().name === 'low' ? 1 : 4; map.needsUpdate = true;
      const inverses = anims.bones.map((_, i) => new THREE.Matrix4().compose(
        new THREE.Vector3().fromArray(head.bindP, i * 3), new THREE.Quaternion().fromArray(head.bindQ, i * 4), new THREE.Vector3(1, 1, 1)).invert());
      const headForward = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().fromArray(head.bindQ, anims.index.Head * 4).invert());
      return { name, head, geometries, map, inverses, sphere, box, headForward, plain: makeMaterial(map) };
    });
    models.set(name, p);
    return p;
  }

  function makeMaterial(map, tint, room) {
    const Mat = q().name === 'low' ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const m = new Mat({ map, alphaTest: 0.4, side: THREE.DoubleSide });
    if (m.isMeshStandardMaterial) { m.roughness = 0.86; m.metalness = 0; }
    // Head torch and flood light sit close to people: compress the received light (not the colour) so faces keep their detail.
    // Clothes sit in the lower half of the atlas, faces and hair in the upper half; only clothes are tinted.
    const u = { value: new THREE.Vector3(...(tint ?? [1, 1, 1])) };
    m.onBeforeCompile = (s) => {
      s.uniforms.uTint = u; s.uniforms.uRoom = { value: new THREE.Vector3(...(room ?? [0, 0, 0])) };
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTint, uRoom;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n if (vMapUv.y > 0.5 && diffuseColor.a > 0.9) diffuseColor.rgb *= uTint;')
        .replace('#include <opaque_fragment>', 'const vec3 LW = vec3(0.3, 0.59, 0.11); float lit = max(1e-4, dot(outgoingLight, LW) / max(0.02, dot(diffuseColor.rgb, LW))); float over = max(0.0, lit - 0.4); outgoingLight *= (min(lit, 0.4) + over / (1.0 + over * 1.6)) / lit;\n if (uRoom.x > 0.0) { vec3 up = viewMatrix[1].xyz, N = normalize(normal); outgoingLight = diffuseColor.rgb * uRoom * (0.62 + 0.42 * dot(N, up) + 0.18 * max(N.z, 0.0)); }\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'cq-person';
    return m;
  }

  // Soft contact shadow under every person, one draw call for all.
  const blobs = blobShadows(64); blobs.material.opacity = q().shadows ? 0.4 : 0.62; group.add(blobs);
  const box = carryBox();

  // room: light colour for people indoors, who do not count as crowd; scale and head shape a child.
  function spawn({ id, role = 'crowd', x, z, facing = 0, room = null, scale = 0, model: wish = null }) {
    if (people.has(id)) remove(id);
    if (role === 'crowd' && !room && [...people.values()].filter((p) => p.role === 'crowd' && !p.room).length >= q().people) return null;
    const list = ROLES[role] ?? ROLES.crowd;
    const n = role !== 'crowd' ? 0 : room ? [...id].reduce((a, c) => a + c.charCodeAt(0), 0) : crowdNo++;
    const model = wish ?? list[n % list.length];
    const p = {
      id, role, model, x, z, y: terrain.heightAt(x, z), facing, want: facing, speed: 0, target: null, action: 'idle', carry: false, seed: rng(),
      clip: 'idle', time: rng() * 9, fade: 1, acc: 0, headYaw: 0, headPitch: 0, jaw: 0, nextLook: 4 + rng() * 14, ready: false, onDone: null, carryK: 0, lod: -1,
      scale: role === 'resident' ? 0.97 : 0.955 + rng() * 0.085, girth: role === 'crowd' ? 0.97 + rng() * 0.09 : 1,
      tint: role === 'crowd' ? TINTS[(Math.floor(n / list.length) * 3 + n) % TINTS.length] : null,
      root: new THREE.Group(), room, sit: 0, hidden: false,
    };
    if (scale) { p.scale = scale; p.child = scale < 0.85; p.girth = 1; }
    p.root.userData.warm = !!room; people.set(id, p); group.add(p.root); placeRoot(p);
    loadModel(model).then((m) => { if (people.get(id) === p && !disposed) build(p, m); });
    return p.root;
  }

  function build(p, m) {
    p.m = m;
    p.bones = anims.bones.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.fromArray(m.head.offset, i * 3); return b; });
    anims.parents.forEach((q0, i) => { if (q0 >= 0) p.bones[q0].add(p.bones[i]); });
    const material = p.room ? makeMaterial(m.map, p.tint && m.head.tint ? p.tint : null, p.room) : p.tint && m.head.tint ? makeMaterial(m.map, p.tint) : m.plain;
    p.ownMaterial = material !== m.plain ? material : null;
    p.mesh = new THREE.SkinnedMesh(m.geometries[1], material);
    p.mesh.boundingSphere = m.sphere; p.mesh.boundingBox = m.box;
    p.root.add(p.bones[0], p.mesh);
    p.mesh.bind(new THREE.Skeleton(p.bones, m.inverses), new THREE.Matrix4());
    const n = anims.bones.length;
    p.pose = new Float32Array(n * 4 + 3); p.from = new Float32Array(n * 4 + 3); p.live = new Float32Array(n * 4 + 3);
    p.carryQ = carryQuats(m.head.g); if (p.child) p.bones[anims.index.Head].scale.setScalar(1.2);
    p.ready = true; if (p.carry) p.carryK = 1;
    sample(p, p.pose); p.live.set(p.pose); apply(p);
  }

  function carryQuats(g) {
    const out = []; for (const s of ['L', 'R']) ['UpperArm', 'Forearm', 'Hand'].forEach((n, i) => out.push([anims.index[`${s}_${n}`], anims.carry[g][s][i]]));
    return out;
  }

  function setClip(p, clip, time) {
    if (p.clip === clip) return;
    if (p.ready) p.from.set(p.live);
    p.clip = clip; p.time = time ?? 0; p.fade = p.ready ? 0 : 1;
  }

  // Reads the current clip at p.time into out: quaternions, then root position.
  function sample(p, out) {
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

  function apply(p) {
    const n = anims.bones.length; const L = p.live; const ix = anims.index;
    if (p.carryK > 0) for (const [i, qv] of p.carryQ) mix(L, i * 4, L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3], qv[0], qv[1], qv[2], qv[3], p.carryK);
    for (let i = 0; i < n; i++) p.bones[i].quaternion.set(L[i * 4], L[i * 4 + 1], L[i * 4 + 2], L[i * 4 + 3]);
    p.bones[0].position.set(L[n * 4], L[n * 4 + 1], L[n * 4 + 2]);
    if (p.jaw > 0.001) p.bones[ix.MJaw].quaternion.multiply(tq.setFromAxisAngle(AZ, -p.jaw));
    if (Math.abs(p.headYaw) > 0.01 || Math.abs(p.headPitch) > 0.01) {
      // Rest axes of the spine chain: local x runs up the neck, local z is the nodding axis.
      for (const [name, k] of [['Neck', 0.4], ['Head', 0.6]]) p.bones[ix[name]].quaternion.multiply(tq.setFromAxisAngle(AX, p.headYaw * k)).multiply(tq.setFromAxisAngle(AZ, -p.headPitch * k));
    }
    if (p.sit) sitDown(p); // last, the arms hang on the neck bone
  }

  // Sitting: legs and arms get fixed directions in the space of the model, the clip keeps moving the upper body.
  function sitDown(p) {
    const ix = anims.index, h = p.m.head, s = p.seed - 0.5;
    p.bones[0].position.set(0, p.sit / p.scale + 0.1, -0.02);
    const bind = (n) => qa.fromArray(h.bindQ, ix[n] * 4); const at = (n, o) => o.fromArray(h.bindP, ix[n] * 3);
    const aim = (n, end, x, y, z, parentWorld) => { at(n, va); at(end, vb).sub(va).normalize(); const want = qb.setFromUnitVectors(vb, vn.set(x, y, z).normalize()).multiply(bind(n)); p.bones[ix[n]].quaternion.copy(qs.copy(parentWorld).invert().multiply(want)); parentWorld.copy(want); };
    const feet = p.child ? -0.15 : 0;
    for (const [side, k] of [['L', 1], ['R', -1]]) {
      qp.copy(rot('Spine')); aim(`${side}_Thigh`, `${side}_Calf`, k * (0.16 + 0.1 * p.seed), -0.1 + feet, 1, qp); aim(`${side}_Calf`, `${side}_Foot`, k * 0.02, -1, (k * s > 0 ? -0.18 : 0.06) + (p.child ? 0.25 : 0), qp);
      p.bones[ix[`${side}_Foot`]].quaternion.copy(qs.copy(qp).invert().multiply(bind(`${side}_Foot`)));
      if (p.clip === 'talk') continue;
      qp.copy(rot(`${side}_Clavicle`)); aim(`${side}_UpperArm`, `${side}_Forearm`, k * 0.14, -1, 0.34 + 0.1 * s, qp); aim(`${side}_Forearm`, `${side}_Hand`, -k * (0.42 + 0.2 * s), -0.30, 0.95, qp);
      p.bones[ix[`${side}_Hand`]].quaternion.copy(qa.identity());
    }
    function rot(n) { const chain = []; for (let i = ix[n]; i >= 0; i = anims.parents[i]) chain.push(i); qa.identity(); while (chain.length) qa.multiply(p.bones[chain.pop()].quaternion); return qa; }
  }

  function placeRoot(p) {
    p.root.position.set(p.x, p.y, p.z); p.root.rotation.y = p.facing; p.root.scale.set(p.scale * p.girth, p.scale, p.scale * p.girth);
  }

  function setAction(id, action) {
    const p = people.get(id); if (!p) return;
    p.carry = action === 'carry' || (action === 'walk' && p.carry);
    p.action = action === 'carry' ? 'idle' : action;
    if (action === 'idle' || action === 'talk') p.target = null;
  }
  function walkTo(id, x, z, onDone) { const p = people.get(id); if (!p) return; p.target = { x, z }; p.onDone = onDone ?? null; }
  function sit(id, height) { const p = people.get(id); if (p) p.sit = height; }
  function setHidden(id, on) { const p = people.get(id); if (p) p.hidden = on; }
  function face(id, angle) { const p = people.get(id); if (p) p.want = angle; }
  function lookAt(id, on = true) { const p = people.get(id); if (p) p.look = on; }

  function remove(id) {
    const p = people.get(id); if (!p) return;
    people.delete(id); group.remove(p.root); p.mesh?.skeleton.dispose(); p.ownMaterial?.dispose();
    if (p.box) p.box.visible = false;
  }

  function move(p, dt) {
    const stroll = !p.target && p.action === 'walk'; // walking without a goal: small circles
    let goal = 0;
    if (p.target) {
      const dx = p.target.x - p.x; const dz = p.target.z - p.z; const d = Math.hypot(dx, dz);
      if (d < 0.12 || (d < 0.5 && p.last !== undefined && d > p.last + 0.002)) {
        p.target = null; p.last = undefined; if (p.action === 'walk') p.action = 'idle';
        const f = p.onDone; p.onDone = null; f?.();
      } else {
        p.want = Math.atan2(dx, dz); p.last = d;
        goal = Math.max(0.35, Math.min(1, 0.25 + d * 0.9)) * Math.max(0, Math.cos(wrap(p.want - p.facing))) ** 1.5;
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

  function animate(p, dt, step, dist) {
    const wantClip = p.stepping ? 'walk' : p.action === 'talk' ? 'talk' : 'idle';
    if (wantClip === 'walk') { if (p.clip !== 'walk') setClip(p, 'walk', p.seed); } else if (wantClip === 'talk') { if (p.clip !== 'talk') setClip(p, 'talk', p.seed * 14); } else if (p.clip !== 'idle' && p.clip !== 'look') setClip(p, 'idle', p.seed * 9);
    // The walk cycle advances with the distance covered, so planted feet stay planted.
    p.time += p.clip === 'walk' ? Math.max(step / (p.m.head.walkSpeed * p.scale), p.speed < 0.06 ? dt * 0.35 : 0) : dt * (0.94 + p.seed * 0.12);
    if (p.clip === 'idle' && (p.nextLook -= dt) < 0) { setClip(p, 'look', 0); p.nextLook = 9 + p.seed * 16; }
    else if (p.clip === 'look') { const c = anims.clips[`${p.m.head.g}_look`]; if (p.time > c.frames / c.fps - FADE) setClip(p, 'idle', p.seed * 5); }
    sample(p, p.pose);
    if (p.fade < 1) {
      p.fade = Math.min(1, p.fade + dt / FADE); const k = p.fade * p.fade * (3 - 2 * p.fade); const F = p.from; const T = p.pose; const n = anims.bones.length;
      for (let i = 0; i < n; i++) { const j = i * 4; mix(p.live, j, F[j], F[j + 1], F[j + 2], F[j + 3], T[j], T[j + 1], T[j + 2], T[j + 3], k); }
      for (let k3 = n * 4; k3 < n * 4 + 3; k3++) p.live[k3] = F[k3] + (T[k3] - F[k3]) * k;
    } else p.live.set(p.pose);
    p.carryK = clamp(p.carryK + (p.carry ? dt : -dt) * 3, 0, 1);
    // Mouth and eyes-front only matter close up.
    const talking = p.clip === 'talk' && dist < 14; const tt = p.time * 7 + p.seed * 20;
    p.jaw += ((talking ? Math.max(0, 0.05 + 0.07 * Math.sin(tt) + 0.05 * Math.sin(tt * 2.3 + 1)) * (Math.sin(tt * 0.21) > -0.55 ? 1 : 0) : 0) - p.jaw) * Math.min(1, dt * 18);
    // Eye contact: steer the head from where it really points towards the camera, on top of the clip.
    let yaw = 0; let pitch = 0; let k = 2.5;
    if (dist < 5 && (p.look ?? true) && p.clip !== 'walk') {
      const dx = camera.position.x - p.x; const dz = camera.position.z - p.z; const a = wrap(Math.atan2(dx, dz) - p.facing);
      if (Math.abs(a) < 1.6) {
        p.bones[anims.index.Head].getWorldQuaternion(tq); va.copy(p.m.headForward).applyQuaternion(tq);
        const up = Math.atan2(camera.position.y - (p.y + 1.6 * p.scale), Math.max(0.6, Math.hypot(dx, dz)));
        yaw = clamp(p.headYaw + wrap(clamp(a, -0.95, 0.95) - wrap(Math.atan2(va.x, va.z) - p.facing)), -1.2, 1.2);
        pitch = clamp(p.headPitch + clamp(up, -0.4, 0.4) - Math.asin(clamp(va.y, -1, 1)), -0.5, 0.5); k = 4;
      }
    }
    const e = Math.min(1, dt * k); p.headYaw += (yaw - p.headYaw) * e; p.headPitch += (pitch - p.headPitch) * e;
    apply(p);
  }

  function update(dt) {
    if (!dt) return;
    dt = Math.min(dt, 0.1); frame++;
    pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
    let nb = 0;
    for (const p of people.values()) {
      const step = move(p, dt); placeRoot(p);
      const dist = Math.hypot(camera.position.x - p.x, camera.position.y - p.y - 1, camera.position.z - p.z);
      const far = q().viewDistance * 0.45;
      p.root.visible = dist < far && !p.hidden; if (p.hidden) continue;
      if (nb < blobs.instanceMatrix.count && dist < 60) setBlob(blobs, nb++, p, terrain);
      if (!p.ready) continue;
      const lod = dist < level[0] * (p.lod === 0 ? 1.1 : 1) ? 0 : dist < level[1] * (p.lod === 1 ? 1.08 : 1) ? 1 : 2;
      if (lod !== p.lod) { p.lod = lod; p.mesh.geometry = p.m.geometries[lod]; }
      p.mesh.castShadow = !!q().shadows && dist < 32 && !p.room;
      p.acc += dt; p.stepAcc = (p.stepAcc ?? 0) + step;
      sph.center.set(p.x, p.y + 1, p.z); sph.radius = 1.6;
      const seen = p.root.visible && (dist < 12 || frustum.intersectsSphere(sph));
      const every = !seen ? 10 : dist > 90 ? 6 : dist > 40 ? 3 : q().name === 'low' && dist > 14 ? 2 : 1;
      if ((frame + Math.floor(p.seed * 60)) % every === 0) { animate(p, p.acc, p.stepAcc, dist); p.acc = 0; p.stepAcc = 0; }
      if (p.carryK > 0.02 && !p.box) { p.box = box.clone(); p.root.add(p.box); }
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

  // Preload what the first scene needs; crowd models follow as they are spawned.
  const ready = Promise.all(['resident', 'helper'].map(loadModel)).then(() => {});
  return {
    ready, group, spawn, setAction, walkTo, face, lookAt, sit, setHidden, remove, update,
    position: (id) => { const p = people.get(id); return p && { x: p.x, y: p.y, z: p.z, facing: p.facing, walking: !!p.target }; },
    whenLoaded: () => Promise.all([...models.values()]),
    dispose() { disposed = true; for (const id of [...people.keys()]) remove(id); scene.remove(group); },
  };
}

const tq = new THREE.Quaternion(); const qa = new THREE.Quaternion(); const qb = new THREE.Quaternion(); const qs = new THREE.Quaternion(); const qp = new THREE.Quaternion(); const AX = new THREE.Vector3(1, 0, 0); const AZ = new THREE.Vector3(0, 0, 1);
const pv = new THREE.Matrix4(); const frustum = new THREE.Frustum(); const sph = new THREE.Sphere();
const va = new THREE.Vector3(); const vb = new THREE.Vector3(); const vn = new THREE.Vector3(); const UP = new THREE.Vector3(0, 1, 0); const bm = new THREE.Matrix4();

// Normalised lerp along the short arc.
function mix(out, o, ax, ay, az, aw, bx, by, bz, bw, t) {
  const s = ax * bx + ay * by + az * bz + aw * bw < 0 ? -t : t; const r = 1 - t;
  const x = ax * r + bx * s; const y = ay * r + by * s; const z = az * r + bz * s; const w = aw * r + bw * s; const l = 1 / Math.hypot(x, y, z, w);
  out[o] = x * l; out[o + 1] = y * l; out[o + 2] = z * l; out[o + 3] = w * l;
}
function padded(a) { const n = a.length / 3; const o = new Int8Array(n * 4); for (let i = 0; i < n; i++) { o[i * 4] = a[i * 3]; o[i * 4 + 1] = a[i * 3 + 1]; o[i * 4 + 2] = a[i * 3 + 2]; } return o; }
function mulberry(a) { return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function blobShadows(max) {
  const n = 32; const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const r = Math.hypot(x - 15.5, y - 15.5) / 15.5; const a = Math.max(0, 1 - r); d[(y * n + x) * 4 + 3] = 255 * a * a * (3 - 2 * a); }
  const map = new THREE.DataTexture(d, n, n); map.magFilter = THREE.LinearFilter; map.needsUpdate = true;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x000000, map, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), max);
  m.frustumCulled = false; m.count = 0; m.renderOrder = 1; return m;
}
function setBlob(mesh, i, p, terrain) {
  if (p.bx !== p.x || p.bz !== p.z) { // slope only changes when the person moves
    const e = 0.4; const h = terrain.heightAt;
    p.slope = (p.slope ?? new THREE.Quaternion()).setFromUnitVectors(UP, vn.set(h(p.x - e, p.z) - h(p.x + e, p.z), 2 * e, h(p.x, p.z - e) - h(p.x, p.z + e)).normalize()); p.bx = p.x; p.bz = p.z;
  }
  mesh.setMatrixAt(i, bm.compose(va.set(p.x, p.y + 0.025, p.z), p.slope, vb.set(0.95, 1, 0.8)));
}

// Plain cardboard box for the carry action.
function carryBox() {
  const g = new THREE.BoxGeometry(0.34, 0.22, 0.26); const c = []; const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { const k = n.getY(i) > 0.5 ? 1.1 : 0.85; c.push(0.42 * k, 0.29 * k, 0.17 * k); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }));
}
