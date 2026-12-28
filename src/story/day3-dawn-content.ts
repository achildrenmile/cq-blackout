// Day three, section 1, early morning, "Es leuchtet": all texts, no logic (that is in day3-dawn.ts). docs/day3/script.md tells the scenes in order.
// PLACEHOLDER: every sentence that begins with "Platzhalter" goes when the section is built. The title, the clock and the music are meant.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md).
import type { BySeason } from './day3-section.ts';
import type { DawnAction3, DawnState } from './day3-dawn.ts';
import type { Bed } from '../audio/music.ts';
import type { Line } from './day2-content.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, früh am Morgen';
/** The clock when the section begins, in minutes. */
export const BEGINS: BySeason<number> = { winter: 6 * 60 + 15, summer: 4 * 60 + 15 };
export const MUSIC: Record<DawnState, Bed> = { 'dawn-glow': ['dark', 0.2] };
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {};
/** lines: names of SAY, or a text that is only read. */
export const DIALOGS = {
  wake: { speaker: 'Jakob', role: 'helper', lines: ['Platzhalter: Hinter dem Berg leuchtet es. Wann kommen wir dran?'], choices: [{ id: 'true', label: 'Platzhalter: Das weiß keiner.', do: 'told' }, { id: 'eight', label: 'Platzhalter: Um acht.', do: 'eight' }, { id: 'quiet', label: 'Platzhalter: Nichts sagen.', do: 'quiet' }] },
} satisfies Record<string, Talk<DawnAction3>>;
export const GOALS: Record<DawnState, string> = { 'dawn-glow': 'Platzhalter: Hör Jakob am Funktisch zu' };
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = { desk: { indoors: true, name: 'Platzhalter: Funktisch', go: 'Platzhalter: Geh zu Jakob' } };
