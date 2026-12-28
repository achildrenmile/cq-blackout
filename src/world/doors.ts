import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Context, HeightAt } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { Building, ChunkInfo } from './city-data.ts';
import type { City } from './city.ts';
import type { Offer } from './interior-life.ts';
import { DOORS } from './talk.ts';
// One real front door for every building near the player, on the wall that faces the street, and an honest answer to a knock.
const CELL = [9, 3.1, 7, 2.9, 5], RANGE = 75; // facade cell widths as in city.ts
type Door = Point & { nx: number; nz: number; y: number; seed: number; cls: number };
const paint = (g: THREE.BoxGeometry, hex: THREE.ColorRepresentation) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
function doorGeometry() {
  const l: THREE.BufferGeometry[] = [], box = (w: number, h: number, d: number, x: number, y: number, z: number, c: string) => l.push(paint(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c)), leaf = '#8a7460', edge = '#a3937f';
  for (const s of [-1, 1]) box(0.2, 2.5, 0.16, s * 0.64, -0.2, 0.04, '#b9b1a1'); box(1.48, 0.24, 0.16, 0, 2.16, 0.04, '#b9b1a1'); box(1.62, 0.07, 0.3, 0, 2.4, 0.1, '#a79f90'); box(1.6, 0.05, 0.28, 0, 2.47, 0.1, '#cdd4de');
  box(1.08, 2.16, 0.05, 0, 0, 0.0, leaf); for (const s of [-1, 1]) box(0.13, 2.14, 0.03, s * 0.465, 0, 0.035, edge); for (const [y, h] of [[0, 0.2], [0.92, 0.13], [2.0, 0.14]]) box(0.82, h, 0.03, 0, y, 0.035, edge); box(0.6, 0.5, 0.02, 0, 0.31, 0.03, edge); box(0.8, 0.95, 0.012, 0, 1.05, 0.027, '#171c22'); box(0.03, 0.95, 0.025, 0, 1.05, 0.032, edge);
  box(0.035, 0.18, 0.015, 0.45, 0.93, 0.056, '#a5a9ab'); box(0.13, 0.022, 0.022, 0.4, 1.02, 0.09, '#a5a9ab'); box(0.022, 0.022, 0.05, 0.45, 1.02, 0.07, '#a5a9ab'); box(0.1, 0.19, 0.03, 0.86, 1.2, 0.02, '#8f9497'); for (const y of [1.24, 1.29, 1.34]) box(0.05, 0.022, 0.008, 0.87, y, 0.037, '#d8d3c4');
  box(1.5, 0.5, 0.75, 0, -0.5, 0.36, '#8c8a86'); box(0.95, 0.012, 0.45, 0, 0, 0.3, '#3a3733'); return mergeGeometries(l);
}
export function createDoors(ctx: Context, terrain: { heightAt: HeightAt }, data: City['data']) {
  const max = { low: 24, medium: 48, high: 72 }[ctx.quality.name], mesh = new THREE.InstancedMesh(doorGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), max); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0; ctx.scene.add(mesh);
  const known = new Map<Building, Door | null>(), tones = ['#ffffff', '#9fb0a2', '#b58f78', '#9aa7ba', '#c9b48e'].map((c) => new THREE.Color(c)), M = new THREE.Matrix4(); let shown: Door[] = [], lx = 1e9, lz = 1e9;
  function place(b: Building): Door | null {
    let best: Omit<Door, 'seed' | 'cls'> & { score: number } | null = null; const p = b.pts, cx = (b.box[0] + b.box[2]) / 2, cz = (b.box[1] + b.box[3]) / 2, roads: ChunkInfo[] = [];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const c = data.at(Math.floor((cx + i * 60 - data.x0) / data.size), Math.floor((cz + j * 60 - data.z0) / data.size)); if (c && !roads.includes(c)) roads.push(c); }
    const pts = roads.flatMap((c) => data.read(c).roads.filter((r) => r.cls < 2).flatMap((r) => r.pts)).filter((q) => Math.hypot(q[0] - cx, q[1] - cz) < 90);
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const a = p[i], c = p[j], dx = c[0] - a[0], dz = c[1] - a[1], L = Math.hypot(dx, dz), cells = Math.floor(L / CELL[b.cls] + 0.45); if (L < 3 || cells < 1) continue;
      const nx = -dz / L, nz = dx / L, t = ((cells >> 1) + 0.5) / cells, x = a[0] + dx * t, z = a[1] + dz * t; if (data.buildingAt(x + nx * 1.2, z + nz * 1.2) || data.buildingAt(x + nx * 2.6, z + nz * 2.6)) continue;
      let road = 60; for (const q of pts) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < road && (q[0] - x) * nx + (q[1] - z) * nz > 0) road = d; } const y = terrain.heightAt(x + nx * 0.4, z + nz * 0.4), score = -road - Math.abs(y - b.base) * 8 + Math.min(L, 12); if (!best || score > best.score) best = { score, x, z, nx, nz, y: y + 0.06 };
    }
    return best && { ...best, seed: Math.floor(b.seed * 255) + Math.floor(Math.abs(cx)) , cls: b.cls };
  }
  return {
    mesh,
    /** The door the player stood at last. */
    last: undefined as Door | undefined,
    update(p: Point) {
      if (Math.hypot(p.x - lx, p.z - lz) < 12) return; lx = p.x; lz = p.z; const l: [number, Door][] = [];
      for (const b of data.near(p.x, p.z, RANGE)) { if (!b.cls || b.cls === 4 || b.height < 3 || b.open !== undefined) continue; if (!known.has(b)) known.set(b, place(b)); const d = known.get(b); if (d) { const e = Math.hypot(d.x - p.x, d.z - p.z); if (e < RANGE) l.push([e, d]); } }
      shown = l.sort((a, b) => a[0] - b[0]).slice(0, max).map((e) => e[1]); shown.forEach((d, i) => { mesh.setMatrixAt(i, M.makeRotationY(Math.atan2(d.nx, d.nz)).setPosition(d.x + d.nx * 0.03, d.y, d.z + d.nz * 0.03)); mesh.setColorAt(i, tones[d.seed % tones.length]); }); mesh.count = shown.length; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    focus(pos: Point, yaw: number): Offer { const d = shown.find((e) => { const dx = e.x - pos.x, dz = e.z - pos.z, l = Math.hypot(dx, dz); return l < 1.9 && (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / (l || 1) > 0.5; }); this.last = d ?? this.last; return d ? ['door', d.cls === 2 ? 'Tür probieren' : 'Klopfen'] : null; },
    knock() { const d = this.last; if (!d) return; const a = d.cls === 2 ? { text: 'Abgesperrt. Heute arbeitet hier niemand.' } : DOORS[d.seed % DOORS.length]; ctx.bus.emit('door:knock', { x: d.x, z: d.z, ...(a.voice ? { says: a.text } : {}) }); ctx.bus.emit('toast', { text: a.voice ? `Hinter der Tür: „${a.text}“` : a.text }); },
    get list() { return shown; },
  };
}
