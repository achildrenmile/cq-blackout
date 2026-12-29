// The third day as a whole, without DOM and three.js: its four sections, joined by the code of day two (day2-whole.ts). One save for the day, a reload anywhere, and no section hears the others.
import { createDayOf, goesOnIn, type Plan, type SavedDay, type Section } from './day2-whole.ts';
import { memory3Of, PARTS3, type Day3Memory, type Part3 } from './day3-memory.ts';

export type Section3 = Section<Day3Memory>;
export type SavedDay3 = SavedDay<3, Part3, Day3Memory>;
const DAY_THREE: Plan<3, Part3, Day3Memory> = { day: 3, parts: PARTS3, memoryOf: (data) => memory3Of(data), ended(bus, part, then) { bus.on('day3:end', (e) => { if (e.part === part) then(); }); } };
/** Can the day go on from this? The one check for the menu and for the game. */
export const goesOn3 = (save: unknown): save is SavedDay3 => goesOnIn(DAY_THREE, save);
export const createWhole3 = <S extends Record<Part3, Section3>>(joint: Parameters<typeof createDayOf<3, Part3, Day3Memory, S>>[1]) => createDayOf(DAY_THREE, joint);
