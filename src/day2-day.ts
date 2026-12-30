// The second day in the world: its four stages, one after the other. main.ts only knows this file. Which one is played and what goes from one to the next: story/day2-whole.ts.
import { createMorning, hillWorks, type Parts } from './day2-stage.ts';
import { createMiddayStage, type MiddayParts } from './day2-midday-stage.ts';
import { createAfternoonStage, type AfternoonParts } from './day2-afternoon-stage.ts';
import { createEveningStage } from './day2-evening-stage.ts';
import { createWhole, goesOn, type Part, type SavedDay, type Section } from './story/day2-whole.ts';
import type { Day2Memory, Handed } from './story/day2-memory.ts';
import { TITLES } from './story/day2-content.ts';
import { PLACES } from './world/places.ts';
import type { Point, StoryState } from './core/events.ts';
import type { PlainCase, Talk } from './story/types.ts';
import type { Offer } from './world/interior-life.ts';

/** Metres around somebody, without the player's own radius of 0.38. */
const CLOSE = 0.85;
/** 'Brandstätter, über Funk': he is far away, even if a figure of him stands here. Also in the English edition. */
export const byAir = (name: string) => /(über|on|by) (Funk|CB|PMR|Mesh|the radio|mesh)$/.test(name);
export type Today = ReturnType<typeof createToday>;
export type { SavedDay };
export { goesOn };
/** The light each later section begins with. */
const FIRST = { midday: 'morning', afternoon: 'afternoon', evening: 'dusk' } as const;
/** Somebody is on the hill, on a roof or on the high stand, or on the way there: no lightning meanwhile, whatever weather was chosen. */
const ABOVE: StoryState[] = ['way', 'light', 'repair', 'live', 'sunrise', 'pause', 'carry', 'mount'];
/** What main.ts asks of the section that is played. */
type Play = { state: StoryState; tension: number; pass(minutes: number): void; update(dt: number): void; script: { REQUESTS: Record<string, PlainCase>; DIALOGS: Record<string, Talk> } };
/** keep(): writes the save now. fade(): the picture goes dark, the change is made, the picture comes back. settleDay(), calm(): as in core/weather.ts. */
export function createToday(p: MiddayParts & AfternoonParts & { keep(): void; settleDay(): void; calm(on: boolean): void }) {
  const whole = createWhole({
    bus: p.bus, keep: p.keep, title: (part, change) => p.fade(TITLES[part as 'midday'], () => { p.asides.clear(); p.people?.setAway([]); p.more?.clean(); p.settleDay(); change(); }),
    make(of) {
      const morning = createMorning({ ...p, bus: of('morning') }), midday = createMiddayStage({ ...p, bus: of('midday') }), afternoon = createAfternoonStage({ ...p, bus: of('afternoon') }), evening = createEveningStage({ ...p, bus: of('evening') });
      for (const later of [midday, afternoon, evening]) { // yesterday's guest stands in the yard all day
        const { start, restore } = later; later.start = (memory: Day2Memory, handed: Handed | null) => { morning.yard(); start(memory, handed); }; later.restore = (save: never) => { morning.yard(); return restore(save); };
      }
      return { morning, midday, afternoon, evening } satisfies Record<Part, Section>;
    },
  });
  const now = () => whole.now;
  return {
    get part() { return whole.part; }, get story(): Play { return now().story as never; }, get linked() { return now().linked; }, /** What is known now; at the end of the day it goes on to day three. */ get result() { return now().result; },
    nameFor: (who?: string | null) => (['morning', 'midday', 'afternoon', 'evening'] as const).map((id) => (whole.sections[id].story.script.DIALOGS as Record<string, Talk>)[who ?? '']?.speaker).find(Boolean) ?? whole.sections.morning.story.nameFor(),
    /** from: only a test build begins in the middle of the day. */
    start(from: Part = 'morning', known?: Day2Memory) { if (from === 'midday') p.player.place(PLACES.kogel.x + 3, PLACES.kogel.z + 3, 0); p.settleDay(); p.more?.clean(); whole.start(from, known); },
    restore(save: SavedDay | null | undefined) { p.more?.clean(); if (!goesOn(save)) return false; p.settleDay(); const ok = whole.restore(save); if (whole.turning && save.part !== 'morning') p.sky.ask(FIRST[save.part], 0); /* the page was closed between two sections */ return ok; },
    /** Outside nobody walks into the people of midday: their faces would fill the picture. */
    collide(q: Point, r: number) { if (whole.part !== 'midday') return; for (const id of ['rudi', 'kofler', 'niko', 'jakob-out']) { const at = p.people?.position(id); if (!at) continue; const dx = q.x - at.x, dz = q.z - at.z, d = Math.hypot(dx, dz), k = r + CLOSE; if (d < k) { q.x = at.x + (d > 0.01 ? dx / d : 1) * k; q.z = at.z + (d > 0.01 ? dz / d : 0) * k; } } },
    focus: (own: Offer, seen: (q: Point) => number): Offer => (whole.turning ? null : now().focus(own, seen)),
    update(dt: number) { p.calm(ABOVE.includes(now().story.state)); if (whole.update()) now().update(dt); },
    save: () => whole.save(),
  };
}
