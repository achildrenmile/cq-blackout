// Plays the evening of day two without a browser, for story-day2-evening.test.ts. The radio works as from the desk once the node on the hill is on: a text and 2 m get out, PMR does not.
import { createBus, type Bus } from '../src/core/bus.ts';
import { setClimate } from '../src/core/climate.ts';
import { createEvening, type SavedEvening } from '../src/story/day2-evening.ts';
import { STEP } from '../src/story/day2-evening-content.ts';
import { told, HOUSES } from '../src/story/day2-list.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import type { Day2Memory } from '../src/story/day2-memory.ts';
import type { Events, SheetView } from '../src/core/events.ts';

export type Way = { /** What the player may say himself. */ speaks?(id: string | null): boolean; season?: 'winter' | 'summer'; memory?: Partial<Day2Memory>; ploner?: 'petek' | 'cake'; /** What he tries when one is missing. */ tries?: ('nine' | 'ploner')[]; paul?: 'brave' | 'new'; bed?: 'now' | 'wake'; /** Writes something wrong first. */ wrong?: boolean; /** Notices that only two of number nine are here. */ sharp?: boolean; /** No text gets out from the desk. */ deaf?: boolean; /** Walks away whenever he can. */ strays?: boolean;
  /** The section has begun already, in a whole day. */ running?: boolean; /** Called after every step. */ each?(g: Game): void };
export type Game = ReturnType<typeof createGame>;
export function createGame(way: Way = {}, on: Bus = createBus()) {
  setClimate(way.season ?? 'winter'); const bus = on, pos = { x: 0, z: 0 }, seen = { said: [] as string[], toasts: [] as string[], goals: [] as string[], contacts: [] as string[], ends: 0 };
  let dialog: Events['dialog'] | null = null, radio: Events['radio:state'] = null!, sheet: SheetView | null = null;
  const story = createEvening({ bus, ...(way.speaks ? { speaks: way.speaks } : {}), route: (mode) => ({ ok: mode === 'vhf' || (mode === 'mesh' && !way.deaf), weakest: 0.8 }), playerPos: () => ({ ...pos, yaw: 0 }), desk: () => ({ x: 0, z: 0 }) });
  bus.on('dialog', (d) => { dialog = d; seen.said.push(...d.lines.map((l) => `${d.speaker}: ${l}`)); }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('toast', ({ text }) => seen.toasts.push(text));
  bus.on('objective', ({ text }) => { if (seen.goals.at(-1) !== text) seen.goals.push(text); }); bus.on('sheet', (v) => { sheet = v; }); bus.on('evening:end', () => { seen.ends++; }); bus.on('radio:contact', ({ who, mode }) => { seen.contacts.push(`${who}:${mode}`); });
  return { bus, story, seen, pos, get dialog() { return dialog; }, get radio() { return radio; }, get sheet() { return sheet; }, get id() { return story.snapshot().modal?.id ?? null; },
    choose(id: string) { bus.emit('dialog:choice', { id }); }, put(house: string, column: string) { bus.emit('sheet:put', { house, column }); }, tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) story.update(0.1); } };
}
/** The key as in ui.ts: it calls or sends, or there is nothing to do. */
export function talk(g: Game) { const does = talkKey(g.radio); if (does) g.bus.emit(does === 'call' ? 'radio:call' : 'radio:send', (does === 'call' ? {} : { messageId: g.radio.current! }) as never); return does; }
/** From the beginning, or from a save, to the end. -> what the player has done */
export function play(g: Game, way: Way = {}, save?: SavedEvening) {
  const done: string[] = [], tries = [...(way.tries ?? [])]; let slipped = false; if (save) { if (!g.story.restore(save)) throw new Error('save refused'); } else if (!way.running) g.story.start(way.memory);
  for (let n = 0; n < 400; n++) {
    if (g.seen.ends) return done; way.each?.(g); const d = g.dialog, id = g.id;
    if (d) {
      const ids = d.choices!.map((c) => c.id); if (!ids.length) throw new Error(`no answer in ${id}`);
      if (id && STEP[id]) {
        if (g.sheet?.kind !== 'list' || !g.sheet.open) throw new Error(`no list in ${id}`);
        const want = told(STEP[id]); if (way.sharp && id === 'in2') want.h9 = 'way'; const off = HOUSES.find((h) => g.sheet?.kind === 'list' && g.sheet.rows.find((r) => r.id === h)!.at !== want[h]);
        if (way.wrong && !slipped) { slipped = true; g.put('h9', 'here'); done.push('slip'); g.choose('done'); continue; } if (off) { g.put(off, want[off]); done.push(`${off}:${want[off]}`); continue; } slipped = false;
      }
      const pick = ids.find((e) => e === way.ploner || e === way.paul || e === way.bed) ?? (ids.includes('rudi') ? ids.find((e) => e === tries[0]) ?? 'rudi' : ids[0]); if (pick === tries[0]) tries.shift(); done.push(`${id}:${pick}`); g.choose(pick); continue;
    }
    const now = g.story.snapshot(); if (way.strays) g.pos.x = now.waits ? Math.max(0, g.pos.x - 10) : 40; if (now.waits) { if (!way.strays) throw new Error('somebody waits beside the player'); g.tick(0.5); continue; }
    const { call } = now, mode = call === 'seewalden' ? 'vhf' : call === 'rudi' ? 'cb' : 'mesh'; if (!g.radio.busy && g.radio.mode !== mode) g.bus.emit('radio:mode', { mode }); else if (!g.radio.busy) talk(g); g.tick(1);
  }
  throw new Error(`stuck in ${g.story.state} ${g.id}: ${done.slice(-8)} | ${JSON.stringify(g.radio)}`);
}
