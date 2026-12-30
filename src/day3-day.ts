// The third day in the world: its four stages, one after the other. main.ts only knows this file, as it knows day2-day.ts of the second day. What goes from one section to the next: story/day3-whole.ts.
import { createDawnStage } from './day3-dawn-stage.ts';
import { createForenoonStage } from './day3-forenoon-stage.ts';
import { createAfternoon3Stage } from './day3-afternoon-stage.ts';
import { createEvening3Stage } from './day3-evening-stage.ts';
import { startOf, type Parts3, type Stage3 } from './day3-stage.ts';
import { BEGINS, TITLE as DAWN } from './story/day3-dawn-content.ts';
import { TITLE as FORENOON } from './story/day3-forenoon-content.ts';
import { TITLE as AFTERNOON } from './story/day3-afternoon-content.ts';
import { TITLE as EVENING } from './story/day3-evening-content.ts';
import { PARTS3, type Day3Memory, type Part3 } from './story/day3-memory.ts';
import { createWhole3, goesOn3, type SavedDay3 } from './story/day3-whole.ts';
import type { Point, Season } from './core/events.ts';
import type { Weather } from './core/weather.ts';
import type { Handed } from './story/day2-memory.ts';
import type { Offer } from './world/interior-life.ts';

/** Everybody of this day who stands in the hall at some time. */
const GUESTS = ['toni', 'gerti', 'brandstaetter', 'girl', 'kofler', 'stromberger', 'jakob-out', 'mitzi-out', 'niko', 'paul'];
const DOOR = -1.6; // metres of the yard: whoever stands between here and the door would shut it

export type Today3 = ReturnType<typeof createToday3>;
export { goesOn3, type SavedDay3 };
export const title3 = (part: Part3) => ({ dawn: DAWN, forenoon: FORENOON, afternoon: AFTERNOON, evening: EVENING })[part];
/** The clock of the day begins here, before anything is built. */
export const morning3 = () => startOf(BEGINS);
/** Scenes without lightning and with little rain. Around the two bangs of the day and before the last sentence it has to be quiet, and nobody sits on a hill in a thunderstorm. It begins before it is needed, because a storm does not end at once. */
const CALM: readonly string[] = ['dawn-light', 'dawn-plugs', 'dawn-dark', 'evening-zero', 'evening-dark', 'evening-light', 'evening-seven', 'evening-door', 'evening-way', 'evening-town', 'evening-call', 'evening-quiet', 'evening-vest', 'evening-page'];
/** keep(), fade(), settleDay(): as in createToday of day two. burst(), calm(): as in core/weather.ts. nextSeason(): where the last page leads to. */
export function createToday3(p: Parts3 & { keep(): void; settleDay(): void; burst: Weather['burst']; calm: Weather['calm']; nextSeason(): Season }) {
  /** Weather, and whatever of day two still moves in the world, while the picture is dark and before anybody speaks. */
  const settle = () => {
    p.more?.clean(); p.people?.setAway([]); p.people?.spawn({ id: 'vera', role: 'patrol', model: 'woman1', look: { face: 2, vest: 0xd2f000 }, ...p.site.world(3.02, -4.3), facing: p.site.yaw, room: [1.0, 0.87, 0.69] }); // Vera as on day two, beside the desk
    p.settleDay();
  };
  const hush = () => p.calm(CALM.includes(whole.now.story.state));
  const whole = createWhole3<Record<Part3, Stage3>>({
    bus: p.bus, keep: p.keep, title: (part, change) => p.fade(title3(part), () => { p.asides.clear(); settle(); change(); }),
    make: (of) => ({ dawn: createDawnStage({ ...p, bus: of('dawn') }), forenoon: createForenoonStage({ ...p, bus: of('forenoon') }), afternoon: createAfternoon3Stage({ ...p, bus: of('afternoon') }), evening: createEvening3Stage({ ...p, bus: of('evening') }) }),
  });
  p.bus.on('day3:end', () => p.bus.emit('sound:stop', {})); // the next section brings its own sounds
  const now = () => whole.now;
  /** The player walks round whoever stands in the hall, as he does round those who are always there, and not into his face. */
  function bodies() { const room = p.site.interior; for (const id of GUESTS) { const at = p.people?.position(id), q = at && !at.walking ? p.site.local(at.x, at.z) : null; room?.person(id, q && q.z < DOOR && room.covers(q.x, q.z) ? q : null); } }
  return {
    get part() { return whole.part; }, get story() { return now().story; }, get linked() { return now().linked; },
    nameFor: (who?: string | null) => PARTS3.map((id) => whole.sections[id].story.script.DIALOGS[who ?? '']?.speaker).find(Boolean) ?? now().story.nameFor(),
    /** from: only a test build begins in the middle of the day. */
    start(from: Part3, known: Day3Memory, handed: Handed | null) { settle(); whole.start(from, known, handed); },
    restore(save: SavedDay3 | null | undefined) { if (!goesOn3(save)) return false; settle(); const ok = whole.restore(save); if (whole.turning) now().settled(); /* the page was closed between two sections */ return ok; },
    focus: (own: Offer, seen: (q: Point) => number): Offer => (whole.turning ? null : now().focus(own, seen)),
    update(dt: number) { if (whole.update()) now().update(dt); hush(); bodies(); },
    save: () => whole.save(),
  };
}
