// Day three, section 2, late morning, "Noch einmal": all texts, no logic (that is in day3-forenoon.ts). docs/day3/script.md tells the scenes in order.
// PLACEHOLDER: every sentence that begins with "Platzhalter" goes when the section is built. The title, the clock and the music are meant.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md).
import type { BySeason } from './day3-section.ts';
import type { ForenoonAction3, ForenoonState } from './day3-forenoon.ts';
import type { Bed } from '../audio/music.ts';
import type { Line } from './day2-content.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, Vormittag';
/** The clock when the section begins, in minutes. */
export const BEGINS: BySeason<number> = { winter: 8 * 60 + 30, summer: 7 * 60 };
export const MUSIC: Record<ForenoonState, Bed> = { 'forenoon-call': ['dark', 0.24] };
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {};
/** lines: names of SAY, or a text that is only read. */
export const DIALOGS = {
  linden: { speaker: 'Platzhalter, über Funk', role: 'radio-call', lines: ['Platzhalter: Was ist mit dem Lindenviertel?'], choices: [{ id: 'honest', label: 'Platzhalter: Keine Antwort.', do: 'honest' }, { id: 'guess', label: 'Platzhalter: Wird schon passen.', do: 'guess' }] },
} satisfies Record<string, Talk<ForenoonAction3>>;
export const GOALS: Record<ForenoonState, string> = { 'forenoon-call': 'Platzhalter: Ruf die Viertel über PMR' };
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = { desk: { indoors: true, name: 'Platzhalter: Funktisch', go: 'Platzhalter: Geh zu Jakob' } };
/** The talk key is the next step: what the panel says, and what the player says. */
export const KEY = { hint: 'Platzhalter: Nimm PMR und ruf.', says: 'Platzhalter: „An alle von Funkbrücke 7.“' };
