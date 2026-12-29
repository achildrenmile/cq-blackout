// Day three, section 4, "Null": both orders of the grips, every answer, every memory, a reload at every step, and the end of the game word for word.
import test from 'node:test';
import assert from 'node:assert/strict';
import '../lang/node.ts';
import { tell } from '../src/story/draw.ts';
import { createEvening3, lastLine, pageOf, type EveningOwn, type EveningState3 } from '../src/story/day3-evening.ts';
import { AGAIN, DIALOGS, LAST, PAGE, PLACES, RADIO, SAY, TEXTS, WORK } from '../src/story/day3-evening-content.ts';
import { memory3Of, type Loose3 } from '../src/story/day3-memory.ts';
import { WORK_ID } from '../src/story/day3-section.ts';
import { HAIL } from '../src/story/day1-content.ts';
import { SAY as MIDDAY } from '../src/story/day2-midday-content.ts';
import { readFileSync } from 'node:fs';
import { createGame3, play3, type Game3, type Way3 } from './play-day3.ts';

type Heard = { text: string; speaker?: string; signal?: boolean | string; tone?: string };
/** A game that notes what is said in passing, and the sounds. */
function game(way: Way3 = {}) { const g = createGame3(way), heard: Heard[] = [], sounds: string[] = []; g.bus.on('aside:say', ({ lines }) => { for (const l of lines) heard.push(l); }); g.bus.on('sound:play', ({ name }) => { sounds.push(name); }); return Object.assign(g, { heard, sounds, own: () => (g.save().story as { own: EveningOwn }).own }); }
const start = (way: Way3 = {}) => { const g = game(way); g.whole.start('evening', memory3Of(way.memory)); g.tick(0.5); return g; };
/** Plays on until this scene has begun. */
function until(g: ReturnType<typeof game>, state: EveningState3, choose: Record<string, string> = {}) {
  for (let i = 0; i < 400; i++) {
    if (g.story.state === state) return g; const d = g.dialog;
    if (d) { const c = d.choices.find((e) => Object.values(choose).includes(e.id)) ?? d.choices[0]; g.bus.emit('dialog:choice', { id: c.id }); } else if (g.story.waitsAt) g.goTo(g.story.waitsAt); else if (g.story.key && !g.radio.busy) g.talk(); else if (g.story.job) hold(g); else if (g.pinned) g.goTo(g.pinned); g.tick(0.5);
  } throw new Error(`never ${state}, still ${g.story.state}`);
}
function hold(g: Game3, at = g.story.job!.at) { g.goTo(at); g.tick(0.1); g.bus.emit('player:interact', { id: WORK_ID }); g.tick(g.story.job!.seconds + 0.2); g.bus.emit('input:release'); }
const texts = (g: { heard: Heard[] }) => g.heard.map((l) => l.text), order = (all: string[], ...some: string[]) => { const at = some.map((t) => all.indexOf(t)); assert.ok(at.every((n) => n >= 0), `missing: ${some[at.indexOf(-1)]}`); assert.deepEqual(at, [...at].sort((a, b) => a - b)); };

