// Plays midday of day two without a browser, for story-midday.test.ts. It begins with the state in which the morning has ended. The radio works as measured with the node on the hill: Mesh gets out everywhere.
import { createBus, type Bus } from '../src/core/bus.ts';
import { climate, setClimate } from '../src/core/climate.ts';
import { MORNING } from '../src/story/day2-content.ts';
import { ASKS } from '../src/story/day2-midday-content.ts';
import { createMidday, type SavedMidday, type Spot } from '../src/story/day2-midday.ts';
import type { Step } from '../src/story/guide.ts';
import { freshMemory, type Day2Memory, type Handed } from '../src/story/day2-memory.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import type { Events, OperatorId } from '../src/core/events.ts';

export type Noon = { season?: 'winter' | 'summer'; operator?: OperatorId; first?: 'water' | 'node'; niko?: 'kind' | 'stern'; begin?: 'generator' | 'rumour'; tell?: ('a' | 'b' | 'c')[]; kofler?: 'honest' | 'evasive'; hurt?: boolean; vhf?: boolean;
  /** Answers of the driver that are tried before the right one. */ detours?: boolean; /** Leaves the desk while Rudi drives. */ stray?: boolean; from?: [Day2Memory, Handed]; elapsed?: number;
  /** What the player may say himself. */ speaks?(id: string | null): boolean;
  /** The section has begun already, in a whole day. */ running?: boolean; /** Called after every step. */ each?(g: MiddayGame): void };
