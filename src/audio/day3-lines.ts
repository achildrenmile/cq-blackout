// The sentences of day three that are spoken, in the form of voice-lines.ts. None is recorded yet: a test build shows them and stays silent.
import type { VoiceLine } from './voice-lines.ts';
import { SAY as DAWN } from '../story/day3-dawn-content.ts';
import { SAY as FORENOON } from '../story/day3-forenoon-content.ts';
import { SAY as AFTERNOON } from '../story/day3-afternoon-content.ts';
import { SAY as EVENING } from '../story/day3-evening-content.ts';
/** Ids whose recording is there. */
export const RECORDED3: string[] = [];
/** Voices that days one and two do not have, see GENDER in voice-lines.ts and GENDER2 in day2-lines.ts. */
export const GENDER3: Record<string, 'm' | 'f'> = { stromberger: 'f', resch: 'f' };
export const day3Lines = (): VoiceLine[] => Object.entries({ ...DAWN, ...FORENOON, ...AFTERNOON, ...EVENING }) /* put together in here: outside of a function the bundler keeps it in the normal game */.map(([id, { text, who, radio }]) => ({ id, text, voice: who, radio: !!radio, ...(RECORDED3.includes(id) ? {} : { pending: true }) }));
