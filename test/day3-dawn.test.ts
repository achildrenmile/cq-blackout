// Day three, section 1, "Es leuchtet": alone, with the real asides (story/asides.ts), because the light and the bang hang on them. The way through the whole day: day3-whole.test.ts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBus } from '../src/core/bus.ts';
import { bySeason, climate, setClimate } from '../src/core/climate.ts';
import { createAsides } from '../src/story/asides.ts';
import { createDawn, TIME, type DawnApi, type DawnSpot, type DawnState } from '../src/story/day3-dawn.ts';
import { BEGINS, DIALOGS, GOALS, HINT, PLACES, PLUGS, SAY, TEXT } from '../src/story/day3-dawn-content.ts';
import { memory3Of } from '../src/story/day3-memory.ts';
import { WORK_ID } from '../src/story/day3-section.ts';
import { talkKey } from '../src/ui/talk-key.ts';
import type { Events, Season, RadioState } from '../src/core/events.ts';
import type { ModeId } from '../src/radio/propagation.ts';

type Way = { season?: Season; weather?: string; ham?: boolean; two?: boolean; /** Seconds of black before something changes. */ dark?: number };
const NAMES = Object.keys(PLACES) as DawnSpot[], copy = <T>(v: T): T => JSON.parse(JSON.stringify(v));
function game(way: Way = {}) {
  setClimate(way.season ?? 'winter', way.weather); climate.start = bySeason(BEGINS);
  const bus = createBus(), pos = { x: 900, z: 900 }, world = { inside: true, mesh: true, signal: 1, map: false }; let dialog: Events['dialog'] | null = null, radio: RadioState = null!, sheet: Events['sheet'] = null, veil: { t: number; change(): void } | null = null, ended = 0, talked = 0;
  const windows: Events['dialog'][] = [], said: string[] = [], toasts: string[] = [], goals: Events['objective'][] = [], clocks: string[] = [], cuts: string[] = [];
  bus.on('dialog', (d) => { dialog = d; windows.push(d); }); bus.on('dialog:close', () => { dialog = null; }); bus.on('radio:state', (r) => { radio = r; }); bus.on('sheet', (v) => { sheet = v; }); bus.on('aside', ({ text }) => { if (text) said.push(text); }); bus.on('toast', ({ text }) => { toasts.push(text); }); bus.on('objective', (o) => { goals.push(o); }); bus.on('clock', ({ text }) => { clocks.push(text); }); bus.on('day3:end', () => { ended++; });
  const blocked = () => !!dialog || !!veil || world.map, spot = (id: DawnSpot) => ({ x: 40 * (NAMES.indexOf(id) + 1), z: 0 });
  const api: DawnApi = { bus, route: (mode) => ({ ok: mode === 'mesh' ? world.mesh : mode === 'vhf', weakest: 0.8 }), playerPos: () => ({ ...pos, yaw: 0 }), inside: () => world.inside, spot, busy: () => blocked() || asides.busy, covered: blocked, ready: () => true, signal: () => world.signal, cut: (text, change) => { cuts.push(text); veil = { t: way.dark ?? 0.45, change }; } };
  const story = createDawn(api), asides = createAsides({ bus, say: async () => false, blocked, state: () => story.state });
  const g = {
    bus, story, world, pos, windows, said, toasts, goals, clocks, cuts, asides, way, get dialog() { return dialog; }, get radio() { return radio; }, get sheet() { return sheet; }, get ended() { return ended; }, get veiled() { return !!veil; }, get own() { return (story.snapshot() as { own: { done: string[]; wrong: string[]; card: string | null; cheered: boolean } }).own; }, get plugs() { return story.result.memory.dawn.plugs; },
    begin() { story.start(memory3Of({ operator: way.ham ? 'ham' : 'free', played: { one: true, two: way.two ?? true } }), null); g.at('bed'); return g; },
    at(id: DawnSpot) { Object.assign(pos, spot(id)); world.inside = PLACES[id].indoors; }, away() { Object.assign(pos, { x: 900, z: 900 }); world.inside = false; },
    async tick(seconds: number) { for (let t = 0; t < seconds; t += 0.1) { if (veil && (veil.t -= 0.1) <= 0) { const { change } = veil; veil = null; change(); } if (!world.map) { story.update(0.1); asides.update(0.1); } await Promise.resolve(); } },
    mode(mode: ModeId) { bus.emit('radio:mode', { mode }); }, async talk(mode?: ModeId) { if (mode && radio.mode !== mode) g.mode(mode); const does = talkKey(radio); if (does === 'call') bus.emit('radio:call', {}); talked++; await g.tick(1.8); return does; },
    choose(id?: string) { const c = dialog!.choices.find((e) => e.id === id) ?? (id ? null : dialog!.choices[0]); assert.ok(c, `${id}: ${JSON.stringify(dialog)}`); bus.emit('dialog:choice', { id: c.id }); }, pull() { bus.emit('player:interact', { id: WORK_ID }); }, release() { bus.emit('input:release'); }, get talked() { return talked; },
  };
  return g;
}
type Game = ReturnType<typeof game>;
const RIGHT: Record<string, string> = { [`Neue Meldung: Um acht gibt es Strom`]: 'told', [`Neue Meldung: Licht in Seewalden`]: 'other' };
type Play = { /** Which button; default the first one, or the right field. */ pick?(g: Game): string | undefined; /** Order of the calls. */ order?: ModeId[]; /** How many plugs, and whether the third one is held. */ plugs?: 0 | 1 | 2 | 3; shout?: boolean; until?(g: Game): boolean; each?(g: Game): void };
/** Plays on until the end, or until() is true. */
async function play(g: Game, p: Play = {}) {
  const order = p.order ?? ['pmr', 'cb', 'vhf'];
  for (let n = 0; n < 3000; n++) {
    if (g.ended || p.until?.(g)) return g; p.each?.(g); const { story } = g;
    if (g.dialog) { g.choose(p.pick?.(g) ?? (g.sheet?.kind === 'page' ? RIGHT[g.sheet.lines.at(-1)!] : undefined)); await g.tick(0.1); continue; }
    if (story.waitsAt) { g.at(story.waitsAt); await g.tick(0.5); continue; }
    const s = story.state, at: Partial<Record<DawnState, DawnSpot>> = { 'dawn-tell': 'yard', 'dawn-sort': 'desk', 'dawn-later': 'late', 'dawn-wait': 'boss' }; if (at[s]) g.at(at[s]!);
    if (story.job) { g.at('reel'); if (g.plugs < (p.plugs ?? 3)) g.pull(); else g.release(); await g.tick(0.1); continue; }
    if (story.key && !g.asides.busy && !(s === 'dawn-light' && p.shout === false)) { const mode = s === 'dawn-sort' ? order.find((m) => !g.own.done.includes({ pmr: 'eight', cb: 'rudi', vhf: 'see' }[m as 'pmr']))! : s === 'dawn-ask' ? 'mesh' : 'pmr'; await g.talk(mode); continue; }
    await g.tick(0.1);
  }
  throw new Error(`stuck in ${g.story.state}: ${g.goals.at(-1)?.text} | ${g.said.at(-1)}`);
}
const WAYS: Way[] = (['winter', 'spring', 'summer', 'autumn'] as const).flatMap((s) => [true, false].flatMap((ham) => [true, false].map((two) => ({ season: s, ham, two }))));
const name = (w: Way) => `${w.season}, ${w.ham ? 'with' : 'without'} the exam, ${w.two ? 'after day two' : 'beginning here'}`;

