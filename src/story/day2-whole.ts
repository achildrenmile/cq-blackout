// The second day as a whole, without DOM and three.js: morning, midday, afternoon, evening. Which section is played, what one hands to the next, and the one save of the day.
// Each section hears the game only while it is played (gate), so none has to know of the others.
// Another day is joined by the same code: it brings a Plan of its own and calls createDayOf (day three: story/day3-whole.ts).
import type { Bus, Listener } from '../core/bus.ts';
import type { EventName, Events } from '../core/events.ts';
import { memoryOf, type Day2Memory, type Handed } from './day2-memory.ts';

export type Part = 'morning' | 'midday' | 'afternoon' | 'evening';
export const PARTS: Part[] = ['morning', 'midday', 'afternoon', 'evening'];
export const isPart = (id: unknown): id is Part => PARTS.includes(id as Part);
/** What a section says at its end. */
export type Result<M = Day2Memory> = { memory: M; handed: Handed };
type Row = Events['log:add'];
/** One section. log: its rows as it saves them; rows: the same in the language of today. */
export type Section<M = Day2Memory> = { start(memory: M, handed: Handed | null): void; restore(save: never): boolean; save(): object; leave(): void; readonly result: Result<M>; readonly log: unknown[]; rows(log: never): Row[] };
/** v 1 were the saves of the single sections. story: the section as it saves itself, null: it has not begun. past: the rows of the sections before. */
export type SavedDay<D extends number = 2, P extends string = Part, M = Day2Memory> = { v: 2; day: D; part: P; memory: M; handed: Handed | null; past: Partial<Record<P, unknown[]>>; story: object | null };
/** What one day has of its own. ended: calls `then` whenever this section says that it is over. */
export type Plan<D extends number, P extends string, M> = { day: D; parts: readonly P[]; memoryOf(data?: object | null): M; ended(bus: Bus, part: P, then: () => void): void };
const DAY_TWO: Plan<2, Part, Day2Memory> = { day: 2, parts: PARTS, memoryOf: (data) => memoryOf(data), ended(bus, part, then) { bus.on(`${part}:end` as 'morning:end', then); } };
/** Can the day go on from this? The one check for the menu and for the game. */
export function goesOnIn<D extends number, P extends string, M>({ day, parts }: Plan<D, P, M>, save: unknown): save is SavedDay<D, P, M> { const s = save as Partial<SavedDay<D, P, M>> | null | undefined; return s?.v === 2 && s.day === day && parts.includes(s.part as P) && typeof s.memory === 'object' && (s.story === null ? s.part !== parts[0] : typeof s.story === 'object'); }
export const goesOn = (save: unknown): save is SavedDay => goesOnIn(DAY_TWO, save);

/** The same bus, but what is registered here is silent while active() is false. drop: what is not passed on from here. */
export function gate(bus: Bus, active: () => boolean, drop: (type: EventName) => boolean = () => false): Bus {
  const gated = new Map<unknown, unknown>(), of = <K extends EventName>(fn: Listener<K>) => { if (!gated.has(fn)) gated.set(fn, ((data) => { if (active()) fn(data); }) as Listener<K>); return gated.get(fn) as Listener<K>; };
  return { on: (type, fn) => bus.on(type, of(fn)), off: (type, fn) => bus.off(type, of(fn)), emit(type, ...data) { if (!drop(type)) bus.emit(type, ...data); } };
}
/** make: builds each section on its own bus. title: the black picture between two of them; `change` runs in the dark. keep: writes the save now. */
type Joint<P extends string, S> = { bus: Bus; make(of: (part: P) => Bus): S; title(part: P, change: () => void): void; keep(): void };
export const createWhole = <S extends Record<Part, Section>>(joint: Joint<Part, S>) => createDayOf(DAY_TWO, joint);
export function createDayOf<D extends number, P extends string, M, S extends Record<P, Section<M>>>(plan: Plan<D, P, M>, { bus, make, title, keep }: Joint<P, S>) {
  type Saved = SavedDay<D, P, M>; const { parts: PARTS, memoryOf } = plan;
  let part: P = PARTS[0], next = false, turning = false, memory = memoryOf(), handed: Handed | null = null, past: Saved['past'] = {};
  const sections = make((id) => gate(bus, () => part === id, (type) => type === 'log:reset')), now = (): S[P] => sections[part]; // the radio diary goes through the whole day
  /** Nothing of the section before stays on the screen or in the world. */
  function change(to: P) { now().leave(); for (const type of ['dialog:close'] as const) bus.emit(type, {}); for (const type of ['work', 'seek', 'cover', 'sheet', 'guide'] as const) bus.emit(type, null); part = to; }
  for (const [i, id] of PARTS.entries()) if (PARTS[i + 1]) plan.ended(bus, id, () => { // the next one is certain, and saved, before the picture goes dark
    if (part !== id || next) return; ({ memory, handed } = now().result); past[id] = now().log; next = true; keep();
  });
  const following = () => PARTS[PARTS.indexOf(part) + 1];
  /** Not at once: the same key press would reach the next section too. */
  function turn() { if (!next || turning) return; turning = true; const to = following(); title(to, () => { turning = false; if (!next) return; next = false; change(to); now().start(memory, handed); keep(); }); }
  function clear() { next = turning = false; memory = memoryOf(); handed = null; past = {}; bus.emit('log:reset', {}); }
  return {
    sections, get part() { return part; }, get now() { return now(); }, /** Between two sections. */ get turning() { return next; },
    /** from: a test build can begin in the middle. */
    start(from: P = PARTS[0], known?: M, before: Handed | null = null) { clear(); memory = memoryOf(known as object | undefined); handed = before; change(from); now().start(memory, handed); },
    restore(save: unknown) {
      if (!goesOnIn(plan, save)) return false; clear(); memory = memoryOf(save.memory as object); handed = save.handed; past = { ...save.past }; const at = save.story ? save.part : PARTS[PARTS.indexOf(save.part) - 1]; change(at);
      for (const id of PARTS) for (const row of (Array.isArray(past[id]) && sections[id].rows(past[id] as never)) || []) bus.emit('log:add', row);
      if (save.story) { if (!now().restore(save.story as never)) now().start(memory, handed); return true; } /* a damaged section begins again, the day before it is kept */ next = true; return true; // it was closed while the picture was dark
    },
    /** true: the section is played. */
    update() { turn(); return !next; },
    save: (): Saved => { const p = next ? following() : part; return { v: 2, day: plan.day, part: p, memory, handed, past, story: next ? null : now().save() }; },
  };
}
