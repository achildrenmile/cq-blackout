import { raw } from '../core/post.ts';
// Vehicles that follow road paths: rounded corners, braking before curves and at the end, wheels and body on the terrain.
import * as THREE from 'three';
import { DAY2 } from '../core/flags.ts';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point, Vehicle } from '../core/events.ts';
import { pushBox } from '../core/push.ts';
import { vehicleModel, GLOW, type VehicleModel } from './vehicle-models.ts';

/** Metres and seconds: top speed, how fast it gains and loses it, and how hard it takes a bend. */
type Spec = { vmax: number; acc: number; dec: number; lat: number };
type Route = ReturnType<typeof route>;
type Car = {
  id: string; kind: Vehicle; m: VehicleModel; spec: Spec; x: number; z: number; y: number; heading: number; speed: number; spin: number; steer: number; pitch: number; roll: number; lean: number; blue: boolean; lamps: boolean; phase: number; brake: number;
  path: Route | null; s: number; onDone: (() => void) | null; wait?: number; dirty?: boolean; dual: boolean; lampOn: number; uGlow: { value: Float32Array };
  root: THREE.Group; tilt: THREE.Group; body: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; decals: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; wheels: THREE.InstancedMesh;
  pool: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; shadow: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; halo: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
};
export type Vehicles = ReturnType<typeof createVehicles>;

