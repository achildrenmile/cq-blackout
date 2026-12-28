import test from 'node:test';
import assert from 'node:assert/strict';
import type { Bus } from '../src/core/bus.ts';
import type { AsideLine, Dialog, EventName, Events, Form, FormValues, RadioState, StoryState, Summary } from '../src/core/events.ts';
import { createBus } from '../src/core/bus.ts';
import { createRng } from '../src/core/rng.ts';
import type { ModeId } from '../src/radio/propagation.ts';
import { createDay1, STATES, HANDLED, type Day, type DayApi, type SavedState } from '../src/story/day1.ts';
import { DIALOGS, REQUESTS, FIELDS } from '../src/story/day1-content.ts';
import { CALLS } from '../src/radio/callsigns.ts';

const HILL = { x: -1500, z: -900 };
const HOME = { x: 0, z: 0 };
const OUT = ['objective', 'dialog', 'dialog:close', 'form:open', 'radio:state', 'log:add', 'log:reset', 'toast', 'end', 'clock', 'help:dispatched', 'help:arrived', 'node:placed', 'closing:start', 'contact'] as const;

/** Everything is there: a test asks for it only where it is, and an error says so if not. */
export type Full<T> = { [K in keyof T]-?: NonNullable<T[K]> };
type Seen = { [K in EventName]: { type: K; data: Events[K] } }[EventName];
type Game = {
  bus: Bus; by: ModeId; pos: { x: number; z: number; yaw?: number }; node: Events['node:placed']; events: Seen[]; dialog: Full<Dialog>; form: Full<Form>; radio: Full<RadioState>; end: Summary; routes: number;
  api: DayApi; day: Day; wait(t: number): void; send(id?: string): void; count(type: EventName): number;
};
type Path = (mode: string, nodes: string[], g: Game) => boolean;

/** Fake game: mesh reaches the dispatch centre once the node stands (unless told otherwise). */
function game({ route, before, operator, by = 'mesh' }: { route?: Path; before?(g: Game): void; operator?: string; by?: ModeId } = {}) {
  const bus = createBus();
  const g = { bus, by, pos: { ...HOME }, node: null, events: [], dialog: null, form: null, radio: null, end: null, routes: 0 } as unknown as Game; // null: not yet there, or closed
  for (const type of OUT) bus.on(type, (data) => g.events.push({ type, data } as Seen));
  bus.on('dialog', (d) => { g.dialog = d as Full<Dialog>; });
  bus.on('dialog:close', () => { g.dialog = null!; });
  bus.on('form:open', (f) => { g.form = f as Full<Form>; });
  bus.on('form:submit', () => { g.form = null!; });
  bus.on('radio:state', (r) => { g.radio = r as Full<RadioState>; });
  bus.on('node:placed', (n) => { g.node = n; });
  bus.on('end', (e) => { g.end = e.summary; });
  before?.(g);
  const api: DayApi = {
    bus, operator: () => operator, playerPos: () => g.pos, places: [{ id: 'leuchtturm', ...HOME }, { id: 'kogel', ...HILL }],
    route: (mode, nodes) => {
      g.routes += 1;
      assert.equal(nodes.length, 2);
      const ok = route ? route(mode, nodes, g) : mode === 'mesh' && !!g.node;
      return { ok, path: ok ? nodes : [], weakest: { quality: ok ? 0.8 : 0 } };
    },
  };
  g.api = api;
  g.day = createDay1(api);
  g.wait = (t: number) => { for (let i = 0; i < t * 10; i++) g.day.update(0.1); };
  g.send = (id: string) => { bus.emit('radio:send', { messageId: id }); g.wait(4); };
  g.count = (type) => g.events.filter((e) => e.type === type).length;
  return g;
}
/** From the hill everything is spoken, so the dispatch centre reads back. */
const spoken: { by: ModeId; route: Path } = { by: 'pmr', route: (mode, n, w) => !!w.node };
const right = (id: string) => ({ ...REQUESTS[id].answer });
const mismatch = (radio: Game['radio']) => radio.readback.some((r) => r.sent !== r.heard);

