import test from 'node:test';
import assert from 'node:assert/strict';
import type { Dialog, Form, LogbookRow, RadioState, Summary } from '../src/core/events.ts';
import { createBus } from '../src/core/bus.ts';
import { SEASONS } from '../src/core/climate.ts';
import { CALLS } from '../src/radio/callsigns.ts';
import { bearing, between, createLogbook, deskReports, explain, farthest, reportIn, waysOf } from '../src/radio/logbook.ts';
import { HANDHELD } from '../src/radio/operators.ts';
import { createDay1 } from '../src/story/day1.ts';
import { DIALOGS, REQUESTS, SUMMARY } from '../src/story/day1-content.ts';
import { CONTACTS } from '../src/story/station.ts';
import { aboutOf, cardData, cleanName, nameOf, wayName } from '../src/ui/card-data.ts';
import { BANDS, TEXT, WAYS, far } from '../src/ui/keepsake-texts.ts';
import { ORIGIN } from '../src/core/geo.ts';

const setup = (path?: Parameters<typeof createLogbook>[0]['path']) => { const bus = createBus(), book = createLogbook({ bus, path }); bus.emit('clock', { text: '18:00' }); return { bus, book }; };
const evening = (rows: LogbookRow[], change = {}) => ({ rows, summary: { ...SUMMARY, time: '18:47', stats: { corrections: 0, noPath: 0 }, ...change } as unknown as Summary, season: SEASONS.winter, from: '17:20', weather: { label: 'Klar', temperature: -7 }, places: [{ id: 'kogel', name: 'Föhrenkogel' }] });

test('reports are read out of what is really said', () => {
  assert.deepEqual(['Du kommst mit fünf neun.', 'Sie kommen nur mit vier drei.', 'UR RST 579 = QTH', 'SNR -14 KRANKENHAUS', 'RSV 595, 73', 'Ich höre dich klar.'].map(reportIn), ['59', '43', '579', '-14', '595', null]);
  assert.deepEqual(deskReports(CONTACTS.cw), { got: '579', gave: '559' }); assert.deepEqual(deskReports(CONTACTS.ssb), { got: '57', gave: '55' }); assert.deepEqual(deskReports(CONTACTS.dmr), { got: null, gave: null });
});

test('every contact at the desk has a row with callsign and names, and a far town only if the exchange names it', () => {
  const { bus, book } = setup(); for (const id of Object.keys(CONTACTS)) bus.emit('contact', { id });
  bus.emit('contact', { id: 'cw' }); assert.equal(book.rows.length, Object.keys(CONTACTS).length, 'each once');
  for (const r of book.rows) {
    const e = explain(r); assert.match(e.call!, /OE0[A-Z]{3}/, r.mode!); assert.ok(CONTACTS[r.mode!].speaker.includes(e.call!)); assert.equal(e.own, CALLS.mitte);
    assert.ok(nameOf(r) && !/OE0|undefined/.test(nameOf(r)), nameOf(r)); assert.ok(aboutOf(r)); assert.ok(WAYS[e.way!]); if (e.band) assert.ok(BANDS[e.band]);
    assert.equal(!!e.town, r.m !== null); if (e.town) assert.ok(JSON.stringify(CONTACTS[r.mode!]).toLowerCase().includes(e.town.name.toLowerCase()), e.town.name);
  }
  assert.equal(nameOf(farthest(book.rows)!), 'Hamburg');
});

test('distance and direction of far towns', () => {
  const wien = { lat: 48.21, lon: 16.37 }; assert.ok(Math.abs(between(ORIGIN, wien) - 235e3) < 8e3); const b = bearing(wien) * 180 / Math.PI; assert.ok(b > 35 && b < 50, String(b));
  assert.deepEqual([far(184), far(3361), far(233e3)], ['180 m', '3,4 km', 'rund 230 km']);
});

