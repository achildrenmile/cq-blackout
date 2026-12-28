// Day three, section 4: what stands there that no other day has: the switch cabinet beside the generator, Paul's fox beside the node on the hill, and the rock Jakob sits on. Small and made of a few boxes; nothing of it blocks the way.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { climate } from '../core/climate.ts';
import type { Point } from '../core/events.ts';

type Piece = [size: [number, number, number], at: [number, number, number], color: number];
const box = ([[w, h, d], [x, y, z], color]: Piece) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(color), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const solid = () => new THREE.MeshLambertMaterial({ vertexColors: true }), lamp = () => new THREE.MeshBasicMaterial({ color: 0x000000 });
const GREEN = new THREE.Color(.1, 2.6, .35), AMBER = new THREE.Color(2.8, 1.5, .1), OFF = new THREE.Color(.02, .04, .02);
/** Angles of the knob: on the left the generator, zero upright, on the right the mains. */
const TURN = { generator: 0.95, zero: 0, grid: -0.95 };
/** A boulder that lies deep in the ground: flat on top, where Jakob sits, broad below, the greys of the stones at the brook, and in winter a little snow where nobody sits. */
export function boulder(snow: boolean) {
  const round = new THREE.IcosahedronGeometry(1, 5); for (const n of ['uv', 'normal']) round.deleteAttribute(n);
  const g = mergeVertices(round, 1e-4), p = g.attributes.position, v = new THREE.Vector3(), bump = (k: number, s: number) => Math.sin(v.x * k + s) * Math.sin(v.y * k * 1.3 + s * 2.1) * Math.sin(v.z * k * .9 + s * .7);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const r = 1 + .16 * bump(2.1, .8) + .07 * bump(4.7, 2.3) + .022 * bump(13, 1.1), y = v.y * r; p.setXYZ(i, v.x * r * .82 + .1 * v.z, y > 0 ? .47 * Math.tanh(1.7 * y) / Math.tanh(1.7) : .4 * y, v.z * r * .6); }
  g.computeVertexNormals(); const n = g.attributes.normal, a = new Float32Array(p.count * 3), c = new THREE.Color(), dark = new THREE.Color(0x4a4945), pale = new THREE.Color(0x77746b), white = new THREE.Color(0xc9d1dc);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const grain = .5 + .3 * bump(9, 3) + .2 * bump(31, 5), seat = Math.hypot(v.x / .42, v.z / .34), lies = snow ? THREE.MathUtils.smoothstep(n.getY(i) + .25 * bump(7, 1.7), .5, .72) * THREE.MathUtils.smoothstep(seat, .9, 1.25) : 0; c.copy(dark).lerp(pale, THREE.MathUtils.clamp(grain, 0, 1)).multiplyScalar(.7 + .3 * THREE.MathUtils.smoothstep(v.y, -.05, .25)).lerp(white, lies).toArray(a, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export type Things = ReturnType<typeof createThings>;
/** parent: the scene. */
export function createThings(parent: THREE.Object3D) {
  const cabinet = new THREE.Group(), fox = new THREE.Group(), rock = new THREE.Mesh(boulder(climate.snow), solid());
  cabinet.add(new THREE.Mesh(mergeGeometries([[[.62, .95, .24], [0, 1.05, 0], 0x8b9197], [[.54, .86, .02], [0, 1.05, .125], 0xa4aab0], [[.07, .6, .07], [-.24, .3, 0], 0x565c61], [[.07, .6, .07], [.24, .3, 0], 0x565c61], [[.3, .3, .01], [0, 1.02, .137], 0xe7e2cf], [[.2, .14, .01], [.12, .74, .137], 0xf4f0df]].map((p) => box(p as Piece))), solid()));
  const knob = new THREE.Mesh(mergeGeometries([box([[.05, .21, .05], [0, 0, 0], 0x15181a]), box([[.05, .05, .052], [0, .085, 0], 0xc92a1c])]), solid()); knob.position.set(0, 1.02, .168); const light = new THREE.Mesh(new THREE.SphereGeometry(.024, 10, 8), lamp()); light.position.set(0, 1.36, .14); cabinet.add(knob, light);
  fox.add(new THREE.Mesh(mergeGeometries([[[.05, .9, .05], [0, .45, 0], 0x6b5136], [[.17, .24, .1], [0, 1.0, 0], 0x35546b], [[.015, .34, .015], [.05, 1.29, 0], 0x1a1c1f], /* the sticker: a face with two ears */ [[.08, .07, .006], [-.02, .98, .053], 0xe0741b], [[.025, .035, .006], [-.047, 1.03, .053], 0xe0741b], [[.025, .035, .006], [.007, 1.03, .053], 0xe0741b], [[.03, .025, .008], [-.02, .955, .054], 0xf6efe0]].map((p) => box(p as Piece))), solid()));
  const eye = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), lamp()); eye.position.set(.055, 1.07, .055); fox.add(eye); let state: 'seek' | 'on' = 'on', turn = TURN.generator;
  for (const o of [cabinet, fox, rock]) { o.visible = false; parent.add(o); }
  const place = (o: THREE.Object3D, p: Point & { y: number }, yaw: number) => { o.position.set(p.x, p.y, p.z); o.rotation.y = yaw; o.visible = true; };
  return {
    cabinet(at: Point & { y: number }, yaw: number) { place(cabinet, at, yaw); }, rock(at: Point & { y: number }, yaw: number) { place(rock, { ...at, y: at.y - .02 }, yaw); },
    /** null: Paul's box is not here yet. seek: its lamp blinks yellow, on: it burns green, so nobody needs the colour. */ fox(at: (Point & { y: number }) | null, yaw = 0, lampNow: typeof state = 'on') { state = lampNow; if (at) place(fox, at, yaw); else fox.visible = false; },
    /** What the switch points at, and whether the mains is there. */ dial(to: keyof typeof TURN, power: boolean) { turn = TURN[to]; light.material.color.copy(power ? GREEN : OFF); },
    update(dt: number, t: number) { knob.rotation.z += (turn - knob.rotation.z) * Math.min(1, dt * 9); eye.material.color.copy(state === 'seek' ? (t % .5 < .25 ? AMBER : OFF) : GREEN); },
    clear() { for (const o of [cabinet, fox, rock]) o.visible = false; },
  };
}
