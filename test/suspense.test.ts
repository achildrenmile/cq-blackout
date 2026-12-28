// The gripping part: the node by hand, the stranger in the noise, the light that goes out, Gerti's answers, and the curve of tension.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Bus } from '../src/core/bus.ts';
import type { AsideLine, Dialog, EventName, Events, Form, RadioState, StoryState } from '../src/core/events.ts';
import type { ModeId } from '../src/radio/propagation.ts';
import { readFileSync } from 'node:fs';
import { createBus } from '../src/core/bus.ts';
import { createDay1, type Day, type SavedState } from '../src/story/day1.ts';
import { ASIDES, CASES, DIALOGS, FIELDS, HAIL, REQUESTS } from '../src/story/day1-content.ts';
import { broken } from '../src/story/broken.ts';
import { GOOD, WORK } from '../src/story/suspense.ts';
import type { CallCase, PersonCase } from '../src/story/types.ts';
import type { Full } from './story-day1.test.ts';

const HILL = { x: -1500, z: -900 }, HOME = { x: 0, z: 0 };
type Options = { operator?: string; light?: boolean; cases?: string[]; vary?: Record<string, number>; again?: boolean; box?: boolean };
/** dialog, form: null while nothing is open. */
type Game = {
  bus: Bus; pos: { x: number; z: number; yaw?: number }; air: { gerti: number; place: number; voice: number; late: number }; log: [EventName, unknown][]; said: AsideLine[]; peak: number; tense: number[];
  dialog: Full<Dialog>; form: Full<Form>; radio: Full<RadioState>; node: Events['node:placed']; day: Day; path?(mode: ModeId): { ok: boolean; weakest: { quality: number } };
  wait(t: number): void; last<K extends EventName>(type: K): Full<NonNullable<Events[K]>>; count(type: EventName): number; pick(id?: string): void; hold(t: number): void; until(pred: () => unknown): void;
};
/** The world in small: `air` holds what the player hears where he stands. */
function game({ operator, light = false, cases, vary, again = false, box = false }: Options = {}) {
  const bus = createBus(), g = { bus, pos: { ...HOME }, air: { gerti: 1, place: 1, voice: 1, late: 1 }, log: [], said: [], peak: 0, tense: [] } as unknown as Game; // the rest follows below
  for (const t of ['toast', 'seek', 'work', 'node:step', 'node:raise', 'node:build', 'node:placed', 'light:out', 'closing:start', 'end', 'objective', 'mesh:retry', 'wind', 'help:dispatched'] as const) bus.on(t, (d) => g.log.push([t, d]));
  bus.on('aside:say', ({ lines }) => g.said.push(...lines));
  bus.on('dialog', (d) => { g.dialog = d as Full<Dialog>; }); bus.on('dialog:close', () => { g.dialog = null!; }); bus.on('form:open', (f) => { g.form = f as Full<Form>; }); bus.on('form:submit', () => { g.form = null!; }); bus.on('radio:state', (r) => { g.radio = r as Full<RadioState>; }); bus.on('node:placed', (n) => { g.node = n; });
  const day = g.day = createDay1({ bus, operator: () => operator, playerPos: () => g.pos, places: { leuchtturm: HOME, kogel: HILL }, light: () => light, ...(cases ? { draw: () => ({ cases, vary, again }) } : {}), ...(box ? { spot: (id) => (id === 'node' ? { x: 3, z: 3 } : null) } : {}),
    route: (mode) => { if (g.path) return g.path(mode); const ok = (mode === 'mesh' && !!g.node) || (operator === 'ham' && mode === 'vhf'); return { ok, weakest: { quality: ok ? 0.8 : 0 } }; },
    survey: () => g.air.place, bestSpot: () => ({ x: 1, z: 2 }), signal: (id, late) => (id === 'gerti' ? g.air.gerti : late ? g.air.late : g.air.voice), clearer: () => ({ x: 5, z: 6 }) });
  g.wait = (t: number) => { for (let i = 0; i < t * 10; i++) { day.update(0.1); g.tense.push(day.tension); } };
  g.last = <K extends EventName>(t: K) => g.log.filter(([k]) => k === t).at(-1)?.[1] as Full<NonNullable<Events[K]>>; g.count = (t) => g.log.filter(([k]) => k === t).length;
  g.pick = (id) => bus.emit('dialog:choice', { id: id ?? (g.dialog.choices.find((c) => c.id.startsWith('ask:')) ?? g.dialog.choices[0]).id });
  g.hold = (t) => { bus.emit('player:interact', { id: 'kogel' }); g.wait(t); bus.emit('input:release'); };
  /** Plays on in a sensible way until pred() is true. */
  g.until = (pred) => {
    for (let i = 0; i < 400 && !pred(); i++) {
      const st = day.state;
      if (g.dialog) g.pick(); else if (g.form) bus.emit('form:submit', { requestId: g.form.requestId, values: { ...day.script.REQUESTS[g.form.requestId].answer } });
      else if (g.radio?.phase === 'readback' && !g.radio.busy) { bus.emit('radio:readback', { ok: !g.radio.readback.some((r) => r.sent !== r.heard) }); g.wait(1); }
      else if (st === 'intro') { bus.emit('radio:call', {}); g.wait(2); } else if (st === 'request') bus.emit('player:interact', { id: 'moser' }); else if (st === 'climb') { g.pos = { ...HILL }; g.wait(1); } else if (st === 'place') g.hold(1);
      else if (st === 'arrival') { g.pos = { ...HOME }; if (day.snapshot().dark === 'on') bus.emit('light:on', {}); else if (!day.told) bus.emit('player:interact', { id: 'moser' }); g.wait(1); if (g.count('closing:start')) bus.emit('closing:done', {}); }
      else { const mode = operator === 'ham' && st === 'send1' ? 'vhf' : 'mesh'; if ((st !== 'send1' || operator === 'ham') && g.radio.mode !== mode) bus.emit('radio:mode', { mode }); bus.emit('radio:send', {}); g.wait(1); }
    }
    assert.ok(pred(), `stuck in ${day.state}`);
  };
  return g;
}
const at = (state: StoryState, o?: Options) => { const g = game(o); g.day.start(); g.until(() => g.day.state === state && !g.dialog && !g.form); return g; };

