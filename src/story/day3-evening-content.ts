// Day three, section 4, evening, "Null": all texts, no logic (that is in day3-evening.ts). docs/day3/script.md tells the scenes in order.
// PLACEHOLDER: every sentence that begins with "Platzhalter" goes when the section is built. The title, the clock and the music are meant.
// At the top level only plain values: no spread, no property of another object, no call. Otherwise the normal build keeps the texts (docs/day3/technical-plan.md).
import type { BySeason } from './day3-section.ts';
import type { EveningAction3, EveningState3 } from './day3-evening.ts';
import type { Bed } from '../audio/music.ts';
import type { Line } from './day2-content.ts';
import type { Talk } from './types.ts';

/** On the black picture before the section. */
export const TITLE = 'Tag 3, Abend';
/** The clock when the section begins, in minutes. */
export const BEGINS: BySeason<number> = { winter: 17 * 60 + 45, summer: 21 * 60 + 15 };
export const MUSIC: Record<EveningState3, Bed> = { 'evening-zero': ['hope', 0.3] };
/** Every spoken line under the name of its recording. */
export const SAY: Record<string, Line> = {};
/** lines: names of SAY, or a text that is only read. */
export const DIALOGS = {
  radio: { speaker: 'Platzhalter: Ende', role: 'notice', lines: ['Platzhalter: Wohin mit dem Funkgerät?'], pick: true },
} satisfies Record<string, Talk<EveningAction3>>;
export const GOALS: Record<EveningState3, string> = { 'evening-zero': 'Platzhalter: Bring den Tag zu Ende' };
/** name: on the pin. go: the goal while somebody waits there. */
export const PLACES = { desk: { indoors: true, name: 'Platzhalter: Funktisch', go: 'Platzhalter: Geh zu Jakob' } };
export const LABELS = { charger: 'Platzhalter: ins Ladegerät', pocket: 'Platzhalter: in die Jackentasche', bedside: 'Platzhalter: aufs Nachtkastl' };
