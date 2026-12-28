// Day three, section 3, afternoon, "Der Zeiger": what happens, without DOM and three.js. Texts: day3-afternoon-content.ts. Clock, radio, windows, save: day3-section.ts.
// PLACEHOLDER with one goal and one window; it shows work with the hands, somewhere outdoors. Whoever builds the section replaces what stands in story().
import { BEGINS, DIALOGS, GOALS, HOLD, PLACES, SAY } from './day3-afternoon-content.ts';
import { createSection, type SectionApi } from './day3-section.ts';

/** One name for each scene; it begins with the name of the section. */
export type AfternoonState3 = 'afternoon-hold';
export type AfternoonAction3 = 'done';
export type AfternoonSpot = keyof typeof PLACES;
/** What only this section needs in its save. */
export type AfternoonOwn = { held: boolean };

export const createAfternoon3 = (api: SectionApi<AfternoonSpot>) => createSection({
  part: 'afternoon', states: ['afternoon-hold'] satisfies AfternoonState3[], begins: BEGINS, tension: { 'afternoon-hold': 0.1 }, dialogs: DIALOGS, say: SAY, places: PLACES,
  /** Who speaks in person stands there. */ person: {}, own: () => ({ held: false }),
  story: (kit) => ({
    begin() { kit.enter('afternoon-hold'); },
    goals: { 'afternoon-hold': () => ({ text: GOALS['afternoon-hold'], at: 'hut' }) },
    /** Something to hold with the action key, until it is done. */
    job: () => (kit.s.own.held ? null : { text: HOLD, at: 'hut', seconds: 1.2, done() { kit.s.own.held = true; kit.say('still'); } }),
    actions: { done() { kit.end(); } },
  }),
}, api);
