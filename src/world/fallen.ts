import * as THREE from 'three';
import type { Context } from '../core/context.ts';
import { climate } from '../core/climate.ts';
import { createRng } from '../core/rng.ts';
import { lookTexture } from './look-materials.ts';
import type { Terrain } from './terrain.ts';
import { pack } from './tree-cards.ts';
import { TWIGS, barkMaterial } from './trees.ts';
// A torn-off spruce branch on the path, about 3.5 m long: bark, a splintered end and side branches set with photographed twigs. The player can pull it aside.
const L = 3.5, stemAt = (k: number, v = new THREE.Vector3()) => v.set((k - .5) * L, .07 + .05 * Math.sin(k * 7) * (1 - k), .16 * Math.sin(k * 2.6) - .06), thick = (k: number) => .052 * (1 - k) ** .8 + .007;
function wood() {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], r = createRng(5), a = new THREE.Vector3(), RINGS = 12, SIDES = 8;
  for (let j = 0; j <= RINGS; j++) for (let i = 0; i <= SIDES; i++) { const k = j / RINGS, t = i / SIDES * 6.2832, w = thick(k) * (1 + .12 * Math.sin(t * 3 + j)), snow = climate.snow && Math.cos(t) > .8; stemAt(k, a); P.push(a.x, a.y + Math.cos(t) * w, a.z + Math.sin(t) * w); N.push(0, Math.cos(t), Math.sin(t)); U.push(i / SIDES * .35, k * L); C.push(...(snow ? [.50, .54, .60] : [.060, .046, .035])); if (j && i) { const p = (j - 1) * (SIDES + 1) + i - 1, q = p + SIDES + 1; I.push(p, p + 1, q, p + 1, q + 1, q); } }
  for (const b of BOUGHS) for (let j = 0; j < 2; j++) { const p = along(b, j * .5), q = along(b, (j + 1) * .5), n = P.length / 3; for (const [e, w] of [[p, .011 - j * .004], [q, .007 - j * .004]] as [THREE.Vector3, number][]) for (let i = 0; i < 4; i++) { const t = i / 3 * 6.2832; P.push(e.x - b.z * Math.cos(t) * w, e.y + Math.sin(t) * w, e.z + b.x * Math.cos(t) * w); N.push(-b.z * Math.cos(t), Math.sin(t), b.x * Math.cos(t)); U.push(i * .02, j); C.push(.07, .05, .035); } for (let i = 0; i < 3; i++) I.push(n + i, n + i + 4, n + i + 1, n + i + 1, n + i + 4, n + i + 5); }
  for (let i = 0; i < 13; i++) { // pale splinters where it broke off, one long strip among them
    const t = i * 2.4, e = i ? .035 * Math.sqrt(r()) : .04, len = i ? .05 + r() * .13 : .30, w = .007 + r() * .008, y = Math.cos(t) * e, z = Math.sin(t) * e, b = P.length / 3; stemAt(0, a); const tone = [.33 + r() * .12, .235 + r() * .08, .13];
    for (const [x, u, v] of [[.03, -1, 0], [.03, 1, 0], [.03, 0, 1.2], [-len, 0, 0]]) { P.push(a.x + x, a.y + y * (x < 0 ? 1.5 : 1) + v * w + (x < 0 ? (r() - .5) * .03 : 0), a.z + z * (x < 0 ? 1.5 : 1) + u * w); N.push(-.3, .7 * (v || .3), u * .7); U.push(0, 0); C.push(...tone); } I.push(b, b + 3, b + 2, b + 2, b + 3, b + 1, b, b + 1, b + 3);
  }
  return pack(P, N, U, C, I);
}
// Side branches point forward, are longest near the torn end and hang down to the ground: { root, dir, len, rise }
const BOUGHS = (() => { const r = createRng(9), n = 17; return Array.from({ length: n }, (_, i) => { const k = .16 + .78 * i / n, yaw = (i % 2 ? 1 : -1) * (1.12 - .35 * k + (r() - .5) * .35) * (i % 6 === 4 ? .5 : 1); return { root: stemAt(k), x: Math.cos(yaw), z: Math.sin(yaw), yaw, len: (1.15 - .80 * k) * Math.min(1, .5 + k * 2) * (.72 + r() * .5), rise: i % 6 === 4 ? .55 : .12 + r() * .16 }; }); })();
const along = (b: (typeof BOUGHS)[number], u: number) => new THREE.Vector3(b.root.x + b.x * b.len * u, Math.max(.025, b.root.y + b.len * (b.rise * u - .38 * u * u)), b.root.z + b.z * b.len * u);
/** Twigs in pairs along every side branch and one at its end, each a card with one of the four pictures. */
function twigs() {
  const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], r = createRng(31);
  const twig = (a: THREE.Vector3, yaw: number, h: number, pitch: number, roll: number) => { const [x, y, w, hh, fx, fy] = TWIGS[r() * 4 | 0], m = h / hh, c = Math.cos(yaw), s = Math.sin(yaw), b = P.length / 3, snow = climate.snow && r() < .38, k = .85 + r() * .5, tone = snow ? [4.2 * k, 3.1 * k, 9.5 * k] : [k * .80, k * .82, k * .78];
    for (const [px, py] of [[0, hh], [w, hh], [w, 0], [0, 0]]) { const d = (fy - py) * m, o = (px - fx) * m; P.push(a.x + c * d - s * o, Math.max(.012, a.y + d * pitch + o * roll), a.z + s * d + c * o); N.push(c * .15 - s * roll * .5, .95, s * .15 + c * roll * .5); U.push((x + px) / 768, 1 - (y + py) / 768); C.push(...tone); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  for (const b of BOUGHS) { const n = Math.max(2, Math.round(b.len / .13)); for (let j = 1; j <= n; j++) { const u = j / (n + .4), a = along(b, u), slope = b.rise - .76 * u; for (const q of [-1, 1]) twig(a, b.yaw + q * (.75 + r() * .3), (.25 + r() * .11) * (1.25 - .45 * u), slope * .5 + r() * .16, (r() - .5) * .5); if (j % 2) twig(a, b.yaw + (r() - .5) * .4, .22 + r() * .06, slope + .12 + r() * .2, (r() - .5) * .8); } twig(along(b, .86), b.yaw, .30, b.rise - .70, 0); }
  for (let i = 0; i < 9; i++) twig(stemAt(.40 + i * .066), (r() - .5) * .8, .24 + r() * .08, .12 + r() * .3, (r() - .5) * .8); twig(stemAt(.97), 0, .36, .02, 0); return pack(P, N, U, C, I);
}
export function createFallen(ctx: Context, terrain: Pick<Terrain, 'heightAt'>) {
  const mesh = new THREE.Group(), [bark, hook] = barkMaterial(), green = new THREE.MeshStandardMaterial({ map: lookTexture('twigs'), vertexColors: true, alphaTest: .35, alphaToCoverage: ctx.quality.name !== 'low', side: THREE.DoubleSide, roughness: 1, color: climate.snow ? '#ffffff' : '#a9b698' });
  bark.onBeforeCompile = hook; bark.side = THREE.DoubleSide; green.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  for (const m of [new THREE.Mesh(wood(), bark), new THREE.Mesh(twigs(), green)]) { m.castShadow = m.receiveShadow = true; mesh.add(m); } mesh.visible = false; ctx.scene.add(mesh);
  const at = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(); let moved = 0, going = false;
  return {
    get at() { return mesh.visible && !going ? at : null; },
    /** Across the way at x, z; dx, dz is the direction of the way. */
    place(x: number, z: number, dx: number, dz: number) {
      const e = .8, h = terrain.heightAt; at.set(x, h(x, z), z); up.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize(); side.set(-dz, 0, dx); moved = 0; going = false;
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-side.z, side.x) + .35)); mesh.position.copy(at); mesh.position.y += .02; mesh.visible = true;
    },
    pull() { going = true; }, clear() { mesh.visible = false; going = false; },
    update(dt: number) { if (!going || moved >= 1) return; moved = Math.min(1, moved + dt / 1.3); const k = moved * moved * (3 - 2 * moved) * 2.7, x = at.x + side.x * k, z = at.z + side.z * k; mesh.position.set(x, terrain.heightAt(x, z) + .02 + Math.sin(moved * Math.PI) * .25, z); },
  };
}
