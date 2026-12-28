// Day three, section 1, early morning, "Es leuchtet": what happens, without DOM and three.js. Texts: day3-dawn-content.ts. Clock, radio, windows, save: day3-section.ts.
// PLACEHOLDER with one goal and one window; it shows a window in person. Whoever builds the section replaces what stands in story().
import { BEGINS, DIALOGS, GOALS, PLACES, SAY } from './day3-dawn-content.ts';
import { createSection, type SectionApi } from './day3-section.ts';

/** One name for each scene; it begins with the name of the section. */
export type DawnState = 'dawn-glow';
export type DawnAction3 = 'told' | 'eight' | 'quiet';
export type DawnSpot = keyof typeof PLACES;

export const createDawn = (api: SectionApi<DawnSpot>) => createSection({
  part: 'dawn', states: ['dawn-glow'] satisfies DawnState[], begins: BEGINS, tension: { 'dawn-glow': 0.1 }, dialogs: DIALOGS, say: SAY, places: PLACES,
  /** Who speaks in person stands there. */ person: { wake: 'desk' }, own: () => ({}),
  story: (kit) => ({
    begin() { kit.enter('dawn-glow'); kit.say('wake'); },
    goals: { 'dawn-glow': () => ({ text: GOALS['dawn-glow'], at: 'desk' }) },
    actions: { told() { kit.s.memory.dawn.news = 'true'; kit.end(); }, eight() { kit.s.memory.dawn.news = 'eight'; kit.end(); }, quiet() { kit.s.memory.dawn.news = 'quiet'; kit.end(); } },
  }),
}, api);
