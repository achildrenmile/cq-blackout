// The small tank truck of day two, built from the parts of the other vehicles (vehicle-models.ts). No company on it, only the name of its driver. Only day two may import this: loading the file makes the kind 'tank' known.
import * as THREE from 'three';
import { Builder, C, GLOW, MORE, arcs, archZ, bumperLamp, cabin, curve, gap, range, shell, sideStrip, type Parts, type Spec } from './vehicle-models.ts';

const TEAL = 0x1d5558, CREAM = 0xc4bea8, STEEL = 0x7d8387, BAND = 0x1d5558, SIGN = 0xc05a08;
/** The barrel: middle, half axes, from rear to front. */
const TANK = { y: 1.86, a: 1.16, b: 0.82, z0: -3.45, z1: 1.0 };
export function tank(): Parts {
  const wheels = [-1.95, 2.3], R = 0.53, wy = 0.47, arch = arcs(wheels, R, wy);
  const cab: Spec = {
    floor: 0.5, crown: 0.03, wheels: [wheels[1]], archR: R, wheelY: wy, round: 0.16, tuck: 1, tuck2: 0.99,
    z: [1.3, 1.33, 1.42, ...archZ(wheels[1], R), 1.6, 1.72, 2.5, 2.9, 3.0, 3.1, 3.2, 3.3, 3.36, 3.4],
    width: curve([[1.3, 1.12], [1.42, 1.16, 1], [3.0, 1.16], [3.3, 1.1, 1], [3.4, 0.95, 1]]),
    top: curve([[1.3, 2.52], [1.45, 2.6, 1], [2.6, 2.6], [2.95, 2.46, 1], [3.34, 1.56], [3.4, 1.28]]),
    belt: curve([[1.3, 1.62], [3.4, 1.58]]), roofW: curve([[1.3, 1.02], [2.9, 1.0], [3.4, 1.05]]), arch,
    paint: (z, j, y) => {
      if (j <= 0) return [C.plastic, 0, 0.1];
      if (z > 2.95 && z < 3.34 && j >= 5) return [C.glass, 0, 1];
      if ((j === 4 || (j === 5 && z > 2.95)) && z > 1.72 && z < 3.1) return [C.glass, 0, 1];
      return [y < 0.8 ? C.plastic : TEAL, 0, 0.75];
    },
    cap: (dir, j) => (j < 3 && dir > 0 ? [C.plastic, 0, 0.3] : [TEAL, 0, 0.7]),
  };
  const b: Builder = new Builder(); shell(b, cab);
  for (const z of [1.66, 3.04]) gap(b, cab, z, 0.75, z > 3 ? 1.55 : 2.4); sideStrip(b, cab, 1.76, 1.94, 1.4, 1.43, C.black, 0, 0.4, 0.02);
  // The barrel on its frame: a tube with bent ends, hoops around it, a band of colour, the walkway and the two lids on top.
  const M = new THREE.Matrix4(), ring = (z: number, len: number, k: number, colour: number, gloss: number) => b.add(new THREE.CylinderGeometry(1, 1, len, 28, 1, true).rotateX(Math.PI / 2).scale(TANK.a * k, TANK.b * k, 1), M.makeTranslation(0, TANK.y, z), colour, 0, gloss);
  ring((TANK.z0 + TANK.z1) / 2, TANK.z1 - TANK.z0, 1, CREAM, 0.7); for (const z of [TANK.z0 + 0.05, -2.3, -1.2, -0.1, TANK.z1 - 0.05]) ring(z, 0.07, 1.012, STEEL, 0.6);
  for (const s of [1, -1]) b.add(new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(s * Math.PI / 2).scale(TANK.a, TANK.b, 0.26), M.makeTranslation(0, TANK.y, s > 0 ? TANK.z1 : TANK.z0), CREAM, 0, 0.6);
  for (const m of [1, -1]) for (let i = 0; i < 8; i++) { const z0 = TANK.z0 + 0.12 + i * 0.53, z1 = z0 + 0.53, P = (z: number, y: number) => [m * (TANK.a * Math.sqrt(1 - ((y - TANK.y) / TANK.b) ** 2) + 0.012), y, z], q = [P(z0, 1.74), P(z0, 1.96), P(z1, 1.96), P(z1, 1.74)] as [number[], number[], number[], number[]]; if (m < 0) q.reverse(); b.quad(...q, BAND, 0, 0.5); }
  b.box(0, 0.86, -0.95, 0.9, 0.24, 5.1, C.under, 0, 0.1); b.box(0, 1.0, -1.2, 1.7, 0.1, 4.4, C.black, 0, 0.1); b.box(0, 2.70, -1.2, 0.62, 0.05, 3.9, STEEL, 0, 0.3); for (const z of [-2.2, -0.2]) b.add(new THREE.CylinderGeometry(0.25, 0.27, 0.13, 14), M.makeTranslation(0, 2.78, z), STEEL, 0, 0.6);
  for (const m of [1, -1]) { for (let i = 0; i < 9; i++) b.box(m * 0.36, 2.86, -3.0 + i * 0.45, 0.025, 0.28, 0.025, STEEL, 0, 0.5); b.box(m * 0.36, 3.0, -1.2, 0.03, 0.03, 3.65, STEEL, 0, 0.5); }
  // Hose reel and tap in the box behind the cab, tool boxes and mudguards along the frame.
  for (const m of [1, -1]) { b.box(m * 0.95, 0.74, 0.35, 0.42, 0.5, 1.15, m > 0 ? STEEL : C.black, 0, 0.5); b.box(m * 0.98, 1.06, wheels[0], 0.4, 0.05, 1.35, C.black, 0, 0.2); for (const s of [1, -1]) b.box(m * 0.98, 0.93, wheels[0] + s * 0.69, 0.4, 0.28, 0.05, C.black, 0, 0.2); }
  for (const r of range(0.12, 0.24, 0.03)) b.add(new THREE.TorusGeometry(r, 0.022, 6, 18).rotateY(Math.PI / 2), M.makeTranslation(1.18, 0.76, 0.35), 0x1a1a1c, 0, 0.2);
  b.box(0, 0.72, 3.38, 2.2, 0.34, 0.24, C.plastic, 0, 0.3); b.box(0, 1.08, 3.4, 1.5, 0.26, 0.04, C.black, 0, 0.3); for (let i = 0; i < 3; i++) b.box(0, 1.0 + i * 0.08, 3.43, 1.4, 0.02, 0.015, 0x6f7478, 0, 0.7);
  b.box(0.62, 0.98, 3.44, 0.36, 0.26, 0.02, SIGN, 0, 0.4); b.box(0, 0.98, -3.76, 0.4, 0.3, 0.02, SIGN, 0, 0.4); // the plain orange plates of such a load
  for (const m of [1, -1]) {
    bumperLamp(b, m, 0.84, 0.74, 3.502, 0.34, 0.18); b.box(m * 0.92, 0.72, -3.66, 0.32, 0.13, 0.07, C.lensR, GLOW.tail, 0.8); b.box(m * 0.64, 0.72, -3.66, 0.16, 0.13, 0.07, C.lensA, 0, 0.8);
    b.box(m * 1.18, 0.5, 1.68, 0.1, 0.06, 0.55, C.grey, 0, 0.3); b.box(m * 1.28, 1.98, 3.12, 0.1, 0.44, 0.16, C.black, 0, 0.3); b.box(m * 1.18, 2.2, 3.08, 0.2, 0.04, 0.05, C.black, 0, 0.2);
    b.add(new THREE.CylinderGeometry(0.035, 0.075, 0.42, 10).rotateX(Math.PI / 2), M.makeTranslation(m * 0.3, 2.74, 2.5), C.chrome, 0, 0.9); // the two horns on the roof
  }
  b.box(0, 0.72, -3.6, 2.2, 0.12, 0.1, C.plastic, 0, 0.2); b.box(-0.8, 3.1, 1.7, 0.012, 1.1, 0.012, C.black, 0, 0.3); // the CB antenna
  cabin(b, 2.55, 1.25, 0.95);
  return { body: b, shell: cab, wheels: { z: wheels, x: 0.98, y: wy, r: 0.47, w: 0.28, steel: 0x8a8f92, dual: wheels[0] }, length: 7.2, width: 2.36, headY: 0.74, noseZ: 3.5, blue: [], decals: [{ t: 'RUDI', front: true, mirror: false, y: 1.42, z: 3.4, h: 0.15, c: '#f1ead2', slope: 0.03 }, { t: 'AB 209 CQ', plate: true }] };
}
/** Where the horns sit, from the middle of the truck: how far forward, how high. */
export const HORN = { z: 2.7, y: 2.74 };
MORE.tank = tank;
