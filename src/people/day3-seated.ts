// Jakob sits on his boulder with his back to the player, in the last picture of the game. The hem of the vest hangs partly on the thighs and swings with them, the seat of the trousers under it hangs on the hips and stays, and between the hem and the belt the vest has no points of its own:
// so the trousers came through it as a ragged dark patch. Whoever sits here gets a copy of the figure with the seat a little further in. The figure of everybody else stays as it is.
import * as THREE from 'three';

const LOW = 0.885, HIGH = 1.03, SIDE = 0.2, IN = 0.055; // metres in the rest pose: the trousers under the vest, from above its hem to the belt; how far they go in
/** The same figure with the seat of its trousers further in; everything but the places of the points is shared. */
export function tucked(g: THREE.BufferGeometry): THREE.BufferGeometry {
  const own = new THREE.BufferGeometry(); own.setIndex(g.index); for (const [name, a] of Object.entries(g.attributes)) own.setAttribute(name, name === 'position' ? a.clone() : a); own.boundingBox = g.boundingBox; own.boundingSphere = g.boundingSphere;
  const p = own.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i); if (y > LOW && y < HIGH && z < -0.03 && Math.abs(p.getX(i)) < SIDE) p.setZ(i, Math.min(-0.01, z + IN)); }
  return own;
}
/** One copy for each, for as long as the page lives: to dispose of it would take the shared points away from everybody else. */
const copies = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>(), own = new WeakSet<THREE.BufferGeometry>();
/** root: from people.spawn(). Asked in every picture while he sits, because the figure comes later and changes with the distance. */
export function tuck(root: THREE.Object3D | null | undefined) {
  for (const m of root?.children ?? []) if (m instanceof THREE.SkinnedMesh && !own.has(m.geometry)) { const from = m.geometry as THREE.BufferGeometry; let g = copies.get(from); if (!g) { g = tucked(from); copies.set(from, g); own.add(g); } m.geometry = g; }
}
