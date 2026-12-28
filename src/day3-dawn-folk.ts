// The yard before dawn, day three, section 1: people wrapped in blankets, blankets over the shoulders of those who stand there anyway, Gerti's folded one, Toni's apron and notice, Paul's sheet of paper.
// Cheap on purpose: the wrapped ones are one instanced mesh, the blankets another, each a single draw call whatever their number, without bones. A wrapped figure has a hood and hardly a face, so it belongs where it is seen from behind or from some way off.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type P3 = [x: number, y: number, z: number];
/** Metres of the yard, and where he looks (0: away from the house). */
export type Wrapped = { x: number; z: number; look: number };
/** One ring of cloth: height, half width, half depth, half angle of the opening in front. */
type Ring = [y: number, rx: number, rz: number, open: number];
const paint = (g: THREE.BufferGeometry, hex: number, stripes = false) => {
  const c = new THREE.Color(hex), n = g.attributes.position, a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const k = stripes ? (Math.abs(((n.getY(i) * 4.2) % 1) - 0.5) < 0.12 ? 0.62 : 1) : 1; a.set([c.r * k, c.g * k, c.b * k], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g;
};
const box = (w: number, h: number, d: number, at: P3, hex: number) => paint(new THREE.BoxGeometry(w, h, d).translate(...at), hex);
/** Cloth that hangs over somebody, open in front (+z), with folds that grow towards the ground. */
function drape(rings: Ring[], hex: number, stripes = true) {
  const N = 22, P: number[] = [], I: number[] = [], top = rings[0][0], low = rings.at(-1)![0];
  for (const [y, rx, rz, open] of rings) for (let i = 0; i <= N; i++) { const a = open + (i / N) * (Math.PI * 2 - 2 * open), f = 1 + 0.07 * ((top - y) / (top - low)) * Math.sin(a * 9 + 1); P.push(Math.sin(a) * rx * f, y, Math.cos(a) * rz * f); }
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; I.push(q, q + N + 1, q + 1, q + 1, q + N + 1, q + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return paint(g, hex, stripes);
}
const WOOL = 0xb9b2a6;
const wrappedUp = () => mergeGeometries([
  drape([[1.80, 0.02, 0.02, 0.02], [1.78, 0.09, 0.10, 0.5], [1.70, 0.135, 0.145, 0.85], [1.58, 0.145, 0.15, 0.8], [1.49, 0.17, 0.16, 0.35], [1.42, 0.25, 0.19, 0.12], [1.32, 0.30, 0.22, 0.06], [1.0, 0.33, 0.27, 0.05], [0.7, 0.33, 0.28, 0.06], [0.42, 0.35, 0.29, 0.1]], WOOL),
  paint(new THREE.SphereGeometry(0.092, 10, 8).scale(1, 1.25, 1).translate(0, 1.64, 0.015), 0xa87c62), ...[-0.09, 0.09].flatMap((x) => [paint(new THREE.CylinderGeometry(0.062, 0.055, 0.5, 7).translate(x, 0.3, 0), 0x2b2f38), box(0.1, 0.09, 0.27, [x, 0.045, 0.04], 0x1a1a1c)]),
]);
/** For somebody with a body of his own: from the shoulders to the knees, wide open in front, the hands stay free. */
const overShoulders = () => drape([[1.51, 0.12, 0.11, 0.9], [1.47, 0.22, 0.17, 0.85], [1.38, 0.32, 0.24, 0.8], [1.12, 0.37, 0.29, 0.78], [0.85, 0.39, 0.31, 0.75], [0.62, 0.40, 0.32, 0.7]], WOOL);
const COLOURS = [0x8f3b30, 0x5d7690, 0xd8ccb0, 0x6d7a4f, 0x9b8a78, 0x4c5a72, 0xb58a4a, 0x7f7f86].map((h) => new THREE.Color(h).multiplyScalar(1.5));
/** Two who hug: metres from the middle between them, so that the cloth touches and does not run through each other, and aside, so that the heads lie next to each other. */
const APART = 0.33, BESIDE = 0.07;
const EYES = 1.72; // height of the eyes the blanket is cut for

/** What somebody holds in front of him, its middle between the hands (load of people.spawn). room: the light in the rooms, which reach no lamps. */
export function handful(kind: 'blanket' | 'notice' | 'paul', room: readonly number[] | null = null) {
  const parts = kind === 'blanket' ? [box(0.42, 0.05, 0.3, [0, 0, 0], 0x6f2c26), box(0.41, 0.05, 0.29, [0, 0.05, 0], 0x8a3a30), box(0.42, 0.05, 0.3, [0, 0.1, 0], 0x6f2c26)]
    : [box(0.23, 0.32, 0.004, [0, 0.12, 0], 0xf1ecdd), ...(kind === 'notice' ? [0.24, 0.2, 0.16, 0.12].map((y, i) => box(i ? 0.17 : 0.13, i ? 0.012 : 0.022, 0.002, [0, y, 0.003], 0x2a2a2e)) /* lines of print, and the small one at the bottom */ : [box(0.13, 0.012, 0.002, [0, 0.21, 0.003], 0x3a5fa0), box(0.09, 0.012, 0.002, [-0.02, 0.18, 0.003], 0x3a5fa0), box(0.07, 0.09, 0.002, [0, 0.09, 0.003], 0x3f6a86), box(0.012, 0.06, 0.002, [0.025, 0.16, 0.003], 0x222222)] /* his box, drawn */), ...(kind === 'notice' ? [box(0.1, 0.006, 0.002, [0, 0.0, 0.003], 0x2a2a2e)] : [])];
  const m = new THREE.Mesh(mergeGeometries(parts), room ? new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(...room as P3).multiplyScalar(0.7) }) : new THREE.MeshLambertMaterial({ vertexColors: true })); if (kind !== 'blanket') m.rotation.x = -0.35; return m;
}

