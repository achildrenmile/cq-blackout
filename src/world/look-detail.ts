import { climate } from '../core/climate.ts';
import * as THREE from 'three';
import type { Context } from '../core/context.ts';
import type { Point } from '../core/events.ts';
import type { Building } from './city-data.ts';
import type { World } from './scene.ts';
import { stock } from './stock.ts';
import { square } from './roof.ts';
import { surface } from './look-materials.ts';
import { Floats, around } from './lists.ts';
// Gutters, eaves, downpipes, balconies and chimneys as real geometry, but only on the houses around the player: one mesh, one draw call.
const CELL = [9, 3.1, 7, 2.9, 5], FLOOR = [2.6, 3.0, 5.0, 3.3, 9];
const hash = (a: number, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
/** What sits on one house: points, normals, colours. */
type Fittings = { P: Float32Array; N: Float32Array; C: Float32Array };
export function createDetail(ctx: Context, { city, site }: Pick<World, 'city' | 'site'>) {
  const q = ctx.quality.name, R = { low: 55, medium: 110, high: 190 }[q], mat = surface('plaster', { vertexColors: true, snow: 1, side: THREE.DoubleSide, roughness: .8 }); let mesh: THREE.Mesh | null = null, lx = 1e9, lz = 1e9;
  const P = new Floats(), N = new Floats(), C = new Floats(), col = new THREE.Color();
  const point = (v: number[], n: number[]) => { const i = P.n, p = P.a, q = N.a, c = C.a; p[i] = v[0]; p[i + 1] = v[1]; p[i + 2] = v[2]; q[i] = n[0]; q[i + 1] = n[1]; q[i + 2] = n[2]; c[i] = col.r; c[i + 1] = col.g; c[i + 2] = col.b; P.n = N.n = C.n = i + 3; };
  const quad = (a: number[], b: number[], c: number[], d: number[], n: number[]) => { P.room(18); N.room(18); C.room(18); point(a, n); point(b, n); point(c, n); point(a, n); point(c, n); point(d, n); };
  // Box along a wall: origin o on the wall, t = direction along it, n = outwards; u, v, w = ranges along, up, out
  const box = (o: number[], t: number[], n: number[], u0: number, u1: number, y0: number, y1: number, w0: number, w1: number, back = false) => {
    const p = (u: number, y: number, w: number) => [o[0] + t[0] * u + n[0] * w, y, o[1] + t[1] * u + n[1] * w], T = [t[0], 0, t[1]], M = [n[0], 0, n[1]], neg = (v: number[]) => v.map((x: number) => -x);
    quad(p(u0, y0, w1), p(u1, y0, w1), p(u1, y1, w1), p(u0, y1, w1), M); if (back) quad(p(u0, y0, w0), p(u1, y0, w0), p(u1, y1, w0), p(u0, y1, w0), neg(M));
    quad(p(u0, y1, w0), p(u1, y1, w0), p(u1, y1, w1), p(u0, y1, w1), [0, 1, 0]); quad(p(u0, y0, w0), p(u1, y0, w0), p(u1, y0, w1), p(u0, y0, w1), [0, -1, 0]);
    quad(p(u0, y0, w0), p(u0, y0, w1), p(u0, y1, w1), p(u0, y1, w0), neg(T)); quad(p(u1, y0, w0), p(u1, y0, w1), p(u1, y1, w1), p(u1, y1, w0), T);
  };
  function house(b: Building, own: boolean) {
    const p = b.pts, n = p.length, y1 = b.base + b.height, fh = b.height / Math.max(1, Math.round(b.height / FLOOR[b.cls])), floors = Math.round(b.height / fh), s = b.seed * 255;
    const out = p.map((v, i) => { const a = p[(i + n - 1) % n], c = p[(i + 1) % n], e = [v[0] - a[0], v[1] - a[1]], f = [c[0] - v[0], c[1] - v[1]], l1 = Math.hypot(...e) || 1, l2 = Math.hypot(...f) || 1, n1 = [e[1] / l1, -e[0] / l1], n2 = [f[1] / l2, -f[0] / l2], k = Math.max(.5, 1 + n1[0] * n2[0] + n1[1] * n2[1]); return [(n1[0] + n2[0]) / k, (n1[1] + n2[1]) / k, e[0] * f[1] - e[1] * f[0]]; });
    const deep = b.cls === 3 ? .48 : .38, gable = b.roof === 1 && square(p), at = (i: number, d: number, y: number) => [p[i][0] + out[i][0] * d, y, p[i][1] + out[i][1] * d];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, L = Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]); if (L < .3) continue; const t = [(p[j][0] - p[i][0]) / L, (p[j][1] - p[i][1]) / L], w = [t[1], -t[0]], nn = [w[0], 0, w[1]];
      if (!gable) { // soffit, board, gutter lip and the snow that hangs over it
        col.set('#8d8778'); quad(at(i, 0, y1 - .03), at(j, 0, y1 - .03), at(j, deep, y1 - .06), at(i, deep, y1 - .06), [0, -1, 0]);
        col.set('#4b4c4d'); quad(at(i, deep, y1 - .10), at(j, deep, y1 - .10), at(j, deep + .06, y1 + .05), at(i, deep + .06, y1 + .05), nn);
        if (climate.snow) { col.set('#c2cad6'); const k = q === 'low' ? 1 : Math.max(1, Math.ceil(L / 1.6)); let last: number[][] | null = null;
        for (let m = 0; m <= k; m++) { const f = m / k, h = .13 + .10 * hash(p[i][0] + m, p[i][1]), mix = (d: number, y: number) => { const a = at(i, d, y), c = at(j, d, y); return [a[0] + (c[0] - a[0]) * f, y, a[2] + (c[2] - a[2]) * f]; }, cur = [mix(deep + .06, y1 + .05), mix(deep + .05, y1 + .05 + h), mix(-.35, y1 + .42)]; if (last) { quad(last[0], cur[0], cur[1], last[1], nn); quad(last[1], cur[1], cur[2], last[2], [0, 1, 0]); } last = cur; } }
      }
      if (L > 5 && b.cls !== 0 && out[i][2] > 0 && hash(s, i) < .55) { col.set('#6f7275'); box(p[i], t, w, .28, .38, b.base - .4, y1 - .05, .05, .15); for (let y = 2; y < b.height; y += 2.4) box(p[i], t, w, .25, .41, b.base + y, b.base + y + .05, .02, .17); }
      // Balconies
      const cells = Math.floor(L / CELL[b.cls] + .45), cw = L / Math.max(1, cells), wants = b.cls === 3 ? hash(s, 5) > .42 : b.cls === 1 && hash(s, 6) > .52; if (own || !wants || (b.cls === 3 && stock(b).style) || cells < 3 || L < 8 || hash(s, i * 3 + 1) < .35) continue;
      const wood = b.cls === 1, colour = wood ? ['#4a3220', '#5b4029', '#6b665c'][s % 3 | 0] : ['#8f9694', '#77604a', '#5d6a72'][s % 3 | 0], every = b.cls === 3 ? 3 : cells, first = wood ? 0 : 1 + (s % 2 | 0);
      // The wall shader counts its cells from the other end
      for (let c = first; c < cells; c += every) { const u0 = L - (wood ? L - .4 : (c + 1) * cw - .12), u1 = L - (wood ? .4 : c * cw + .12); if (u1 - u0 < 1.4) continue;
        for (let f = 1; f < floors; f++) { const y = b.base + f * fh - .02, d = wood ? 1.0 : 1.25; col.set('#8a8780'); box(p[i], t, w, u0, u1, y - .16, y, 0, d);
          col.set(colour); const top = y + 1.0; box(p[i], t, w, u0, u1, top - .05, top, d - .07, d, true);
          if (wood && q !== 'low') { for (let u = u0; u < u1 - .1; u += .17) box(p[i], t, w, u, u + .135, y + .08, top - .05, d - .05, d - .03, true); } else { const m = Math.max(1, Math.round((u1 - u0) / 1.1)), g = (u1 - u0) / m; for (let e = 0; e < m; e++) box(p[i], t, w, u0 + e * g + .03, u0 + (e + 1) * g - .03, y + .07, top - .09, d - .05, d - .02, true); }
          for (const u of [u0, u1 - .04]) box(p[i], t, w, u, u + .04, y + .07, top, 0, d, true);
        }
        if (wood) break;
      }
    }
  }
  // Finished houses are kept while the player is around, so a walk only adds the new ones, a few in every frame.
  let made = new Map<Building, Fittings>(), todo: Building[] = [], next: Map<Building, Fittings | null> | null = null; const own = new Set(site.front ? city.data.near(site.world(0, -1).x, site.world(0, -1).z, 1) : []);
  function start(p: Point) { lx = p.x; lz = p.z; const l = city.data.near(p.x, p.z, R).filter((b) => b.cls !== 4); next = new Map(l.map((b) => [b, made.get(b) ?? null])); todo = l.filter((b) => !next!.get(b)); }
  function build(ms: number) {
    const end = performance.now() + ms; for (let b: Building | undefined; (b = todo.pop());) { house(b, own.has(b)); next!.set(b, { P: P.take(), N: N.take(), C: C.take() }); if (performance.now() > end) return; }
    made = next as Map<Building, Fittings>; next = null; /* all of them are made */ if (mesh) { mesh.geometry.dispose(); ctx.scene.remove(mesh); mesh = null; } let n = 0; for (const h of made.values()) n += h.P.length; if (!n) return;
    const g = new THREE.BufferGeometry(); for (const [k, f] of [['position', 'P'], ['normal', 'N'], ['color', 'C']] as const) { const a = new Float32Array(n); let at = 0; for (const h of made.values()) { a.set(h[f], at); at += h[f].length; } g.setAttribute(k, new THREE.BufferAttribute(a, 3)); } g.boundingSphere = around(g.attributes.position.array, new THREE.Sphere());
    mesh = new THREE.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; ctx.scene.add(mesh);
  }
  return { update(p: Point) { const d = Math.hypot(p.x - lx, p.z - lz); if (d > R * .3) { start(p); build(d > R ? 1e9 : 3); } else if (next) build(3); } }; // at the start and after a jump all at once
}
