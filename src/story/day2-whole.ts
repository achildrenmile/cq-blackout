// The second day as a whole, without DOM and three.js: morning, midday, afternoon, evening. Which section is played, what one hands to the next, and the one save of the day.
// Each section hears the game only while it is played (gate), so none has to know of the others.
import type { Bus, Listener } from '../core/bus.ts';
import type { EventName, Events } from '../core/events.ts';
import { climate } from '../core/climate.ts';
import { handOver, memoryOf, type Day2Memory, type Handed } from './day2-memory.ts';
import { LOG } from './day2-midday-content.ts';
import type { Midday, SavedMidday } from './day2-midday.ts';
import type { Shared } from './exchange.ts';

export type Part = 'morning' | 'midday' | 'afternoon' | 'evening';
export const PARTS: Part[] = ['morning', 'midday', 'afternoon', 'evening'];
export const isPart = (id: unknown): id is Part => PARTS.includes(id as Part);
/** What a section says at its end. */
export type Result = { memory: Day2Memory; handed: Handed };
type Row = Events['log:add'];
/** One section. log: its rows as it saves them; rows: the same in the language of today. */
export type Section = { start(memory: Day2Memory, handed: Handed | null): void; restore(save: never): boolean; save(): object; leave(): void; readonly result: Result; readonly log: unknown[]; rows(log: never): Row[] };
/** v 1 were the saves of the single sections. story: the section as it saves itself, null: it has not begun. past: the rows of the sections before. */
export type SavedDay = { v: 2; day: 2; part: Part; memory: Day2Memory; handed: Handed | null; past: Partial<Record<Part, unknown[]>>; story: object | null };
/** Can the day go on from this? The one check for the menu and for the game. */
export const goesOn = (save: unknown): save is SavedDay => { const s = save as Partial<SavedDay> | null | undefined; return s?.v === 2 && s.day === 2 && isPart(s.part) && typeof s.memory === 'object' && (s.story === null ? s.part !== 'morning' : typeof s.story === 'object'); };

/** Midday still begins with the last state of the morning and gives back `remembered`: here it gets the shape of the others. */
export function noonSection(noon: Midday) {
  let known: Day2Memory = memoryOf();
  return {
    start(m: Day2Memory, handed: Handed | null) { known = m; noon.start({ v: 1, day: 2, state: 'pause', first: m.first, niko: m.niko, operator: m.operator, elapsed: ((handed?.clock ?? climate.start + 90) - climate.start) * 10, battery: handed?.battery ?? 100, cells: handed?.cells ?? {}, used: handed?.used ?? [] }); },
    restore(save: SavedMidday & { known: Day2Memory }) { known = memoryOf(save.known); return noon.restore(save); }, save: () => ({ ...noon.snapshot(), known }),
    get result(): Result { const s = noon.snapshot(), { first, niko, rumour, light, kofler } = noon.remembered!; return { memory: { ...known, first, niko, rumour, light, kofler }, handed: handOver(s as Shared, s.shift) }; },
    get log() { return noon.snapshot().notes ?? []; }, rows: (notes: { time: string; id: keyof typeof LOG }[]): Row[] => notes.filter((n) => Object.hasOwn(LOG, n.id)).map(({ time, id }) => ({ time, ...LOG[id] })),
  };
}

/** The same bus, but what is registered here is silent while active() is false. drop: what is not passed on from here. */
export function gate(bus: Bus, active: () => boolean, drop: (type: EventName) => boolean = () => false): Bus {
  const gated = new Map<unknown, unknown>(), of = <K extends EventName>(fn: Listener<K>) => { if (!gated.has(fn)) gated.set(fn, ((data) => { if (active()) fn(data); }) as Listener<K>); return gated.get(fn) as Listener<K>; };
  return { on: (type, fn) => bus.on(type, of(fn)), off: (type, fn) => bus.off(type, of(fn)), emit(type, ...data) { if (!drop(type)) bus.emit(type, ...data); } };
}
/** make: builds each section on its own bus. title: the black picture between two of them; `change` runs in the dark. keep: writes the save now. */
export function createWhole<S extends Record<Part, Section>>({ bus, make, title, keep }: { bus: Bus; make(of: (part: Part) => Bus): S; title(part: Part, change: () => void): void; keep(): void }) {
  let part: Part = 'morning', next = false, turning = false, memory = memoryOf(), handed: Handed | null = null, past: SavedDay['past'] = {};
  const sections = make((id) => gate(bus, () => part === id, (type) => type === 'log:reset')), now = (): S[Part] => sections[part]; // the radio diary goes through the whole day
  /** Nothing of the section before stays on the screen or in the world. */
  function change(to: Part) { now().leave(); for (const type of ['dialog:close'] as const) bus.emit(type, {}); for (const type of ['work', 'seek', 'cover', 'sheet', 'guide'] as const) bus.emit(type, null); part = to; }
  for (const [i, id] of PARTS.entries()) if (PARTS[i + 1]) bus.on(`${id}:end` as 'morning:end', () => { // the next one is certain, and saved, before the picture goes dark
    if (part !== id || next) return; ({ memory, handed } = now().result); past[id] = now().log; next = true; keep();
  });
  const following = () => PARTS[PARTS.indexOf(part) + 1];
  /** Not at once: the same key press would reach the next section too. */
  function turn() { if (!next || turning) return; turning = true; const to = following(); title(to, () => { turning = false; if (!next) return; next = false; change(to); now().start(memory, handed); keep(); }); }
  function clear() { next = turning = false; memory = memoryOf(); handed = null; past = {}; bus.emit('log:reset', {}); }
  return {
    sections, get part() { return part; }, get now() { return now(); }, /** Between two sections. */ get turning() { return next; },
    /** from: a test build can begin in the middle. */
    start(from: Part = 'morning', known?: Day2Memory) { clear(); change(from); now().start(memoryOf(known), null); },
    restore(save: unknown) {
      if (!goesOn(save)) return false; clear(); memory = memoryOf(save.memory); handed = save.handed; past = { ...save.past }; const at = save.story ? save.part : PARTS[PARTS.indexOf(save.part) - 1]; change(at);
      for (const id of PARTS) for (const row of (Array.isArray(past[id]) && sections[id].rows(past[id] as never)) || []) bus.emit('log:add', row);
      if (save.story) return now().restore(save.story as never); next = true; return true; // it was closed while the picture was dark
    },
    /** true: the section is played. */
    update() { turn(); return !next; },
    save: (): SavedDay => { const p = next ? following() : part; return { v: 2, day: 2, part: p, memory, handed, past, story: next ? null : now().save() }; },
  };
}
