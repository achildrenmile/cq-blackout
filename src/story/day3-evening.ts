// Day three, section 4, evening, "Null": what happens, without DOM and three.js. Texts: day3-evening-content.ts. Clock, radio, windows, save: day3-section.ts.
// PLACEHOLDER with one goal and one window; it shows choices that come from the story (pick), and the end of the day. Whoever builds the section replaces what stands in story().
import { BEGINS, DIALOGS, GOALS, LABELS, PLACES, SAY } from './day3-evening-content.ts';
import { createSection, type SectionApi } from './day3-section.ts';

/** One name for each scene; it begins with the name of the section. */
export type EveningState3 = 'evening-zero';
export type EveningAction3 = 'none';
export type EveningSpot = keyof typeof PLACES;
/** Where the radio can go, see ANSWERS in day3-memory.ts. */
const WHERE = ['charger', 'pocket', 'bedside'] as const;

export const createEvening3 = (api: SectionApi<EveningSpot>) => createSection({
  part: 'evening', states: ['evening-zero'] satisfies EveningState3[], begins: BEGINS, tension: { 'evening-zero': 0.1 }, dialogs: DIALOGS, say: SAY, places: PLACES,
  /** Who speaks in person stands there. */ person: {}, own: () => ({}),
  story: (kit) => ({
    begin() { kit.enter('evening-zero'); kit.say('radio'); },
    goals: { 'evening-zero': () => ({ text: GOALS['evening-zero'] }) },
    /** Choices that are not written in the window. */
    picks: () => WHERE.map((id) => ({ id, label: LABELS[id] })), picked(_, id) { const at = WHERE.find((w) => w === id); if (at) kit.s.memory.evening.radio = at; kit.end(); },
    actions: { none() {} },
  }),
}, api);
