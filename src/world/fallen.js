import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { climate } from '../core/climate.js';
// A torn-off fir branch on the path. The player can pull it aside.
export function createFallen(ctx, terrain) {
  const parts = [], paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); parts.push(g.index ? g.toNonIndexed() : g); };
  paint(new THREE.CylinderGeometry(.025, .085, 3.6, 7).rotateZ(Math.PI / 2 - .05), '#4a3626');
  for (let i = 0; i < 26; i++) { const x = -1.5 + i * .122, side = i % 2 ? 1 : -1, l = .95 - Math.abs(x + .4) * .28, twig = new THREE.CylinderGeometry(.006, .014, l, 4).translate(0, l / 2, 0).rotateX(side * (1.1 + (i % 3) * .12)).rotateY((i % 5 - 2) * .1); paint(twig.translate(x, .05, 0), '#4b3a28');
    for (let k = 0; k < 9; k++) { const u = (k + 1) / 9.5 * l, w = .17 * (1 - k / 14), needles = new THREE.ConeGeometry(w * .42, w * 1.5, 5, 1, true).rotateX(side * 1.25).translate(x + (k % 2 ? 1 : -1) * w * .5, .07 + Math.sin(k * 2.1 + i) * .03 + (1 - Math.min(1, u)) * .05, side * u * .9); paint(needles, k % 3 ? '#22381f' : '#2f4a29'); } }
  const g = mergeGeometries(parts); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide, ...(climate.snow ? { color: 0xdfe6ea } : {}) })); mesh.castShadow = mesh.receiveShadow = true; mesh.visible = false; ctx.scene.add(mesh);
  const at = new THREE.Vector3(), side = new THREE.Vector3(), up = new THREE.Vector3(); let moved = 0, going = false;
  return {
    get at() { return mesh.visible && !going ? at : null; },
    /** Across the way at x, z; dx, dz is the direction of the way. */
    place(x, z, dx, dz) {
      const e = .8, h = terrain.heightAt; at.set(x, h(x, z), z); up.set(h(x - e, z) - h(x + e, z), 2 * e, h(x, z - e) - h(x, z + e)).normalize(); side.set(-dz, 0, dx); moved = 0; going = false;
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-side.z, side.x) + .35)); mesh.position.copy(at); mesh.position.y += .09; mesh.visible = true;
    },
    pull() { going = true; }, clear() { mesh.visible = false; going = false; },
    update(dt) { if (!going || moved >= 1) return; moved = Math.min(1, moved + dt / 1.3); const k = moved * moved * (3 - 2 * moved) * 2.7, x = at.x + side.x * k, z = at.z + side.z * k; mesh.position.set(x, terrain.heightAt(x, z) + .09 + Math.sin(moved * Math.PI) * .25, z); },
  };
}
