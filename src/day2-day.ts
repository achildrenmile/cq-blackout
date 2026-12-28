// The second day as a whole: the morning, then midday. main.ts only knows this file. Each part hears the game only while it is played, so neither has to know of the other;
// a save of midday carries the end of the morning with it, because the world is built from both.
import { createMorning } from './day2-stage.ts';
import { createMiddayStage, type MiddayParts } from './day2-midday-stage.ts';
import { PLACES } from './world/places.ts';
import type { Bus, Listener } from './core/bus.ts';
import type { EventName, Point } from './core/events.ts';
import type { SavedDay2 } from './story/day2.ts';
import type { SavedMidday } from './story/day2-midday.ts';
import type { Offer } from './world/interior-life.ts';

export type SavedSecond = SavedDay2 | SavedMidday;
export type Second = ReturnType<typeof createSecond>;
/** The same bus, but what is registered here is silent while active() is false. */
export function gate(bus: Bus, active: () => boolean): Bus {
  const gated = new Map<unknown, unknown>(), of = <K extends EventName>(fn: Listener<K>) => { if (!gated.has(fn)) gated.set(fn, ((data) => { if (active()) fn(data); }) as Listener<K>); return gated.get(fn) as Listener<K>; };
  return { on: (type, fn) => bus.on(type, of(fn)), off: (type, fn) => bus.off(type, of(fn)), emit: bus.emit };
}
export const isMidday = (s: SavedSecond): s is SavedMidday => 'part' in s && s.part === 'midday';
/** keep(): writes the save now. */
export function createSecond(p: MiddayParts & { keep(): void }) {
  let part: 'morning' | 'midday' = 'morning', next = false; const { bus } = p;
  const morning = createMorning({ ...p, bus: gate(bus, () => part === 'morning') }), midday = createMiddayStage({ ...p, bus: gate(bus, () => part === 'midday') }), now = () => (part === 'morning' ? morning : midday);
  bus.on('morning:end', () => { next = true; }); // not at once: the same key press would reach midday too
  const back = () => { next = false; if (part === 'midday') midday.leave(); part = 'morning'; };
  const go = (from: SavedDay2) => { next = false; part = 'midday'; midday.start(from); p.keep(); };
  return {
    get story() { return now().story; }, get script() { return morning.story.script; }, get linked() { return morning.linked; },
    start() { back(); morning.start(); },
    restore(save: SavedSecond) { back(); if (!isMidday(save)) return morning.restore(save); if (!save.morning || !morning.restore(save.morning)) return false; part = 'midday'; if (midday.restore(save)) return true; back(); return false; },
    /** For tests: straight to midday, as if the morning had ended like this. */
    skip(first: 'water' | 'node', niko: 'kind' | 'stern') {
      back(); morning.start(); const s = morning.story.snapshot(), from: SavedDay2 = { ...s, state: 'pause', first, pick: first, niko, linked: true, modal: null, queue: [], timers: [], due: [], elapsed: 900, repair: { ...s.repair!, antenna: true, snow: false, on: true, job: null } };
      morning.restore(from); p.player.place(PLACES.kogel.x + 3, PLACES.kogel.z + 3, 0); go(from);
    },
    focus: (own: Offer, seen: (q: Point) => number): Offer => (part === 'morning' ? morning.focus(own, seen) : midday.focus(own)),
    update(dt: number) { if (next) go(morning.story.snapshot()); now().update(dt); },
    save: (): SavedSecond | null => now().save(),
  };
}
