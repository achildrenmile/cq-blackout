import { CLEARINGS } from './places.js';
import { paved, PAVE } from './streets.js';
// Where hedges, fences and walls stand. Pure, so the worker of crew.js and the tests can use it.
export const LEN = 2, hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// The way from the yard to the hill and back, as core/guide.js finds it
const WAY = [[-1351, -43], [-1376, -80], [-1392, -137], [-1406, -211], [-1398, -255], [-1404, -285], [-1425, -324], [-1423, -338], [-1399, -375], [-1402, -405], [-1392, -464], [-1402, -552], [-1430, -600], [-1413, -561], [-1412, -471], [-1398, -383], [-1426, -331], [-1403, -277], [-1402, -233], [-1385, -100], [-1351, -43]];
const WAY_BOX = [[-1351, -45, 42], ...CLEARINGS, ...WAY.map(([x, z]) => [x, z, 9])].reduce((q, [x, z, r]) => [Math.min(q[0], x - r), Math.min(q[1], z - r), Math.max(q[2], x + r), Math.max(q[3], z + r)], [1e9, 1e9, -1e9, -1e9]); // nearly all of the town lies outside
/** Metres to the way up the hill, 99 if far off. */
export const wayGap = (x, z) => (x < WAY_BOX[0] || z < WAY_BOX[1] || x > WAY_BOX[2] || z > WAY_BOX[3] ? 99 : WAY.reduce((d, b, i) => { if (!i) return d; const a = WAY[i - 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return Math.min(d, Math.hypot(x - a[0] - u * t, z - a[1] - v * t)); }, 99));
const onWay = (x, z) => x > WAY_BOX[0] && z > WAY_BOX[1] && x < WAY_BOX[2] && z < WAY_BOX[3] && (Math.hypot(x + 1351, z + 45) < 42 || CLEARINGS.some(([a, b, r]) => Math.hypot(x - a, z - b) < r) || WAY.some((b, i) => { if (!i) return false; const a = WAY[i - 1], u = b[0] - a[0], v = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v))); return Math.hypot(x - a[0] - u * t, z - a[1] - v * t) < 9; }));
/** Pieces of one chunk: { kind 0 hedge | 1 picket | 2 wall, x, z, ux, uz, seed }. Pure, so the test can walk along them. */
export function plotLine(data, d, streets, coverAt = () => 1) {
  const out = [];
  for (const r of d.roads) {
    if (!paved(r) || r.width > 9.5) continue; const off = r.width / 2 + PAVE + .38, own = [r];
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Math.hypot(bx - ax, bz - az), n = Math.floor(l / LEN); if (!n) continue; const ux = (bx - ax) / l, uz = (bz - az) / l;
      for (const side of [-1, 1]) for (let k = 0; k < n; k++) {
        const s = (k + .5) * l / n, x = ax + ux * s - uz * off * side, z = az + uz * s + ux * off * side, c = coverAt(x, z); if (c === 3 || c === 4 || c === 5 || onWay(x, z)) continue;
        if (streets.edge(x, z, own) < PAVE + 1.4 || streets.edge(x, z, own, 2) < 1.5) continue;
        let house = null, best = 19, tight = false; for (const b of data.near(x, z, 19)) { const cx = Math.max(b.box[0], Math.min(b.box[2], x)), cz = Math.max(b.box[1], Math.min(b.box[3], z)), e = Math.hypot(cx - x, cz - z); if (e < 1.5) { tight = true; break; } if (b.cls === 1 && e < best && ((cx - x) * -uz + (cz - z) * ux) * side > 0) { best = e; house = b; } }
        if (tight || !house) continue; const seed = house.seed, style = hash(seed * 255, 3); if (style < .2) continue;
        const at = ((house.box[0] + house.box[2]) / 2 - x) * ux + ((house.box[1] + house.box[3]) / 2 - z) * uz; if (Math.abs(at) < 2.1 || Math.abs(at - 8 - 3 * seed) < 2.4) continue; // garden gate and drive
        out.push({ kind: style < .62 ? 0 : style < .84 ? 1 : 2, x, z, ux, uz, seed });
      }
    }
  }
  return out.filter((o) => { let k = 0; for (const e of out) if (e.kind === o.kind && Math.abs(e.x - o.x) + Math.abs(e.z - o.z) < 6.2 && e.seed === o.seed) k++; return k > 2; }); // no lonely pieces
}
/** The same with the height and the tilt of the ground, ready to be put down. */
export function layLine(data, d, streets, { coverAt, heightAt }) {
  const l = plotLine(data, d, streets, coverAt); for (const o of l) { const h = (s) => heightAt(o.x + o.ux * s, o.z + o.uz * s); o.y = (h(-1) + h(1)) / 2 - .06; o.tilt = (h(1) - h(-1)) / 2; } return l;
}
