// A child is only hinted at: a cave of blankets with a torch glowing inside, and two small boots that look out.
import * as THREE from 'three';
import type { Rgb } from './looks.ts';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const paint = (g: THREE.BufferGeometry, f: (c: THREE.Color, x: number, y: number, z: number) => void) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, a = [], c = new THREE.Color(); for (let i = 0; i < p.count; i++) { f(c, p.getX(i), p.getY(i), p.getZ(i)); a.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); return g; };
const W = 0.62, H = 0.86, D = 0.56, DOOR = 0.25, HIGH = 0.60; // half width, height, half depth; half width and height of the opening
let blanket: THREE.BufferGeometry | null = null, boots: THREE.BufferGeometry | null = null, glow: THREE.BufferGeometry | null = null, lit: THREE.MeshBasicMaterial | null = null;

function cloth() { // hangs over something square, with folds that open towards the ground
  const N = 104, R = 30, P: number[] = [], C = [], I = [], red = new THREE.Color(0x7a2420), dark = new THREE.Color(0x35110f), line = new THREE.Color(0xb99a66), c = new THREE.Color(), box = (v: number) => Math.sign(v) * Math.abs(v) ** 0.55;
  for (let j = 0; j <= R; j++) for (let i = 0; i <= N; i++) {
    const a = i / N * Math.PI * 2, e = (j / R) ** 1.8, up = Math.sin(e * Math.PI / 2) ** 0.5, r = Math.max(0, Math.cos(e * Math.PI / 2)) ** 0.4 * (1 + 0.10 * (1 - e) ** 2), fold = 1 + 0.035 * Math.sin(a * 11 + 1) * (1 - e) ** 1.5, x = box(Math.sin(a)) * W * r * fold, z = box(Math.cos(a)) * D * r * fold;
    P.push(x, H * up - 0.05 * up * Math.exp(-(x * x + z * z) * 14), z);
    const side = Math.abs(x) / W > Math.abs(z) / D, grid = (q: number) => Math.abs(((q * 5 + 40.5) % 1) - 0.5), u = grid(side ? z : x), v = grid(up > 0.97 ? (side ? x : z) : y3(up)); c.copy(red).lerp(dark, (u > 0.30 ? 0.45 : 0) + (v > 0.30 ? 0.45 : 0)); if (u < 0.07 || v < 0.07) c.lerp(line, 0.55); c.multiplyScalar(0.75 + 0.25 * up); C.push(c.r, c.g, c.b);
  }
  function y3(k: number) { return H * k; }
  const mean = (m: number[], k: number) => m.reduce((s, n) => s + P[n * 3 + k], 0) / 4;
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) {
    const q = j * (N + 1) + i, m = [q, q + 1, q + N + 1, q + N + 2], y = mean(m, 1);
    if (mean(m, 2) > 0 && Math.abs(mean(m, 0)) < DOOR * (1 - y / HIGH) ** 0.55 && y < HIGH) continue; I.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g.toNonIndexed();
}
function pair() { // soles down, toes to the front
  const one = (x: number, turn: number) => mergeGeometries([paint(new THREE.CapsuleGeometry(0.036, 0.085, 4, 10).rotateX(Math.PI / 2).translate(0, 0.042, 0.02), (c) => c.set(0x2f5f86)), paint(new THREE.CylinderGeometry(0.040, 0.036, 0.11, 10).translate(0, 0.10, -0.045), (c, _x, y: number) => c.set(y > 0.14 ? 0xc9c2b4 : 0x2f5f86)), paint(new THREE.BoxGeometry(0.074, 0.016, 0.17).translate(0, 0.008, 0.01), (c) => c.set(0x15171a))]).rotateY(turn).translate(x, 0, D + 0.06);
  return mergeGeometries([one(-0.075, -0.25), one(0.085, 0.35)]);
}
/** The light inside: a sheet behind the opening, brightest low in the middle. */
const inside = () => paint(new THREE.PlaneGeometry(1.0, 0.74, 14, 12).translate(0, 0.38, -0.12), (c, x: number, y: number) => { const k = Math.exp(-((x + 0.05) ** 2 * 9 + (y - 0.24) ** 2 * 11)); c.setRGB(0.03 + 0.85 * k, 0.012 + 0.36 * k, 0.006 + 0.09 * k, THREE.LinearSRGBColorSpace); });

/** Meshes of one cave, on the ground, open to +z. room: in the Leuchtturm the blanket is there already, only light and boots are missing. */
export function den(material: THREE.MeshLambertMaterial | THREE.MeshStandardMaterial, room: Rgb | null) {
  boots ??= pair(); glow ??= inside(); lit ??= new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); const light = new THREE.Mesh(glow, lit);
  if (room) return [light, new THREE.Mesh(boots, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(...room).multiplyScalar(0.8) }))];
  const cover = new THREE.Mesh(blanket ??= cloth(), material); cover.castShadow = true; return [cover, light, new THREE.Mesh(boots, material)];
}