test('the node may only stand where the bars are good, and the game shows a good place after a while', () => {
  const g = at('place'); g.air.place = 0.3; g.wait(5);
  assert.equal(g.day.work, null); assert.equal(g.last('seek').quality, 0.3); g.hold(3); assert.equal(g.count('node:raise'), 0); assert.match(g.last('toast').text, /zu schwach/);
  g.wait(12); assert.deepEqual([g.last('objective').target.x, g.last('objective').target.z], [1, 2]);
  g.air.place = GOOD; g.wait(0.2); assert.equal(g.day.work, WORK.stand.label);
  const h = at('place'); h.air.place = 0.1; h.wait(41); assert.equal(h.day.work, WORK.stand.label, 'nobody is stuck: any place will do in the end');
});

test('three held actions, a gust, silence, and only then the lamp is green', () => {
  const g = at('place'); g.wait(0.2);
  g.hold(0.5); assert.equal(g.count('node:step'), 0, 'half a second is not enough'); g.hold(0.8); assert.equal(g.last('node:step').step, 'stand', 'but it counts');
  g.wait(5); assert.equal(g.count('node:step'), 1, 'nothing builds itself'); g.hold(1.6); g.hold(1); assert.equal(g.last('node:step').step, 'on');
  assert.equal(g.node, undefined); g.wait(3); assert.equal(g.day.work, WORK.gust.label); assert.equal(g.day.tension, 1);
  g.wait(20); assert.equal(g.node, undefined); assert.equal(g.day.work, WORK.gust.label, 'the mast waits, it never falls');
  g.hold(3.4); assert.equal(g.node, undefined, 'silence first'); assert.ok(g.day.tension > 0.8); g.wait(3); assert.ok(g.node); assert.ok(g.day.tension < 0.2, 'relief');
});