/** One sensible player step. Returns the state in which it acted. */
function step(g: Game) {
  const { bus, day } = g;
  const was = day.state;
  if (g.dialog) {
    const c = g.dialog.choices;
    bus.emit('dialog:choice', { id: (c.find((e) => e.id !== 'write' && e.id.startsWith('ask:')) ?? c[0]).id });
  } else if (g.form) bus.emit('form:submit', { requestId: g.form.requestId, values: right(g.form.requestId) });
  else if (g.radio?.phase === 'readback' && !g.radio.busy) { bus.emit('radio:readback', { ok: !mismatch(g.radio) }); g.wait(2); }
  else if (was === 'intro') { bus.emit('radio:mode', { mode: 'pmr' }); bus.emit('radio:call', {}); g.wait(2); }
  else if (was === 'request') bus.emit('player:interact', { id: 'moser' });
  else if (was === 'climb') { g.pos = { ...HILL }; g.wait(1); }
  else if (was === 'place') { const at = g.day.snapshot().build?.at ?? HILL; g.pos = { ...g.pos, x: at.x, z: at.z }; bus.emit('player:interact', { id: 'kogel' }); g.wait(3); }
  else if (was === 'arrival') { g.pos = { ...HOME }; if (!day.told) bus.emit('player:interact', { id: 'moser' }); else { g.wait(4); bus.emit('closing:done', {}); } }
  else if (was === 'return') { g.pos = { ...HOME }; g.wait(7); }
  else {
    if (was !== 'send1' && g.radio.mode !== g.by) bus.emit('radio:mode', { mode: g.by });
    g.send(g.radio.current);
    g.wait(1);
  }
  return was;
}
function finish(g: Game, max = 200) {
  const seen: StoryState[] = [];
  for (let i = 0; i < max && g.day.state !== 'done'; i++) { const st = step(g); if (seen.at(-1) !== st) seen.push(st); }
  assert.equal(g.day.state, 'done', `stuck in ${g.day.state}`);
  return seen;
}
function until(g: Game, pred: (g: Game) => unknown) { for (let i = 0; i < 200 && !pred(g); i++) step(g); assert.ok(pred(g)); }

test('whole story: three messages, help arrives three times', () => {
  const g = game();
  g.day.start();
  const seen = finish(g);
  assert.deepEqual(seen, STATES.filter((s) => s !== 'return' && s !== 'done'));
  assert.deepEqual(g.events.filter((e) => e.type === 'help:dispatched').map((e) => e.data.requestId), ['insulin', 'blankets', 'lift']);
  assert.deepEqual(g.events.filter((e) => e.type === 'help:arrived').map((e) => e.data.requestId), ['insulin', 'blankets', 'lift']);
  assert.equal(g.end.stats.delivered, 3);
  assert.equal(g.end.stats.corrections, 0, 'a text needs no read-back'); assert.ok(!g.events.some((e) => e.type === 'radio:state' && e.data.phase === 'readback'));
  assert.match(g.end.time, /^\d\d:\d\d$/);
});

test('return is an optional way and leads to send2', () => {
  const g = game();
  g.day.start();
  until(g, () => g.dialog?.choices.some((c) => c.id === 'back'));
  g.bus.emit('dialog:choice', { id: 'back' });
  assert.equal(g.day.state, 'return');
  g.pos = { ...HOME };
  g.wait(1);
  assert.equal(g.day.state, 'send2');
  finish(g);
});

test('blocked path: noise, no acknowledgement, then advice', () => {
  const g = game();
  g.day.start();
  until(g, () => g.day.state === 'send1' && !g.dialog);
  g.send('insulin');
  assert.match(g.radio.text, /Rauschen/);
  assert.equal(g.radio.phase, 'idle');
  assert.equal(g.count('help:dispatched'), 0);
  assert.ok(!g.events.some((e) => e.type === 'log:add' && e.data.status === 'bestätigt'));
  g.wait(3);
  assert.equal(g.day.state, 'advice');
});

test('path lost before the acknowledgement: not acknowledged, can be repeated', () => {
  let open = true;
  const g = game({ by: 'pmr', route: (mode, n, w) => open && !!w.node });
  g.day.start();
  until(g, () => g.radio.phase === 'readback' && !mismatch(g.radio) && !g.radio.busy);
  open = false;
  g.bus.emit('radio:readback', { ok: true });
  g.wait(2);
  assert.equal(g.count('help:dispatched'), 0);
  assert.equal(g.radio.phase, 'readback');
  open = true;
  g.bus.emit('radio:readback', { ok: true });
  g.wait(2);
  assert.equal(g.count('help:dispatched'), 1);
  finish(g);
});

