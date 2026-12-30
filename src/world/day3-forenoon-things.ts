// Day three, late morning: white cloths in the windows, and Mitzi's electric cooker with a bowl on its plate. Only the section "Noch einmal" (and whoever needs the cloths after it) imports this.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { areaOfHouse, leuchtturmOf } from './day3-quarters.ts';
import { stock } from './stock.ts';
import { inside, type CityData } from './city-data.ts';
import { drape } from '../day3-dawn-folk.ts';
import { climate } from '../core/climate.ts';
import { sunny } from './day3-glow.ts';
import type { Point } from '../core/events.ts';

const CELL_W = [9, 3.1, 7, 2.9, 5], FLOOR_H = [2.6, 3.0, 5.0, 3.3, 40], SILL = 0.86; // the grid of the windows, as in city-mesh.ts and city.ts
const chance = (a: number, b: number) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
/** A window sill: middle, and the way out of the wall. */
export type Sill = { x: number; y: number; z: number; nx: number; nz: number; far: number };
/** Window sills around a place, the nearest first. share: how many of all windows. The upper Stollenweg and the Leuchtturm itself have none. */
export function sillsAround(city: Pick<CityData, 'near'>, at: Point, metres: number, share: number, most: number): Sill[] {
  const out: Sill[] = [], own = leuchtturmOf(city), all = city.near(at.x, at.z, metres), built = (x: number, z: number) => all.some((o) => x >= o.box[0] && z >= o.box[1] && x <= o.box[2] && z <= o.box[3] && inside(o.pts, x, z));
  for (const b of all) {
    if (b.cls !== 1 && b.cls !== 3) continue; const area = areaOfHouse(b, own); if (area === 'house' || area === 'upper') continue;
    const look = stock(b), tall = look.tall ?? b.height, floors = Math.max(1, Math.round(tall / FLOOR_H[b.cls])), high = tall / floors; if (tall < 2.4) continue;
    b.pts.forEach((a, i) => {
      const c = b.pts[(i + b.pts.length - 1) % b.pts.length], dx = c[0] - a[0], dz = c[1] - a[1], long = Math.hypot(dx, dz), cells = Math.floor(long / CELL_W[b.cls] + 0.45); if (long < 2 || cells < 1) return; const nx = -dz / long, nz = dx / long;
      for (let k = 0; k < cells; k++) for (let f = floors > 1 ? 1 : 0; f < floors; f++) {
        if (chance(b.seed * 255 + k * 7 + i * 31, f + 1) > share) continue; const t = (k + 0.5) / cells, x = a[0] + dx * t, z = a[1] + dz * t, far = Math.hypot(x - at.x, z - at.z); if (far > metres || built(x + nx * 0.8, z + nz * 0.8)) continue;
        out.push({ x, y: b.base + f * high + SILL, z, nx, nz, far });
      }
    });
  }
  return out.sort((p, q) => p.far - q.far).slice(0, most);
}

/** A white sheet out of the window: its upper half hangs in front of the dark glass and only the lower one on the pale wall, so that it is seen without searching. Its upper edge is the origin, it swings on it. */
const TOP = 0.85, LONG = 1.9, WIDE = 1.35, SWING = 90; // metres: above the sill, down, across; how many of the nearest ones move
function sheet() {
  const tint = (q: THREE.BufferGeometry, v: number) => { q.setAttribute('color', new THREE.Float32BufferAttribute(new Array(q.attributes.position.count * 3).fill(v), 3)); return q; }, shade = tint(new THREE.PlaneGeometry(WIDE, LONG).translate(0.1, -LONG / 2 - 0.12, 0.03), 0.22); // its shadow on the wall, which the town does not cast for things this small: on a pale wall it draws the edge of the cloth
  const g = new THREE.PlaneGeometry(WIDE, LONG, 14, 6).translate(0, -LONG / 2, 0.1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.035 * Math.sin(p.getX(i) * 18) * Math.min(1, -p.getY(i) * 2)); g.computeVertexNormals(); return mergeGeometries([tint(g, 1), shade]);
}
/** The cloths of the town. show(): who is ready hangs his out, one after the other. */
export function createCloths(scene: THREE.Object3D, most: number) {
  const sun = sunny(climate), mesh = new THREE.InstancedMesh(sheet(), new THREE.MeshLambertMaterial({ vertexColors: true, color: sun ? 0xb2b8bd : 0xe2e7ea, side: THREE.DoubleSide, emissive: sun ? 0x000000 : 0x1c1c1a }) /* in the summer sun a full white shines like a lamp */, most), M = new THREE.Matrix4(); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; scene.add(mesh); let list: Sill[] = [], out = 0, perSecond = 0, time = 0; const tilt = new THREE.Matrix4();
  const put = (i: number) => { const s = list[i]; mesh.setMatrixAt(i, M.makeRotationY(Math.atan2(s.nx, s.nz)).multiply(tilt.makeRotationX(i < SWING ? -0.07 - 0.06 * Math.sin(time * 1.3 + i * 1.7) : 0)).setPosition(s.x, s.y + TOP, s.z)); /* only away from the wall */ };
  return {
    /** seconds: until the last one hangs there; 0 at once. */
    show(sills: Sill[], seconds: number) { list = sills.slice(0, most); out = seconds ? 0 : list.length; perSecond = seconds ? list.length / seconds : 0; for (let i = 0; i < list.length; i++) put(i); mesh.instanceMatrix.needsUpdate = true; mesh.count = Math.floor(out); mesh.visible = list.length > 0; },
    update(dt: number, outdoors: boolean) { if (out < list.length) { out = Math.min(list.length, out + dt * perSecond); mesh.count = Math.floor(out); } mesh.visible = outdoors && mesh.count > 0; if (!mesh.visible) return; time += dt; for (let i = 0; i < Math.min(SWING, mesh.count); i++) put(i); mesh.instanceMatrix.needsUpdate = true; },
    get count() { return mesh.count; },
  };
}

