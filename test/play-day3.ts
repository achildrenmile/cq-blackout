// Plays day three without a browser, for day3-whole.test.ts: the four stories on one bus, joined by story/day3-whole.ts as in the game. The player does what he is told: he goes where the pin is, answers, presses the talk key (ui/talk-key.ts, the same as in ui.ts) and holds the action key.
// It knows no section. A section that is built is played by it at once; only a new kind of task (a list, a needle) needs a line in `tasks`.
import { createBus, type Bus } from '../src/core/bus.ts';
import { bySeason, climate, setClimate } from '../src/core/climate.ts';
import { createAfternoon3 } from '../src/story/day3-afternoon.ts';
import { createDawn } from '../src/story/day3-dawn.ts';
import { BEGINS } from '../src/story/day3-dawn-content.ts';
import { createEvening3 } from '../src/story/day3-evening.ts';
import { createForenoon } from '../src/story/day3-forenoon.ts';
import { memory3Of, PARTS3, type Loose3, type Part3 } from '../src/story/day3-memory.ts';
import { WORK_ID, type SectionApi } from '../src/story/day3-section.ts';
import { createWhole3, type SavedDay3, type Section3 } from '../src/story/day3-whole.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import type { Handed } from '../src/story/day2-memory.ts';
import type { Events, RadioState, Season } from '../src/core/events.ts';
import type { ModeId } from '../src/radio/propagation.ts';

