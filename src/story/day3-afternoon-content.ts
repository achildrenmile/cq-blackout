// Day three, section 3, afternoon, "Der Zeiger": all texts, no logic (that is in day3-afternoon.ts). docs/day3/script.md tells the scenes in order.
// PLACEHOLDER: every sentence that begins with "Platzhalter" goes when the section is built. The title, the clock and the music are meant.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md).
import type { BySeason } from './day3-section.ts';
import type { AfternoonAction3, AfternoonState3 } from './day3-afternoon.ts';
import type { Bed } from '../audio/music.ts';
import type { Line } from './day2-content.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, Nachmittag';
/** The clock when the section begins, in minutes. */
export const BEGINS: BySeason<number> = { winter: 15 * 60 + 15, summer: 17 * 60 };
export const MUSIC: Record<AfternoonState3, Bed> = { 'afternoon-hold': ['dark', 0.22] };
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {};
/** lines: names of SAY, or a text that is only read. */
export const DIALOGS = {
  still: { speaker: 'Platzhalter: Zeiger', role: 'notice', lines: ['Platzhalter: Der Zeiger steht ruhig.'], choices: [{ id: 'ok', label: 'Platzhalter: Weiter', do: 'done' }] },
} satisfies Record<string, Talk<AfternoonAction3>>;
export const GOALS: Record<AfternoonState3, string> = { 'afternoon-hold': 'Platzhalter: Halt den Schalter' };
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = { hut: { indoors: false, name: 'Platzhalter: Trafohaus', go: 'Platzhalter: Geh zum Trafohaus' } };
export const HOLD = 'Platzhalter: Schalter halten';