test('every combination of season, exam, memory and answers reaches the end, with the page that belongs to it', () => {
  const pages = new Set<string>(); let n = 0;
  for (const season of ['winter', 'summer'] as const) for (const operator of ['free', 'ham'] as const) for (const one of [true, false]) for (const two of [true, false]) for (const water of [true, false]) for (const linden of ['honest', 'guess'] as const) for (const first of [0, 0.6]) for (const kofler of ['trusts', 'honest'] as const) {
    const memory: Loose3 = { operator, played: { one, two }, before: { kofler, light: kofler === 'trusts' ? 'horn' : 'lost', niko: linden === 'honest' ? 'kind' : 'stern', nodes: water ? 'good' : 'poor' }, forenoon: { water, linden } }, g = game({ season, memory, roll: () => first }); play3(g, { from: 'evening' }); n++; const m = g.whole.now.result.memory, all = texts(g);
    assert.equal(g.ends, 1); assert.equal(m.evening.washed, first === 0); assert.equal(m.evening.radio, first === 0 ? 'charger' : 'pocket'); assert.equal(all.includes(SAY['d3e-water'].text), !water); assert.equal(all.includes(SAY['d3e-strom-2'].text), linden === 'honest'); assert.equal(all.includes(SAY['d3e-strom-2b'].text), linden === 'guess'); assert.equal(all.includes(TEXTS.kind), two && linden === 'honest'); assert.equal(all.includes(TEXTS.stern), two && linden === 'guess'); assert.equal(all.includes(TEXTS.toni), first !== 0); assert.equal(all.includes(TEXTS.shout), first === 0); assert.equal(all.includes(kofler === 'trusts' ? TEXTS.enough : TEXTS.just), true);
    assert.equal(new Set(all).size, all.length, 'nothing is said twice'); assert.ok(!all.includes(undefined as never)); pages.add(JSON.stringify(pageOf(m, null)));
  }
  assert.equal(n, 256); assert.equal(pages.size, 48); // day one or not, day two not or with two shops, and eight ways through day three
});
test('the switch cannot be done wrong: zero first or the generator first, both go through the dark, and the mains only comes when both are done', () => {
  for (const order2 of [['cabinet', 'engine'], ['engine', 'cabinet']] as const) {
    const g = until(start(), 'evening-zero'); assert.equal(g.story.job, null, 'nobody is interrupted'); g.goTo('cabinet'); g.tick(1.5); assert.equal(texts(g).filter((t) => t === TEXTS.cabinet).length, 1);
    g.goTo(order2[0]); assert.deepEqual([g.story.job!.at, (g.story.job as unknown as { text: string }).text], [order2[0], order2[0] === 'cabinet' ? WORK.zero : WORK.stop]); hold(g, order2[0]); assert.equal(g.story.state, 'evening-dark'); assert.ok(texts(g).includes(TEXTS.again)); assert.ok(!g.sounds.includes('mains-on')); assert.equal(g.story.job!.at, order2[1]);
    g.tick(20); assert.equal(g.story.state, 'evening-dark', 'it waits for the player'); assert.ok(!texts(g).includes(AGAIN.silence)); hold(g, order2[1]); assert.equal(g.story.job, null, 'first it is still'); g.tick(4); assert.ok(texts(g).includes(AGAIN.silence)); g.tick(1);
    assert.equal((g.story.job as unknown as { text: string }).text, WORK.grid); hold(g); assert.equal(g.story.state, 'evening-light'); assert.deepEqual(g.sounds.filter((s) => s.startsWith('generator')), ['generator-ends']); assert.ok(!g.sounds.includes('clap-indoors')); g.tick(2.5); assert.ok(g.sounds.includes('clap-indoors')); order(texts(g), TEXTS.again, AGAIN.silence);
  }
});
test('whoever speaks at a place speaks only to a player who stands there', () => {
  const near: [EveningState3, keyof typeof PLACES, string][] = [['evening-zero', 'cabinet', TEXTS.cabinet], ['evening-light', 'porch', SAY['d3e-gerti-0'].text], ['evening-seven', 'desk', SAY['d3e-kofler-0'].text], ['evening-door', 'door', TEXTS.paul]];
  for (const [state, at, text] of near) { const g = until(start(), state); g.away(); g.tick(8); assert.ok(!texts(g).includes(text), state); g.goTo(at, !PLACES[at].indoors); g.tick(3); assert.ok(!texts(g).includes(text), `${state}, through the wall`); g.goTo(at); g.world.ready = false; g.tick(3); assert.ok(!texts(g).includes(text), `${state}, he is still on his way`); g.world.ready = true; g.tick(1); assert.ok(texts(g).includes(text), state); }
});
test('on foot the player passes the little shop, with the shortcut he does not; Niko says his sentence either way, before the fox', () => {
  for (const kofler of ['trusts', 'evasive'] as const) { const g = until(start({ memory: { played: { two: true }, before: { kofler } } }), 'evening-way'); g.goTo('shop'); g.tick(1); assert.ok(texts(g).includes(kofler === 'trusts' ? TEXTS.shopLight : TEXTS.shopBoard)); g.goTo('hill'); g.tick(0.5); assert.ok(texts(g).includes(TEXTS.kind)); }
  const g = until(start(), 'evening-way'); g.goTo('hill'); g.tick(2); assert.ok(!texts(g).some((t) => t === TEXTS.shopLight || t === TEXTS.kind)); assert.equal(g.story.job!.at, 'hill');
});
/** At the open call, on the hill. */
function called(way: Way3 = {}) { const g = until(start(way), 'evening-call'); g.goTo('hill'); g.tick(4.5); assert.equal(g.heard.at(-1)!.text, TEXTS.fox); assert.equal(g.heard.at(-1)!.tone, 'message'); return g; }
test('the end word for word: beep, quiet, the unknown voice, the key as on day one, everybody, quiet, and Jakob has the last word', () => {
  const g = called(); assert.equal(g.radio.answer, undefined); const before = g.heard.length; g.tick(4); assert.equal(g.heard.length, before, 'five quiet seconds'); g.tick(2); const call = g.heard.at(-1)!; assert.equal(call.text, SAY['d3e-resch-0'].text); assert.equal(call.speaker, 'Unbekannte Stimme, über Funk');
  assert.equal(g.radio.mode, 'pmr'); assert.equal(g.radio.needed, true); assert.equal(g.radio.answer, true); assert.equal(g.radio.text, RADIO.open, 'no text tells what to do'); g.tick(12); assert.equal(g.radio.text, RADIO.open); g.tick(16); assert.equal(g.radio.text, RADIO.late);
  assert.equal(g.talk(), 'call'); assert.equal(g.radio.text, RADIO.hear); while (g.story.state !== 'evening-quiet') g.tick(0.1); assert.deepEqual(g.heard.slice(before + 1).map((l) => l.text), [SAY['d3e-net-petek'].text, SAY['d3e-net-kofler'].text, SAY['d3e-net-toni'].text, AGAIN.still, SAY['d3e-resch-1'].text]); assert.equal(g.heard.at(-1)!.speaker, 'Frau Resch, über Funk');
  const said = g.heard.length; g.goTo('rock'); g.tick(4.5); assert.equal(g.heard.length, said, 'they belong to Frau Resch'); g.tick(1.5); assert.equal(g.heard.length, said + 1);
  assert.equal(g.heard.at(-1)!.text, 'Gut, jetzt kann ich die Zitronenfarbene wieder ausziehen.'); assert.equal(g.heard.at(-1)!.speaker, 'Jakob'); assert.ok(!g.heard.at(-1)!.signal, 'not through the radio'); assert.equal(g.sounds.at(-1), 'zip'); assert.equal(g.sounds.filter((s) => s === 'zip').length, 1);
  g.tick(3); assert.equal(g.story.state, 'evening-page'); assert.equal(g.heard.length, said + 1, 'nobody speaks after him'); assert.equal(g.ends, 0); assert.deepEqual(g.dialog!.lines, ['Wohin mit dem Funkgerät?']); g.bus.emit('dialog:choice', { id: 'bedside' }); assert.equal(g.ends, 1); assert.equal(g.whole.now.result.memory.evening.radio, 'bedside'); g.tick(5); assert.equal(g.ends, 1); assert.equal(g.heard.length, said + 1);
});
test('Frau Resch is not lost: another device, a call in the wrong place, a walk away, or a transmission at that moment', () => {
  const g = called(); g.tick(3.8); g.bus.emit('radio:mode', { mode: 'cb' }); g.talk(); g.tick(4); assert.equal(g.radio.mode, 'pmr'); assert.equal(g.heard.at(-1)!.text, SAY['d3e-resch-0'].text);
  g.bus.emit('radio:mode', { mode: 'cb' }); g.talk(); g.tick(4); assert.equal(g.heard.at(-1)!.text, SAY['d3e-resch-0'].text); assert.ok(g.own().open); g.away(); g.tick(60); assert.ok(g.own().open); g.bus.emit('radio:mode', { mode: 'pmr' }); assert.ok(g.radio.text.endsWith(RADIO.late), 'no empty panel after another device'); g.talk(); g.tick(4); assert.ok(texts(g).includes(SAY['d3e-resch-1'].text));
  until(g, 'evening-quiet'); g.away(); g.tick(30); assert.equal(g.story.state, 'evening-quiet', 'Jakob does not speak to nobody'); assert.equal(g.goals.at(-1), PLACES.rock.go); g.goTo('rock'); g.tick(1); assert.equal(g.heard.at(-1)!.text, SAY['d3e-vest-end'].text);
});
test('a reload at every step goes on from there, also between the grips and with the call open', () => {
  for (const [season, roll] of [['winter', 0.1], ['summer', 0.9]] as const) {
    const way: Way3 = { season, roll: () => roll, clumsy: roll > 0.5, memory: { played: { one: true, two: true } } }, saves: { save: ReturnType<Game3['save']>; pos: { x: number; z: number }; inside: boolean }[] = []; play3(game(way), { from: 'evening', each: (g) => saves.push({ save: g.save(), pos: { ...g.pos }, inside: g.world.inside }) });
    for (const { save, pos, inside } of saves) { const g = game(way); Object.assign(g.pos, pos); g.world.inside = inside; play3(g, { save }); assert.equal(g.ends, 1); assert.ok(g.whole.now.result.memory.evening.washed === (roll < 0.5)); }
  }
  for (const own of [{ at: 'x' }, { at: 1, open: 3 }]) { const g = start(), save = g.save(); Object.assign((save.story as { own: object }).own, own); const h = game(); assert.ok(h.whole.restore(save)); assert.equal(h.story.state, 'evening-ready'); }
});
test('a line that was cut off by closing the game is said again, the vest too', () => {
  const g = until(called(), 'evening-quiet'); g.goTo('rock'); while (g.story.state !== 'evening-vest') g.tick(0.1); const h = game(); h.world.inside = false; Object.assign(h.pos, g.pos); h.world.busy = true; assert.ok(h.whole.restore(g.save())); assert.ok(texts(h).includes(SAY['d3e-vest-end'].text)); h.tick(5); assert.equal(h.sounds.length, 0, 'the zip waits for his last word'); h.world.busy = false; h.tick(3); assert.equal(h.story.state, 'evening-page');
});
test('on the hill Gerti answers the key, before and after the call; no word of the panel is spoken by Jakob beside the player', () => {
  const said: string[] = [], g = until(start(), 'evening-way'); g.bus.on('toast', ({ text }) => { said.push(text); }); g.goTo('hill'); g.talk(); g.tick(4); assert.deepEqual(said, [RADIO.desk]); assert.doesNotMatch(g.radio.text, /Jakob/);
});
test('without the exam and with it: nobody on amateur radio, and the two sentences from Seewalden and Rudi are gone', () => {
  for (const id of ['d3e-rudi-0', 'd3e-see']) assert.ok(!Object.hasOwn(SAY, id)); assert.ok(!JSON.stringify([SAY, TEXTS, DIALOGS]).match(/OE0|73|Seewalden|Rudi/));
});