test('who walks away with half a node takes it along, and a saved one stands there again', () => {
  const g = at('place'); g.wait(0.2); g.hold(1.3); g.pos = { x: HILL.x + 8, z: HILL.z }; g.wait(0.5); assert.equal(g.day.work, null); g.hold(1.3); assert.equal(g.day.snapshot().build!.at!.x, HILL.x + 8); assert.equal(g.day.snapshot().build!.step, 'mast');
  const save = JSON.parse(JSON.stringify(g.day.snapshot())), h = game(); h.pos = { ...g.pos }; assert.ok(h.day.restore(save)); assert.equal(h.last('node:raise').restored, true); assert.equal(h.last('node:build').step, 'mast'); h.until(() => !!h.node);
});

test('the stranger is lost in the middle of the address and won back in a better place', () => {
  const g = at('dispatch'); g.until(() => g.day.snapshot().call); g.air.voice = 0.1; g.wait(4); assert.equal<unknown>(g.dialog, null); assert.match(g.last('seek').text, /…/);
  g.air.voice = 0.5; g.wait(4); assert.equal(g.dialog.speaker, 'Unbekannte Stimme'); g.air.late = 0.2; g.pick(); assert.equal<unknown>(g.dialog, null);
  assert.ok(g.day.tension > 0.7); g.wait(12); assert.equal<unknown>(g.dialog, null); assert.equal(g.last('objective').target.label, 'Hier hörst du ihn besser'); assert.match(g.last('objective').text, /Er ist weg/);
  g.air.late = 0.8; g.wait(3); assert.equal(g.dialog.speaker, 'Herr Petek'); assert.equal(g.last('seek'), null); assert.ok(g.day.tension <= 0.3);
  const h = at('dispatch'); h.until(() => h.day.snapshot().call?.phase === 'lost'); h.air.late = 0; h.wait(60); assert.ok(h.dialog, 'he finds a window himself');
});

test('three messages, three tasks: notes, a gap in a text, and only listening', () => {
  const forms: Record<string, Form> = {}, g = game(); g.bus.on('form:open', (f) => { if (!f.question) forms[f.requestId] = f; }); g.day.start();
  g.until(() => g.dialog?.speaker.startsWith('Jakob')); assert.ok(!g.dialog.lines.join().includes('zwanzig'), 'the number is missing'); g.pick('write');
  assert.equal(forms.blankets.values.count, undefined); assert.equal(forms.blankets.values.where, 'leuchtturm', 'the rest of the text is there'); g.bus.emit('form:submit', { requestId: 'blankets', values: { ...forms.blankets.values } });
  g.until(() => g.form?.requestId === 'lift'); assert.deepEqual(forms.lift.facts, []); assert.ok(forms.lift.empty); assert.equal(forms.insulin.facts.length, 4);
  g.until(() => g.form?.question || g.day.snapshot().req.blankets.status === 'done'); assert.match(g.form.question, /Wie viele/); assert.ok(g.form.facts.includes('20 Decken'), 'help after all');
  assert.ok(!DIALOGS.liftMore.lines.join().includes('Stiege'), 'he forgets the staircase');
});

test('the first message is not through at once: silence, a second try, then the answer', () => {
  const g = at('send2'); g.bus.emit('radio:mode', { mode: 'mesh' }); g.bus.emit('radio:send', {}); g.wait(1.8); assert.match(g.radio.text, /zweites Mal/); assert.ok(g.radio.listening); assert.ok(g.day.tension > 0.8); assert.equal(g.count('help:dispatched'), 0);
  g.wait(4); assert.equal(g.count('help:dispatched'), 1); assert.equal(g.count('mesh:retry'), 1); g.until(() => g.day.state === 'done'); assert.equal(g.count('mesh:retry'), 1, 'only once');
});

