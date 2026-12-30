// The cable reel on the wall of the house next door, at the gate: a lamp above it, three plugs in it and what hangs on them. Day three, section 1; made when the section begins and gone with it.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { climate } from './core/climate.ts';

/** Boxes and tubes in one colour each; those of world/site.ts would bring the whole yard along. */
const painted = (g: THREE.BufferGeometry, hex: string) => { const c = new THREE.Color(hex), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const box = (w: number, h: number, d: number, x: number, y: number, z: number, hex: string) => painted(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
const tube = (r: number, a: number[], b: number[], hex: string) => { const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), g = new THREE.CylinderGeometry(r, r, way.length(), r > .1 ? 18 : 6); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.clone().normalize())); const m = from.addScaledVector(way, .5); return painted(g.translate(m.x, m.y, m.z), hex); };
const LAMP = 2.35, HEIGHT = 1.15; // metres above the ground
/** The lamp shines on what hangs below it. No light of the scene reaches the reel: how bright each corner is gets painted on, and the whole follows the lamp. */
function shaded(g: THREE.BufferGeometry) { const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color, to = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { to.set(-p.getX(i), LAMP - p.getY(i), .35 - p.getZ(i)); const d = to.length(), k = Math.min(1, (.28 + .9 * Math.max(0, to.dot(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i))) / d)) * Math.min(1.2, 2.2 / (.6 + d * d * .7))); c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); } return g; }
/** Its light on the wall and on the ground, brightest near it, nothing at the edge. */
function pool() {
  const fan = (r: number, flat: boolean, core: number) => { const g = new THREE.CircleGeometry(r, 28), p = g.attributes.position, a = new Float32Array(p.count * 3); a.set([core, core * .72, core * .42], 0); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return flat ? g.rotateX(-Math.PI / 2).scale(1, 1, .8).translate(0, .03, r * .8 + .06) : g.scale(1, .95, 1).translate(0, LAMP - .35, .06); };
  return mergeGeometries([fan(1.9, false, .5), fan(1.7, true, .3)]);
}
export type Reel = ReturnType<typeof createReel>;
/** at: the foot of the wall in the space of parent, y the ground there. yaw: away from the wall. */
export function createReel(parent: THREE.Object3D, at: { x: number; y: number; z: number }, yaw: number) {
  const root = new THREE.Group(), paint = new THREE.MeshBasicMaterial({ vertexColors: true }), bulb = new THREE.MeshBasicMaterial({ color: 0x000000 }), mesh = (parts: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(shaded(mergeGeometries(parts)), paint); root.add(m); return m; };
  root.position.set(at.x, at.y, at.z); root.rotation.y = yaw; parent.add(root);
  const where = new THREE.Vector3();
  // the drum on its bracket, the four sockets, the lamp in its cage, the cable up to the window; and the devices, which stay when their plugs are pulled: one piece, one draw call
  const fixed = [box(.1, .5, .06, 0, HEIGHT + .1, .03, '#4b4f52'), tube(.2, [0, HEIGHT, .05], [0, HEIGHT, .09], '#c4521c'), tube(.14, [0, HEIGHT, .08], [0, HEIGHT, .22], '#1b1c1e'), tube(.2, [0, HEIGHT, .21], [0, HEIGHT, .25], '#c4521c'), box(.2, .2, .03, 0, HEIGHT, .27, '#26282a'),
    tube(.012, [.1, HEIGHT + .1, .06], [.35, LAMP + .5, .02], '#1b1c1e'), box(.12, .1, .12, 0, LAMP + .12, .08, '#4b4f52')];
  const light = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), bulb); light.position.set(0, LAMP, .1); root.add(light);
  const shine = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, color: 0x000000 }), glow = new THREE.Mesh(pool(), shine); root.add(glow);
  // each plug with its cable and its device, in the order in which they are pulled
  const plug = (x: number, y: number, to: [number, number, number], device: THREE.BufferGeometry[]) => { const a = [x, HEIGHT + y, .28]; const out = mesh([tube(.026, a, [x, HEIGHT + y, .36], '#e8e6df'), tube(.009, [x, HEIGHT + y, .36], [x * 1.6, HEIGHT - .45, .42], '#e8e6df'), tube(.009, [x * 1.6, HEIGHT - .45, .42], [to[0], .04, to[2]], '#e8e6df')]); fixed.push(...device); return out; };
  const plugs = [
    climate.season !== 'summer' ? plug(-.06, .05, [-1.0, 0, .5], [box(.5, .5, .14, -1.0, .3, .5, '#8d2f22'), box(.42, .06, .02, -1.0, .38, .58, '#e08a4a'), box(.42, .06, .02, -1.0, .24, .58, '#e08a4a')]) : plug(-.06, .05, [-1.0, 0, .5], [box(.4, .72, .34, -1.0, .37, .5, '#e4e6e4'), box(.32, .1, .02, -1.0, .6, .68, '#7d8488')]),
    plug(.06, .05, [.75, 0, .5], [box(.5, .5, .4, .8, .25, .45, '#7a5a38'), tube(.08, [.7, .5, .45], [.7, .72, .45], '#c9ced1')]), plug(0, -.06, [1.05, 0, .55], [box(.24, .1, .24, .94, .56, .45, '#2b2c2e')]),
  ]; mesh(fixed);
  return {
    /** Where the lamp is in the world. */ lamp() { const { x, y, z } = light.getWorldPosition(where); return { x, y, z }; }, see(on: boolean) { root.visible = on; },
    /** pulled: how many plugs are out. k: how bright the lamp is, 0..1. */
    show(pulled: number, k: number) { plugs.forEach((p, i) => { p.visible = i >= pulled; }); bulb.color.setRGB(k * 1.6, k * (.55 + .75 * k), k * k * .9); paint.color.setRGB(.04 + .96 * k, .04 + .8 * k * (.5 + .5 * k), .05 + .6 * k * k); shine.color.setRGB(k, k * (.5 + .5 * k), k * k); glow.visible = k > .02; },
    remove() { root.removeFromParent(); root.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); for (const m of [paint, bulb, shine]) m.dispose(); },
  };
}
