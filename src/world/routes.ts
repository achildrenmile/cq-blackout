// Drivable road graph from the city data and a shortest path on it. Pure, runs in Node.
import type { CityData, Pt } from './city-data.ts';
type Node = { x: number; z: number; to: [Node, number][] };
export function roadGraph(data: Pick<CityData, 'chunks' | 'size' | 'read'>, x: number, z: number, r: number) {
  const nodes = new Map<string, Node>(), key = (p: Pt) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const add = (p: Pt) => { const k = key(p); let n = nodes.get(k); if (!n) nodes.set(k, (n = { x: p[0], z: p[1], to: [] })); return n; };
  for (const c of data.chunks.values()) {
    if (Math.abs(c.ox + data.size / 2 - x) > r + data.size || Math.abs(c.oz + data.size / 2 - z) > r + data.size) continue;
    for (const road of data.read(c).roads) {
      if (road.cls !== 0 || road.width < 3) continue;
      for (let i = 1; i < road.pts.length; i++) { const a = add(road.pts[i - 1]), b = add(road.pts[i]), d = Math.hypot(a.x - b.x, a.z - b.z); if (a !== b) { a.to.push([b, d]); b.to.push([a, d]); } }
    }
  }
  return [...nodes.values()];
}
const nearest = (g: Node[], x: number, z: number) => g.reduce<[Node | null, number]>((m, n) => { const d = Math.hypot(n.x - x, n.z - z); return d < m[1] ? [n, d] : m; }, [null, 1e9])[0];
/** Path that ends at the road point next to (x,z) and starts about `length` metres of driving away. */
export function approach(data: Pick<CityData, 'chunks' | 'size' | 'read'>, x: number, z: number, length = 420) {
  const g = roadGraph(data, x, z, length + 100), end = nearest(g, x, z); if (!end) return [];
  const dist = new Map([[end, 0]]), prev = new Map<Node, Node>(), open = new Set([end]); let best = end;
  while (open.size) {
    let n: Node = null!; for (const o of open) if (!n || dist.get(o)! < dist.get(n)!) n = o; open.delete(n); // open is not empty
    const d = dist.get(n)!; if (d > dist.get(best)!) best = n; if (d >= length) break;
    for (const [m, w] of n.to) if (d + w < (dist.get(m) ?? 1e9)) { dist.set(m, d + w); prev.set(m, n); open.add(m); }
  }
  const path: { x: number; z: number }[] = []; for (let n: Node | undefined = best; n; n = prev.get(n)) path.push({ x: n.x, z: n.z }); return path;
}