test('press to talk always gets an answer that fits', () => {
  const g = game(); g.day.start(); g.until(() => g.day.state === 'climb'); const call = () => { g.said.length = 0; g.bus.emit('radio:call', {}); g.wait(2); return g.said.map((l) => l.text).join(); };
  assert.equal(call(), HAIL.climb); assert.equal(call(), HAIL.again, 'the second time she is just there'); g.air.gerti = 0; assert.equal(call(), ''); assert.match(g.radio.text, /Rauschen/); g.air.gerti = 1;
  g.bus.emit('radio:mode', { mode: 'cb' }); assert.match(call(), /Fernfahrer|Laster/); assert.equal(call(), ''); assert.match(g.radio.text, /kein CB/); g.bus.emit('radio:mode', { mode: 'mesh' }); call(); assert.match(g.radio.text, /Kein anderer Node/);
  g.bus.emit('radio:mode', { mode: 'pmr' }); assert.deepEqual(g.radio.ears.map((e) => e.name), ['Gerti']); g.air.gerti = 0.3; g.wait(1); assert.equal(g.radio.ears[0].quality, 0.3);
  const h = at('send1'); h.said.length = 0; h.bus.emit('radio:call', {}); h.wait(2); assert.equal(h.said.length, 0, 'a message goes first');
});

test('from the hill the first message goes out by voice and is read back, in every case; from below the node takes it', () => {
  for (const first of ['insulin', 'oxygen', 'missing']) {
    const g = game({ cases: [first, 'blankets', 'lift'], vary: {} }), high = () => Math.hypot(g.pos.x - HILL.x, g.pos.z - HILL.z) < 60; g.path = (mode) => { const ok = mode === 'mesh' ? !!g.node : high(); return { ok, weakest: { quality: ok ? 0.9 : 0 } }; };
    g.day.start(); g.until(() => g.day.state === 'climb'); g.pos = { ...HILL }; g.until(() => g.dialog?.choices.some((c) => c.id === 'here')); assert.ok(g.dialog.lines.some((l) => /auch am PMR/.test(l)));
    g.pick('here'); assert.equal(g.day.state, 'send2'); assert.match(g.last('objective').text, /^Ruf die Leitstelle: /); g.wait(30); assert.equal<unknown>(g.dialog, null, 'Jakob waits until the first call is over');
    g.bus.emit('radio:send', {}); g.wait(5); g.bus.emit('radio:send', {}); g.wait(3); assert.equal(g.radio.phase, 'readback'); assert.ok(g.radio.readback.some((r) => r.sent !== r.heard), first);
    g.bus.emit('radio:readback', { ok: false }); g.wait(3); g.bus.emit('radio:readback', { ok: true }); g.wait(3); assert.equal(g.count('help:dispatched'), 1); assert.equal(g.day.state, 'dispatch');
    g.until(() => g.day.snapshot().pick); g.bus.emit('radio:mode', { mode: 'pmr' }); g.pos = { ...HOME }; g.wait(1); assert.match(g.last('objective').text, /^Nimm das Mesh-Gerät/);
  }
  const h = game(); h.path = () => ({ ok: !!h.node, weakest: { quality: h.node ? 0.9 : 0 } }); h.day.start(); h.until(() => h.day.state === 'climb'); h.pos = { ...HILL }; h.until(() => h.dialog?.choices.some((c) => c.id === 'back')); h.pick('back'); h.path = (m) => ({ ok: m === 'mesh', weakest: { quality: 0.9 } }); h.pos = { ...HOME }; h.wait(1); assert.equal(h.day.state, 'send2'); assert.match(h.last('objective').text, /^Nimm das Mesh-Gerät/);
});

test('the node is fetched; whoever goes without it is told once and then gets it', () => {
  const g = game({ box: true }); g.day.start(); g.until(() => g.day.state === 'climb'); assert.match(g.last('objective').text, /Hol den Node/); g.bus.emit('node:taken', {}); assert.match(g.last('objective').text, /Bring den Node/); assert.equal(g.count('toast'), 0);
  const h = game({ box: true }); h.day.start(); h.until(() => h.day.state === 'climb'); h.log.length = 0; h.pos = { x: 35, z: 0 }; h.wait(5); assert.equal(h.count('toast'), 1); assert.match(h.last('toast').text, /Node/); const saved = JSON.parse(JSON.stringify(h.day.snapshot())); assert.equal(saved.box, false);
  h.pos = { x: 60, z: 0 }; h.wait(1); assert.match(h.last('toast').text, /Jakob/); assert.match(h.last('objective').text, /Bring den Node/);
  delete saved.box; const old = game({ box: true }); assert.ok(old.day.restore(saved)); assert.match(old.last('objective').text, /Bring den Node/);
});

