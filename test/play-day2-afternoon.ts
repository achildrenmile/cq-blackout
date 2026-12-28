// Plays the afternoon of day two without a browser, for story-day2-afternoon.test.ts. The keys are pressed as ui.ts decides it (talkKey), and only what is offered can be chosen.
import { createBus, type Bus } from '../src/core/bus.ts';
import { setClimate } from '../src/core/climate.ts';
import { createWest } from '../src/world/day2-west.ts';
import { city, coverAt, terrain } from './real-map.ts';
import { createAfternoon, type NikoPlace, type OwnPlace, type SavedAfternoon, type Teller } from '../src/story/day2-afternoon.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import type { Day2Memory } from '../src/story/day2-memory.ts';
import type { CoverView, Events } from '../src/core/events.ts';

export type Way = { season?: 'winter' | 'summer'; memory?: Partial<Day2Memory>; ham?: boolean; mine?: OwnPlace; niko?: NikoPlace; /** Where one node goes when it can be moved; not given: it stays. */ move?: OwnPlace | NikoPlace; order?: Teller[]; toni?: boolean; leak2?: boolean; praise?: boolean; again?: boolean; walk?: boolean; hail?: boolean; /** The mesh does not get through. */ dead?: boolean;
  /** The world never says that the player has been moved. */ mute?: boolean; /** The section has begun already, in a whole day. */ running?: boolean; /** Called after every step. */ each?(g: Game): void };
export type Game = ReturnType<typeof createGame>;
export const WEST = createWest({ data: city, heightAt: terrain.heightAt, coverAt, buildingHeightAt: city.heightAt });
export const SPOTS: Record<'jakob' | OwnPlace, number> = { jakob: 0, sonnwendhof: 140, schuldach: 420, bruecke: 570 };
export function createGame(way: Way = {}, on: Bus = createBus()) {
  setClimate(way.season ?? 'winter');
  const bus = on, pos = { x: 15, z: 0 }, seen = { said: [] as string[], windows: [] as string[], toasts: [] as string[], goals: [] as string[], keys: [] as string[], ends: 0, dispatched: 0, cuts: 0 }, late: (() => void)[] = [];
  let dialog: Events['dialog'] | null = null, cover: CoverView | null = null, radio: Events['radio:state'] = null!, work: Events['work'] = null;
  const story = createAfternoon({
    bus, reach: WEST, playerPos: () => ({ ...pos, yaw: 0 }), spot: (id) => ({ x: SPOTS[id], z: 0 }), onward: () => Math.abs(pos.x - SPOTS[story.place ?? 'jakob']) > 190, signal: () => (pos.x < 450 ? 0.8 : 0.05),
    route: (mode) => ({ ok: mode === 'mesh' ? !way.dead : mode === 'vhf', weakest: 0.7 }),
  });
  bus.on('dialog', (d) => { dialog = d; seen.windows.push(d.speaker); seen.said.push(...d.lines.map((l) => `${d.speaker}: ${l}`)); }); bus.on('dialog:close', () => { dialog = null; });
  bus.on('radio:state', (r) => { radio = r; }); bus.on('cover', (c) => { cover = c; }); bus.on('work', (w) => { work = w; }); bus.on('toast', ({ text }) => seen.toasts.push(text)); bus.on('objective', (o) => { if (seen.goals.at(-1) !== o.text) seen.goals.push(o.text); });
  bus.on('aside:say', ({ lines }) => { seen.said.push(...lines.map((l) => `${l.speaker}: ${l.text}`)); }); bus.on('afternoon:end', () => { seen.ends++; }); bus.on('help:dispatched', () => { seen.dispatched++; });
  bus.on('travel:skip', () => { pos.x = SPOTS[story.place!] - 34; }); bus.on('scene:go', ({ to }) => { seen.cuts++; if (!way.mute) late.push(() => { pos.x = to === 'desk' ? 0 : 15; bus.emit('scene:there', {}); }); });
  return { bus, story, pos, seen, get dialog() { return dialog; }, get cover() { return cover; }, get radio() { return radio; }, get work() { return work; }, choose(id: string) { if (!dialog?.choices.some((c) => c.id === id)) throw new Error(`not offered: ${id}`); bus.emit('dialog:choice', { id }); }, tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { story.update(0.1); if (t > 0.4) late.splice(0).forEach((f) => f()); } } };
}
export function press(g: Game) { const does = talkKey(g.radio); if (does) g.bus.emit(does === 'call' ? 'radio:call' : 'radio:send', (does === 'call' ? {} : { messageId: g.radio.current! }) as never); return does; }
/** From the beginning, or from a save, to the end. -> what has been chosen */
export function play(g: Game, way: Way = {}, save?: SavedAfternoon) {
  const done: string[] = []; if (save) { if (!g.story.restore(save)) throw new Error('save refused'); } else if (!way.running) g.story.start(way.memory);
  const wishes = [way.ham && 'ham', way.move && 'move', way.move && `place:${way.move}`, way.walk ? 'walk' : 'skip', way.toni && 'toni', way.leak2 ? 'told' : 'careful', way.praise && 'praise', 'keep'].filter((w) => typeof w === 'string');
  let again = !!way.again;
  for (let n = 0; n < 500; n++) {
    if (g.seen.ends) return done; way.each?.(g); const { dialog: d, story: s } = g;
    if (d) {
      const ids = d.choices.map((c) => c.id), first = ids.includes(`place:${way.mine ?? 'schuldach'}`) && ids.length === 3 && !ids.includes('keep'), nikos = ids.includes('place:laterne') && ids.length === 2;
      const id = first ? `place:${way.mine ?? 'schuldach'}` : nikos ? `place:${way.niko ?? 'hochstand'}` : ids[0].startsWith('word:') ? `word:${(way.order ?? ['kofler', 'boss', 'toni']).find((t) => ids.includes(`word:${t}`))}` : ids.includes('again') && again ? (again = false, 'again') : wishes.find((w) => ids.includes(w)) ?? ids[0];
      done.push(id); g.choose(id); continue;
    }
    if (s.waits) { g.pos.x = 0; g.bus.emit('player:interact', { id: 'd2:jakob' }); continue; }
    if (s.state === 'carry') { if (way.hail && !done.includes('hail')) { done.push('hail'); press(g); g.tick(2); press(g); g.tick(2); } const to = SPOTS[s.place!]; g.pos.x += Math.sign(to - g.pos.x) * Math.min(25, Math.abs(to - g.pos.x)); g.tick(0.5); continue; }
    if (s.work) { g.bus.emit('player:interact', { id: 'd2a:node' }); g.tick(0.7); g.bus.emit('input:release'); continue; }
    if (s.state === 'hat' && talkKey(g.radio) === 'send') { g.seen.keys.push('send'); press(g); g.tick(2); continue; }
    g.tick(1);
  }
  throw new Error(`stuck in ${g.story.state}: ${done.slice(-12)} | ${JSON.stringify(g.radio)} | ${g.dialog?.speaker} | ${JSON.stringify(g.story.snapshot().timers)}`);
}
