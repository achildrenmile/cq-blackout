// Day three, section 2, late morning, "Noch einmal": what happens, without DOM and three.js. Texts: day3-forenoon-content.ts. Clock, radio, windows, save: day3-section.ts.
// PLACEHOLDER with one goal and one window; it shows the talk key as the next step, and what only this section needs (own). Whoever builds the section replaces what stands in story().
import { BEGINS, DIALOGS, GOALS, KEY, PLACES, SAY } from './day3-forenoon-content.ts';
import { createSection, type SectionApi } from './day3-section.ts';

/** One name for each scene; it begins with the name of the section. */
export type ForenoonState = 'forenoon-call';
export type ForenoonAction3 = 'honest' | 'guess';
export type ForenoonSpot = keyof typeof PLACES;
/** What only this section needs in its save. */
export type ForenoonOwn = { called: boolean };

export const createForenoon = (api: SectionApi<ForenoonSpot>) => createSection({
  part: 'forenoon', states: ['forenoon-call'] satisfies ForenoonState[], begins: BEGINS, tension: { 'forenoon-call': 0.1 }, dialogs: DIALOGS, say: SAY, places: PLACES,
  /** Who speaks in person stands there. */ person: {}, own: () => ({ called: false }),
  story: (kit) => ({
    begin() { kit.enter('forenoon-call'); },
    goals: { 'forenoon-call': () => ({ text: GOALS['forenoon-call'] }) },
    /** Until the call was heard the talk key is the next step, on PMR. */
    key: () => (kit.s.own.called ? null : KEY),
    hailed(mode) { if (mode !== 'pmr' || kit.s.own.called) return false; kit.s.own.called = true; kit.say('linden'); return true; },
    actions: { honest() { kit.s.memory.forenoon.linden = 'honest'; kit.end(); }, guess() { kit.s.memory.forenoon.linden = 'guess'; kit.end(); } },
  }),
}, api);