test('on a later evening Gerti explains less', () => {
  const lines = (again: boolean) => { const g = game({ cases: CASES, vary: {}, again }); g.day.start(); g.until(() => g.day.state === 'send1'); const said = g.said.length; g.until(() => g.day.state === 'advice' && g.dialog); return [said, g.dialog.lines.length]; };
  const [a, b] = lines(false), [c, d] = lines(true); assert.equal(a - c, 2); assert.equal(b, 3); assert.equal(d, 2);
});

test('nobody chats while the dispatch centre is being called', () => {
  const g = game(); g.day.start(); g.until(() => g.day.state === 'request'); g.said.length = 0; g.wait(120); const l = g.said.find((e) => e.when)!; assert.ok(l.when!()); g.until(() => g.day.state === 'send1'); g.bus.emit('radio:send', {}); assert.ok(!l.when!());
});

test('a call without a message is answered as the path is, on every radio, and never by a node that is not there', () => {
  const g = game({ operator: 'ham' }); g.day.start(); g.until(() => g.day.state === 'climb'); let q = 0.8; g.path = () => ({ ok: q > 0, weakest: { quality: q } });
  const call = (mode: ModeId, quality: number) => { q = quality; g.bus.emit('radio:mode', { mode }); g.bus.emit('radio:call', {}); g.wait(2); return g.radio.text; };
  assert.match(call('cb', 0.8), /^Leitstelle: „Wir hören Sie gut/); assert.match(call('cb', 0.3), /nur schwach/); assert.match(call('vhf', 0.8), /fünf neun/); assert.match(call('vhf', 0.3), /vier drei/); assert.match(call('uhf', 0), /Rauschen/);
  assert.match(call('mesh', 0.8), /direkt gehört/); assert.equal(g.day.snapshot().linked, false);
});

test('with a licence Gerti says why the relay is no way out, without one she tells of the station', () => {
  for (const [operator, yes, no] of [['ham', ASIDES['relay-ham'], DIALOGS.advice.lines[1]], ['free', DIALOGS.advice.lines[1], ASIDES['relay-ham']]] as [string, string, string][]) {
    const g = game({ operator }); g.day.start(); g.until(() => g.day.state === 'climb'); g.said.length = 0; for (let k = 0.05; k < 0.6; k += 0.01) { g.pos = { x: HILL.x * k, z: HILL.z * k }; g.wait(3); }
    const text = g.said.map((l) => l.text); assert.equal(text.filter((t) => t === yes).length, 1, operator); assert.ok(!text.includes(no));
  }
});

test('on the way up the stakes rise: a call in pieces, news of the father, wind', () => {
  const g = at('climb'); g.said.length = 0; g.air.voice = 0.4;
  for (let k = 0.05; k < 0.985; k += 0.01) { g.pos = { x: HILL.x * k, z: HILL.z * k }; g.wait(3); } g.wait(12);
  const text = g.said.map((l) => l.text), cry = text.findIndex((t) => /…/.test(t)); assert.ok(cry >= 3, 'Gerti fills the first streets'); assert.match(text[cry + 1], /Da ruft wer/); assert.ok(text.indexOf(REQUESTS.insulin.news!) > cry); assert.equal(g.count('wind'), 1); assert.equal(new Set(text).size, text.length);
  const h = at('climb'); h.said.length = 0; h.pos = { x: HILL.x * 0.9, z: HILL.z * 0.9 }; h.wait(2); assert.ok(h.said.some((l) => /Da ruft wer/.test(l.text)), 'also with the shortcut'); h.said.length = 0; h.pos = { ...HILL }; h.wait(30); assert.equal(h.said.length, 0, 'nobody talks into the search for the place'); assert.equal(h.count('wind'), 1);
});