type Body = { x: number; y: number; z: number; facing: number };
export type Folk = ReturnType<typeof createFolk>;
/** parent: the group of the yard; everything here is in its metres. ground: height there. */
export function createFolk(parent: THREE.Object3D, ground: (x: number, z: number) => number, most: number) {
  const cloth = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), linen = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), root = new THREE.Group(); parent.add(root);
  const crowd = new THREE.InstancedMesh(wrappedUp(), cloth, most), capes = new THREE.InstancedMesh(overShoulders(), cloth, 24), apron = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(mergeGeometries([drape([[1.28, 0.15, 0.2, 2.62], [1.0, 0.2, 0.22, 2.4], [0.8, 0.23, 0.23, 2.25], [0.55, 0.24, 0.24, 2.25]], 0xe9e4d4, false).rotateY(Math.PI), box(0.16, 0.12, 0.012, [0, 0.86, 0.235], 0xd6cfba)]), cloth);
  for (const m of [crowd, capes]) { for (let i = 0; i < m.instanceMatrix.count; i++) m.setColorAt(i, COLOURS[(i * 3 + (m === capes ? 1 : 0)) % COLOURS.length]); m.count = 0; m.castShadow = true; m.frustumCulled = false; /* they stand all over the yard */ } apron.visible = false; root.add(crowd, capes, apron);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(); let stands: Wrapped[] = [];
  const write = (m: THREE.InstancedMesh, i: number, x: number, y: number, z: number, look: number, lean: number, roll: number, k: number) => { m.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(lean, look, roll, 'YXZ')), S.set(k, k, k))); };
  return {
    root, crowd, capes, apron, see(on: boolean) { root.visible = on; },
    /** Who stands where; the same list again costs nothing. */ put(list: Wrapped[]) { stands = list; crowd.count = Math.min(most, list.length); },
    /** Every frame. t: seconds. hug: 0..1, each two in a row fall into each other's arms. */
    update(t: number, hug: number) {
      const h = hug * hug * (3 - 2 * hug); for (let i = 0; i < crowd.count; i++) {
        const a = stands[i], b = stands[i ^ 1] ?? a, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, go = Math.max(0, d / 2 - APART) * h, x = a.x + (dx / d) * go + (dz / d) * BESIDE * h, z = a.z + (dz / d) * go - (dx / d) * BESIDE * h, turn = Math.atan2(dx, dz) - a.look, look = a.look + h * (turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2)));
        write(crowd, i, x, ground(a.x, a.z), z, look, 0.1 * h, 0.012 * Math.sin(t * 0.7 + i * 2.1) * (1 + 4 * h), 0.93 + 0.022 * ((i * 5) % 7));
      } crowd.instanceMatrix.needsUpdate = true;
    },
    /** Blankets for these bodies, in metres of the yard. eyes: how high their eyes are above the ground. */
    cover(list: (Body & { eyes: number })[]) { capes.count = Math.min(24, list.length); for (let i = 0; i < capes.count; i++) { const b = list[i]; write(capes, i, b.x, b.y, b.z, b.facing, 0, 0, Math.min(1.08, Math.max(0.8, b.eyes / EYES))); } capes.instanceMatrix.needsUpdate = true; },
    /** Toni's apron. room: he stands in the rooms, in their light. */
    tie(b: Body | null, room: readonly number[] | null) { apron.visible = !!b; if (!b) return; apron.position.set(b.x, b.y, b.z); apron.rotation.y = b.facing; apron.material = room ? linen : cloth; if (room) linen.color.setRGB(room[0] * 0.8, room[1] * 0.8, room[2] * 0.8); },
    remove() { root.removeFromParent(); for (const m of [crowd, capes, apron]) m.geometry.dispose(); crowd.dispose(); capes.dispose(); cloth.dispose(); linen.dispose(); },
  };
}
