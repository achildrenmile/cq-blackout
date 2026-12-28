// Radio nodes and routes between them. PMR is direct only, mesh may use relays.
import { link as computeLink, MODES } from './propagation.ts';
import type { Antenna, Link, ModeId, Surroundings } from './propagation.ts';

const DEFAULT_MAX_HOPS = 7; // links per route, not relays

export type NetNode = Antenna & { id: string; modes: ModeId[]; relay: boolean };
export type Weakest = Link & { from: string; to: string };
export type Route = { ok: boolean; path: string[]; weakest: Weakest | null; attempt: string[] };

/**
 * env: see propagation.ts. opts: {maxHops}
 * Node: {id, x, z, h = 1.5, modes = ['pmr','mesh'], relay = true, gain?}. gain (dBi) counts for all modes of the node: a station with several antennas needs a node for each.
 */
export function createNetwork(env: Surroundings, { maxHops = DEFAULT_MAX_HOPS }: { maxHops?: number } = {}) {
  const nodes = new Map<string, NetNode>();
  const cache = new Map<string, { a: string; b: string; result: Link }>(); // key -> { a, b, result }

  function invalidate(id?: string) {
    if (id === undefined) return cache.clear();
    for (const [key, entry] of cache) if (entry.a === id || entry.b === id) cache.delete(key);
  }

  function addNode({ id, x, z, h = 1.5, modes = ['pmr', 'mesh'], relay = true, gain }: { id: string; x: number; z: number } & Partial<NetNode>) {
    invalidate(id);
    nodes.set(id, { id, x, z, h, modes: [...modes], relay, ...(gain === undefined ? {} : { gain }) });
  }

  function updateNode(id: string, patch: Partial<NetNode>) {
    const node = nodes.get(id);
    if (!node) return false;
    if ((Object.keys(patch) as (keyof NetNode)[]).some((k) => k !== 'id' && patch[k] !== node[k])) addNode({ ...node, ...patch, id });
    return true;
  }

  function removeNode(id: string) {
    invalidate(id);
    return nodes.delete(id);
  }

  /** Cached link, or null if a node is missing or does not have this mode. */
  function link(idA: string, idB: string, mode: ModeId): Link | null {
    const a = nodes.get(idA);
    const b = nodes.get(idB);
    if (!a || !b || !a.modes.includes(mode) || !b.modes.includes(mode)) return null;
    const key = JSON.stringify(idA < idB ? [mode, idA, idB] : [mode, idB, idA]);
    let entry = cache.get(key);
    if (!entry) {
      entry = { a: idA, b: idB, result: computeLink(a, b, env, { mode }) };
      cache.set(key, entry);
    }
    return entry.result;
  }

  /**
   * Best route by its weakest margin; with equal margins the shorter one.
   * -> {ok, path, weakest, attempt}
   * path: node ids, empty if not ok. weakest: link result plus {from, to}, also set when the
   * route fails, so the caller can show quality and where it is blocked; null if there is no
   * link at all. attempt: the ids of the best route even if it fails.
   */
  function route(fromId: string, toId: string, mode: ModeId, { maxHops: limit = maxHops }: { maxHops?: number } = {}): Route {
    if (!MODES[mode]) throw new Error(`Unknown radio mode: ${mode}`);
    const none = { ok: false, path: [], weakest: null, attempt: [] };
    const usable = (id: string) => nodes.get(id)?.modes.includes(mode);
    if (!usable(fromId) || !usable(toId)) return none;
    if (fromId === toId) return { ok: true, path: [fromId], weakest: null, attempt: [fromId] };

    // Widest path, one hop per round: `best` holds the best route using up to that many hops.
    const hops = MODES[mode].relay ? limit : Math.min(1, limit);
    let best = new Map<string, { margin: number; path: string[]; weakest: Weakest | null }>([[fromId, { margin: Infinity, path: [fromId], weakest: null }]]);
    let frontier = [fromId];
    for (let round = 0; round < hops && frontier.length; round++) {
      const next = new Map(best);
      const improved = new Set<string>();
      for (const id of frontier) {
        if (id === toId || (id !== fromId && !nodes.get(id)!.relay)) continue;
        const current = best.get(id)!;
        for (const other of nodes.keys()) {
          if (other === id || other === fromId) continue;
          if (other !== toId && !nodes.get(other)!.relay) continue;
          const l = link(id, other, mode);
          if (!l) continue;
          const margin = Math.min(current.margin, l.margin);
          if (margin <= (next.get(other)?.margin ?? -Infinity)) continue;
          next.set(other, {
            margin,
            path: [...current.path, other],
            weakest: l.margin < current.margin ? { ...l, from: id, to: other } : current.weakest,
          });
          improved.add(other);
        }
      }
      best = next;
      frontier = [...improved];
    }

    const found = best.get(toId);
    if (!found) return none;
    const ok = found.weakest!.ok;
    return { ok, path: ok ? found.path : [], weakest: found.weakest, attempt: found.path };
  }

  return {
    addNode,
    updateNode,
    removeNode,
    getNode: (id: string) => (nodes.has(id) ? { ...nodes.get(id)! } : null),
    listNodes: () => [...nodes.values()].map((n) => ({ ...n })),
    link,
    route,
    invalidate,
  };
}
