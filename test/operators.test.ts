import test from 'node:test';
import assert from 'node:assert/strict';
import type { EventName, Events, OperatorId } from '../src/core/events.ts';
import type { Bus } from '../src/core/bus.ts';
import { HANDHELD, OPERATORS, operatorOf } from '../src/radio/operators.ts';
import { MODES } from '../src/radio/propagation.ts';
import { CONTACTS, GROUPS, forecast } from '../src/story/station.ts';
import { createStation } from '../src/world/station.ts';
import { INCIDENTS } from '../src/story/incidents.ts';
import type { Ask } from '../src/world/interior-life.ts';
import { LIVE, WEATHER, setClimate } from '../src/core/climate.ts';
import { createWeather } from '../src/core/weather.ts';
import { createBus } from '../src/core/bus.ts';
import { morseUnits } from '../src/audio/audio.ts';

test('licence-free modes are open to everybody, amateur bands only with a licence', () => {
  assert.deepEqual(OPERATORS.free.modes, ['pmr', 'mesh', 'cb']);
  for (const m of OPERATORS.free.modes) assert.ok(OPERATORS.ham.modes.includes(m));
  for (const o of Object.values(OPERATORS)) for (const m of o.modes) assert.ok(MODES[m] && HANDHELD[m]);
  assert.equal(MODES.cb.relay, false); assert.equal(operatorOf('toString'), 'free'); assert.equal(operatorOf('ham'), 'ham');
});

test('every contact is in exactly one group and complete', () => {
  const all = GROUPS.flatMap((g) => g.contacts); assert.deepEqual([...all].sort(), Object.keys(CONTACTS).sort());
  for (const [id, c] of Object.entries(CONTACTS)) {
    assert.ok(c.label && c.speaker && c.note && c.turns.length > 1, id);
    c.turns.forEach((turn, k) => { const last = k === c.turns.length - 1; assert.ok(turn.lines.length && turn.lines[0].signal || turn.lines[0].text, id); assert.equal(!!turn.options, !last, id); if (!last) assert.equal(turn.options!.filter((o) => !o.wrong).length, 1, `${id} ${k}: one answer goes on`); });
  }
});

test('morse timing', () => assert.deepEqual(morseUnits('CQ'), [3, -1, 1, -1, 3, -1, 1, -3, 3, -1, 3, -1, 1, -1, 3, -7]));

/** view: what the desk asks, null while nothing is open. */
type View = { speaker: string; lines: string[]; choices: { id: string; label: string }[]; pick(id: string): void };
type Desk = { bus: Bus; air: { thunder: number }; log: string[]; signals: string[]; desks: Events['desk']['kind'][]; view: View; station: ReturnType<typeof createStation>; ask: Ask; pick(id: string): void };
function desk(operator: OperatorId = 'ham') {
  setClimate('summer', LIVE); const bus = createBus(), air = { thunder: 0 }, log: string[] = [], signals: string[] = [], desks: Desk['desks'] = []; bus.on('station:signal', (e) => signals.push(e.signal)); bus.on('desk', (e) => desks.push(e.kind));
  const g = { bus, air, log, signals, desks, view: null, station: createStation({ wait: (fn) => fn(), bus, air, weather: createWeather({ random: () => 0.5 }), story: { operator, contact: (id) => log.push(id) } }) } as unknown as Desk;
  g.ask = (speaker, role, lines, choices, pick) => { g.view = { speaker, lines, choices, pick }; }; g.pick = (id) => { const v = g.view; assert.ok(v.choices.some((c) => c.id === id), `${id} in ${v.choices.map((c) => c.id)}`); g.view = null!; v.pick(id); }; return g;
}