test('missing and wrong fields lead to a question, not to a failure', () => {
  const g = game();
  g.day.start();
  until(g, () => g.form?.requestId === 'insulin');
  g.bus.emit('form:submit', { requestId: 'insulin', values: { ...right('insulin'), where: '', who: 'moser' } });
  until(g, () => !!g.form?.question);
  assert.deepEqual(g.form.problems, ['where'], 'the dispatch centre asks only for what is missing');
  assert.match(g.form.question, /Wo genau/);
  assert.equal(g.form.facts.length, 4);
  g.bus.emit('form:submit', { requestId: 'insulin', values: { ...right('insulin'), count: 7 } });
  g.send();
  assert.equal<unknown>(g.form, null); assert.equal(g.count('help:dispatched'), 0); g.wait(5); assert.equal<unknown>(g.form, null); until(g, () => !!g.form?.question); // it finds out later, gently
  assert.deepEqual(g.form.problems, ['count']); assert.match(g.events.filter((e) => e.type === 'toast').at(-1)!.data.text, /„7“ stimmt nicht/);
  g.bus.emit('form:submit', { requestId: 'insulin', values: undefined as unknown as FormValues });
  g.send();
  assert.equal(g.form.problems.length, FIELDS.length);
  finish(g);
  assert.equal(g.end.stats.questions, 2); assert.equal(g.end.stats.returned, 1);
});

test('wrong readback is not accepted; needless correction only repeats', () => {
  const g = game(spoken);
  g.day.start();
  until(g, () => g.radio.phase === 'readback');
  assert.ok(mismatch(g.radio));
  for (let i = 0; i < 2; i++) {
    g.bus.emit('radio:readback', { ok: true });
    g.wait(2);
    assert.equal(g.count('help:dispatched'), 0);
    g.bus.emit('dialog:choice', { id: 'ok' });
  }
  assert.ok(g.radio.readback.find((r) => r.id === 'where')!.hint);
  g.bus.emit('radio:readback', { ok: false });
  g.wait(2);
  assert.ok(!mismatch(g.radio));
  g.bus.emit('radio:readback', { ok: false });
  g.wait(2);
  assert.ok(!mismatch(g.radio));
  finish(g); assert.equal(g.end.stats.missed, 1); assert.equal(g.end.stats.corrections, 1, 'the one that Gerti found does not count');
});

test('on voice radio wrong values are read back as they were sent, and can be put right', () => {
  const g = game(spoken); g.day.start(); until(g, () => g.form?.requestId === 'insulin');
  g.bus.emit('form:submit', { requestId: 'insulin', values: { ...right('insulin'), where: 'nebelgasse4' } }); until(g, () => g.radio.phase === 'readback');
  assert.ok(!mismatch(g.radio)); assert.equal(g.radio.readback.find((r) => r.id === 'where')!.heard, 'Nebelgasse 4');
  g.bus.emit('radio:readback', { ok: false }); assert.equal(g.form.requestId, 'insulin'); assert.deepEqual(g.form.problems, []); finish(g); assert.equal(g.end.stats.returned, 0);
});

test('another radio ends the contact', () => {
  const g = game({ route: () => true, by: 'pmr' }); g.day.start(); until(g, () => g.radio.phase === 'readback');
  g.bus.emit('radio:mode', { mode: 'cb' }); assert.equal(g.radio.phase, 'idle'); assert.match(g.radio.text, /Kontakt ist zu Ende/); finish(g);
});

test('urgent message goes first', () => {
  const g = game();
  g.day.start();
  until(g, () => g.dialog?.choices.some((c) => c.id === 'back')); g.bus.emit('dialog:choice', { id: 'back' });
  g.wait(21);
  assert.equal(g.dialog.speaker, 'Jakob, über Mesh'); assert.ok(g.dialog.silent, 'the first text over the new node');
  until(g, () => g.radio.messages.length === 2 && g.day.state === 'send2');
  g.bus.emit('radio:mode', { mode: 'mesh' });
  g.send('blankets');
  assert.equal(g.radio.phase, 'idle');
  assert.match(g.events.filter((e) => e.type === 'toast').at(-1)!.data.text, /geht vor/);
  finish(g);
});

