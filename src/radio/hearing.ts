// How well one person is heard on PMR where the player stands, and where he would be heard better.
// The large part is the radio model of the game. A caller deep inside a building loses a lot on top (loss, dB).
// When he is lost, a few steps decide: indoors and between houses the signal changes within metres, and there is always a place nearby where he comes back.
const quality = (margin: number) => Math.min(1, Math.max(0, (margin + 6) / 30)); // as for PMR in propagation.ts
const RINGS = [9, 14, 20, 28, 38], TURNS = 12, GAIN = 9, DEEP = 20, WIDE = 6; // metres; dB a better place should bring; dB between lost and clear, gained within WIDE metres if the ground alone does not bring them
const CLOSE = 2.5; // metres around the good place in which it is as good as there: behind an edge the ground alone would take everything away within one step
const FRESH = 0.25; // seconds a value is good for

type Point = { x: number; z: number };
/** Where he will be clear. there: dB at that place; fade, deep: how it gets lost away from it. */
type Hunt = Point & { there: number; fade: number; deep: number };
type Options = { margin: (id: string, x: number, z: number) => number; pos: () => Point; free?: (x: number, z: number) => boolean; callers?: Record<string, { loss: number }> };

/**
 * margin(id, x, z) -> dB from the radio model, pos() -> {x, z} of the player, free(x, z) -> can somebody stand there, callers: { id: { loss } }
 */
export type Hearing = ReturnType<typeof createHearing>;
export function createHearing({ margin, pos, free = () => true, callers = {} }: Options) {
  let hunts: Record<string, Hunt> = {}, seen: Record<string, { q: number; at: number }> = {}, clock = 0;
  const loss = (id: string) => callers[id]?.loss ?? 0;
  /** Looks around for the place where he will be clear. Nearest first, but it has to be worth the steps. */
  function hunt(id: string): Hunt {
    if (hunts[id]) return hunts[id];
    const me = { ...pos() }, here = margin(id, me.x, me.z); let best: Point & { gain: number; worth: number } | null = null;
    for (const r of RINGS) for (let i = 0; i < TURNS; i++) {
      const a = (i + r * 0.37) * Math.PI * 2 / TURNS, x = me.x + Math.sin(a) * r, z = me.z + Math.cos(a) * r; if (!free(x, z)) continue;
      const gain = margin(id, x, z) - here, worth = Math.min(gain, GAIN) - r * 0.25; if (!best || worth > best.worth) best = { x, z, gain, worth };
    }
    best ??= { ...me, gain: 0, worth: 0 }; // walled in: he comes back by himself after a while
    return (hunts[id] = { x: best.x, z: best.z, there: here + best.gain, fade: here + best.gain - 19, deep: Math.max(6, DEEP - best.gain) }); // 19 dB: loud and clear at that place
  }
  function measure(id: string, late: boolean) {
    const p = pos(), m = margin(id, p.x, p.z); if (!late) return callers[id] ? Math.max(0.34, quality(m - loss(id))) : quality(m); // in the first moment he is always just about there
    const h = hunt(id), d = Math.hypot(p.x - h.x, p.z - h.z), at = Math.exp(-((d / CLOSE) ** 4)), got = Math.max(m, m + (h.there - m) * at); return quality(got - h.fade - h.deep * (1 - Math.exp(-((d / WIDE) ** 2))) - 0.25 * Math.max(0, d - 3));
  }
  return {
    /** 0..1. late: he has been lost and is looked for. */
    quality(id: string, late = false) { const key = id + late, e = seen[key]; if (e && clock - e.at < FRESH) return e.q; const q = measure(id, late); seen[key] = { q, at: clock }; return q; },
    /** Where he is heard better, or null. */
    clearer(id: string, late = false) { if (!late) return null; const { x, z } = hunt(id); return { x, z }; },
    update(dt: number) { clock += dt; },
    reset() { hunts = {}; seen = {}; },
  };
}