test('the light goes out after the last message, and the end waits for it', () => {
  const g = at('arrival', { light: true }); g.wait(8); assert.equal(g.count('light:out'), 1); assert.match(g.last('objective').text, /Licht aus/); assert.ok(g.day.tension > 0.5);
  g.pos = { ...HOME }; g.bus.emit('player:interact', { id: 'moser' }); g.pick(); g.wait(12); g.pick('lamp'); g.wait(30); assert.equal(g.count('closing:start'), 0);
  const h = game({ light: true }); h.pos = { ...HOME }; assert.ok(h.day.restore(JSON.parse(JSON.stringify(g.day.snapshot())))); assert.equal(h.last('light:out').restored, true);
  g.bus.emit('light:on', {}); assert.ok(g.day.tension < 0.2); g.wait(6); assert.equal(g.count('closing:start'), 1); assert.deepEqual([...g.last('closing:start').cases].sort(), [...CASES].sort()); assert.equal(g.last('closing:start').power, 'lamp');
});

test('the tension comes in waves: peaks, and rest after each of them', () => {
  const g = game({ light: true }); g.day.start(); g.until(() => g.day.state === 'done'); const peaks: number[] = [], calm: number[] = []; let up = false;
  for (const t of g.tense) { if (!up && t > 0.8) { up = true; peaks.push(t); } if (up && t < 0.35) { up = false; calm.push(t); } } assert.ok(peaks.length >= 3, `${peaks.length} peaks`); assert.equal(calm.length, peaks.length);
});

test('a weak signal takes words away, always the same ones, and a clear one none', () => {
  const t = 'Da sind Leute drin! Drei Leute! Hört mich denn keiner?'; assert.equal(broken(t, 1), t); assert.equal(broken(t, 0.4), broken(t, 0.4)); assert.ok(broken(t, 0.1).length < broken(t, 0.6).length); assert.match(broken(t, 0.1), /…/);
});

// saves-live-b432df1: every situation of the first public version, written by its own code.
for (const file of ['saves-2026-12-26', 'saves-live-b432df1']) test(`saves from a version before still load and lead to the end: ${file}`, () => {
  const saves = JSON.parse(readFileSync(new URL(`./fixtures/${file}.json`, import.meta.url), 'utf8')) as Record<string, { save: SavedState; pos: Game['pos'] }>; assert.ok(Object.keys(saves).length > 30);
  for (const [name, { save, pos }] of Object.entries(saves)) for (const light of [false, true]) {
    const g = game({ operator: save.operator, light }); g.pos = { ...pos }; if (save.node) g.node = save.node; assert.ok(g.day.restore(save), name); try { g.until(() => g.day.state === 'done'); } catch (e) { assert.fail(`${name}: ${(e as Error).message}`); }
  }
});

test('the engine knows no case: another order and another first case work, and every case is complete', () => {
  for (const [id, r] of Object.entries(REQUESTS)) {
    assert.ok(['person', 'text', 'call'].includes(r.arrives.how), id); for (const d of Object.values(r.dialogs)) assert.ok(DIALOGS[d], `${id}: ${d}`); assert.equal(DIALOGS[r.dialogs.ask].hub, id); assert.ok(r.write.length === 2 && r.result && r.arrive && r.vehicle && Number.isInteger(r.helped), id); if (r.arrives.how !== 'person') assert.ok(r.order && r.hold && r.patience, id);
    if (r.arrives.how === 'call') assert.ok(r.arrives.from && (r as CallCase).call.cry.length === 2 && (r as CallCase).call.cut && (r as CallCase).call.pleas.length && (r as CallCase).call.window && r.dialogs.first, id); if (r.arrives.how === 'person') assert.ok((r as PersonCase).goal.who && (r as PersonCase).hail.talk && (r as PersonCase).hail.tell && (r as PersonCase).dialogs.again && (r as PersonCase).dialogs.wait && (r as PersonCase).dialogs.soon, id);
    for (const f of FIELDS) if (r.prefilled) assert.notEqual(r.answer[f.id], undefined);
  }
  for (const cases of [['insulin', 'lift', 'blankets'], ['insulin', 'lift'], ['insulin']]) { const g = game({ cases }); g.day.start(); g.until(() => g.day.state === 'done'); assert.equal(g.last('end').summary.stats.delivered, cases.length); assert.equal(g.last('end').summary.lines.length, cases.length); }
});
