// All the words around the sayings of days two and three (src/story/saying.ts), one file for each part of a day. Only for recognising, nobody reads them. Not part of the page: speech.ts loads them.
import type { Sayings } from '../understand.ts';
import { SAYINGS as MORNING } from './day2-morning.ts';
import { SAYINGS as MIDDAY } from './day2-midday.ts';
import { SAYINGS as AFTERNOON } from './day2-afternoon.ts';
import { SAYINGS as EVENING } from './day2-evening.ts';
import { SAYINGS as DAWN } from './day3-dawn.ts';
import { SAYINGS as FORENOON } from './day3-forenoon.ts';
import { SAYINGS as AFTERNOON3 } from './day3-afternoon.ts';
import { SAYINGS as EVENING3 } from './day3-evening.ts';
export const PARTS: Record<string, Sayings> = { 'd2d-': MORNING, 'd2m-': MIDDAY, 'd2a-': AFTERNOON, 'd2e-': EVENING, 'd3d-': DAWN, 'd3m-': FORENOON, 'd3a-': AFTERNOON3, 'd3e-': EVENING3 }; // how the ids of a part begin
export const SAYINGS: Sayings = Object.assign({}, ...Object.values(PARTS));