test('a contact over the handheld takes distance, signal and way from the world, a passed on one has no signal', () => {
  const { bus, book } = setup((place: string) => (place === 'nowhere' ? null : { m: 3361.4, q: 0.8, line: [[0, 0], [1, 1]] as [number, number][] }));
  bus.emit('radio:contact', { place: 'leitstelle', name: 'Leitstelle', mode: 'mesh', id: 'insulin' });
  bus.emit('radio:contact', { place: 'leitstelle', name: 'Leitstelle', mode: 'pmr', id: 'blankets', relay: true });
  bus.emit('radio:contact', { place: 'nowhere', name: 'Herr Petek', mode: 'pmr' }); bus.emit('radio:contact', { place: 'nowhere', name: 'Herr Petek', mode: 'pmr' });
  bus.emit('radio:contact', { place: 'leitstelle', name: 'x', mode: 'nope' as 'pmr' });
  assert.deepEqual(book.rows.map((r) => [r.kind, r.m, r.q, r.via]), [['call', 3361, 0.8, null], ['call', 3361, null, 'relay'], ['talk', null, null, null]]);
  assert.equal(explain(book.rows[0]).call, null, 'no callsign outside of amateur radio'); assert.deepEqual(waysOf(book.rows), ['mesh', 'pmr']);
  bus.emit('log:reset', {}); assert.equal(book.rows.length, 0);
});

test('a stranger who has said his name stands in the log under it, once', () => {
  const { bus, book } = setup(() => ({ m: 1700, q: 0.8 })), call = (name: string, was?: string) => bus.emit('radio:contact', { place: 'sonnwendhof', name, mode: 'pmr', was });
  call('Unbekannte Stimme'); const { time } = book.rows[0]; call('Herr Petek', 'Unbekannte Stimme'); call('Herr Petek', 'Unbekannte Stimme');
  assert.deepEqual(book.rows.map((r) => [r.name, r.time, r.m]), [['Herr Petek', time, 1700]]);
});

test('on 2 m the report is the one the dispatch centre has given', () => {
  const { bus, book } = setup(() => ({ m: 3400, q: 0.9 }));
  bus.emit('radio:state', { mode: 'vhf', text: `Leitstelle: „${CALLS.player} von ${CALLS.leitstelle}. Sie kommen nur mit vier drei. Hier Leitstelle.“` } as RadioState); bus.emit('radio:state', { mode: 'vhf', text: 'Die Leitstelle liest zurück.' } as RadioState);
  bus.emit('radio:contact', { place: 'leitstelle', name: 'Leitstelle', mode: 'vhf', id: 'insulin' });
  const e = explain(book.rows[0]); assert.deepEqual([e.call, e.own, e.got], [CALLS.leitstelle, CALLS.player, '43']);
  bus.emit('radio:contact', { place: 'leitstelle', name: 'Leitstelle', mode: 'vhf', id: 'lift' }); assert.equal(explain(book.rows[1]).got, null, 'not the old one again');
});

test('the log goes through a save, and broken rows stay out', () => {
  const { bus, book } = setup(); bus.emit('contact', { id: 'qo100' }); bus.emit('radio:contact', { name: 'Gerti', mode: 'pmr' });
  const saved = JSON.parse(JSON.stringify(book.snapshot())), next = setup().book; next.restore([...saved, null, 7, { time: '18:00', kind: 'desk', mode: 'gone' }, { kind: 'talk' }], {}); assert.deepEqual(next.rows, saved);
});

test('a save from before the log: what is certain is there, the rest stays open', () => {
  const what = REQUESTS.insulin.options.what.find((o) => o.id === REQUESTS.insulin.answer.what)!.label;
  const log = [{ time: '17:40', from: 'Funkbrücke 7', to: 'Leitstelle', text: 'Ruf über PMR', status: 'keine Antwort' }, { time: '17:58', from: 'Funkbrücke 7', to: 'Leitstelle', text: `Wer: Karl Moser, 78. Was: ${what}. Wo: Nebelgasse 14`, status: 'bestätigt' },
    { time: '18:05', from: 'x', to: 'y', text: 'z', status: 'Funkkontakt' }, { time: '18:09', from: 'Funkbrücke 7', to: 'Leitstelle', text: 'Hochau hat zehn Feldbetten frei', status: 'bestätigt' }];
  const { book } = setup(); book.restore(undefined, { log, contacts: ['cw'], used: ['pmr', 'mesh'] });
  assert.deepEqual(book.rows.map((r) => [r.time, r.kind, r.mode, r.id]), [['17:58', 'call', null, 'insulin'], ['18:05', 'desk', 'cw', 'cw']]);
  assert.equal(wayName(book.rows[0]), TEXT.unknownWay); const d = cardData(evening(book.rows), 'A'); assert.ok(!/undefined|null|NaN/.test(JSON.stringify(d)));
  for (const s of [undefined, null, {}, { log: 7, contacts: 'x' }]) { book.restore(undefined, s); assert.deepEqual(book.rows, []); } assert.ok(!/undefined|NaN/.test(JSON.stringify(cardData(evening([]), 'A'))));
});