export type MiddayGame = ReturnType<typeof createMiddayGame>;
const AT: Record<Spot, { x: number; z: number }> = { desk: { x: 0, z: 0 }, yard: { x: 9, z: 12 }, tent: { x: -8, z: 12 }, rudi: { x: 9, z: 13 }, kofler: { x: 6, z: 12 } };
export function createMiddayGame(way: Noon = {}, on: Bus = createBus()) {
  setClimate(way.season ?? 'winter'); climate.start = MORNING[climate.season]!; // as main.ts does
  const state = { /** null: by the place, the house ends at z = 6 */ inside: null as boolean | null, ready: true, blocked: false, busy: false, signal: 1 };
  const bus = on, pos = { x: 700, z: 40 }, seen = { dialogs: [] as { id: string; speaker: string; lines: string[] }[], asides: [] as string[], said: [] as string[], goals: [] as string[], texts: [] as string[], guides: [] as NonNullable<Events['guide']>[], ends: 0, horns: 0, cuts: [] as string[], lights: [] as boolean[], logs: [] as string[] };
  let dialog: Events['dialog'] | null = null, radio: Events['radio:state'] = null!, target: Events['objective']['target'], cast: Events['midday:cast'] = null!;
  const story = createMidday({ bus, speaks: way.speaks, playerPos: () => ({ ...pos, yaw: 0 }), spot: (id) => AT[id], inside: () => state.inside ?? pos.z < 6, ready: () => state.ready, blocked: () => state.blocked, busy: () => state.busy, signal: () => state.signal, onward: () => pos.x > 100 && pos.x < 680, driver: heardLike(), route: (mode) => ({ ok: mode === 'mesh' || (mode === 'vhf' && !!way.vhf), weakest: 0.8 }) });
  bus.on('dialog', (d) => { dialog = d; seen.dialogs.push({ id: story.snapshot().modal!.id, speaker: d.speaker!, lines: d.lines }); }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; if (r.text && seen.texts.at(-1) !== r.text) seen.texts.push(r.text); });
  bus.on('objective', (o) => { target = o.target; if (seen.goals.at(-1) !== o.text) seen.goals.push(o.text); }); bus.on('midday:cast', (c) => { cast = c; }); bus.on('guide', (g) => { if (g) seen.guides.push(g); }); bus.on('midday:light', ({ on }) => { if (seen.lights.at(-1) !== on) seen.lights.push(on); });
  bus.on('aside:say', ({ lines }) => { for (const l of lines) { seen.asides.push(l.text); bus.emit('aside', { speaker: l.speaker, text: l.text, signal: false }); bus.emit('aside', { text: null }); } }); bus.on('midday:end', () => { seen.ends++; }); bus.on('midday:horn', () => { seen.horns++; }); bus.on('midday:cut', ({ text }) => { seen.cuts.push(text); pos.x = 1; pos.z = 1; }); bus.on('travel:skip', () => { pos.x = 60; }); bus.on('log:add', (l) => { seen.logs.push(l.text!); });
  return { bus, story, pos, state, seen, get dialog() { return dialog; }, set dialog(d) { dialog = d; }, get radio() { return radio; }, get target() { return target; }, get cast() { return cast; }, go(id: Spot) { Object.assign(pos, AT[id]); }, choose(id: string) { bus.emit('dialog:choice', { id }); }, tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) story.update(0.1); },
    /** The key, decided as in ui.ts. */ talk() { const does = talkKey(radio); if (!does) return false; bus.emit(does === 'call' ? 'radio:call' : 'radio:send', (does === 'call' ? {} : { messageId: radio.current! }) as never); return true; } };
}
/** As measured on the real map, see docs/day2/radio.md; guide.test.ts compares. */
export const HEARD: Record<string, number> = { fish: 0.49, underpass: 0.51, white: 0.61, golf: 0.29, 'white-again': 0.61, corner: 1, yard: 1 };
function heardLike() { let at = 'fish'; return { to(stop: string) { at = stop; }, strength: () => HEARD[at] }; }
/** What the morning has left behind: what is remembered, and the clock with the batteries. */
export const morningOf = (way: Noon): [Day2Memory, Handed] => way.from ?? [{ ...freshMemory(), first: way.first ?? 'node', niko: way.niko ?? 'kind', operator: way.operator ?? 'free' }, { clock: climate.start + (way.elapsed ?? 900) / 10, used: [], cells: { pmr: 80 } }];
/** To the end. -> what the player has chosen, as `dialog:answer` */
export function playMidday(g: MiddayGame, way: Noon = {}, save?: SavedMidday) {
  const done: string[] = [], tells = [...(way.tell ?? ['a'])]; if (save) { if (!g.story.restore(save)) throw new Error('save refused'); } else if (!way.running) g.story.start(...morningOf(way));
  for (let n = 0; n < 900; n++) {
    if (g.seen.ends) return done; way.each?.(g); const { story: s, dialog: d } = g, now = s.snapshot(), m = now.modal;
    if (d) {
      const ids = d.choices!.map((c) => c.id); let id = ids[0]; const asks = ASKS[m!.id as Step];
      if (asks) { const right = asks.answers.find((a) => a.right)!.id, wrong = ids.filter((i) => i !== right); id = way.detours && wrong.length ? wrong[0] : right; }
      else if (m!.id === 'cough') id = way.begin ?? 'generator'; else if (m!.id === 'tell' || m!.id === 'wrong') { id = tells.shift() ?? 'a'; if (!ids.includes(id)) id = 'a'; } else if (m!.id === 'koflerShop') id = way.kofler ?? 'honest'; else if (m!.id === 'shopSlow') id = way.hurt ? 'ask' : 'back'; else if (m!.id === 'path') id = 'skip';
      done.push(`${m!.id}:${id}`); g.choose(id); continue;
    }
    if (s.work) { g.go(s.state === 'unplug' ? 'tent' : 'rudi'); g.bus.emit('player:interact', { id: `d2m:${s.state}` }); g.tick(3); g.bus.emit('input:release'); continue; }
    if (s.state === 'down') { if (g.pos.x > 100) g.pos.x -= 60; else g.go('yard'); } else if (g.target) Object.assign(g.pos, { x: g.target.x, z: g.target.z });
    if (way.stray && s.state === 'drive' && now.ride?.to && !done.includes('stray')) { done.push('stray'); g.go('yard'); g.tick(12); if (g.dialog) throw new Error('he asks while nobody is at the desk'); continue; }
    if (now.key && !g.radio.busy) { const want = s.state === 'question' ? (way.vhf && way.operator === 'ham' ? 'vhf' : 'mesh') : s.state === 'cb' ? 'cb' : 'pmr'; if (now.mode !== want) { g.bus.emit('radio:mode', { mode: want }); continue; } if (g.talk()) { g.tick(2); continue; } }
    g.tick(1);
  }
  const s = g.story.snapshot(); throw new Error(`stuck in ${s.state}: ${done.slice(-10)} | ${JSON.stringify({ key: s.key, modal: s.modal, timers: s.timers, ride: s.ride, mode: s.mode, tx: s.tx })} | ${JSON.stringify(g.radio)}`);
}
