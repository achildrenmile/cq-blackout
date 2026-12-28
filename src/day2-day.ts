// The second day in the world: its four stages, one after the other. main.ts only knows this file. Which one is played and what goes from one to the next: story/day2-whole.ts.
import { climate } from './core/climate.ts';
import { createMorning, hillWorks, type Parts } from './day2-stage.ts';
import { createMiddayStage, type MiddayParts } from './day2-midday-stage.ts';
import { createAfternoonStage, type AfternoonParts } from './day2-afternoon-stage.ts';
import { createEveningStage } from './day2-evening-stage.ts';
import { createWhole, goesOn, noonSection, type Part, type SavedDay, type Section } from './story/day2-whole.ts';
import type { Day2Memory, Handed } from './story/day2-memory.ts';
import { TITLES } from './story/day2-content.ts';
import { PLACES } from './world/places.ts';
import type { Point, StoryState } from './core/events.ts';
import type { PlainCase, Talk } from './story/types.ts';
import type { Offer } from './world/interior-life.ts';

export type Today = ReturnType<typeof createToday>;
export type { SavedDay };
export { goesOn };
/** What main.ts asks of the section that is played. */
type Play = { state: StoryState; tension: number; pass(minutes: number): void; update(dt: number): void; script: { REQUESTS: Record<string, PlainCase>; DIALOGS: Record<string, Talk> } };
/** keep(): writes the save now. fade(): the picture goes dark, the change is made, the picture comes back. settle(): the weather of the hour. */
export function createToday(p: MiddayParts & AfternoonParts & { keep(): void; settle(id: string): void }) {
  /** The weather, as far as the story needs it: in winter the snow gets heavier from section to section. */
  const settle = (part: Part) => p.settle(climate.snow ? { morning: 'cloudy', midday: 'cloudy', afternoon: 'wet', evening: 'heavy' }[part] : 'cloudy');
  const whole = createWhole({
    bus: p.bus, keep: p.keep, title: (part, change) => p.fade(TITLES[part as 'midday'], () => { p.asides.clear(); change(); }),
    make(of) {
      const morning = createMorning({ ...p, bus: of('morning') }), noon = createMiddayStage({ ...p, bus: of('midday') }), afternoon = createAfternoonStage({ ...p, bus: of('afternoon') }), evening = createEveningStage({ ...p, bus: of('evening') });
      const section = noonSection(noon.story), midday = {
        ...noon, get story() { return noon.story; }, linked: true, rows: section.rows, save: section.save, get result() { return section.result; }, get log() { return section.log; },
        start(memory: Day2Memory, handed: Handed | null) { scene(() => section.start(memory, handed)); }, restore: (save: Parameters<typeof section.restore>[0]) => scene(() => section.restore(save)),
        leave() { noon.leave(); if (p.outage().on) p.outage().reset(); },
      };
      /** Midday stands in the world as the morning has left it. */
      function scene<T>(begins: () => T) { hillWorks(p); morning.yard(); noon.leave(); return begins(); }
      return { morning, midday, afternoon, evening } satisfies Record<Part, Section>;
    },
  });
  const now = () => whole.now;
  return {
    get part() { return whole.part; }, get story(): Play { return now().story as never; }, get linked() { return now().linked; },
    nameFor: (who?: string | null) => (['morning', 'midday', 'afternoon', 'evening'] as const).map((id) => (whole.sections[id].story.script.DIALOGS as Record<string, Talk>)[who ?? '']?.speaker).find(Boolean) ?? whole.sections.morning.story.nameFor(),
    /** from: only a test build begins in the middle of the day. */
    start(from: Part = 'morning', known?: Day2Memory) { if (from === 'midday') p.player.place(PLACES.kogel.x + 3, PLACES.kogel.z + 3, 0); settle(from); whole.start(from, known); },
    restore(save: SavedDay | null | undefined) { const ok = whole.restore(save); settle(whole.part); return ok; },
    focus: (own: Offer, seen: (q: Point) => number): Offer => (whole.turning ? null : now().focus(own, seen)),
    update(dt: number) { const was = whole.part; if (whole.update()) { if (was !== whole.part) settle(whole.part); now().update(dt); } },
    save: () => whole.save(),
  };
}