/** The lower half of the neighbour's bathrobe, to below the knee, and its belt: the figure itself has only a jacket, which people/looks.ts colours. For the root of his figure; he stands still while he wears it. */
export function robe() {
  const g = mergeGeometries([drape([[1.06, 0.22, 0.19, 0.03], [0.95, 0.24, 0.205, 0.05], [0.7, 0.255, 0.21, 0.1], [0.42, 0.275, 0.225, 0.16]], 0xd9d6cc, false), drape([[1.075, 0.226, 0.196, 0], [1.02, 0.232, 0.202, 0]], 0xb4afa2, false)]).translate(0, 0, 0.02);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.castShadow = true; return m;
}

/** Metres of the rooms: between the counter and the wall to the hall. */
export const COOKER: [number, number] = [-4.86, -5.72];
/** One plate, one knob, one bowl. grips: 0 as it was found, 1 the bowl is away, 2 the knob stands at zero. */
export function createCooker(rooms: THREE.Object3D) {
  const light = new THREE.Color(0.98, 0.77, 0.54), group = new THREE.Group(); group.position.set(COOKER[0], 0, COOKER[1]);
  const part = (g: THREE.BufferGeometry, hex: number) => { const n = g.index ? g.toNonIndexed() : g, a = new Float32Array(n.attributes.position.count * 3), c = new THREE.Color(hex).multiply(light), q = n.attributes.normal; for (let i = 0; i < q.count; i++) { const f = 0.42 + 0.34 * Math.max(0, q.getY(i)) + 0.2 * Math.max(0, q.getZ(i)); a.set([c.r * f, c.g * f, c.b * f], i * 3); } n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); return n; };
  const paint = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), add = (...l: THREE.BufferGeometry[]) => { const m = new THREE.Mesh(mergeGeometries(l), paint()); group.add(m); return m; };
  add(part(new THREE.BoxGeometry(0.5, 0.86, 0.5).translate(0, 0.43, 0), 0xe4e2da), part(new THREE.BoxGeometry(0.5, 0.02, 0.5).translate(0, 0.87, 0), 0x2a2c2e), part(new THREE.BoxGeometry(0.38, 0.4, 0.01).translate(0, 0.36, 0.255), 0x26282a), part(new THREE.CylinderGeometry(0.1, 0.1, 0.014, 24).translate(0, 0.887, 0), 0x3b3634));
  const knob = add(part(new THREE.CylinderGeometry(0.028, 0.028, 0.03, 16).rotateX(Math.PI / 2), 0x202224), part(new THREE.BoxGeometry(0.008, 0.05, 0.012).translate(0, 0, 0.02), 0xf0efe8)); knob.position.set(0.12, 0.74, 0.265);
  const bowl = add(part(new THREE.LatheGeometry([[0, 0.004], [0.06, 0], [0.12, 0.085], [0.126, 0.085]].map(([x, y]) => new THREE.Vector2(x, y)), 24), 0xd0583a), ...[0, 1, 2, 3, 4].map((i) => part(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 12).rotateX(0.4 * (i - 2)).translate(Math.cos(i * 1.26) * 0.045, 0.06 + (i % 2) * 0.015, Math.sin(i * 1.26) * 0.045), 0xc08a48)));
  rooms.add(group); let turned = 1;
  const stand = (away: boolean) => bowl.position.set(away ? -0.62 : 0, 0.895, away ? -0.06 : 0); // on the counter beside it
  return {
    set(grips: number) { stand(grips > 0); turned = grips > 1 ? 0 : 1; knob.rotation.z = -2.3 * turned; }, show(on: boolean) { group.visible = on; },
    update(dt: number, grips: number) { stand(grips > 0); turned = Math.max(grips > 1 ? 0 : 1, turned - dt * 2.5); knob.rotation.z = -2.3 * turned; },
  };
}
