// Which emergencies a game has, and how its texts differ from the ones written down. Pure logic.
// Every game has three: somebody in front of the Leuchtturm, a text from the Leuchtturm itself, a voice on the radio. In this order the arc of tension works.
import * as content from './day1-content.ts';
import type { Season } from '../core/events.ts';
import type { Slot } from './types.ts';

const { CASES, OTHER_FIRST, REQUESTS, VARIANTS } = content;
/** vary: which version of a case, by its id. */
export type Draw = { cases: string[]; vary: Record<string, number> };
/** The texts of one game. */
export type Told = ReturnType<typeof tell>;
export const SLOTS: Slot[] = ['person', 'text', 'call'];
/** All cases that can come in a slot in this season. */
export const pool = (slot: Slot, season: Season) => Object.keys(REQUESTS).filter((id) => REQUESTS[id].arrives.how === slot && (REQUESTS[id].seasons?.includes(season) ?? true));
/** The numbers of the versions of a case: 0 as written, then VARIANTS. */
export const versions = (id: string, season?: Season) => [0, ...(VARIANTS[id] ?? []).flatMap((v, i) => (v.except?.includes(season!) ? [] : [i + 1]))];

/**
 * first: nobody has finished a game on this device, then it is the evening that teaches best. seen: ids of cases already played; last: the draw before.
 * -> { cases: [id, id, id], vary: { id: version } }
 */
export function draw({ season = 'winter', first = false, seen = [], last = null, random }: { season?: Season; first?: boolean; seen?: string[]; last?: Partial<Draw> | null; random: () => number }): Draw {
  if (first) return { cases: [...CASES], vary: {} };
  const one = <T>(list: T[]) => list[Math.floor(random() * list.length)], before = Array.isArray(last?.cases) ? last!.cases! : [], vary: Draw['vary'] = {};
  const cases = SLOTS.map((slot) => { const all = pool(slot, season), fresh = all.filter((id) => !seen.includes(id)), other = all.filter((id) => !before.includes(id)); return one(fresh.length ? fresh : other.length ? other : all); });
  for (const id of cases) { const all = versions(id, season), was = last?.vary?.[id] ?? (seen.includes(id) ? 0 : null), other = all.filter((v) => v !== was); vary[id] = one(other.length ? other : all); }
  return { cases, vary };
}

/** The content as it is told in this game: a copy of DIALOGS, REQUESTS, CLOSING and ASIDES with the numbers and names of the draw. Unknown versions count as 0, so older saves work. */
export function tell(cases = CASES, vary: Draw['vary'] = {}) {
  const { DIALOGS, CLOSING, ASIDES } = content, swap = new Map(cases[0] === 'insulin' ? [] : Object.entries(OTHER_FIRST));
  const told = structuredClone({ DIALOGS, REQUESTS, CLOSING, ASIDES }), own = (id: string) => VARIANTS[id]?.[(vary?.[id] ?? 0) - 1];
  for (const id of cases) for (const [from, to] of Object.entries(own(id)?.swap ?? {})) swap.set(from, to);
  change(told, swap);
  for (const id of cases) { const v = own(id), r = told.REQUESTS[id]; if (v?.count !== undefined) r.answer.count = v.count; if (v?.helped !== undefined) r.helped = v.helped; }
  return told;
}
/** Replaces whole texts inside plain data, in place. */
export function change<T extends object>(data: T, swap: Map<string, string>) {
  if (swap.size) for (const [k, v] of Object.entries(data)) { if (typeof v === 'string') { if (swap.has(v)) (data as Record<string, unknown>)[k] = swap.get(v); } else if (v && typeof v === 'object') change(v, swap); }
  return data;
}