test('no path at all: the mentor relays after three tries', () => {
  const g = game({ route: () => false });
  g.day.start();
  finish(g);
  assert.ok(g.events.some((e) => e.type === 'dialog' && e.data.role === 'relay' && e.data.silent && e.data.speaker === 'Gerti gibt weiter'));
});

test('path always open: the node still goes up for the others', () => {
  const g = game({ route: () => true });
  g.day.start();
  const seen = finish(g);
  assert.ok(seen.includes('climb') && g.node); assert.equal(g.end.stats.noPath, 0);
  assert.match(g.events.filter((e) => e.type === 'dialog').flatMap((e) => e.data.lines).join(' '), /Grad noch durchgekommen/);
});

test('a throwing route counts as no path', () => {
  const g = game({ route: () => { throw new Error('unknown node'); } });
  g.day.start();
  finish(g);
});

test('snapshot and restore after every step, in every state', () => {
  let g = game();
  g.day.start();
  const seen = new Set<StoryState>();
  for (let i = 0; i < 200 && g.day.state !== 'done'; i++) {
    seen.add(g.day.state);
    const snap = JSON.parse(JSON.stringify(g.day.snapshot()));
    const next = game();
    next.pos = { ...g.pos };
    assert.equal(next.day.restore(snap), true);
    assert.equal(next.day.state, g.day.state);
    assert.deepEqual(next.dialog, g.dialog);
    assert.deepEqual(next.form, g.form);
    assert.equal(next.radio.phase, g.radio.phase);
    assert.equal(!!next.node, !!g.node);
    assert.equal(next.count('log:add'), snap.log.length);
    assert.deepEqual(next.day.snapshot(), snap);
    g.day.dispose();
    g = next;
    const back = g.dialog?.choices.find((c) => c.id === 'back');
    if (back) g.bus.emit('dialog:choice', { id: 'back' }); else step(g);
  }
  seen.add(g.day.state);
  assert.deepEqual([...seen], STATES);
  const last = game();
  last.day.restore(g.day.snapshot());
  assert.ok(last.end);
  assert.equal(last.day.restore({ v: 99 } as unknown as SavedState), false);
  assert.equal(last.day.restore(null), false);
});

test('odd event order never causes a dead end', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const rng = createRng(seed);
    const pick = <T>(a: readonly T[]) => a[Math.floor(rng() * a.length)];
    let hole = false;
    const g = game({ route: (mode: string, n, w) => !hole && (seed % 7 === 0 || (seed % 5 !== 0 && mode === 'mesh' && !!w.node)) });
    g.bus.emit('radio:send', {}); // before start
    g.day.start();
    for (let i = 0; i < 250; i++) {
      hole = rng() < 0.2;
      g.pos = pick([HOME, HILL, { x: 400, z: 300 }]);
      const type = pick(HANDLED);
      g.bus.emit(type, ({
        'dialog:choice': { id: g.dialog && rng() < 0.6 ? pick(g.dialog.choices).id : 'ok' },
        'form:submit': { requestId: rng() < 0.6 ? g.form?.requestId : pick(Object.keys(REQUESTS)), values: rng() < 0.5 ? right(g.form?.requestId ?? 'lift') : { who: 'x', count: '-3' } },
        'radio:mode': { mode: pick(['pmr', 'mesh', 'cb']) },
        'radio:send': { messageId: pick([undefined, 'insulin', 'blankets', 'lift', 'nope']) },
        'radio:readback': { ok: rng() < 0.5 },
        'player:near': { id: pick(['leuchtturm', 'kogel', 'leitstelle', 'moser']) },
        'player:interact': { id: pick(['leuchtturm', 'kogel', 'moser', 'x']) },
        'input:action': undefined,
      } as Partial<Record<EventName, unknown>>)[type] as Events[typeof type]);
      if (rng() < 0.7) g.wait(rng() * 4);
    }
    hole = false;
    const snap = g.day.snapshot();
    const h = game({ route: (mode: string, n, w) => seed % 5 !== 0 && mode === 'mesh' && !!w.node });
    h.day.restore(snap);
    try { finish(h); } catch (e) { const z = h.day.snapshot(); assert.fail(`seed ${seed}: ${(e as Error).message} ${JSON.stringify([z.cases, z.req, z.tx, z.timers, z.pick, z.hold, z.call, z.modal, z.queue])}`); }
    assert.deepEqual(h.end.stats.delivered, 3, `seed ${seed}`);
  }
});

