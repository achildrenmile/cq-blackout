// The one new task of the evening of day two: a sheet of paper with four houses, fourteen people and three columns. Pure logic, no texts: those are in day2-evening-content.ts.
// A house is moved as a whole. Every entry can be changed again at any time, and nothing here can be lost.
export type House = 'h3' | 'h5' | 'h9' | 'h11';
/** Still up there, on the way, arrived. */
export type Column = 'up' | 'way' | 'here';
export type Sheet = Record<House, Column>;
/** The messages, in this order. in1, in2: people come through the door. */
export type Step = 'm3' | 'm11' | 'm5' | 'm9' | 'in1' | 'in2';
export const HOUSES: House[] = ['h3', 'h5', 'h9', 'h11'], COLUMNS: Column[] = ['up', 'way', 'here'], STEPS: Step[] = ['m3', 'm11', 'm5', 'm9', 'in1', 'in2'];
export const PEOPLE: Record<House, number> = { h3: 4, h5: 1, h9: 3, h11: 6 };
export const isHouse = (id: string): id is House => (HOUSES as string[]).includes(id), isColumn = (id: string): id is Column => (COLUMNS as string[]).includes(id);
const NEWS: Record<Step, Partial<Sheet>> = { m3: { h3: 'way' }, m11: { h11: 'way' }, m5: { h5: 'way' }, m9: { h9: 'way' }, in1: { h3: 'here', h11: 'here' }, in2: { h5: 'here', h9: 'here' } };
export const freshSheet = (): Sheet => ({ h3: 'up', h5: 'up', h9: 'up', h11: 'up' });
/** What the sheet says when everything up to this message has been written down. */
export const told = (step: Step): Sheet => Object.assign(freshSheet(), ...STEPS.slice(0, STEPS.indexOf(step) + 1).map((s) => NEWS[s]));
/** The first house that does not fit, or null. Whoever notices that only two of number nine have come in is right to leave the house on the way. */
export const wrongAt = (sheet: Sheet, step: Step): House | null => { const right = told(step); return HOUSES.find((h) => sheet[h] !== right[h] && !(step === 'in2' && h === 'h9' && sheet[h] === 'way')) ?? null; };
export const sums = (sheet: Sheet): Record<Column, number> => { const n = { up: 0, way: 0, here: 0 }; for (const h of HOUSES) n[sheet[h]] += PEOPLE[h]; return n; };
/** From a save: whatever is missing or unknown stands where it began. */
export const sheetOf = (data?: { [H in House]?: unknown } | null): Sheet => Object.fromEntries(HOUSES.map((h) => [h, isColumn(String(data?.[h])) ? data![h] : 'up'])) as Sheet;
