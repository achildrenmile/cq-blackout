// The sentences of day three that are spoken, in the form of voice-lines.ts. What is not recorded, or has changed since, is `pending`: it is shown and stays silent. The recordings lie in public/voice/ (tools/voice/README.md).
import type { VoiceLine } from './voice-lines.ts';
import { phonetic } from '../radio/callsigns.ts';
import { RECORDED3 } from './day3-recorded.ts';
import { SAY as DAWN } from '../story/day3-dawn-content.ts';
import { SAY as FORENOON } from '../story/day3-forenoon-content.ts';
import { SAY as AFTERNOON } from '../story/day3-afternoon-content.ts';
import { SAY as EVENING } from '../story/day3-evening-content.ts';
export { RECORDED3 };
/** Voices that days one and two do not have, see GENDER in voice-lines.ts and GENDER2 in day2-lines.ts. */
export const GENDER3: Record<string, 'm' | 'f'> = { stromberger: 'f', resch: 'f' };
export const day3Lines = (): VoiceLine[] => Object.entries({ ...DAWN, ...FORENOON, ...AFTERNOON, ...EVENING }) /* put together in here: outside of a function the bundler keeps it in the normal game */.map(([id, { text, who, radio }]) => ({ id, text, voice: who, radio: !!radio, ...(phonetic(text) === text ? {} : { say: phonetic(text) }), ...(RECORDED3.includes(id) ? {} : { pending: true }) }));