test('arrival: Frau Moser is told first, then the closing scene begins, once', () => {
  const g = game();
  g.api.spot = () => ({ x: 3, z: 4 });
  g.day.start();
  until(g, () => g.day.state === 'arrival');
  g.pos = { ...HOME };
  g.wait(120);
  const goal = g.events.filter((e) => e.type === 'objective').at(-1)!.data;
  assert.match(goal.text, /Frau Moser/); assert.equal(goal.target!.x, 3);
  assert.equal(g.count('closing:start'), 0, 'nothing happens before she knows');
  g.bus.emit('player:interact', { id: 'moser' });
  assert.match(g.dialog.lines[0], /Wagen/);
  g.wait(20);
  assert.equal(g.count('closing:start'), 0, 'not into the dialog');
  g.bus.emit('dialog:choice', { id: 'ok' });
  g.wait(5);
  assert.equal(g.count('closing:start'), 1);
  assert.equal(g.count('help:arrived'), 0);
  g.bus.emit('closing:done', {}); g.bus.emit('closing:done', {});
  assert.equal(g.day.state, 'done'); assert.equal(g.count('help:arrived'), 3); assert.equal(g.count('end'), 1);
  assert.deepEqual([g.end.stats.freed, g.end.stats.modes.length > 0, g.end.operator], [3, true, 'free']);
});

test('the closing scene waits until the player is back and nothing else is open, and never blocks the end', () => {
  const g = game();
  g.day.start();
  until(g, () => g.day.state === 'arrival');
  until(g, () => g.day.told);
  g.pos = { ...HILL };
  g.wait(100);
  assert.equal(g.count('closing:start'), 0);
  g.pos = { ...HOME }; g.api.busy = () => true;
  g.wait(20);
  assert.equal(g.count('closing:start'), 0);
  g.api.busy = () => false;
  g.wait(5);
  assert.equal(g.count('closing:start'), 1);
  const h = game(); h.day.restore(g.day.snapshot()); // reload in the middle of the scene
  assert.equal(h.day.state, 'arrival'); h.wait(5); assert.equal(h.count('closing:start'), 1);
  g.wait(100);
  assert.equal(g.day.state, 'done', 'a scene that never reports back');
});

test('Frau Moser can hear the news before the last message is out', () => {
  const g = game();
  g.day.start();
  until(g, () => g.day.state === 'dispatch' && !g.dialog && !g.form);
  g.bus.emit('player:interact', { id: 'moser' }); g.bus.emit('dialog:choice', { id: 'ok' });
  assert.ok(g.day.told); finish(g);
});

test('a save from before the closing scene still leads to the end', () => {
  const g = game();
  g.day.start();
  until(g, () => g.day.state === 'arrival');
  for (const [modal, status] of [['arriveInsulin', ['arrived', 'done', 'done']], ['arriveBlankets', ['arrived', 'arrived', 'done']], ['arriveLift', ['arrived', 'arrived', 'arrived']], [null, ['done', 'done', 'done']]] as const) {
    const old = g.day.snapshot(); for (const k of ['told', 'used'] as const) delete (old as SavedState)[k];
    Object.assign(old, { arrivalAt: 12, waiting: true, modal: modal && { kind: 'dialog', id: modal } }); ['insulin', 'blankets', 'lift'].forEach((k, i) => { old.req[k].status = status[i]; });
    const h = game(); assert.ok(h.day.restore(old)); assert.equal(h.dialog, null); assert.equal(h.day.told, modal !== null); finish(h); assert.equal(h.count('help:arrived'), 3);
  }
});

test('the radio is wanted only while there is something to send', () => {
  const g = game();
  const wanted: Partial<Record<StoryState, Set<boolean>>> = {};
  g.bus.on('radio:state', (r) => { (wanted[g.day.state] ??= new Set()).add(r.needed); });
  g.day.start();
  finish(g);
  for (const s of ['request', 'compose', 'climb', 'place', 'arrival', 'done'] as const) assert.ok(!wanted[s]?.has(true), s);
  for (const s of ['intro', 'send1', 'send2', 'dispatch'] as const) assert.ok(wanted[s]!.has(true), s);
});