const bus = (g: Desk) => g.bus.emit('receiver:clear', {});
test('every contact can be made and leads back to the menu', () => {
  const g = desk(); g.station.open(g.ask);
  for (const group of GROUPS) for (const id of group.contacts) {
    g.view = null!; g.station.open(g.ask); g.pick(group.id); if (group.contacts.length > 1) g.pick(id);
    if (CONTACTS[id].tune) { assert.deepEqual(g.view.choices.map((c) => c.id), ['leave'], 'first the station has to be found'); assert.equal(g.desks.at(-1), 'receiver'); bus(g); }
    CONTACTS[id].turns.slice(0, -1).forEach((turn, k) => {
      assert.ok(!g.log.includes(id)); assert.ok(g.view.choices.some((c) => c.id === 'leave'));
      g.pick('no'); assert.deepEqual(g.view.lines, [turn.options!.find((o) => o.wrong)!.wrong], `${id} ${k}`); g.pick('yes');
    });
    g.pick('next'); assert.ok(g.view.choices.length > 1, id); assert.ok(g.log.includes(id));
  }
  assert.equal(new Set(g.log).size, Object.keys(CONTACTS).length); assert.ok(g.signals.length >= 10);
});

test('no antenna in a thunderstorm, no station without a licence', () => {
  const g = desk(); g.air.thunder = 1; g.station.open(g.ask); assert.match(g.view.lines[0], /abgesteckt/); assert.equal(g.signals.length, 0);
  g.air.thunder = 0; g.station.open(g.ask); g.pick('voice'); g.air.thunder = 1; g.pick('ssb'); assert.match(g.view.lines[0], /abgesteckt/); assert.equal(g.log.length, 0);
  assert.equal(desk('free').station.label(), null); setClimate();
});

test('forecast reads like a teleprinter', () => assert.equal(forecast({ label: 'Schwül', temperature: 23, next: ['Gewitter'] }), '„AUENBRUCK: SCHWUEL, 23 GRAD. SPAETER GEWITTER MOEGLICH.“'));

test('no teleprinter text can contain an umlaut, whatever the weather', () => {
  const labels = [...new Set([...Object.values(WEATHER).flatMap((w) => Object.values(w).map((e) => e.label)), ...Object.values(INCIDENTS).filter((i) => i.air).map((i) => (i as { label: string }).label)])];
  assert.ok(labels.some((l) => /[äöü]/i.test(l)));
  for (const label of labels) for (const temperature of [-7, 23]) assert.match(forecast({ label, temperature, next: labels }), /^„[A-Z0-9 .,:-]+“$/, label);
  assert.match(forecast({ label: 'Äöüß', temperature: 0, next: [] }), /AEOEUESS/);
});

test('a contact can be left at any time, and then does not count', () => {
  const g = desk(); g.station.open(g.ask); g.pick('voice'); g.pick('ssb'); bus(g); g.pick('yes'); g.pick('leave'); assert.equal(g.desks.at(-1), null, 'the receiver is put away'); assert.ok(g.view.choices.some((c) => c.id === 'ssb')); assert.equal(g.log.length, 0); setClimate();
});

test('the desk is put away whenever something else begins, and a late answer does not bring it back', () => {
  for (const [type, data] of [['dialog', { lines: ['Gerti'] }], ['dialog:close', {}], ['ui:restart', {}], ['form:open', {}]] as [EventName, object][]) {
    const g = desk(); let late: () => void = null!; const wait = (fn: () => void) => { late = fn; }; g.station = createStation({ wait, bus: g.bus, air: g.air, weather: createWeather({ random: () => 0.5 }), story: { operator: 'ham', contact() {} } });
    g.station.open(g.ask); g.pick('voice'); g.pick('ssb'); bus(g); g.pick('yes'); assert.equal(g.desks.at(-1), 'receiver'); g.view = null!; g.bus.emit(type, data as Events[typeof type]); assert.equal(g.desks.at(-1), null, type); late(); assert.equal<unknown>(g.view, null, type); bus(g); assert.equal<unknown>(g.view, null, type);
  }
});

test('an answer that falls into a pause comes after it', () => {
  const g = desk(), late: (() => void)[] = []; g.station = createStation({ wait: (fn) => late.push(fn), bus: g.bus, air: g.air, weather: createWeather({ random: () => 0.5 }), story: { operator: 'ham', contact() {} } });
  g.station.open(g.ask); g.pick('voice'); g.pick('ssb'); bus(g); g.pick('yes'); late.shift()!(); g.view = null!; g.bus.emit('ui:pause', { on: true }); late.shift()!(); assert.equal<unknown>(g.view, null); g.bus.emit('ui:pause', { on: false }); assert.match(g.view.lines[0], /Rauschen/); setClimate();
});
