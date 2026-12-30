// Plays the morning of day two without a browser, for story-day2.test.ts and day2 checks. The radio works as measured on the real map: from the yard only 2 m gets out, from the hill everything.
import { createBus, type Bus } from '../src/core/bus.ts';
import { setClimate } from '../src/core/climate.ts';
import { createDay2, type SavedDay2, type Yesterday } from '../src/story/day2.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import { REQUESTS } from '../src/story/day2-content.ts';
import type { Events, FormValues, OperatorId } from '../src/core/events.ts';

export type Way = { /** The player speaks himself wherever it is offered: the recogniser knows these ids and never understands a word. */ speaks?(id: string | null): boolean; season?: 'winter' | 'summer'; operator?: OperatorId; yesterday?: Yesterday; pick?: 'water' | 'node'; niko?: 'stern' | 'kind'; ask?: boolean; walk?: boolean; early?: boolean; ready?: boolean; slip?: boolean; wrong?: FormValues; order?: ('antenna' | 'battery' | 'switch')[]; skipLesson?: boolean;
  /** The section has begun already, in a whole day. */ running?: boolean; /** Called after every step. */ each?(g: Game): void };
export type Game = ReturnType<typeof createGame>;
const JAKOB = { x: 0, z: 0 }, NODE = { x: 700, z: 0 };
export function createGame(way: Way = {}, on: Bus = createBus()) {
  setClimate(way.season ?? 'winter');
  const bus = on, pos = { x: 2, z: 0 }, seen: { said: string[]; toasts: string[]; goals: string[]; ends: number; placed: number; dispatched: number } = { said: [], toasts: [], goals: [], ends: 0, placed: 0, dispatched: 0 };
  let dialog: Events['dialog'] | null = null, form: Events['form:open'] | null = null, radio: Events['radio:state'] = null!, linked = false, target: Events['objective']['target'];
  const story = createDay2({
    bus, operator: () => way.operator, yesterday: () => way.yesterday ?? { played: false, first: null, lift: false }, playerPos: () => ({ ...pos, yaw: 0 }), spot: (id) => (id === 'node' ? NODE : JAKOB), onward: () => pos.x > 20 && pos.x < 500, signal: () => 0.8, ...(way.speaks ? { speaks: way.speaks } : {}),
    route: (mode) => { const up = pos.x > 600; return mode === 'mesh' ? { ok: linked && up, weakest: 0.8 } : { ok: up || (mode === 'vhf' && pos.x < 60), weakest: up ? 0.9 : 0.33 }; },
  });
  bus.on('dialog', (d) => { dialog = d; form = null; seen.said.push(...d.lines.map((l) => `${d.speaker}: ${l}`)); }); bus.on('dialog:close', () => { dialog = null; });
  bus.on('form:open', (f) => { form = f; dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('toast', ({ text }) => seen.toasts.push(text));
  bus.on('objective', (o) => { target = o.target; if (seen.goals.at(-1) !== o.text) seen.goals.push(o.text); }); bus.on('aside:say', ({ lines }) => { seen.said.push(...lines.map((l) => `${l.speaker}: ${l.text}`)); });
  bus.on('node:morning', ({ works }) => { linked = works; }); bus.on('morning:end', () => { seen.ends++; }); bus.on('travel:skip', () => { pos.x = 550; }); bus.on('help:dispatched', () => { seen.dispatched++; });
  return { bus, story, pos, seen, get dialog() { return dialog; }, get form() { return form; }, get radio() { return radio; }, get target() { return target; }, clear() { dialog = form = null; }, choose(id: string) { bus.emit('dialog:choice', { id }); }, tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) story.update(0.1); } };
}
/** From the beginning, or from a save, to the end. -> what the player has done, as a list of words */
export function play(g: Game, way: Way = {}, save?: SavedDay2) {
  const done: string[] = []; if (save) { if (!g.story.restore(save)) throw new Error('save refused'); } else if (!way.running) g.story.start();
  const talk = () => { if (g.radio.speak) { done.push(`voice:${g.radio.say ?? (g.radio.free ? 'any' : g.radio.current)}`); g.bus.emit('speech:on', { on: true }); g.bus.emit('speech:on', { on: false }); g.bus.emit('speech:heard', { heard: null }); return true; } const does = talkKey(g.radio); if (!does) return false; g.bus.emit(does === 'call' ? 'radio:call' : 'radio:send', (does === 'call' ? {} : { messageId: g.radio.current! }) as never); return true; }; // the key, as in ui.ts
  const order = [...(way.order ?? ['antenna', 'battery', 'switch'])]; let wrongs = way.wrong ? 1 : 0;
  for (let n = 0; n < 600; n++) {
    if (g.seen.ends) return done; way.each?.(g);
    const { story: s, dialog: d, form: f, radio: r } = g, state = s.state;
    if (f) { g.clear(); g.bus.emit('form:submit', { requestId: f.requestId, values: { ...Object.fromEntries(Object.entries(REQUESTS.water.answer).map(([k, v]) => [k, String(v)])), ...(wrongs-- > 0 ? way.wrong : {}) } }); done.push('form'); continue; }
    if (d) {
      const ids = d.choices!.map((c) => c.id), wish = ids.find((id) => id.startsWith('ask:') && way.ask) ?? ids.find((id) => id === (way.pick ?? 'water')) ?? ids.find((id) => id === (way.niko ?? 'kind')) ?? (way.skipLesson ? ids.find((id) => id === 'skip') : undefined) ?? (way.ready ? ids.find((id) => id === 'ok') : undefined) ?? (way.walk ? ids.find((id) => id === 'walk') : undefined);
      let id = wish ?? ids.find((e) => ['write', 'try', 'work'].includes(e)) ?? ids[0];
      if (ids.some((e) => e.startsWith('part:')) && !ids.includes('work')) { const part = order.shift() ?? ['antenna', 'battery', 'switch'].find((p) => !d.choices!.some((c) => c.id === `part:${p}` && c.label.includes('('))) ?? 'switch'; id = `part:${part}`; }
      done.push(id); g.choose(id); continue;
    }
    if (state === 'lesson' && r.reply) { talk(); g.tick(2); continue; }
    if (state === 'desk') { g.bus.emit('player:interact', { id: 'd2:jakob' }); continue; }
    if (state === 'way' || state === 'light') { if (way.early && g.pos.x > 600 && r.messages.some((m) => m.status === 'ready' && m.id === 'water') && !r.busy && r.phase === 'idle' && r.current) { talk(); g.tick(4); continue; } if (r.phase === 'idle') g.pos.x = Math.min(700, g.pos.x + 25); g.tick(0.5); if (r.phase === 'idle') continue; }
    if (state === 'repair' && s.work && !d) { g.bus.emit('player:interact', { id: 'd2:node' }); g.tick(3); g.bus.emit('input:release'); continue; }
    if (r.phase === 'message' && !r.busy) talk();
    else if (r.phase === 'readback' && !r.busy) g.bus.emit('radio:readback', { ok: (way.slip && !done.includes('slip') && (done.push('slip'), true)) || !r.readback!.some((e) => e.sent !== e.heard) });
    else if (r.phase === 'idle' && !r.busy && r.current && ['report', 'live'].includes(state)) talk();
    else if (state === 'live' && !r.current && !r.busy && r.phase === 'idle' && s.snapshot().req!.water.status === 'ready') g.bus.emit('radio:mode', { mode: 'pmr' });
    g.tick(1);
  }
  throw new Error(`stuck in ${g.story.state}: ${done.slice(-12)} | ${JSON.stringify(g.radio)} | ${g.dialog?.speaker} | ${JSON.stringify(g.story.snapshot().timers)}`);
}