test('objectives: Frau Moser herself is the target, mesh is asked for only until it is on', () => {
  const g = game();
  g.api.spot = (id: string) => (id === 'moser' ? { x: 3, z: 4 } : null);
  const last = () => g.events.filter((e) => e.type === 'objective').at(-1)!.data;
  g.day.start();
  until(g, () => g.day.state === 'request');
  assert.deepEqual([last().target!.x, last().target!.z, last().target!.label], [3, 4, 'Frau Moser']);
  until(g, () => g.day.state === 'send2' && !g.dialog && !g.form);
  assert.match(last().text, /Nimm das Mesh-Gerät/);
  g.bus.emit('radio:mode', { mode: 'mesh' });
  assert.doesNotMatch(last().text, /Schalt/);
});

test('the placed node keeps its direction in the save', () => {
  const g = game();
  g.day.start();
  until(g, () => g.day.state === 'place');
  g.pos = { ...HILL, yaw: 1.25 };
  until(g, () => !!g.node);
  assert.equal(g.node.yaw, 1.25);
  const h = game();
  h.day.restore(g.day.snapshot());
  assert.equal(h.node.yaw, 1.25);
});

test('start resets a running game', () => {
  const g = game();
  g.day.start();
  finish(g);
  g.day.start();
  assert.equal(g.day.state, 'intro');
  assert.equal(g.day.snapshot().log.length, 0);
  finish(g);
});

test('content: options contain the answer, choices lead somewhere, targets exist', () => {
  for (const r of Object.values(REQUESTS)) {
    for (const f of FIELDS) {
      if (f.type === 'number') assert.equal(typeof r.answer[f.id], 'number');
      else assert.ok(r.options[f.id]!.some((o) => o.id === r.answer[f.id]));
    }
  }
  for (const [id, d] of Object.entries(DIALOGS)) if (!['intro', 'introNervous', 'composed', 'composedHam'].includes(id)) assert.ok(d.hub || d.pick || d.choices?.length, id); // those are said without a window
  const g = game();
  g.day.start();
  until(g, () => g.day.state === 'climb');
  const o = g.events.filter((e) => e.type === 'objective').at(-1)!.data;
  assert.deepEqual([o.target!.x, o.target!.z], [HILL.x, HILL.z]);
});

test('with a licence 2 m gets through at once, the node goes up for the others', () => {
  const g = game({ operator: 'ham', route: (mode: string, n, w) => mode === 'vhf' || (mode === 'mesh' && !!w.node) });
  g.day.start(); until(g, () => g.day.state === 'send1' && !g.dialog);
  assert.deepEqual(g.radio.modes, ['pmr', 'mesh', 'cb', 'vhf', 'uhf']);
  g.bus.emit('radio:mode', { mode: 'vhf' }); assert.equal(g.radio.mode, 'vhf');
  const seen = finish(g);
  for (const s of ['climb', 'place', 'dispatch', 'arrival'] as const) assert.ok(seen.includes(s), `${s} in ${seen}`);
  assert.equal(g.day.state, 'done');
  assert.ok(g.node); assert.equal(g.end.stats.noPath, 0);
  const said = g.events.filter((e) => e.type === 'dialog').flatMap((e) => e.data.lines).join(' ');
  assert.match(said, /auch ohne Lizenz/); assert.doesNotMatch(said, /schick das Insulin zuerst/);
});

test('without a licence amateur bands stay shut, also from an old save', () => {
  const g = game(); g.day.start(); g.bus.emit('radio:mode', { mode: 'vhf' }); assert.equal(g.radio.mode, 'pmr'); g.bus.emit('radio:mode', { mode: 'cb' }); assert.equal(g.radio.mode, 'cb');
  const old: SavedState = g.day.snapshot(); delete old.operator; delete old.contacts; old.mode = 'vhf'; const h = game({ operator: 'ham' }); assert.ok(h.day.restore(old)); assert.equal(h.day.operator, 'free'); assert.equal(h.radio.mode, 'pmr');
});

test('a contact is logged once and counted at the end', () => {
  const g = game({ operator: 'ham' }); g.day.start(); g.day.contact('ssb'); g.day.contact('ssb');
  const logged = g.events.filter((e) => e.type === 'log:add' && e.data.status === 'Funkkontakt') as { data: Events['log:add'] }[]; assert.equal(logged.length, 1); assert.equal(logged[0].data.to, 'OE0XLM', 'the desk has the callsign of the Leuchtturm'); finish(g); assert.equal(g.end.stats.contacts, 1);
});

