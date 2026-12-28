import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { HeightAt } from '../core/context.ts';
import type { Building } from './city-data.ts';
import type { City } from './city.ts';
import type { PLACES } from './places.ts';
import type { Blocker, box, tinted, tube } from './site.ts';
import type { Terrain } from './terrain.ts';
import { air } from '../core/weather.ts';
// Emergency power: the trailer in the yard, a large one at the dispatch centre, small portable ones where somebody has light.
// box, tube, tinted: the building blocks of site.ts. Models stand on y = 0, the working side looks to +z.
type Kit = { box: typeof box; tube: typeof tube; tinted: typeof tinted };
const DARK = '#22262a', STEEL = '#8d9298', LEAD = '#d8591c';
const place = (whole: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, k = 1) => whole.clone().scale(k, k, k).rotateY(ry).translate(x, y, z);
const drum = (tinted: Kit['tinted'], r: number, w: number, x: number, y: number, z: number, c: string, side = 14) => tinted(new THREE.CylinderGeometry(r, r, w, side).rotateX(Math.PI / 2).translate(x, y, z), c);

function trailer({ box, tube, tinted }: Kit) {
  const p = [box(2.1, .16, 1.0, 0, .42, 0, DARK), box(2.0, 1.02, 1.0, 0, 1.02, 0, '#c98a1e'), box(2.06, .07, 1.06, 0, 1.56, 0, '#a87216')];
  for (const s of [-1, 1]) { p.push(drum(tinted, .29, .17, .25, .29, s * .58, '#141517', 18), drum(tinted, .13, .19, .25, .29, s * .58, STEEL), box(.74, .05, .24, .25, .62, s * .58, DARK)); }
  for (let i = 0; i < 7; i++) p.push(box(.62, .035, .03, .58, .74 + i * .085, .512, DARK)); // air intake
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.push(box(.03, .04, .7, s * 1.012, .78 + i * .09, 0, DARK));
  p.push(box(.66, .56, .03, -.55, 1.08, .508, '#33383c'), box(.05, .16, .04, .16, 1.05, .515, STEEL)); // panel, door handle
  for (let i = 0; i < 3; i++) p.push(drum(tinted, .055, .06, -.76 + i * .2, .68, .52, ['#2a4f8f', '#a83a22', '#2a4f8f'][i], 10)); // sockets
  p.push(tube(.045, [.72, 1.55, -.25], [.72, 1.98, -.25], '#55483f'), tube(.05, [.72, 1.96, -.25], [.86, 2.06, -.25], '#55483f')); // exhaust
  p.push(tube(.035, [-1.0, .42, .3], [-1.75, .42, 0], STEEL), tube(.035, [-1.0, .42, -.3], [-1.75, .42, 0], STEEL), tube(.03, [-1.68, .5, 0], [-1.68, 0, 0], STEEL), tube(.025, [-.25, 1.6, -.2], [.25, 1.6, -.2], STEEL)); // drawbar, foot, lifting eye
  return p;
}
function canister({ box }: Kit, x: number, z: number, c: string) { return [box(.17, .42, .32, x, .21, z, c), box(.04, .05, .2, x, .45, z, DARK)]; }
function portable({ box, tube, tinted }: Kit) {
  const p = [box(.36, .24, .3, -.12, .24, 0, DARK), drum(tinted, .12, .3, .2, .24, 0, STEEL), box(.56, .17, .38, 0, .5, 0, '#b3301f'), drum(tinted, .035, .05, 0, .6, 0, DARK), box(.2, .16, .02, -.18, .32, .2, '#33383c'), box(.12, .1, .16, .28, .38, -.16, '#6d6258')];
  for (const s of [-1, 1]) { const z = s * .23; p.push(tube(.018, [-.34, .03, z], [.34, .03, z], STEEL), tube(.018, [-.34, .62, z], [.34, .62, z], STEEL)); for (const e of [-.34, .34]) p.push(tube(.018, [e, .03, z], [e, .62, z], STEEL)); }
  for (const e of [-.34, .34]) p.push(tube(.018, [e, .62, -.23], [e, .62, .23], STEEL), tube(.018, [e, .06, -.23], [e, .06, .23], STEEL));
  return p;
}
function plate(draw: (g: CanvasRenderingContext2D, W: number, H: number) => void, w: number, h: number, glow: boolean) {
  const c = document.createElement('canvas'); c.width = 256; c.height = Math.round(256 * h / w); draw(c.getContext('2d')!, c.width, c.height);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow ? new THREE.MeshBasicMaterial({ map: t }) : new THREE.MeshStandardMaterial({ map: t, roughness: .7 }));
}
const nameplate = (w: number, h: number) => plate((g, W, H) => {
  g.fillStyle = '#f0c419'; g.fillRect(0, 0, W, H); g.strokeStyle = '#17191b'; g.lineWidth = 6; g.strokeRect(5, 5, W - 10, H - 10); g.fillStyle = '#17191b';
  g.beginPath(); for (const [x, y] of [[36, 12], [18, 38], [31, 38], [24, 60], [50, 30], [36, 30], [46, 12]]) g.lineTo(x, y * H / 72); g.fill();
  g.font = `800 ${H * .5}px system-ui,sans-serif`; g.textBaseline = 'middle'; g.fillText('NOTSTROM', 60, H * .54, W - 74);
}, w, h, false);
const gauges = () => plate((g, W, H) => {
  g.fillStyle = '#0b0f0d'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#ffd28a'; g.lineWidth = 5;
  for (const [x, a, s] of [[62, -1.1, 'V'], [194, -1.9, 'Hz']] as const) { g.beginPath(); g.arc(x, 74, 44, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); g.beginPath(); g.moveTo(x, 74); g.lineTo(x + Math.cos(a) * 36, 74 + Math.sin(a) * 36); g.stroke(); g.font = '700 24px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(s, x, 100); }
  g.fillStyle = '#3df07a'; g.beginPath(); g.arc(128, 128, 11, 0, 7); g.fill(); g.font = '600 20px system-ui,sans-serif'; g.fillText('EIN', 128, 160);
}, .5, .34, true);

/** group: yard of the Leuchtturm (local metres). Returns { blockers: [{x, z, r}] in world metres, at: local place of the trailer, update(dt) }. */
export function createGensets(ctx: Context, { group, world, gy, kit, solid, terrain, city, places, trailerAt: [ex, ez] }: { group: THREE.Object3D; world: (x: number, z: number) => Point; gy: HeightAt; kit: Kit; solid: THREE.Material; terrain: Pick<Terrain, 'heightAt'>; city: Pick<City, 'data'>; places: typeof PLACES; trailerAt: number[] }) {
  const { scene, camera, quality } = ctx, { tube, box, tinted } = kit, ey = gy(ex, ez), big = mergeGeometries(trailer(kit)), small = mergeGeometries(portable(kit)), parts = [place(big, ex, ey, ez)], blockers: Blocker[] = [];
  const add = (mesh: THREE.Object3D, x: number, y: number, z: number) => { mesh.position.set(x, y, z); group.add(mesh); };
  add(nameplate(.62, .17), ex + .55, ey + 1.42, ez + .515); const dials = gauges(); add(dials, ex - .55, ey + 1.12, ez + .528);
  parts.push(...([[1.35, .55, '#4b5a3a'], [1.35, .15, '#4b5a3a'], [1.6, .5, '#a83a22']] as [number, number, string][]).map(([x, z, c]) => place(mergeGeometries(canister(kit, 0, 0, c)), ex - x - .35, gy(ex - x - .35, ez + z + .3), ez + z + .3)));
  // Leads: smooth curves that lie on the ground, sampled every 25 cm. [x, z] on the ground, [x, z, h] h metres above it.
  const run = (pts: number[][], r = .011, side = 5) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, z, h = .014]) => new THREE.Vector3(x, h, z)), false, 'centripetal'), n = Math.ceil(c.getLength() / .25), P = c.getSpacedPoints(n), pos: number[] = [], nor: number[] = [], idx: number[] = [], t = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    P.forEach((p, i) => { const e = Math.max(gy(p.x, p.z), gy(p.x + .08, p.z), gy(p.x - .08, p.z), gy(p.x, p.z + .08), gy(p.x, p.z - .08)); p.y = e + Math.max(.012, p.y); void i; });
    P.forEach((p, i) => { t.copy(P[Math.min(n, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); a.crossVectors(t, Math.abs(t.y) > .95 ? a.set(1, 0, 0).clone() : up).normalize(); b.crossVectors(a, t); for (let k = 0; k < side; k++) { const w = k / side * Math.PI * 2, d = a.clone().multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); pos.push(p.x + d.x * r, p.y + d.y * r, p.z + d.z * r); nor.push(d.x, d.y, d.z); if (i) { const q = (i - 1) * side, m = (k + 1) % side; idx.push(q + k, q + side + k, q + side + m, q + k, q + side + m, q + m); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); parts.push(tinted(g, LEAD));
  };
  run([[ex - .76, ez + .56, .68], [ex - .78, ez + .74, .30], [ex - .86, ez + 1.0], [ex - 1.3, ez + 1.62], [ex - 2.2, ez + 1.66], [6.5, 5.6], [5.9, 4.0], [4.4, 2.6], [2.9, 2.0], [2.0, 1.2], [1.62, .5], [1.52, .1, .06], [1.5, .06, .5]]); // around the canisters to the door
  run([[ex - .36, ez + .56, .68], [ex - .36, ez + .76, .28], [ex - .1, ez + 1.05], [ex + .8, ez + 1.2], [ex + 1.42, ez + .75], [ex + 1.55, ez + .16, .05], [ex + 1.56, ez + .06, .5], [ex + 1.56, ez + .06, 1.6]]); // to the light mast
  { const x = 7.3, z = 4.55, y = gy(x, z), red = '#b3201a'; parts.push(tinted(new THREE.CylinderGeometry(.085, .09, .44, 14).translate(x, y + .24, z), red), tinted(new THREE.SphereGeometry(.085, 12, 6, 0, 7, 0, 1.57).translate(x, y + .46, z), red), tube(.022, [x, y + .52, z], [x, y + .60, z], DARK), box(.03, .03, .16, x, y + .61, z + .03, DARK), tube(.014, [x + .02, y + .56, z], [x + .11, y + .44, z + .03], DARK), tube(.014, [x + .11, y + .44, z + .03], [x + .1, y + .16, z + .03], DARK), box(.004, .13, .1, x - .088, y + .27, z, '#e9e4d6')); blockers.push({ ...world(x, z), r: .12 }); } // fire extinguisher, on the other end than the exhaust
  const sx = -5.5, sz = 3.3, sy = gy(sx, sz); parts.push(place(small, sx, sy, sz, .35), place(mergeGeometries(canister(kit, 0, 0, '#a83a22')), sx + .75, sy, sz - .15)); blockers.push({ ...world(sx, sz), r: .42 });
  run([[sx - .12, sz + .24, .34], [sx - .1, sz + .42, .12], [sx - .02, sz + .7], [-5.75, 4.55], [-6.2, 4.75], [-6.42, 4.58, .05], [-6.45, 4.53, .5], [-6.45, 4.53, 2.2]]); // up the post to the lamp in the tent
  const yard = new THREE.Mesh(mergeGeometries(parts), solid); yard.castShadow = yard.receiveShadow = true; group.add(yard);

  // Out in the city: at a house wall that looks towards a point, a step away from it.
  const far: THREE.BufferGeometry[] = [], lamps: number[][] = [], wallNear = (b: Building, x: number, z: number) => {
    let best: { d: number; q: number[]; n: number[]; s: number; w: number[] } | null = null; const p = b.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[j], c = p[i], dx = c[0] - a[0], dz = c[1] - a[1], len = Math.hypot(dx, dz); if (len < 3) continue; const t = Math.min(1 - 1 / len, Math.max(1 / len, ((x - a[0]) * dx + (z - a[1]) * dz) / (len * len))), q = [a[0] + dx * t, a[1] + dz * t], d = Math.hypot(q[0] - x, q[1] - z);
      if (!best || d < best.d) best = { d, q, n: [(x - q[0]) / (d || 1), (z - q[1]) / (d || 1)], s: Math.sign((x - q[0]) * -dz + (z - q[1]) * dx) || 1, w: [-dz / len, dx / len] };
    } return best && { q: best.q, n: [best.w[0] * best.s, best.w[1] * best.s] };
  };
  const stand = (b: Building | null | undefined, x: number, z: number, make: THREE.BufferGeometry, off: number, k: number, r: number) => {
    const w = b && wallNear(b, x, z); if (!w) return null; const X = w.q[0] + w.n[0] * off, Z = w.q[1] + w.n[1] * off; if (city.data.buildingAt(X, Z)) return null; const Y = terrain.heightAt(X, Z), ry = Math.atan2(w.n[0], w.n[1]);
    far.push(place(make, X, Y, Z, ry, k)); blockers.push({ x: X, z: Z, r }); lamps.push([X - w.n[0] * (off - .12), Math.min(Y + (k > 1 ? 3 : 2.1), b.base + b.height - .45), Z - w.n[1] * (off - .12), ry]); return { X, Y, Z };
  };
  const Z = places.leitstelle, K = places.kogel, L = places.leuchtturm, zb = city.data.buildingAt(Z.x, Z.z) ?? city.data.near(Z.x, Z.z, 25)[0]; stand(zb, Z.x + 30, Z.z + 30, big, 2.4, 1.6, 1.9);
  const houses = [...city.data.near(K.x, K.z, 45)].sort((a, b) => Math.hypot(a.pts[0][0] - K.x, a.pts[0][1] - K.z) - Math.hypot(b.pts[0][0] - K.x, b.pts[0][1] - K.z)); stand(houses[0], K.x, K.z, small, 1.0, 1, .42);
  const used = new Set([zb, houses[0], city.data.buildingAt(L.x, L.z)]); for (const f of [.13, .24, .36, .48, .62]) { // houses along the way up
    const x = L.x + (K.x - L.x) * f, z = L.z + (K.z - L.z) * f, b = [...city.data.near(x, z, 60)].filter((e) => !used.has(e) && e.height < 13 && e.height > 4.5).sort((a, c) => Math.hypot(a.pts[0][0] - x, a.pts[0][1] - z) - Math.hypot(c.pts[0][0] - x, c.pts[0][1] - z))[0]; if (!b) continue; used.add(b); stand(b, x, z, small, 1.0, 1, .42);
  }
  const out = new THREE.Mesh(mergeGeometries(far), solid); scene.add(out);
  const bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(.26, .16, .08), new THREE.MeshBasicMaterial({ color: new THREE.Color(4.4, 3.4, 2.1) }), lamps.length), o = new THREE.Object3D(); lamps.forEach(([x, y, z, ry], i) => { o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.updateMatrix(); bulbs.setMatrixAt(i, o.matrix); }); bulbs.frustumCulled = false; scene.add(bulbs);

  // Exhaust of the trailer
  const N = quality.name === 'low' ? 6 : 12, c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, grad = g.createRadialGradient(32, 32, 0, 32, 32, 32); grad.addColorStop(0, 'rgba(255,255,255,.8)'); grad.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const smoke = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0x59606a, transparent: true, opacity: .16, depthWrite: false }), N); smoke.frustumCulled = false; smoke.renderOrder = 6; scene.add(smoke);
  const from = world(ex + .88, ez - .25), y0 = group.position.y + ey + 2.08; let t = 0, puff = 1;
  return { gauges: dials.material, run(k: number) { puff = k; }, blockers, at: [ex, ez], small: [sx, sz], update(dt: number, visible: boolean) {
    yard.visible = smoke.visible = out.visible = bulbs.visible = visible; if (!visible) return; t += dt;
    for (let i = 0; i < N; i++) { const a = (t / 2.6 + i / N) % 1, w = .5 + air.wind * 2.2; o.position.set(from.x + a * w + Math.sin(i * 9 + t) * .06 * a, y0 + a * (1.7 - air.wind * .7), from.z + a * w * .4); o.quaternion.copy(camera.quaternion); o.scale.setScalar((.14 + a * .75) * Math.min(1, (1 - a) * 2.5) * puff); o.updateMatrix(); smoke.setMatrixAt(i, o.matrix); } smoke.instanceMatrix.needsUpdate = true;
  } };
}
