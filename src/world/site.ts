import { raw } from '../core/post.ts';
import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { City } from './city.ts';
import type { Terrain } from './terrain.ts';
import { climate } from '../core/climate.ts';
import { air } from '../core/weather.ts';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PLACES, fireAt } from './places.ts';
import { createInterior, readyFront, stoneMaterial } from './interior.ts';
import { FLOOR, OUT } from './interior-geo.ts';
import { createGensets } from './gensets.ts';
import { surface } from './look-materials.ts';
// Everything that turns an ordinary building into the Leuchtturm: yard, tent, generator, light mast, sign, antennas.
export const tinted = (g: THREE.BufferGeometry, hex: THREE.ColorRepresentation) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
// The yard has hundreds of rounded boxes and tubes. They are all alike but for their size, so three.js makes one of each and the rest are written from it.
const unit = new RoundedBoxGeometry(1, 1, 1, 1, .1), BN = unit.attributes.normal.array, BS = unit.attributes.position.array.map(Math.sign), pipe = new THREE.CylinderGeometry(1, 1, 1, 6).toNonIndexed(), TP = pipe.attributes.position.array, TN = pipe.attributes.normal.array, INK = new Map<THREE.ColorRepresentation, THREE.Color>();
const written = (P: Float32Array<ArrayBuffer>, N: Float32Array<ArrayBuffer>, hex: THREE.ColorRepresentation) => { let k = INK.get(hex); if (!k) INK.set(hex, (k = new THREE.Color(hex))); const g = new THREE.BufferGeometry(), a = new Float32Array(P.length); for (let i = 0; i < a.length; i += 3) { a[i] = k.r; a[i + 1] = k.g; a[i + 2] = k.b; } g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
export const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: string, ry = 0) => {
  const n = BN.length, P = new Float32Array(n), N = new Float32Array(n), r = Math.min(.018, Math.min(w, h, d) * .3), a = w / 2 - r, b = h / 2 - r, e = d / 2 - r, c = Math.cos(ry), s = Math.sin(ry);
  for (let i = 0; i < n; i += 3) { const nx = BN[i], ny = BN[i + 1], nz = BN[i + 2], X = a * BS[i] + nx * r, Z = e * BS[i + 2] + nz * r; P[i] = c * X + s * Z + x; P[i + 1] = b * BS[i + 1] + ny * r + y; P[i + 2] = c * Z - s * X + z; N[i] = c * nx + s * nz; N[i + 1] = ny; N[i + 2] = c * nz - s * nx; } return written(P, N, hex);
};
const UP = new THREE.Vector3(0, 1, 0), TD = new THREE.Vector3(), TQ = new THREE.Quaternion(), TM = new THREE.Matrix4();
export const tube = (r: number, a: number[], b: number[], hex: string) => {
  const l = TD.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).length(), e = TM.makeRotationFromQuaternion(TQ.setFromUnitVectors(UP, TD.normalize())).elements, n = TP.length, P = new Float32Array(n), N = new Float32Array(n);
  for (let i = 0; i < n; i += 3) for (let k = 0; k < 3; k++) { P[i + k] = e[k] * TP[i] * r + e[4 + k] * TP[i + 1] * l + e[8 + k] * TP[i + 2] * r + (a[k] + b[k]) / 2; N[i + k] = e[k] * TN[i] + e[4 + k] * TN[i + 1] + e[8 + k] * TN[i + 2]; } return written(P, N, hex);
};
function sign(text: string, sub: string, w = 3.6, h = .95) {
  const c = document.createElement('canvas'); c.width = 768; c.height = 200; const g = c.getContext('2d')!; g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, 768, 200); g.fillStyle = '#b4491f'; g.fillRect(0, 0, 20, 200);
  g.fillStyle = '#1b2026'; g.font = '700 92px system-ui,sans-serif'; g.textBaseline = 'middle'; g.fillText(text, 48, 78, 700); g.font = '500 42px system-ui,sans-serif'; g.fillText(sub, 50, 155, 690);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, color: 0x9a9a9a }));
}
/** Round thing in the yard that nobody walks through, metres of the world. */
export type Blocker = Point & { r: number };
export type Site = ReturnType<typeof createSite>;
export function createSite(ctx: Context, terrain: Terrain, city: City) {
  const { scene, quality } = ctx, L = PLACES.leuchtturm, solid = surface('paint', { vertexColors: true, snow: .9, grime: .55 }), blockers: Blocker[] = [];
  const b = city.data.buildingAt(L.x, L.z) ?? [...city.data.near(L.x, L.z, 25)].sort((p, q) => q.height - p.height)[0];
  // Use the longest wall that has open ground in front of it as the entrance side.
  let best: { score: number; m: number[]; n: number[]; len: number; open: number; i: number } = null!; const p = b.pts; // every house has a wall longer than 9 m
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[i], c = p[j], len = Math.hypot(c[0] - a[0], c[1] - a[1]), n = [-(c[1] - a[1]) / len, (c[0] - a[0]) / len], m = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; let open = 0;
    for (let d = 2; d < 26; d += 2) { if (city.data.buildingAt(m[0] + n[0] * d, m[1] + n[1] * d)) break; open = d; }
    const score = Math.min(len, 26) + open * 1.6 + n[1] * 6; if (len > 9 && (!best || score > best.score)) best = { score, m, n, len, open, i };
  }
  b.open = best.i; // city.ts leaves the ground floor of this wall to interior.ts
  const { m, n } = best, yaw = Math.atan2(n[0], n[1]), g = new THREE.Group(); g.position.set(m[0], b.base, m[1]); g.rotation.y = yaw; scene.add(g);
  const world = (x: number, z: number) => { const c = Math.cos(yaw), s = Math.sin(yaw); return { x: m[0] + x * c + z * s, z: m[1] - x * s + z * c }; }, gy = (x: number, z: number) => { const w = world(x, z); return terrain.heightAt(w.x, w.z) - b.base; };
  const local = (x: number, z: number) => { const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - m[0], dz = z - m[1]; return { x: dx * c - dz * s, z: dx * s + dz * c }; };
  if (ctx.shelter) ctx.shelter.value.set(m[0], m[1], Math.cos(yaw), Math.sin(yaw));
  const interior = createInterior(ctx, g), front = readyFront(), stone = new THREE.Mesh(front.stone, stoneMaterial()); stone.castShadow = stone.receiveShadow = true; g.add(stone);
  // Terrain with the floor of the rooms and the threshold on top
  const ground = { ...terrain, heightAt(x: number, z: number) { const p = local(x, z), h = terrain.heightAt(x, z); if (Math.abs(p.x) < OUT.x && p.z <= 0 && p.z > OUT.back) return b.base + FLOOR; return Math.abs(p.x) < 1.55 && p.z > 0 && p.z < 1.95 ? Math.max(h, b.base + FLOOR - 0.012) : h; } };
  const parts: THREE.BufferGeometry[] = [front.trim], glow = [];
  // Canopy; the doors belong to interior.ts
  parts.push(box(3.0, .14, 1.9, 0, 2.86, .95, '#565b60'), box(3.0, .10, 1.9, 0, 2.98, .95, '#c9d1dc'), box(.12, 2.8, .12, -1.35, 1.4, 1.75, '#4b5055'), box(.12, 2.8, .12, 1.35, 1.4, 1.75, '#4b5055'));
  // Supply tent
  const glows: THREE.MeshBasicMaterial[] = []; // what shines only while the generator runs
  const tx = -9, tz = 6.5, ty = gy(tx, tz);
  for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) parts.push(tube(.04, [tx + x, ty, tz + z], [tx + x, ty + 2.3, tz + z], '#8d9298'));
  // Cloth: sags between the tubes, hangs down at the edge. Two slopes, two gables, a scalloped valance.
  const P: number[] = [], U = 2.25, R = 3.3, HX = 2.8, HZ = 2.3, X = 8, NZ = 3, quad = (a: number[], b: number[], c: number[], d: number[]) => P.push(...a, ...b, ...c, ...a, ...c, ...d);
  const sheet = (x: number, t: number, s: number) => { const w = 1 - (Math.abs(x) / HX) ** 2; return [x, U + (R - U) * t - .11 * Math.sin(Math.PI * t) * (1 - (Math.abs(x) / HX) ** 5) - (.07 * (1 - t) + .03 * t) * w + .012 * Math.sin(x * 5.1 + t * 4 + s), s * HZ * (1 - t)]; }, at = (i: number) => -HX + 2 * HX * i / X;
  for (const s of [-1, 1]) for (let i = 0; i < X; i++) for (let j = 0; j < NZ; j++) { const a = sheet(at(i), j / NZ, s), b = sheet(at(i + 1), j / NZ, s), c = sheet(at(i + 1), (j + 1) / NZ, s), e = sheet(at(i), (j + 1) / NZ, s); if (s > 0) quad(a, b, c, e); else quad(b, a, e, c); }
  const hem = (k: number) => .20 + .05 * Math.abs(Math.sin(k * Math.PI)); // scallops
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { const x0 = -HX + 2 * HX * i / 14, x1 = -HX + 2 * HX * (i + 1) / 14, a = sheet(x0, 0, s), b = sheet(x1, 0, s), lo = (p: number[], k: number) => [p[0], p[1] - hem(k), p[2] + s * .03]; quad(lo(a, i / 2), lo(b, (i + 1) / 2), b, a); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z0 = -HZ + 2 * HZ * i / 8, z1 = -HZ + 2 * HZ * (i + 1) / 8, up = (z: number) => { const p = sheet(s * HX, 1 - Math.abs(z) / HZ, 1); return [p[0], p[1], z]; }, lo = (z: number, k: number) => [s * (HX + .02), U - hem(k), z]; quad(lo(z0, i / 2), lo(z1, (i + 1) / 2), up(z1), up(z0)); }
  const roof = new THREE.BufferGeometry(); roof.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); roof.translate(tx, ty, tz); const smoothRoof = toCreasedNormals(roof, .5); smoothRoof.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2));
  const cloths: THREE.Mesh[] = []; for (const [side, snow] of [[THREE.FrontSide, .85], [THREE.BackSide, 0]] as const) { const cloth = new THREE.Mesh(smoothRoof, surface('cloth', { color: '#b9b3a2', ...(snow ? { snow } : {}), tile: .5, side, emissive: '#ffa95c', emissiveIntensity: .085 })); cloth.castShadow = !!snow; g.add(cloth); cloths.push(cloth); } // snow only on top
  { const y = ty + U, pipe = (a: number[], b: number[], r = .022) => parts.push(tube(r, a, b, '#8d9298')); pipe([tx - 2.75, ty + R - .06, tz], [tx + 2.75, ty + R - .06, tz]); for (const s of [-1, 1]) { pipe([tx - 2.75, y + .02, tz + s * 2.0], [tx + 2.75, y + .02, tz + s * 2.0]); for (const x of [-2.5, 2.5]) pipe([tx + x, y - .02, tz + s * 2.0], [tx + x, ty + R - .14, tz]); }
    for (const x of [-1, 1]) for (const s of [-1, 1]) { const px = tx + x * 3.05, pz = tz + s * 2.65; parts.push(tube(.006, [tx + x * 2.5, y, tz + s * 2.0], [px, gy(px, pz) + .02, pz], '#cfc8b4'), tube(.012, [px, gy(px, pz) - .05, pz], [px + x * .05, gy(px, pz) + .12, pz + s * .04], '#6d7277')); }
    parts.push(tube(.006, [tx, ty + R - .08, tz], [tx, ty + 2.62, tz], '#17191b'), tinted(new THREE.CylinderGeometry(.03, .12, .12, 12, 1, true).translate(tx, ty + 2.58, tz), '#2c2e30')); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.05, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.9, 1.05) })); bulb.position.set(tx, ty + 2.52, tz); g.add(bulb); glows.push(bulb.material); }
  // Beer garden sets as every fire brigade has them: lacquered spruce on folding steel legs
  const legs = (x: number, y: number, z: number, h: number, w: number, ry: number) => { for (const s of [-1, 1]) for (const e of [-1, 1]) { const c = Math.cos(ry), n = Math.sin(ry), q = (a: number, b: number) => [x + a * c + b * n, z - a * n + b * c], [ax, az] = q(s * (w / 2 - .22), e * .16), [bx, bz] = q(s * (w / 2 - .10), e * .20); parts.push(tube(.015, [ax, y + h - .03, az], [bx, y, bz], '#2f5a3c')); } };
  const board = (x: number, y: number, z: number, w: number, d: number, h: number, ry = 0) => { for (const o of [-1, 0, 1]) parts.push(box(w, .026, d / 3 - .006, x + Math.sin(ry) * o * d / 3, y + h, z + Math.cos(ry) * o * d / 3, ['#a87a42', '#b0824a', '#a3743d'][o + 1], ry)); legs(x, y, z, h, w, ry); };
  board(tx - .91, ty, tz + .4, 1.8, .5, .77); board(tx + .91, ty, tz + .4, 1.8, .5, .77);
  for (const [bx, bz, ry] of [[4.0, 5.55, 0], [-12.6, 6.6, Math.PI / 2]]) { board(bx, gy(bx, bz), bz, 2.2, .25, .47, ry); for (const o of [-.8, 0, .8]) blockers.push({ ...world(bx + Math.cos(ry) * o, bz - Math.sin(ry) * o), r: .24 }); }
  if (climate.season !== 'summer') parts.push(box(.44, .07, .24, 4.6, gy(4, 5.55) + .52, 5.55, '#7b3f35'));
  for (let i = 0; i < 9; i++) parts.push(box(.42, .28, .34, tx - 1.9 + (i % 3) * .5, ty + .14 + (i / 3 | 0) * .29, tz - 1.2, ['#87643f', '#7a5a39', '#94724b'][i % 3]));
  for (let i = 0; i < 6; i++) parts.push(box(.55, .10, .42, tx + .6 + (i % 2) * .62, ty + .06 + (i / 2 | 0) * .11, tz - 1.2, climate.season === 'summer' ? '#3f6f9a' : ['#5b6b7c', '#7b3f35', '#8b8368'][i % 3])); // blankets, crates of water in summer
  // Tea urns with tap and lid, enamel mugs
  for (let i = 0; i < 3; i++) { const x = tx - 1.45 + i * .46, y = ty + .79, z = tz + .36; parts.push(tinted(new THREE.CylinderGeometry(.135, .135, .36, 16).translate(x, y + .20, z), '#a7acb0'), tinted(new THREE.CylinderGeometry(.10, .14, .05, 16).translate(x, y + .405, z), '#7f858a'), tinted(new THREE.SphereGeometry(.022, 8, 5).translate(x, y + .445, z), '#17191b'), tube(.012, [x, y + .08, z + .13], [x, y + .08, z + .19], '#7f858a'), box(.018, .05, .018, x, y + .10, z + .185, '#a83a22')); }
  for (let i = 0; i < 12; i++) parts.push(tinted(new THREE.CylinderGeometry(.04, .034, .085, 10).translate(tx + .15 + (i % 6) * .115, ty + .83, tz + .32 + (i / 6 | 0) * .13), ['#b8452a', '#d6d2c6', '#2f5a7c'][i * 5 % 3]));
  parts.push(box(.42, .10, .30, tx + 1.25, ty + .84, tz + .40, '#8d6a42'));
  { const s = climate.season === 'summer' ? sign('TRINKWASSER', 'Auskunft · Bitte hier anstellen', 1.7, .44) : sign('HEISSER TEE · DECKEN', 'Bitte hier anstellen', 1.7, .44); s.position.set(tx, ty + 2.0, tz + 2.36); s.material.side = THREE.DoubleSide; g.add(s); for (const o of [-.7, .7]) parts.push(tube(.005, [tx + o, ty + 2.2, tz + 2.36], [tx + o, ty + 2.32, tz + 2.33], '#cfc8b4')); }
  // Generator and light mast
  const ex = 9.5, ez = 5, ey = gy(ex, ez); // the generator itself: gensets.ts
  parts.push(tube(.05, [ex + 1.6, ey, ez], [ex + 1.6, ey + 6.2, ez], '#8d9298')); for (const a of [0, 2.1, 4.2]) parts.push(tube(.03, [ex + 1.6, ey + 1.1, ez], [ex + 1.6 + Math.cos(a) * 1.0, ey, ez + Math.sin(a) * 1.0], '#6d7277'));
  for (const s of [-.45, .45]) { parts.push(box(.62, .42, .16, ex + 1.45, ey + 6.2, ez + s, '#24272b', -1.0)); const l = new THREE.Mesh(new THREE.PlaneGeometry(.52, .32), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.3, 3.3) })); glows.push(l.material); l.position.set(ex + 1.37, ey + 6.18, ez + s + .06); l.rotation.set(.45, -1.0, 0); g.add(l); }
  // Barriers and sandbags
  for (let i = 0; i < 4; i++) { const x = -4.5 + i * 2.4 + (i > 1 ? 2.2 : 0), z = 13, y = gy(x, z); parts.push(box(2.0, .16, .05, x, y + .95, z, '#d8d3c6'), box(2.0, .10, .04, x, y + .52, z, '#c9c5ba'), ...[-.9, .9].flatMap((s) => [box(.05, 1.08, .05, x + s, y + .54, z - .05, '#7d8286'), box(.09, .08, .62, x + s, y + .05, z - .02, '#2c2e30')]), ...[-.72, -.24, .24, .72].map((s) => box(.24, .162, .054, x + s, y + .95, z, '#a83a22'))); }
  { const s = sign('EINSATZZUFAHRT', 'Bitte freihalten!', 1.2, .31); s.position.set(2.5, gy(2.5, 13) + .73, 13.045); g.add(s); }
  // Fire barrel
  const [fx, fz] = fireAt(climate.season), fy = gy(fx, fz), burning = climate.season !== 'summer'; if (burning) parts.push(tinted(new THREE.CylinderGeometry(.33, .30, .85, 14, 1, true).translate(fx, fy + .43, fz), '#3b2b22'));
  const flame = new THREE.Mesh(new THREE.PlaneGeometry(.75, 1.05), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0); c.x += position.x; gl_Position = projectionMatrix * c; }',
    fragmentShader: `varying vec2 u; uniform float t; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p = vec2((u.x-.5)*2., u.y); float k = n(vec2(p.x*2.6, p.y*2.6-t*2.4))*.6+n(vec2(p.x*6.,p.y*5.-t*4.2))*.4; float w = (1.-p.y)*.85; float a = smoothstep(w, w*.15, abs(p.x)+ (1.-k)*.5*p.y+.05) * smoothstep(0.,.12,u.y) * smoothstep(1.,.45,p.y+(1.-k)*.5);
        gl_FragColor = vec4(mix(vec3(1.6,.32,.04), vec3(2.4,1.5,.5), a*(1.-p.y)), a); ${raw()} }` })); flame.position.set(fx, fy + 1.15, fz); if (burning) g.add(flame);
  if (!burning) { // summer evening: a beer table with a lantern instead
    parts.push(box(1.5, .05, .6, fx, fy + .76, fz, '#a5763f'), box(.05, .74, .5, fx - .6, fy + .37, fz, '#4a4e53'), box(.05, .74, .5, fx + .6, fy + .37, fz, '#4a4e53'), box(.12, .04, .12, fx, fy + .80, fz, '#2c2e30'), box(.12, .03, .12, fx, fy + 1.02, fz, '#2c2e30'));
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, .2, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.1, .9) })); glass.position.set(fx, fy + .91, fz); g.add(glass);
  }
  // Roof antennas: vertical, small Yagi, coax
  const top = b.height; parts.push(tube(.035, [-3, top - .5, -3], [-3, top + 5.4, -3], '#a7adb3'), tube(.012, [-3, top + 5.4, -3], [-3, top + 7.2, -3], '#dfe3e7'), tube(.02, [-3, top + 4.4, -3.9], [-3, top + 4.4, -1.7], '#b8bec4')); for (let i = 0; i < 6; i++) parts.push(tube(.008, [-3 - .42 + i * .02, top + 4.4, -3.8 + i * .4], [-3 + .42 - i * .02, top + 4.4, -3.8 + i * .4], '#cfd4d9')); parts.push(tube(.014, [-3, top, -2.9], [-1.9, 3.1, .06], '#15171a'));
  { // Dish for the QO-100 satellite: from here it stands at azimuth 164 degrees, 35 degrees high. An offset dish looks about 22 degrees higher than it leans, so it stands almost upright.
    const az = 164 * Math.PI / 180, wx = Math.sin(az), wz = -Math.cos(az), c = Math.cos(yaw), s = Math.sin(yaw), dx = wx * c - wz * s, dz = wx * s + wz * c, lean = 13 * Math.PI / 180, y = top + 3.3, at = [-3 + dx * .26, y, -3 + dz * .26];
    const F = [dx * Math.cos(lean), Math.sin(lean), dz * Math.cos(lean)], U = [-dx * Math.sin(lean), Math.cos(lean), -dz * Math.sin(lean)], on = (f: number, u: number) => at.map((v, i) => v + F[i] * f + U[i] * u);
    const pts = Array.from({ length: 7 }, (_, i) => new THREE.Vector2(.5 * i / 6 + 1e-4, .09 * (i / 6) ** 2)), basis = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(new THREE.Vector3(...U), new THREE.Vector3(...F)).negate(), new THREE.Vector3(...F), new THREE.Vector3(...U)).setPosition(at[0], at[1], at[2]);
    if (basis.determinant() < 0) basis.multiply(new THREE.Matrix4().makeScale(-1, 1, 1));
    for (const [d, side] of [[0, 1], [-.006, -1]]) { const q = new THREE.LatheGeometry(pts, 26); if (side < 0) { const ix = q.index!.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; } q.computeVertexNormals(); parts.push(tinted(q.scale(1, 1, 1.08).translate(0, d, 0).applyMatrix4(basis), '#c9ccca')); } // front and back
    parts.push(tube(.012, on(.03, -.52), on(.54, -.44), '#8f959a'), tube(.03, on(.50, -.43), on(.62, -.48), '#dfe3e2'), tube(.02, [-3, y, -3], on(-.01, 0), '#7c8287'), tube(.008, on(.54, -.46), [-3, top + 2.4, -3], '#15171a'));
    // Wire for shortwave: from the mast down to both ends of the roof, with insulators and cord
    for (const [x, z] of [[-10.6, -.4], [10.6, -.4]]) { const a = [-3, top + 5.2, -3], b = [x, top + .9, z], m = (k: number) => a.map((v, i) => v + (b[i] - v) * k - (i === 1 ? Math.sin(k * Math.PI) * .25 : 0)); for (let i = 0; i < 6; i++) parts.push(tube(.007, m(i / 6 * .92), m((i + 1) / 6 * .92), '#4e555a')); parts.push(tube(.02, m(.915), m(.93), '#e9ece9'), tube(.004, m(.93), b, '#c9b98c'), tube(.02, [x, top - .3, z], [x, top + .95, z], '#8f959a')); }
  }
  const merged = new THREE.Mesh(mergeGeometries(parts), solid); merged.castShadow = merged.receiveShadow = true; g.add(merged);
  const s1 = sign('LEUCHTTURM MITTE', 'Hilfe · Auskunft · Wir geben Notrufe weiter'); s1.scale.setScalar(.83); s1.position.set(0, 3.46, 1.84); g.add(s1);
  // Real lights, few and local
  const flood = new THREE.SpotLight(0xffe2bd, 52, 70, 1.2, 1, 1.35); flood.position.set(ex + 1.4, ey + 6.1, ez + .1); flood.target.position.set(-3, 0, 7); if (quality.name === 'high') { flood.castShadow = true; flood.shadow.mapSize.setScalar(1024); flood.shadow.bias = -.0008; flood.shadow.normalBias = .04; } g.add(flood, flood.target);
  const door = new THREE.PointLight(0xffb672, 13, 16, 1.7); door.position.set(0, 2.3, 1.6); g.add(door);
  const fire = new THREE.PointLight(burning ? 0xff8436 : 0xffc27a, 14, 16, 1.7); fire.position.set(fx, fy + 1.5, fz); g.add(fire);
  const tent = new THREE.PointLight(0xffcc98, 9, 11, 1.7); tent.position.set(tx, ty + 2.2, tz); if (quality.name !== 'low') g.add(tent);
  for (const [x, z, r] of [[ex + .3, ez, 1.35], [fx, fz, burning ? .45 : .85], [tx, tz + .4, 1.0], [tx - 1.4, tz - 1.2, .9], [-1.35, 1.75, .09], [1.35, 1.75, .09]]) blockers.push({ ...world(x, z), r });
  const power = createGensets(ctx, { group: g, world, gy, kit: { box, tube, tinted }, solid, terrain, city, places: PLACES, trailerAt: [ex, ez] }); blockers.push(...power.blockers);
  // Dispatch centre: antennas and emergency lighting on an ordinary building
  const Z = PLACES.leitstelle, zb = city.data.buildingAt(Z.x, Z.z) ?? [...city.data.near(Z.x, Z.z, 25)][0], zp = [], zy = zb.base + zb.height;
  zp.push(tube(.09, [Z.x, zy - 1, Z.z], [Z.x, zy + 11, Z.z], '#9aa0a6')); for (let i = 0; i < 4; i++) zp.push(tube(.02, [Z.x + .6, zy + 3 + i * 2, Z.z - .2 * i], [Z.x + .6, zy + 4.6 + i * 2, Z.z - .2 * i], '#d9dde1'), tube(.02, [Z.x, zy + 3.6 + i * 2, Z.z], [Z.x + .6, zy + 3.6 + i * 2, Z.z - .2 * i], '#9aa0a6'));
  const zm = new THREE.Mesh(mergeGeometries(zp), solid); scene.add(zm); const beacon = new THREE.Mesh(new THREE.SphereGeometry(.22, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, .3, .2), fog: false })); beacon.position.set(Z.x, zy + 11.2, Z.z); scene.add(beacon);
  // From far away and from the hill: the one warm light in the dark town
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; { const c = gc.getContext('2d')!, k = c.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, a] of [[0, 1], [.06, .85], [.16, .32], [.4, .10], [.7, .025], [1, 0]]) k.addColorStop(at, `rgba(255,255,255,${a})`); c.fillStyle = k; c.fillRect(0, 0, 64, 64); }
  const glowFar = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), color: new THREE.Color(2.9, 1.7, .78), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glowFar.position.set(0, 15, 8); glowFar.scale.set(66, 46, 1); glowFar.visible = false; g.add(glowFar);
  // Mesh node, placed by the player on the hill
  const nodeG = new THREE.Group(), np = [tube(.018, [0, .95, 0], [0, 2.6, 0], '#8f959b'), box(.17, .24, .09, 0, 1.55, .07, '#3c4a3d'), box(.36, .02, .26, 0, 1.98, .10, '#10151f'), tube(.009, [0, 2.6, 0], [0, 3.1, 0], '#1a1c1f')]; const tripod = [tube(.024, [0, 0, 0], [0, 1.22, 0], '#7d848a')]; for (const a of [0, 2.1, 4.2]) tripod.push(tube(.014, [0, 1.0, 0], [Math.cos(a) * .7, 0, Math.sin(a) * .7], '#6d7277'));
  const mast = new THREE.Group(), stand = new THREE.Mesh(mergeGeometries(tripod), solid); mast.add(new THREE.Mesh(mergeGeometries(np), solid)); nodeG.add(mast, stand); stand.castShadow = mast.children[0].castShadow = true; const led = new THREE.Mesh(new THREE.SphereGeometry(.026, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(.1, 2.6, .35) })); led.position.set(.04, 1.62, .125); mast.add(led); const GREEN = led.material.color.clone(), AMBER = new THREE.Color(2.4, .85, .03); let awake = true, seeks = false, lit = 0; nodeG.visible = false; scene.add(nodeG);
  // Indoors only the strip in front of the windows is kept, and its shadows stand still. Everything comes back at the door.
  let indoors = false; const ball = new THREE.Sphere(), mat4 = new THREE.Matrix4(), tint = new THREE.Color();
  const ahead = (x: number, z: number, r: number, far: number) => { const l = local(x, z); return l.z + r > 0 && Math.hypot(l.x, l.z) - r < far && l.z + r > (Math.abs(l.x) - r - 12) * 0.35; };
  function trim(on: boolean, p: Point) {
    for (const [list, far] of [[city.group.children.flatMap((c) => ((c as THREE.Mesh).isMesh ? [c] : c.children)), 330], [terrain.group.children, 800]] as [THREE.Mesh[], number][]) for (const o of list) { if (!o.geometry) continue; if (!on) { o.visible = true; continue; } if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); ball.copy(o.geometry.boundingSphere!); o.visible = ahead(ball.center.x, ball.center.z, ball.radius, far); }
    const { props } = city; if (!on) props.flush(p); else for (const o of props.all) { let k = 0; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, mat4); if (!ahead(mat4.elements[12], mat4.elements[14], 3, 130)) continue; if (k !== i) { o.setMatrixAt(k, mat4); if (o.instanceColor) { o.getColorAt(i, tint); o.setColorAt(k, tint); } } k++; } o.count = k; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; }
    if (quality.shadows) { ctx.renderer.shadowMap.autoUpdate = !on; ctx.renderer.shadowMap.needsUpdate = true; }
  }
  const wired = [[flood, flood.intensity], [door, door.intensity], [tent, tent.intensity]] as [THREE.Light, number][], full = [...glows, power.gauges].map((m): [THREE.MeshBasicMaterial | THREE.MeshStandardMaterial, THREE.Color] => [m, m.color.clone()]); let live = 1, lamp = 0;
  return {
    group: g, world, generator: world(ex - .5, ez + .9), get live() { return live; },
    /** Light in the yard and in the house, 0..1. The lamps stay in the scene, only dark. */
    /** k: the generator, 1 full light; hall: at least so much in the rooms, from a battery. */
    setPower(k: number, hall = 0) { if (k === live && hall === lamp) return; live = k; lamp = hall; for (const [l, i] of wired) l.intensity = i * k; for (const [m, c] of full) m.color.copy(c).multiplyScalar(.015 + .985 * k); interior.dim(Math.max(k, hall)); power.run(k); }, front: world(0, 9), door: world(0, 2.6), yaw, node: nodeG, base: b.base, power,
    /** yaw: the lamp and the box look back at the one who stands there. */
    placeNode(x: number, z: number, yaw = 0) { nodeG.position.set(x, terrain.heightAt(x, z), z); nodeG.visible = true; nodeG.rotation.set(0, yaw, 0, 'YXZ'); this.growNode(1); awake = true; seeks = false; lit = 0; led.material.color.copy(GREEN); },
    /** While it is being built: the lamp ('off', 'seek' yellow) and how far the wind bends it, in radians. */
    nodeState(lamp: string, lean = 0) { seeks = lamp === 'seek'; if (seeks) led.material.color.copy(AMBER); nodeG.rotation.x = -lean * .3; nodeG.rotation.z = -lean; },
    /** The node goes up: first the legs, then the mast, k from 0 to 1. The lamp stays dark until placeNode(). */
    growNode(k: number) { awake = false; const e = (a: number, b: number) => { const t = Math.min(1, Math.max(0, (k - a) / (b - a))); return t * t * (3 - 2 * t); }, l = .22 + .78 * e(0, .3); stand.scale.set(l, 1, l); mast.position.y = -.98 * (1 - e(.3, .92)); },
    get lamp() { return nodeG.visible && awake && led.visible ? led.getWorldPosition(new THREE.Vector3()) : null; },
    terrain: ground, local, interior, view: { indoor: false, rooms: true, outdoors: true },
    /** 0 outdoors, 1 inside, in between while walking through the door. */
    inside: 0,
    collide(pos: Point, r: number) { const l = local(pos.x, pos.z); if (interior.covers(l.x, l.z)) { interior.collide(l, r); return Object.assign(pos, world(l.x, l.z)); } pos = city.collide(pos, r); for (const o of blockers) { const dx = pos.x - o.x, dz = pos.z - o.z, k = r + o.r, d = Math.hypot(dx, dz) || .001; if (d < k) { pos.x += dx / d * (k - d); pos.z += dz / d * (k - d); } } return pos; },
    update(dt: number, t: number, p: Point) {
      const l = local(p.x, p.z), s = Math.abs(l.x) < OUT.x && l.z > OUT.back ? Math.min(1, Math.max(0, (0.5 - l.z) / 2)) : 0; this.inside = s * s * (3 - 2 * s);
      this.view = interior.view(); const out = this.view.outdoors; interior.update(t); for (const o of [city.group, terrain.group, merged, stone, ...cloths, ...city.props.all]) o.visible = out; power.update(dt, out); if (this.view.indoor !== indoors) trim(indoors = this.view.indoor, p);
      const hot = THREE.MathUtils.smoothstep(Math.hypot(l.x, l.z), 140, 320) * live * (1 - .9 * Math.min(1, air.fog)); glowFar.visible = hot > .01; glowFar.material.opacity = hot;
      flame.material.uniforms.t.value = t; fire.intensity = burning ? 13 + 3.5 * Math.sin(t * 9.1) * Math.sin(t * 5.3) + 2 * Math.sin(t * 17) : 3.2; beacon.visible = t % 2 < 1.1; lit += dt; led.visible = awake ? lit < 12 || t % 1.6 < 1.3 : seeks && t % .5 < .25; // green stays on at first, then it only winks
    },
  };
}