const SPEC: Partial<Record<Vehicle, Spec>> & Record<'fire', Spec> = { car: { vmax: 12.5, acc: 2.0, dec: 2.4, lat: 2.4 }, ambulance: { vmax: 14, acc: 1.8, dec: 2.3, lat: 2.2 }, fire: { vmax: 12, acc: 1.3, dec: 1.9, lat: 1.7 } };
const TAU = Math.PI * 2, BODY = 0.38; // radius of the player
const wrap = (a: number) => a - TAU * Math.round(a / TAU);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function createVehicles(ctx: Context, terrain: { heightAt: HeightAt }) {
  const { scene, camera } = ctx;
  const group = new THREE.Group(); group.name = 'vehicles'; scene.add(group);
  const list = new Map<string, Car>();
  const low = () => ctx.quality.name === 'low';

  // One real spotlight for all vehicles together: it follows the nearest one with its lamps on. None on phones.
  const spot = low() ? null : new THREE.SpotLight(0xffe9c8, 0, 42, 0.5, 1, 1.3);
  if (spot) { spot.castShadow = false; group.add(spot, spot.target); }

  const beam = beamTexture(); const glowMap = glowTexture(), under = DAY2 && ctx.day ? boxShadow() : glowMap; // by day one sees where a vehicle touches the ground
  const poolGeo = new THREE.PlaneGeometry(1, 1, 6, 10).rotateX(-Math.PI / 2);

  function bodyMaterial(v: Car) {
    const Mat = low() ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial;
    const m = new Mat({ vertexColors: true }) as THREE.MeshStandardMaterial; // or its simpler brother
    if (m.isMeshStandardMaterial) { m.roughness = 1; m.metalness = 0; m.envMapIntensity = 0.8; }
    v.uGlow = { value: new Float32Array(8) };
    m.onBeforeCompile = (s) => {
      s.uniforms.uGlow = v.uGlow;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aGlow; uniform float uGlow[8]; varying vec2 vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = vec2(uGlow[int(aGlow.x + 0.5)], aGlow.y);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vGlow;')
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(0.95, 0.12, vGlow.y);')
        // sky-ish sheen so paint and glass read as smooth surfaces without an environment map
        .replace('#include <opaque_fragment>', 'float sheen = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 4.0) * vGlow.y; outgoingLight += vec3(0.035, 0.045, 0.065) * sheen + diffuseColor.rgb * vGlow.x;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = () => 'cq-vehicle';
    return m;
  }

  function spawn({ id, kind = 'car', x, z, heading = 0, speed = 0 }: { id: string; kind?: Vehicle; x: number; z: number; heading?: number; speed?: number }) {
    remove(id);
    const m = vehicleModel(kind); const v = { id, kind, m, spec: SPEC[kind] ?? SPEC.fire, x, z, heading, speed, spin: 0, steer: 0, pitch: 0, roll: 0, lean: 0, y: terrain.heightAt(x, z), blue: false, lamps: true, path: null, phase: Math.random(), root: new THREE.Group(), brake: 0 } as Car; // the rest follows below
    const mat = bodyMaterial(v);
    v.body = new THREE.Mesh(m.body, mat); v.body.castShadow = !!ctx.quality.shadows; v.body.receiveShadow = !!ctx.quality.shadows;
    const dual = m.wheels.dual !== undefined;
    v.wheels = new THREE.InstancedMesh(m.wheelGeo, mat, 4); v.wheels.frustumCulled = false; v.dual = dual;
    v.decals = new THREE.Mesh(m.decalGeo, new (low() ? THREE.MeshLambertMaterial : THREE.MeshStandardMaterial)({ map: m.decalMap, transparent: true, alphaTest: 0.05, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    v.tilt = new THREE.Group(); v.tilt.add(v.body, v.decals); v.root.add(v.tilt, v.wheels);
    // Light pool on the road, contact shadow and lamp halos.
    v.pool = new THREE.Mesh(poolGeo.clone(), new THREE.MeshBasicMaterial({ map: beam, color: 0xffe2b4, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    v.shadow = new THREE.Mesh(poolGeo.clone(), new THREE.MeshBasicMaterial({ map: under, side: DAY2 && ctx.day ? THREE.DoubleSide : THREE.FrontSide, color: 0x000000, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    v.pool.renderOrder = 2; v.shadow.renderOrder = 1; v.pool.frustumCulled = v.shadow.frustumCulled = false; group.add(v.pool, v.shadow);
    v.halo = halos(m, glowMap); v.tilt.add(v.halo);
    list.set(id, v); group.add(v.root); settle(v, 1); lamps(v, 0); return v.root;
  }

  function remove(id: string) {
    const v = list.get(id); if (!v) return; list.delete(id); group.remove(v.root, v.pool, v.shadow);
    for (const o of [v.pool, v.shadow, v.halo]) { o.geometry.dispose(); o.material.dispose(); } v.body.material.dispose(); v.decals.material.dispose(); v.wheels.dispose();
  }

  function drive(id: string, path: Point[], onDone?: () => void) {
    const v = list.get(id); if (!v) return;
    const wb = v.m.wheels.z[1] - v.m.wheels.z[0];
    const pts = path.map((p) => ({ x: p.x, z: p.z })); if (!pts.length || Math.hypot(pts[0].x - v.x, pts[0].z - v.z) > 0.5) pts.unshift({ x: v.x, z: v.z });
    v.path = route(pts, v.spec, wb); v.s = 0; v.onDone = onDone ?? null; if (v.path.length < 0.5) finish(v);
  }
  function finish(v: Car) { v.path = null; v.speed = 0; const f = v.onDone; v.onDone = null; f?.(); }
  function lights(id: string, on: boolean) { const v = list.get(id); if (v) v.blue = !!on; }
  function headlights(id: string, on: boolean) { const v = list.get(id); if (v) v.lamps = !!on; }

  // Only while it drives. Somebody on the road ahead: how many metres are left, Infinity if the way is free.
  function gapTo(v: Car, who: Point | null) {
    if (!who) return Infinity; const s = Math.sin(v.heading), co = Math.cos(v.heading), dx = who.x - v.x, dz = who.z - v.z, ahead = dx * s + dz * co - v.m.noseZ, side = Math.abs(dx * co - dz * s), half = v.m.width / 2;
    if (ahead < BODY && ahead > -0.6 && side < half + BODY) return 0; // touches the front: do not push on
    if (ahead <= 0 && ahead > -v.m.length && side < half + 1.2) { // beside it: goes on only if the side does not swing out against him
      const wb = v.m.wheels.z[1] - v.m.wheels.z[0], zc = (v.m.wheels.z[0] + v.m.wheels.z[1]) / 2;
      for (let u = 0.6; u < 3.2; u += 0.6) {
        v.path!.at(v.s + u + wb / 2, a); v.path!.at(v.s + u - wb / 2, b); const h = Math.hypot(a.x - b.x, a.z - b.z) || 1, hs = (a.x - b.x) / h, hc = (a.z - b.z) / h, ex = who.x - (a.x + b.x) / 2, ez = who.z - (a.z + b.z) / 2, f = ex * hs + ez * hc + zc - v.m.noseZ;
        if (f < BODY && f > -v.m.length && Math.abs(ex * hc - ez * hs) < half + BODY - 0.04) return u - 0.6;
      }
      return Infinity;
    }
    const look = 2.2 + v.speed * 0.6 + (v.speed * v.speed) / (2 * v.spec.dec * 1.6), near = half + 0.9; if (ahead > 0 && ahead < look && side < near) return ahead - BODY;
    for (let k = 0; k < look; k += 0.7) { v.path!.at(v.s + v.m.noseZ + k, c); if (Math.hypot(c.x - who.x, c.z - who.z) < near + 0.3) return Math.max(0, k); } return Infinity; // round the bend too
  }
  function collide<P extends Point>(pos: P, r: number) { for (const v of list.values()) { const s = Math.sin(v.heading), co = Math.cos(v.heading), mid = v.m.noseZ - v.m.length / 2; pushBox(pos, r, { x: v.x + s * mid, z: v.z + co * mid }, s, co, v.m.length / 2, v.m.width / 2); } return pos; }

  function step(v: Car, dt: number, who: Point | null) {
    const wb = v.m.wheels.z[1] - v.m.wheels.z[0]; const zc = (v.m.wheels.z[0] + v.m.wheels.z[1]) / 2; let turn = 0; const before = v.speed;
    if (v.path) {
      const P = v.path; const gap = gapTo(v, who), stop = gap < Infinity, want = stop ? 0 : P.speedAt(v.s); v.wait = stop && v.speed < 0.1 ? (v.wait ?? 0) + dt : 0;
      if (v.wait > 2 && v.wait - dt <= 2) ctx.bus?.emit('toast', { text: 'Der Wagen will vorbei. Geh einen Schritt zur Seite.' });
      v.speed = v.speed < want ? Math.min(want, v.speed + v.spec.acc * dt) : Math.max(want, v.speed - (stop ? clamp(v.speed * v.speed / (2 * Math.max(0.1, gap - 0.8)), v.spec.dec * 1.6, 14) : v.spec.dec * 1.6) * dt); // the closer, the harder
      const ds = Math.min(v.speed * dt, P.length - v.s, Math.max(0, gap - 0.1)); if (stop && gap < 0.12) v.speed = 0; // never into somebody, however late they step out
      v.s += ds; v.spin += ds / v.m.wheels.r;
      // Both axles stay on the path, so the body cuts corners like a real vehicle.
      P.at(v.s + wb / 2, a); P.at(v.s - wb / 2, b);
      const h = Math.atan2(a.x - b.x, a.z - b.z); const d = wrap(h - v.heading); v.heading = wrap(v.heading + clamp(d, -1.6 * dt, 1.6 * dt));
      v.x = (a.x + b.x) / 2 - Math.sin(v.heading) * zc; v.z = (a.z + b.z) / 2 - Math.cos(v.heading) * zc;
      P.at(v.s + wb / 2 + 0.8, c); turn = clamp(wrap(Math.atan2(c.x - a.x, c.z - a.z) - v.heading) * 1.1, -0.6, 0.6); if (P.length - v.s < 0.9) turn = v.steer;
      if (P.length - v.s < 0.02) finish(v);
    } else turn = v.steer;
    v.steer += (turn - v.steer) * Math.min(1, dt * 6);
    const acc = (v.speed - before) / Math.max(dt, 1e-3); v.brake += ((acc < -0.6 || v.speed < 0.1 ? 1 : 0) - v.brake) * Math.min(1, dt * 12); v.lean += (clamp(-acc * 0.006, -0.02, 0.02) - v.lean) * Math.min(1, dt * 4);
    if (v.speed > 0.001 || v.dirty) settle(v, Math.min(1, dt * 10));
  }

  // Ground contact from the four wheels.
  function settle(v: Car, k: number) {
    const { z: wz, x: wx } = v.m.wheels; const s = Math.sin(v.heading); const co = Math.cos(v.heading);
    const g = (lx: number, lz: number) => terrain.heightAt(v.x + lz * s + lx * co, v.z + lz * co - lx * s);
    const fl = g(wx, wz[1]); const fr = g(-wx, wz[1]); const rl = g(wx, wz[0]); const rr = g(-wx, wz[0]); const wb = wz[1] - wz[0];
    const F = (fl + fr) / 2; const R = (rl + rr) / 2; const pitch = Math.atan2(R - F, wb); const roll = Math.atan2((fl + rl - fr - rr) / 2, 2 * wx);
    const y = lerp(R, F, -wz[0] / wb); v.y = lerp(v.y, y, k); v.pitch = lerp(v.pitch, pitch, k); v.roll = lerp(v.roll, roll, k);
    v.dirty = Math.abs(v.y - y) + Math.abs(v.pitch - pitch) + Math.abs(v.roll - roll) > 0.002;
    v.root.position.set(v.x, v.y, v.z); v.root.rotation.set(v.pitch, v.heading, v.roll, 'YXZ'); v.tilt.rotation.x = v.lean;
    for (let i = 0; i < 4; i++) { const f = i < 2 ? 1 : 0; const m = i % 2 ? -1 : 1; e.set(0, (f ? v.steer : 0) + (m < 0 ? Math.PI : 0), 0, 'YXZ'); q.setFromEuler(e); q2.setFromAxisAngle(X, m * v.spin); M.compose(p.set(m * wx, v.m.wheels.y - 0.01, wz[f]), q.multiply(q2), one); v.wheels.setMatrixAt(i, M); }
    v.wheels.instanceMatrix.needsUpdate = true;
    drape(v.pool, v, v.m.noseZ + 7.2, 7.5, 14.5, s, co, 0.05); drape(v.shadow, v, (v.m.noseZ * 2 - v.m.length) / 2, v.m.width * 1.5, v.m.length * 1.16, s, co, 0.03);
  }
  // This turns the plane upside down, so on day one neither the shadow nor the light on the road is seen. Day two shows the shadow from both sides.
  function drape(mesh: THREE.Mesh, v: Car, lz: number, w: number, l: number, s: number, co: number, lift: number) {
    const a0 = mesh.geometry.attributes.position; const base = poolGeo.attributes.position; if (!mesh.visible) return;
    for (let i = 0; i < a0.count; i++) { const lx = base.getX(i) * w; const z = lz - base.getZ(i) * l; const x = v.x + z * s + lx * co; const zz = v.z + z * co - lx * s; a0.setXYZ(i, x, terrain.heightAt(x, zz) + lift, zz); }
    a0.needsUpdate = true;
  }

  function lamps(v: Car, t: number) {
    const g = v.uGlow.value; const on = v.lamps && (v.path || v.blue || v.speed > 0) ? 1 : v.lamps ? 0.5 : 0;
    g[GLOW.head] = on * 1.8; g[GLOW.tail] = v.lamps ? 1.3 + v.brake * 3 : 0; g[GLOW.cabin] = 0.12;
    const T = (t * 1.9 + v.phase) % 1; const pulse = (x: number) => (x < 0.08 || (x > 0.14 && x < 0.22) ? 1 : 0); const A = v.blue ? pulse(T) : 0; const B = v.blue ? pulse((T + 0.5) % 1) : 0;
    g[GLOW.blueA] = A * 9; g[GLOW.blueB] = B * 9;
    v.pool.visible = on > 0; v.pool.material.opacity = 0.3 * on; v.halo.material.uniforms.uK.value.set(on, A, B, v.lamps ? 0.35 + v.brake * 0.6 : 0);
    v.lampOn = on;
  }

  function update(dt: number, t = 0, who: Point | null = null) {
    dt = Math.min(dt || 0, 0.1); let best: Car | null = null; let bd = 90;
    for (const v of list.values()) {
      if (dt) step(v, dt, who); lamps(v, t);
      const d = Math.hypot(camera.position.x - v.x, camera.position.z - v.z); v.root.visible = d < ctx.quality.viewDistance; if (d < bd && v.lampOn) { bd = d; best = v; }
    }
    if (spot) {
      spot.intensity = best ? 55 * best.lampOn : 0;
      if (best) { const s = Math.sin(best.heading); const co = Math.cos(best.heading); const n = best.m.noseZ; spot.position.set(best.x + s * n, best.y + best.m.headY + 0.1, best.z + co * n); spot.target.position.set(best.x + s * (n + 12), best.y - 0.2 - best.pitch * 12, best.z + co * (n + 12)); }
    }
  }
  return { ready: Promise.resolve(), group, spawn, drive, lights, headlights, remove, update, collide, position: (id: string) => { const v = list.get(id); return v && { x: v.x, z: v.z, heading: v.heading, speed: v.speed, driving: !!v.path }; }, dispose() { for (const id of [...list.keys()]) remove(id); scene.remove(group); } };
}

const a = {} as Point; const b = {} as Point; const c = {} as Point; const e = new THREE.Euler(); const q = new THREE.Quaternion(); const q2 = new THREE.Quaternion(); const X = new THREE.Vector3(1, 0, 0); const M = new THREE.Matrix4(); const p = new THREE.Vector3(); const one = new THREE.Vector3(1, 1, 1);

// Road polyline -> evenly spaced points with rounded corners and a speed profile.
export function route(points: Point[], spec: Spec, wheelbase = 3) {
  let pts = points.filter((o, i) => i === 0 || Math.hypot(o.x - points[i - 1].x, o.z - points[i - 1].z) > 0.3);
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1]; const B = pts[i]; const D = pts[i + 1]; const la = Math.hypot(B.x - A.x, B.z - A.z); const lb = Math.hypot(D.x - B.x, D.z - B.z);
    const ua = { x: (B.x - A.x) / la, z: (B.z - A.z) / la }; const ub = { x: (D.x - B.x) / lb, z: (D.z - B.z) / lb };
    const ang = Math.acos(clamp(ua.x * ub.x + ua.z * ub.z, -1, 1)); if (ang < 0.03) { out.push(B); continue; }
    const cut = Math.min(la * 0.49, lb * 0.49, Math.max(2, 9 * Math.tan(Math.min(ang, 2.2) / 2) + 2)); const n = Math.max(3, Math.ceil(ang * 6));
    for (let k = 0; k <= n; k++) { const t = k / n; const u = 1 - t; const s = { x: B.x - ua.x * cut, z: B.z - ua.z * cut }; const f = { x: B.x + ub.x * cut, z: B.z + ub.z * cut }; out.push({ x: u * u * s.x + 2 * u * t * B.x + t * t * f.x, z: u * u * s.z + 2 * u * t * B.z + t * t * f.z }); }
  }
  if (pts.length > 1) out.push(pts.at(-1)!); pts = out;
  const step = 0.5; const R = [{ ...pts[0] }]; let rest = step; let length = 0;
  for (let i = 1; i < pts.length; i++) { const A = pts[i - 1]; const B = pts[i]; const l = Math.hypot(B.x - A.x, B.z - A.z); length += l; let d = rest; while (d <= l) { R.push({ x: lerp(A.x, B.x, d / l), z: lerp(A.z, B.z, d / l) }); d += step; } rest = d - l; }
  if (length - (R.length - 1) * step > 0.02) R.push({ ...pts.at(-1)! });
  // Relax remaining kinks; the end points stay put.
  for (let it = 0; it < 14; it++) for (let i = 1; i < R.length - 1; i++) { R[i].x += ((R[i - 1].x + R[i + 1].x) / 2 - R[i].x) * 0.5; R[i].z += ((R[i - 1].z + R[i + 1].z) / 2 - R[i].z) * 0.5; }
  const cum = [0]; for (let i = 1; i < R.length; i++) cum.push(cum[i - 1] + Math.hypot(R[i].x - R[i - 1].x, R[i].z - R[i - 1].z)); length = cum.at(-1)!;
  const w = Math.max(2, Math.round(wheelbase / 2 / step));
  const v = R.map((_, i) => { const A = R[Math.max(0, i - w)]; const B = R[i]; const D = R[Math.min(R.length - 1, i + w)]; const l = Math.hypot(D.x - A.x, D.z - A.z); const t = Math.abs(wrap(Math.atan2(D.x - B.x, D.z - B.z) - Math.atan2(B.x - A.x, B.z - A.z))); if (i < w || i > R.length - 1 - w || !(l > 0.1)) return spec.vmax; return clamp(Math.sqrt((spec.lat * l) / 2 / Math.max(t, 1e-3)), 1.8, spec.vmax); });
  v[v.length - 1] = 0; for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * spec.dec * 0.7 * (cum[i + 1] - cum[i])));
  const find = (s: number) => { let lo = 0; let hi = cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } return lo; };
  return {
    length, points: R,
    speedAt(s: number) { const i = find(s); const t = clamp((s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]), 0, 1); return Math.max(lerp(v[i], v[i + 1] ?? 0, t), s < length - 0.02 ? 0.35 : 0); },
    at(s: number, o: Point) { // runs on straight beyond both ends
      if (R.length < 2) { o.x = R[0].x; o.z = R[0].z; return o; }
      const i = s <= 0 ? 0 : s >= length ? R.length - 2 : find(s); const t = (s - cum[i]) / Math.max(1e-6, cum[i + 1] - cum[i]); o.x = lerp(R[i].x, R[i + 1].x, t); o.z = lerp(R[i].z, R[i + 1].z, t); return o;
    },
  };
}

// Camera-facing halos for all lamps of one vehicle in one draw call.
function halos(m: VehicleModel, map: THREE.DataTexture) {
  const L = []; const hx = m.width * 0.36; const back = m.noseZ - m.length;
  for (const s of [1, -1]) { L.push([s * hx, m.headY, m.noseZ + 0.06, 0.8, 0, 1]); L.push([s * hx * 1.15, m.width > 2.2 ? 1.05 : m.width > 1.9 ? 1.35 : 0.84, back - 0.12, 0.55, 3, -1]); for (const [x, y, z] of m.blue) L.push([x + s * 0.45, y, z, 2.1, s > 0 ? 1 : 2, 0]); }
  const pos: number[] = []; const cor: number[] = []; const inf: number[] = []; const idx: number[] = [];
  L.forEach(([x, y, z, r, k, d], i) => { for (const [cx, cy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(x, y, z); cor.push(cx * r / 2, cy * r / 2); inf.push(k, d); } idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(cor, 2)); g.setAttribute('info', new THREE.Float32BufferAttribute(inf, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { map: { value: map }, uK: { value: new THREE.Vector4() } },
    vertexShader: `attribute vec2 corner; attribute vec2 info; uniform vec4 uK; varying vec2 vUv2; varying vec3 vCol;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float f = 1.0; if (info.y != 0.0) { vec3 n = normalize(normalMatrix * vec3(0.0, 0.0, info.y)); f = smoothstep(-0.05, 0.7, dot(n, normalize(-mv.xyz))); }
        int k = int(info.x + 0.5); float a = k == 0 ? uK.x : k == 1 ? uK.y : k == 2 ? uK.z : uK.w; vec3 c = k == 0 ? vec3(1.0, 0.9, 0.72) * 0.55 : k == 3 ? vec3(0.9, 0.05, 0.03) * 0.6 : vec3(0.08, 0.22, 1.0);
        vCol = c * a * f; float grow = 1.0 + min(1.6, length(mv.xyz) / 90.0); vUv2 = sign(corner) * 0.5 + 0.5; mv.xy += corner * grow; mv.z += 0.12; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'uniform sampler2D map; varying vec2 vUv2; varying vec3 vCol; void main(){ float a = texture2D(map, vUv2).a; gl_FragColor = vec4(vCol * a * a, 1.0); ' + raw() + ' }',
  });
  const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = 3; return o;
}
function texture(n: number, f: (x: number, y: number) => number) { const d = new Uint8Array(n * n * 4); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const v = f((x + 0.5) / n, (y + 0.5) / n); d.set([255, 255, 255, 255 * clamp(v, 0, 1)], (y * n + x) * 4); } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }
const glowTexture = () => texture(48, (x: number, y: number) => { const r = Math.hypot(x - 0.5, y - 0.5) * 2; const k = Math.max(0, 1 - r); return k * k * (3 - 2 * k); });
// Low beam seen from above: v = 0 at the bumper after the plane is laid flat.
const beamTexture = () => texture(64, (x: number, y: number) => { const l = y; const spread = 0.13 + l * 0.33; const s = (o: number) => Math.exp(-(((x - 0.5 - o) / spread) ** 2) * 2.2); return (s(-0.1) + s(0.1)) * 0.62 * Math.min(1, l * 7) * (1 - l) ** 1.5 * Math.min(1, x * 8, (1 - x) * 8); });

/** Dark under the whole vehicle, soft at the edge. */
function boxShadow() {
  const N = 48, a = new Uint8Array(N * N * 4), soft = (u: number, from: number) => { const k = clamp((1 - Math.abs(u)) / (1 - from), 0, 1); return k * k * (3 - 2 * k); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) a.set([255, 255, 255, 235 * soft((i + .5) / N * 2 - 1, .5) * soft((j + .5) / N * 2 - 1, .78)], (i + j * N) * 4);
  const t = new THREE.DataTexture(a, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