test('the sentence on the card is only said if it is true', () => {
  const mesh: LogbookRow = { time: '18:00', kind: 'call', mode: 'mesh', id: 'insulin', name: 'Leitstelle', m: 3400, q: 1, via: null, line: [[0, 0], [1, 1], [2, 2]] }, pmr: LogbookRow = { ...mesh, mode: 'pmr', line: [[0, 0], [2, 2]] };
  const says = (rows: LogbookRow[], stats: Partial<Summary['stats']>) => cardData(evening(rows, { stats: { corrections: 0, noPath: 0, ...stats } }), 'A').sentence;
  assert.match(says([mesh], { noPath: 1 }), /Föhrenkogel/); assert.equal(says([mesh], {}), SUMMARY.closing); assert.equal(says([pmr], { noPath: 1 }), SUMMARY.closing);
  assert.match(says([pmr], { corrections: 1 }), /Einen Fehler/); const { bus, book } = setup(); bus.emit('contact', { id: 'qo100' }); assert.match(says(book.rows, {}), /Hamburg/);
});

test('names: one line, not endless, and the invented one when nothing is typed', () => {
  assert.equal(cleanName('  Anna \n Maria ', 'x'), 'Anna Maria'); assert.equal(cleanName('', 'Funkbrücke 7'), 'Funkbrücke 7'); assert.equal(cleanName(null, 'y'), 'y'); assert.equal([...cleanName('📻'.repeat(99), 'x')].length, 40);
});

test('whoever calls over the radio with a new request is in the log', () => {
  for (const [id, d] of Object.entries(DIALOGS)) if (d.choices?.some((c) => /^write/.test(c.do))) assert.ok(d.air, `${id} needs \`air\`, or its call is missing in the radio log`);
});

test('the story tells the log about its contacts, and a loaded save not a second time', () => {
  const bus = createBus(), book = createLogbook({ bus }), day = createDay1({ bus, route: () => ({ ok: true, path: [], weakest: { quality: 0.8 } }), playerPos: () => ({ x: 0, z: 0 }) }); let dialog = null as Dialog | null, form = null as Form | null;
  bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; }); bus.on('form:open', (f) => { form = f; }); const wait = (t: number) => { for (let i = 0; i < t * 10; i++) day.update(0.1); };
  day.start(); bus.emit('radio:call', {}); wait(2); assert.deepEqual(book.rows.map((r) => [r.kind, r.name, r.mode]), [['talk', DIALOGS.intro.speaker, 'pmr']]);
  bus.emit('player:interact', { id: 'moser' }); bus.emit('dialog:choice', { id: 'write' }); assert.equal(book.rows.length, 1, 'Frau Moser stands in front of you'); bus.emit('form:submit', { requestId: form!.requestId, values: { ...REQUESTS.insulin.answer } }); while (dialog) bus.emit('dialog:choice', { id: dialog.choices[0].id });
  bus.emit('radio:mode', { mode: 'mesh' }); bus.emit('radio:send', { messageId: 'insulin' }); wait(9);
  assert.deepEqual([book.rows.at(-1)!.kind, book.rows.at(-1)!.id, book.rows.at(-1)!.mode], ['call', 'insulin', 'mesh']); assert.ok(HANDHELD.mesh); const before = book.snapshot();
  const saved = JSON.parse(JSON.stringify({ story: day.snapshot(), logbook: before })); assert.ok(day.restore(saved.story)); book.restore(saved.logbook, saved.story); assert.deepEqual(book.snapshot(), before);
});