test('the first thing the player does is to answer Gerti with the talk key, without any window', () => {
  for (const [operator, knows] of [['free', false], ['free', true], ['ham', true]] as const) {
    const g = game({ operator }), said: string[] = []; g.bus.on('aside:say', ({ lines }) => said.push(...lines.map((l) => l.text))); g.day.start({ knows });
    assert.equal<unknown>(g.dialog, null); assert.ok(g.radio.needed && g.radio.reply && g.radio.callable); assert.equal(said.length, knows ? 0 : 1); g.wait(6); assert.equal(said.length, 1);
    g.wait(30); assert.ok(said.length > 2, 'she calls again'); assert.equal(g.day.state, 'intro'); said.length = 0;
    g.bus.emit('radio:call', {}); assert.match(g.radio.text, /Funkbrücke 1 von Funkbrücke 7/); g.wait(2); assert.equal(g.day.state, 'request'); assert.equal<unknown>(g.dialog, null); g.wait(20);
    assert.match(said[0], /Da ist wer/); assert.match(said.join(' '), /Frau Moser/); assert.equal(said.some((t) => /halben Stunde/.test(t)), !knows, 'only for whoever has not seen the opening');
  }
});

test('with a CB set in the hand Gerti is not reached, but the game goes on with the right one', () => {
  const g = game(); g.day.start(); g.bus.emit('radio:mode', { mode: 'cb' }); g.bus.emit('radio:call', {}); g.wait(2); assert.equal(g.day.state, 'intro'); g.bus.emit('radio:mode', { mode: 'pmr' }); g.bus.emit('radio:call', {}); g.wait(2); assert.equal(g.day.state, 'request');
});

test('with every other radio the game says that Gerti is on PMR, and never just stands there', () => {
  for (const mode of ['vhf', 'uhf', 'cb', 'mesh'] as const) {
    const g = game({ operator: 'ham' }), goals: string[] = []; g.bus.on('objective', (o) => goals.push(o.text)); g.day.start(); assert.match(goals.at(-1)!, /Halt die Sprechtaste/);
    g.bus.emit('radio:mode', { mode }); assert.match(goals.at(-1)!, /auf PMR/, mode); assert.match(g.radio.text, /Gerti ruft auf PMR/, mode);
    g.bus.emit('radio:call', {}); g.wait(2); assert.equal(g.day.state, 'intro'); assert.match(g.radio.text, /Stell auf PMR/, mode); assert.equal(g.radio.busy, false);
    g.bus.emit('radio:mode', { mode: 'pmr' }); assert.match(goals.at(-1)!, /Halt die Sprechtaste/); g.bus.emit('radio:call', {}); g.wait(2); assert.equal(g.day.state, 'request', mode);
  }
});

test('Gerti explains the first call while the key already works, and the talk about the station comes on the way', () => {
  const g = game(), said: AsideLine[] = []; g.day.start(); until(g, () => g.day.state === 'compose'); g.bus.on('aside:say', ({ lines }) => said.push(...lines)); until(g, () => g.day.state === 'send1'); assert.equal<unknown>(g.dialog, null); assert.equal(said.length, 3); assert.ok(said.every((l) => l.when!()));
  g.bus.emit('radio:send', {}); assert.ok(said.every((l) => !l.when!()), 'the first call ends the lesson'); until(g, () => g.day.state === 'advice'); assert.ok(!g.dialog.lines.some((l) => /große Funkstation/.test(l)));
});

test('a save with a window that no longer exists still loads', () => {
  const a = game(); a.day.start(); const s = JSON.parse(JSON.stringify(a.day.snapshot())); s.state = 'intro'; s.modal = { kind: 'dialog', id: 'introTask', line: 0 };
  const b = game(); assert.ok(b.day.restore(s)); b.wait(1); assert.equal(b.dialog, null); finish(b);
});