/** Everything that differs from one player to the next. roll: 0..1, which answer. */
export type Way3 = { season?: Season; weather?: string; memory?: Loose3; handed?: Handed | null; roll?(): number; /** Walks away whenever nothing holds him. */ strays?: boolean; /** Tries every device before the right one. */ clumsy?: boolean; /** The player speaks himself wherever it is offered, see speech-sayings.test.ts. voice: with the voice, else with the key. */ voice?: boolean; speaks?(id: string | null): boolean; bus?: Bus };
/** Every place is somewhere else, 40 m apart. */
const FAR = { x: 900, z: 900 };
type Bare = Pick<ReturnType<typeof createDawn>, 'result' | 'log' | 'rows' | 'update' | 'key' | 'tension' | 'script'> & { readonly state: string; readonly waitsAt: string | null; readonly awaits: string | null; places: Record<string, { indoors: boolean }>; person: Partial<Record<string, string>>; readonly job: { at: string; seconds: number } | null; start: Section3['start']; restore(save: never): boolean; snapshot(): object; /** Section 3. */ needle?(): { reading: { mood: string } } | null };
export type Game3 = ReturnType<typeof createGame3>;
export function createGame3(way: Way3 = {}) {
  setClimate(way.season ?? 'winter', way.weather); climate.start = bySeason(BEGINS); // as main.ts does
  const bus = way.bus ?? createBus(), pos = { x: 0, z: 0 }, places = new Map<string, { x: number; z: number }>(), world = { inside: false, busy: false, ready: true, signal: 1 };
  const titles: Part3[] = [], logs: string[] = [], clocks: string[] = [], windows: string[] = [], said: string[] = [], goals: string[] = []; let dialog: Events['dialog'] | null = null, pin: { x: number; z: number } | null = null, radio: RadioState = null!, dark: (() => void) | null = null, kept: SavedDay3 | null = null, ends = 0;
  bus.on('dialog', (d) => { dialog = d; windows.push(d.speaker); said.push(...d.lines); }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('clock', ({ text }) => { clocks.push(text); }); bus.on('objective', ({ text, target }) => { goals.push(text); pin = target ?? null; });
  bus.on('log:reset', () => { logs.length = 0; }); bus.on('log:add', (l) => { logs.push(`${l.time} ${l.text}`); }); bus.on('day3:end', ({ part }) => { if (part === 'evening') ends++; });
  const spot = (id: string) => { if (!places.has(id)) places.set(id, { x: 40 * (places.size + 1), z: 0 }); return places.get(id)!; };
  const api = (on: SectionApi<string>['bus']): SectionApi<string> => ({ bus: on, route: (mode) => ({ ok: mode === 'mesh' || mode === 'vhf', weakest: 0.8 }), playerPos: () => ({ ...pos, yaw: 0 }), inside: () => world.inside, spot, busy: () => world.busy, ready: () => world.ready, signal: () => world.signal, ...(way.speaks ? { speaks: way.speaks } : {}) });
  const bare = (s: Bare): Section3 & { story: Bare } => ({ story: s, start: s.start, restore: s.restore, save: s.snapshot, leave() {}, rows: s.rows, get result() { return s.result; }, get log() { return s.log; } });
  const whole = createWhole3({ bus, title: (part, change) => { titles.push(part); dark = change; }, keep: () => { kept = JSON.parse(JSON.stringify(whole.save())); },
    make: (of) => ({ dawn: bare(createDawn(api(of('dawn'))) as Bare), forenoon: bare(createForenoon(api(of('forenoon'))) as Bare), afternoon: bare(createAfternoon3(api(of('afternoon'))) as Bare), evening: bare(createEvening3(api(of('evening'))) as Bare) }) });
  return {
    bus, whole, pos, world, titles, logs, clocks, windows, said, goals, way, get dialog() { return dialog; }, get radio() { return radio; }, get kept() { return kept; }, get ends() { return ends; }, get story(): Bare { return whole.now.story; },
    save: (): SavedDay3 => JSON.parse(JSON.stringify(whole.save())),
    /** The place the goal points to. */ get pinned() { return pin && ([...places].find(([, q]) => q.x === pin!.x && q.z === pin!.z)?.[0] ?? null); },
    /** Stands before somebody, on his side of the wall. */ goTo(id: string, indoors = whole.now.story.places[id].indoors) { Object.assign(pos, spot(id)); world.inside = indoors; }, away() { Object.assign(pos, FAR); world.inside = false; },
    tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { whole.now.story.update(0.1); whole.update(); } },
    /** As ui.fade: what happens in the dark comes a moment later, and the game goes on asking meanwhile. */ pass() { whole.update(); whole.update(); const change = dark; dark = null; change?.(); whole.update(); },
    talk() { if (way.voice && radio.speak) { const what = radio.say ?? 'any'; let n = 0; while (radio.speak && !radio.busy && n < 9) { n++; bus.emit('speech:on', { on: true }); bus.emit('speech:on', { on: false }); bus.emit('speech:heard', { heard: null }); } return `voice:${what} ${n}`; } const does = talkKey(radio); if (does === 'call') bus.emit('radio:call', {}); else if (does) bus.emit('radio:send', { messageId: radio.current }); return does; },
  };
}
/** One step of the player. -> what he has done, null: he waits */
function step(g: Game3): string | null {
  const { story, way } = g, roll = way.roll ?? (() => 0), d = g.dialog; if (g.whole.turning) { g.pass(); return `-> ${g.whole.part}`; }
  if (d) { if (!d.choices.length) throw new Error(`no answer: ${d.lines.join(' ')}`); const c = d.choices[Math.floor(roll() * d.choices.length)]; g.bus.emit('dialog:choice', { id: c.id }); return c.id; }
  if (story.waitsAt) { g.goTo(story.waitsAt); return null; } if (story.awaits) { g.goTo(story.awaits); return null; }
  const r = g.radio; if (r.busy) return null; if (story.key && story.state !== 'afternoon-drop' && (story.needle?.()?.reading.mood ?? 'still') !== 'still' && roll() < 0.9) return null; // the needle: he waits, now and then he is too quick
  if (r.phase === 'readback') { g.bus.emit('radio:readback', { ok: !r.readback?.some((f) => f.sent !== f.heard) }); return 'readback'; }
  if (story.key || r.callFirst || r.phase === 'message') { // the device in the hand first, then the others, until somebody answers; where the pin is, if there is one
    const to = g.pinned; if (to && story.places[to]) g.goTo(to);
    if (tried.get(g) === story.state + r.mode || (way.clumsy && !tried.has(g))) { const next = r.modes[(r.modes.indexOf(r.mode) + 1) % r.modes.length] as ModeId; tried.set(g, story.state); g.bus.emit('radio:mode', { mode: next }); return `mode ${next}`; }
    tried.set(g, story.state + r.mode); const does = g.talk(); if (!does) throw new Error(`the talk key does nothing: ${JSON.stringify(r)}`); return does;
  }
  const { job } = story; if (job) { g.goTo(job.at); g.bus.emit('player:interact', { id: WORK_ID }); g.tick(job.seconds + 0.2); g.bus.emit('input:release'); return 'work'; }
  if (way.strays && !strayed.has(g)) { strayed.add(g); g.away(); return null; } strayed.delete(g); /* every second time he goes where the pin is */ const to = g.pinned; if (to && story.places[to]) g.goTo(to); return null;
}
const tried = new WeakMap<Game3, string>(), strayed = new WeakSet<Game3>();
/** From the beginning, from a section or from a save, to the end of the day. each: before every step. */
export function play3(g: Game3, { from = 'dawn', save, each }: { from?: Part3; save?: SavedDay3; each?(g: Game3): void } = {}) {
  const done: string[] = []; if (save) { if (!g.whole.restore(save)) throw new Error('save refused'); } else g.whole.start(from, memory3Of(g.way.memory), g.way.handed ?? null);
  for (let n = 0, idle = 0; n < 4000; n++) { if (g.ends) return done; each?.(g); const did = step(g); if (did) { done.push(did); idle = 0; } else if (++idle > 300) break; g.tick(0.5); }
  throw new Error(`stuck in ${g.whole.part} ${g.story.state}: ${done.slice(-8).join(', ')} | ${g.goals.at(-1)} | ${JSON.stringify(g.radio)}`);
}
export { PARTS3 };
