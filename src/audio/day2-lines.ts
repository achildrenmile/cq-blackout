// The sentences of day two that are spoken, in the form of voice-lines.ts. What is not recorded, or has changed since, is `pending`: it is shown and stays silent, and test/day2-hidden.test.ts does not let it out.
import type { VoiceLine } from './voice-lines.ts';
import { SAY as MORNING } from '../story/day2-content.ts';
import { SAY as MIDDAY, WEAK } from '../story/day2-midday-content.ts';
import { SAY as AFTERNOON } from '../story/day2-afternoon-content.ts';
import { SAY as EVENING } from '../story/day2-evening-content.ts';
import { garble } from '../radio/band.ts';
import { phonetic } from '../radio/callsigns.ts';
import { RECORDED } from './day2-recorded.ts';
export { RECORDED };
/** Voices that day one does not have, see GENDER in voice-lines.ts. */
export const GENDER2: Record<string, 'm' | 'f'> = { niko: 'm', kofler: 'f', brandstaetter: 'm', rudi: 'm' };
const TORN = 0.8; // as much of the voice is torn off as letters are missing with WEAK, about every sixth
export const day2Lines = (): VoiceLine[] => Object.entries({ ...MORNING, ...MIDDAY, ...AFTERNOON, ...EVENING }) /* put together in here: outside of a function the bundler keeps it in the normal game */.map(([id, { text, who, radio, weak }]: [string, { text: string; who: string; radio?: boolean; weak?: boolean }]) => ({ id, text, voice: who, radio: !!radio, ...(weak ? { shown: garble(text, WEAK), quality: TORN } : {}), ...(phonetic(text) === text ? {} : { say: phonetic(text) }), ...(RECORDED.includes(id) ? {} : { pending: true }) }));