test('news from Hochau can be passed on once, also after a reload, and only when heard', () => {
  for (const heard of [true, false]) {
    const g = game({ operator: 'ham' }); g.day.start(); if (heard) g.day.contact('dmr'); let offers = 0, thanks = 0;
    g.bus.on('dialog', (d) => { if (d.choices?.some((c) => c.id === 'beds')) offers++; if (d.lines[0].startsWith('Zehn Feldbetten')) thanks++; });
    until(g, () => g.dialog?.choices.some((c) => c.id === 'beds') || g.day.state === 'done');
    assert.equal(offers > 0, heard); if (!heard) continue;
    g.bus.emit('dialog:choice', { id: 'beds' }); assert.equal(thanks, 1); assert.equal(g.day.snapshot().beds, true); const n = offers; finish(g); assert.equal(g.day.state, 'done'); assert.equal(offers, n);
  }
});

test('every device has its own battery, older saves share the one they had', () => {
  const g = game();
  g.day.start();
  until(g, () => g.day.state === 'compose'); g.wait(60);
  g.bus.emit('radio:mode', { mode: 'cb' }); const cb = g.radio.battery;
  g.bus.emit('radio:mode', { mode: 'pmr' }); assert.ok(g.radio.battery < cb);
  const old: SavedState = g.day.snapshot(); delete old.cells; old.battery = 61;
  const h = game(); assert.ok(h.day.restore(old)); assert.equal(h.radio.battery, 61); h.bus.emit('radio:mode', { mode: 'mesh' }); assert.equal(h.radio.battery, 61);
});

/** Everything the dispatch centre says or writes, and how it is shown. */
const fromCentre = (g: Game) => ({ radio: g.events.filter((e) => e.type === 'radio:state').map((e) => e.data.text), dialogs: g.events.filter((e) => e.type === 'dialog' && ['mesh', 'relay', 'dispatch'].includes(e.data.role!)).map((e) => e.data as Dialog) });

test('over mesh the dispatch centre writes, it is never heard', () => {
  const g = game(); g.day.start(); finish(g); const { radio, dialogs } = fromCentre(g);
  assert.ok(dialogs.length >= 4); for (const d of dialogs.filter((e) => !e.speaker.startsWith('Jakob'))) assert.ok(d.silent && d.role === 'mesh' && d.speaker === 'Leitstelle, über Mesh', d.speaker);
  assert.ok(radio.some((t) => /Zugestellt, genau wie geschrieben/.test(t))); assert.ok(!radio.some((t) => /liest zurück|Wir lesen mit/.test(t)));
  assert.doesNotMatch(JSON.stringify(g.events), /OE0/, 'no callsign without amateur radio');
});

test('when Gerti passes it on, nobody hears the dispatch centre itself', () => {
  const g = game({ route: () => false }); g.day.start(); finish(g); const { radio, dialogs } = fromCentre(g);
  assert.equal(dialogs.length, 3); for (const d of dialogs) { assert.ok(d.silent && d.role === 'relay' && d.speaker === 'Gerti gibt weiter'); for (const l of d.lines) assert.match(l, /^„.+“$/); }
  assert.ok(radio.some((t) => t.startsWith('Gerti gibt weiter:'))); assert.ok(g.radio.relay);
});

test('on amateur bands both sides give their callsign, at the start and at the end', () => {
  const g = game({ operator: 'ham', route: (mode: string, n, w) => mode === 'vhf' || (mode === 'mesh' && !!w.node) });
  g.day.start(); until(g, () => g.day.state === 'send1' && !g.dialog); g.bus.emit('radio:mode', { mode: 'vhf' }); until(g, () => g.day.snapshot().req.insulin.status === 'done');
  const { radio, dialogs } = fromCentre(g), own = CALLS.player, centre = CALLS.leitstelle;
  assert.ok(radio.some((t) => t.startsWith(`„${centre} von ${own}`))); assert.ok(radio.some((t) => t.startsWith(`„${own} von ${centre}.`)));
  assert.ok(radio.some((t) => t.includes(`${centre} von ${own}, kommen`))); assert.ok(dialogs[0].lines.at(-1)!.includes(`73, ${centre}`)); assert.ok(dialogs[0].choices[0].label.endsWith(`73, ${own}.`)); assert.ok(!dialogs[0].silent);
  for (const mode of ['pmr', 'cb'] as const) { const f = game({ operator: 'ham', route: () => true }); f.day.start(); until(f, () => f.day.state === 'send1' && !f.dialog); f.bus.emit('radio:mode', { mode }); f.events.length = 0; until(f, () => f.day.snapshot().req.insulin.status === 'done'); assert.doesNotMatch(JSON.stringify(f.events), /OE0/, mode); }
});