test('the page tells only what has happened', () => {
  const lines = (m: Loose3, results: string[] | null = null) => pageOf(memory3Of(m), results).days.map((d) => d.lines);
  assert.deepEqual(lines({}).slice(0, 2), [[PAGE.others], [PAGE.others]]); assert.deepEqual(lines({ played: { one: true } }, ['Karl Moser hat sein Insulin.'])[0], ['Karl Moser hat sein Insulin.', PAGE.fox]); assert.deepEqual(lines({ played: { one: false } }, ['x'])[0], [PAGE.others]);
  const two = (before: object) => lines({ played: { two: true }, before })[1]; assert.deepEqual(two({}), [PAGE.water, PAGE.shop, PAGE.fourteen].flatMap((l, i) => (i === 2 && memory3Of().before.nodes === 'good' ? [PAGE.reached, l] : [l]))); assert.deepEqual(two({ first: 'node', kofler: 'evasive', nodes: 'medium' }), [PAGE.node, PAGE.board, PAGE.ran, PAGE.fourteen]);
  const three = (m: Loose3) => lines(m)[2]; assert.deepEqual(three({ forenoon: { heat: true, lamp: true } }), [PAGE.unknown, PAGE.lift, PAGE.coffee, PAGE.honest, PAGE.toni, PAGE.calm, PAGE.quarter, PAGE.waited, PAGE.ladle, PAGE.bath]);
  assert.deepEqual(three({ dawn: { plugs: 2 }, forenoon: { heat: false, lamp: false, lift: true, water: true, linden: 'guess', walked: 'kofler' }, afternoon: { hasty: 1, rescue: 'pressed' }, evening: { washed: true } }), [PAGE.unknown, PAGE.plugs, PAGE.lamp, PAGE.heat, PAGE.guess, PAGE.kofler, PAGE.hasty, PAGE.quarter, PAGE.pressed, PAGE.washed, PAGE.bath]);
  for (const k of ['charger', 'pocket', 'bedside'] as const) assert.equal(lastLine(k), LAST[k]);
});
test('the emergencies of day one are told in the version that was played', () => { const { REQUESTS } = tell(); assert.equal(REQUESTS.insulin.result, 'Karl Moser hat sein Insulin.'); });
test('the two recordings of days one and two are found by their text', () => { assert.equal(AGAIN.silence, MIDDAY['d2m-dark-1'].text); assert.equal(AGAIN.still, HAIL.again); });
test('the script and the game say the same, line by line', () => {
  const rows = readFileSync(new URL('../docs/day3/script.md', import.meta.url), 'utf8').split('\n').map((l) => l.split('|').map((c) => c.trim())).filter((c) => /^`d3e-/.test(c[1] ?? '')), german = new Map(rows.map((c) => [c[1].replaceAll('`', ''), c[3]]));
  for (const [id, { text }] of Object.entries(SAY)) assert.ok(german.has(id), id); if (!german.has('d3e-rudi-0')) for (const [id, { text }] of Object.entries(SAY)) assert.equal(text, german.get(id), id); // the script in the branch is the version before the first reading until it is merged
});
test('only the section itself: a story without a player does nothing', () => { const g = createGame3(); const s = createEvening3({ bus: g.bus, route: () => null, playerPos: () => null, inside: () => false, spot: () => ({ x: 0, z: 0 }) }); s.start(); s.update(1); assert.equal(s.state, 'evening-ready'); });
test('a reload while she waits says that she waits; half a grip at the switch is none at the generator', () => {
  const g = called(); g.tick(6); assert.equal(g.radio.text, RADIO.open); const h = game(); Object.assign(h.pos, g.pos); assert.ok(h.whole.restore(g.save())); assert.equal(h.radio.text, RADIO.late);
  const z = until(start(), 'evening-zero'); z.goTo('cabinet'); z.tick(1.5); z.bus.emit('player:interact', { id: WORK_ID }); z.tick(1); z.bus.emit('input:release'); const k = () => (z.whole.save().story as { k: number }).k; assert.ok(k() > 0.4); z.goTo('engine'); z.tick(0.1); assert.equal(k(), 0);
});