test('the talk key calls Jakob by name only when he is meant; every other step is called speaking', async () => {
  const steps: Record<string, boolean | undefined> = {}, g = game({ two: false }).begin(); g.bus.on('radio:state', (r) => { if (g.story.key && !r.busy) steps[g.story.state] = !!r.step; }); await play(g, { shout: true });
  assert.deepEqual(steps, { 'dawn-learn': false, 'dawn-sort': true, 'dawn-ask': true, 'dawn-tell': true, 'dawn-light': true });
});
for (const way of WAYS) test(`from the hand on the shoulder to the dark: ${name(way)}`, async () => {
  for (const plugs of [0, 1, 2, 3] as const) for (const shout of [true, false]) {
    const g = await play(game(way).begin(), { plugs, shout }), heard = [...g.windows.flatMap((d) => d.lines), ...g.said]; assert.equal(g.ended, 1); assert.equal(g.plugs, plugs);
    for (const [id, l] of Object.entries(SAY)) { const here = !l.when || l.when === (way.season === 'summer' ? 'summer' : 'winter') || l.when === (way.season === 'winter' || way.season === 'summer' ? 'slope' : 'road') || l.when === (way.ham ? 'ham' : 'free') || l.when === (way.two ? 'played' : 'new'); if (['d3-sort-no', 'd3-up-fire'].includes(id)) continue; assert.equal(heard.includes(l.text), here, id); }
    assert.equal(g.said.includes(TEXT.lost), plugs > 0); assert.equal(g.said.includes(TEXT.loud), shout); assert.equal(g.said.includes(TEXT.fish), !way.two); assert.equal(g.said.at(-1), SAY['d3m-rudi-2'].text);
    for (const d of g.windows) assert.equal(new Set(d.lines).size, d.lines.length); assert.equal(g.windows.filter((d) => d.lines.some((l) => l.startsWith('PMR:'))).length, 1); assert.deepEqual(g.cuts, [TEXT.yard, TEXT.hour]);
  }
});
test('without the exam nobody speaks on amateur radio, and the dispatch centre confirms Seewalden to everybody', async () => {
  const free = await play(game({ ham: false }).begin()), ham = await play(game({ ham: true }).begin()), text = (g: Game) => JSON.stringify([g.windows, g.said]); assert.doesNotMatch(text(free), /OE0|2 Meter|Amateurfunk/); assert.match(text(ham), /OE0/); for (const g of [free, ham]) assert.match(text(g), /Bestätigt: Seewalden hat Strom/);
});
test('the calls can be answered in any order, and always there is a way on', async () => {
  for (const order of [['pmr', 'cb', 'vhf'], ['pmr', 'vhf', 'cb'], ['cb', 'pmr', 'vhf'], ['cb', 'vhf', 'pmr'], ['vhf', 'pmr', 'cb'], ['vhf', 'cb', 'pmr']] as ModeId[][]) { const g = await play(game({ ham: true }).begin(), { order }); assert.equal(g.ended, 1, order.join()); }
});
const cardOf = (id: 'eight' | 'light') => (g: Game) => g.sheet?.kind === 'page' && g.own.card === id && !!g.dialog;
test('a card in the wrong field comes back, and the field is gone, so nobody can be stuck', async () => {
  for (const [id, wrongs] of [['eight', ['own', 'other']], ['eight', ['other', 'own']], ['light', ['told', 'own']], ['light', ['own', 'told']]] as const) {
    const g = await play(game().begin(), { until: cardOf(id) }); assert.equal(g.dialog!.choices.length, 3); assert.equal(g.sheet!.kind, 'page');
    for (const [i, w] of wrongs.entries()) { g.choose(w); assert.ok(g.dialog!.lines.includes(SAY['d3-sort-no'].text)); assert.equal(g.dialog!.lines.length, w === 'own' ? 2 : 1); assert.equal(g.dialog!.choices.length, 2 - i); assert.ok(!g.dialog!.choices.some((c) => c.id === w)); }
    g.choose(); assert.equal(g.dialog, null); assert.equal(g.sheet, null); assert.equal(g.own.card, null); await play(g); assert.equal(g.ended, 1);
  }
});
test('the desk shows in words what lies where, also after a reload, and only while a card is in the hand', async () => {
  const g = await play(game().begin(), { until: cardOf('light') }); assert.deepEqual((g.sheet as { lines: string[] }).lines, ['Selbst gesehen: Heller Schein im Westen', 'Von jemandem, der es gesehen hat: noch nichts', 'Nur weitererzählt: Um acht gibt es Strom', 'Neue Meldung: Licht in Seewalden']);
  const again = game(); assert.ok(again.story.restore(copy(g.story.snapshot()) as never)); assert.deepEqual(again.sheet, g.sheet); assert.deepEqual(again.dialog, g.dialog); again.choose('other'); assert.equal(again.sheet, null);
});
test('at every step: a reload shows the same and leads to the end, whoever stands far away has a goal with a pin, and the talk key answers', async () => {
  for (const way of [{ ham: true, two: false }, { season: 'summer', ham: false, two: true }] as Way[]) {
    const saves = new Map<string, object>(); await play(game(way).begin(), { each(g) { const s = g.story.snapshot() as { state: string; modal: { id: string } | null; waits: string[]; told: string[]; due: string[]; own: object }; saves.set(JSON.stringify([s.state, s.modal, s.waits, s.told, s.due, s.own, g.plugs]), copy(s)); } }); assert.ok(saves.size > 40, String(saves.size));
    for (const [id, save] of saves) {
      const g = game(way); assert.ok(g.story.restore(copy(save) as never), id); assert.equal(g.story.state, (save as { state: string }).state); g.away();
      if (!g.dialog) { const { waitsAt } = g.story; await g.tick(0.5); if (waitsAt) { assert.ok(g.goals.at(-1)!.target, id); assert.equal(g.dialog, null, `${id}: nobody speaks to somebody far away`); } }
      if (!g.dialog && !g.veiled && !g.ended) for (const mode of g.radio.modes) { if (g.dialog || g.ended || g.veiled) break; const told = g.toasts.length; assert.equal(await g.talk(mode), 'call', id); assert.ok(g.radio.text || g.toasts.length > told || g.dialog, `${id} ${mode}`); }
      await play(g); assert.equal(g.ended, 1, id);
    }
  }
});
test('closed while the picture goes dark: nothing has changed yet, and it goes dark again', async () => {
  for (const [at, text, to] of [['dawn-wake', TEXT.yard, 'dawn-glow'], ['dawn-wait', TEXT.hour, 'dawn-later']] as const) {
    const g = await play(game().begin(), { until: (h) => h.veiled && h.cuts.at(-1) === text }); assert.equal(g.story.state, at); const clock = copy(g.story.snapshot()) as { elapsed: number }, h = game(); assert.ok(h.story.restore(clock as never)); await h.tick(0.6); assert.equal(h.cuts.at(-1), text); await h.tick(0.6); assert.equal(h.story.state, to); assert.equal(h.cuts.length, 1);
    if (to === 'dawn-later') { const now = (h.story.snapshot() as unknown as { elapsed: number }).elapsed; assert.ok(now - clock.elapsed >= 600 && now - clock.elapsed < 603); }
  }
});
test('the bang is the end of Rudi\'s sentence, whatever the hands do, and the third plug only comes loose with it', async () => {
  const brown = async () => play(game().begin(), { until: (g) => g.story.state === 'dawn-plugs' });
  { const g = await brown(); g.away(); let t = 0; while (g.story.state === 'dawn-plugs') { await g.tick(0.1); t += 0.1; if (g.said.at(-1) === SAY['d3m-rudi-1'].text) assert.ok(t >= TIME.rudi - 0.1); } assert.ok(t > 8 && t < TIME.sag, String(t)); assert.equal(g.plugs, 0); assert.equal(g.said.at(-1), SAY['d3m-rudi-1'].text); }
  { const g = await brown(); g.at('reel'); g.pull(); await g.tick(1.5); assert.equal(g.plugs, 1); await g.tick(0.3); assert.equal(g.said.at(-1), SAY['d3m-rudi-1'].text); g.pull(); await g.tick(1.4); assert.equal(g.plugs, 2); g.pull(); await g.tick(3); assert.equal(g.plugs, 2, 'it sticks'); assert.equal(g.story.state, 'dawn-plugs'); while (g.story.state === 'dawn-plugs') await g.tick(0.1); assert.equal(g.plugs, 3); assert.equal(g.asides.busy, false, 'he has said it all'); }
  { const g = await brown(); g.at('reel'); assert.deepEqual([g.story.job!.text, g.story.job!.at], [PLUGS.winter[0], 'reel']); assert.equal(g.story.key, null); assert.deepEqual([g.goals.at(-1)!.text, g.goals.at(-1)!.target], [GOALS['dawn-plugs'], undefined], 'in words; the reel is in view, so there is no pin'); }
});
test('neither the map nor the talk key can hold back the dark', async () => {
  for (const does of [async (g: Game) => { await g.talk(); }, async (g: Game) => { g.world.map = !g.world.map; await g.tick(0.7); }]) { const g = await play(game().begin(), { until: (h) => h.story.state === 'dawn-plugs' }); for (let i = 0; i < 60 && g.story.state === 'dawn-plugs'; i++) await does(g); assert.equal(g.story.state, 'dawn-dark'); g.world.map = false; await play(g); assert.equal(g.ended, 1); }
});
test('five seconds of silence after the bang, and the light comes into Gerti\'s last word', async () => {
  const g = await play(game().begin(), { until: (h) => h.story.state === 'dawn-dark' }), n = g.said.length; await g.tick(TIME.silence - 0.2); assert.equal(g.said.length, n); await g.tick(0.8); assert.equal(g.said.length, n + 1);
  const h = await play(game().begin(), { until: (e) => e.said.at(-1) === SAY['d3-light-0'].text }); assert.ok(h.asides.now); while (h.story.state === 'dawn-later') { assert.ok(h.asides.now); await h.tick(0.1); } await h.tick(0.1); assert.equal(h.asides.now, null); await h.tick(TIME.hush - 0.4); assert.equal(h.said.at(-1), SAY['d3-light-0'].text, 'nobody says a word');
});
test('while everybody cheers nobody hears the player, afterwards the key glows', async () => {
  const g = await play(game().begin(), { until: (h) => h.said.at(-1) === SAY['d3-light-1'].text }); assert.equal(g.story.key, null); await g.talk('pmr'); assert.equal(g.toasts.at(-1), TEXT.loud); while (!g.story.key) await g.tick(0.1); assert.equal(g.radio.text, HINT.light); await g.talk('cb'); await g.tick(0.5); assert.deepEqual(g.dialog!.choices.map((c) => c.id), DIALOGS.shout.choices.map((c) => c.id)); g.choose('please'); await g.tick(1); assert.equal(g.said.at(-1), TEXT.loud);
});
test('the player does something after ten spoken lines at the latest', async () => {
  for (const way of WAYS) { const g = game(way); let since = 0, did = 0; const spoken = new Set(Object.values(SAY).map((l) => l.text)); g.bus.on('dialog', (d) => { since += d.lines.filter((l) => spoken.has(l)).length; }); g.bus.on('aside', ({ text }) => { if (text && spoken.has(text)) since++; assert.ok(since <= 10, `${since}: ${text}`); }); const calm = () => { since = 0; did++; }; g.bus.on('dialog:choice', calm); g.bus.on('radio:call', calm); g.bus.on('player:interact', calm); await play(g.begin()); assert.ok(did > 10); }
});
test('the clock: early morning in every season, an hour later the light', async () => {
  for (const [s, from, light] of [['winter', '06:15', /^07:[1-4]/], ['spring', '04:45', /^0(5:[4-5]|6:[0-2])/], ['summer', '03:30', /^04:[3-5]/], ['autumn', '05:50', /^0(6:[4-5]|7:[0-2])/]] as const) { const g = await play(game({ season: s }).begin(), { until: (h) => h.story.state === 'dawn-light' }); assert.equal(g.clocks[0], from); assert.match(g.clocks.at(-1)!, light); }
});
test('a damaged save is refused', async () => { const g = await play(game().begin(), { until: cardOf('light') }), save = copy(g.story.snapshot()) as { own: Record<string, unknown> }; save.own.done = 3; assert.equal(game().story.restore(save as never), false); });
test('under the open map there is no light and no bang; both come when he looks again, and Rudi has his say before the bang', async () => {
  /** The game goes on under the map, unlike in tick(). */ const under = async (g: Game, seconds: number) => { g.world.map = true; for (let t = 0; t < seconds; t += 0.1) { g.story.update(0.1); g.asides.update(0.1); await Promise.resolve(); } g.world.map = false; };
  const a = await play(game().begin(), { until: (g) => g.said.at(-1) === SAY['d3-light-0'].text }); await under(a, 30); assert.equal(a.story.state, 'dawn-later'); assert.ok((a.story.snapshot() as { due: string[] }).due.includes('lie'), 'after a reload she says it again'); await a.tick(1); assert.equal(a.story.state, 'dawn-later'); assert.equal(a.said.filter((t) => t === SAY['d3-light-0'].text).length, 2); await a.tick(5); assert.equal(a.story.state, 'dawn-light');
  const b = await play(game().begin(), { until: (g) => g.story.state === 'dawn-plugs' }); b.at('reel'); await under(b, 40); assert.equal(b.story.state, 'dawn-plugs'); await play(b, { plugs: 0, until: (g) => g.story.state === 'dawn-dark' }); assert.ok(b.said.includes(SAY['d3m-rudi-1'].text));
});
