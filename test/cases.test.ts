// Every evening that can be drawn: names and numbers agree, the decisions lead somewhere, and there is always an end.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Dialog, Events, Form, FormValues, RadioContact, RadioState, Season, Summary } from '../src/core/events.ts';
import { readFileSync } from 'node:fs';
import { createBus } from '../src/core/bus.ts';
import { SEASONS } from '../src/core/climate.ts';
import { createRng } from '../src/core/rng.ts';
import { GENDER, voiceLines } from '../src/audio/voice-lines.ts';
import * as day1 from '../src/story/day1-content.ts';
import type { ModeId } from '../src/radio/propagation.ts';
import { createDay1, type Day, type DayApi, type LogEntry, type SavedState } from '../src/story/day1.ts';
import { SLOTS, draw, pool, tell, versions } from '../src/story/draw.ts';
import { understanding } from '../src/speech/understand.ts';
import * as WORDS from '../src/speech/words.ts';
import { SWAPS, dress } from '../src/story/seasons.ts';
import { cardData } from '../src/ui/card-data.ts';
import { DOORS, TALK } from '../src/world/talk.ts';
import type { Case, PersonCase, Slot } from '../src/story/types.ts';
import type { Full } from './story-day1.test.ts';
const { understand } = understanding(WORDS);

const { CASES, CHOICES, FIELDS, OTHER_FIRST, REQUESTS, VARIANTS } = day1, seasons = Object.keys(SEASONS) as Season[], HOME = { x: 0, z: 0 }, HILL = { x: -1500, z: -900 };
const texts = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(texts) : []);
/** What a season says: the swaps change the content in place, so it is put back afterwards. */
function inSeason<T>(season: Season, f: () => T) {
  const parts: Record<string, unknown>[] = [day1.DIALOGS, day1.REQUESTS, day1.CLOSING, day1.SUMMARY], was = parts.map((p) => structuredClone(p));
  try { dress(parts, season); return f(); } finally { parts.forEach((p, i) => { for (const k of Object.keys(p)) delete p[k]; Object.assign(p, was[i]); }); }
}
const evenings = (season: Season) => { const [a, b, c] = SLOTS.map((s) => pool(s, season)); return a.flatMap((x) => b.flatMap((y) => c.map((z) => [x, y, z]))); };

type Options = { cases: string[]; vary?: Record<string, number>; operator?: string; pick?: number; power?: number; by?: ModeId; wrong?: boolean; save?: boolean; speak?: boolean; deaf?: boolean };
/** two: the choice which message goes first. spoken: what the player has said himself, and over which radio. labels: which message was marked as urgent. */
type Played = {
  log: Events['log:add'][]; said: string[]; dialogs: Dialog[]; pos: { x: number; z: number }; node: Events['node:placed'] | null; closing: Events['closing:start'];
  contacts: RadioContact[]; forms: Form[]; labels: Record<string, boolean>; day: Day; two: Dialog['choices']; spoken?: string[];
};
function play({ cases, vary, operator = 'free', pick = 0, power = 0, by = 'mesh', wrong = false, save = false, speak = false, deaf = false }: Options) {
  const bus = createBus(), g = { log: [], said: [], dialogs: [], pos: { ...HOME }, node: null } as unknown as Played; let dialog = null as Dialog | null, form = null as Form | null, radio = null as Full<RadioState> | null, end = null as Summary | null, tried = false;
  const api: DayApi = { bus, speaks: () => speak, draw: () => ({ cases, vary }), operator: () => operator, playerPos: () => g.pos, places: { leuchtturm: HOME, kogel: HILL }, light: () => true, route: (mode) => { const ok = (['mesh', by].includes(mode) && !!g.node && !(deaf && mode !== 'mesh')) || (operator === 'ham' && mode === 'vhf'); return { ok, weakest: { quality: ok ? 0.8 : 0 } }; } };
  bus.on('dialog', (d) => { dialog = d; g.dialogs.push(d); }); bus.on('dialog:close', () => { dialog = null; }); bus.on('form:open', (f) => { form = f; }); bus.on('form:submit', () => { form = null; }); bus.on('radio:state', (r) => { radio = r as Full<RadioState>; });
  bus.on('node:placed', (n) => { g.node = n; }); bus.on('aside:say', ({ lines }) => g.said.push(...lines.map((l) => l.text))); bus.on('closing:start', (e) => { g.closing = e; }); bus.on('end', (e) => { end = e.summary; }); bus.on('log:add', (l) => g.log.push(l)); bus.on('objective', (o) => { assert.ok(o.text && !/undefined|null/.test(o.text), o.text); });
  g.contacts = []; g.forms = []; g.labels = {}; bus.on('radio:contact', (c) => g.contacts.push(c)); bus.on('form:open', (f) => g.forms.push(f)); bus.on('radio:state', (r) => { for (const m of r.messages) if (m.status === 'ready') g.labels[m.id] = m.urgent; });
  let day = createDay1(api); g.day = day; day.start(); const wait = (t: number) => { for (let i = 0; i < t * 5; i++) day.update(0.2); };
  for (let i = 0; i < 500 && !end; i++) {
    const st = day.state;
    if (save && i % 9 === 8) { const s = JSON.parse(JSON.stringify(day.snapshot())); assert.ok(day.restore(s)); } // stopped and gone on, at any moment
    if (dialog) { const c = dialog.choices, two = c.filter((e) => e.id.startsWith('pick:')); if (two.length) { g.two = two; bus.emit('dialog:choice', { id: two[pick].id }); } else if (c.some((e) => e.id === 'lamp')) bus.emit('dialog:choice', { id: c[power].id }); else bus.emit('dialog:choice', { id: (c.find((e) => e.id.startsWith('ask:')) ?? c[0]).id }); }
    else if (form) { const { answer, slip } = day.script.REQUESTS[form.requestId], values: FormValues = { ...answer }; if (wrong && !tried && slip) { tried = true; values.count = 77; } bus.emit('form:submit', { requestId: form.requestId, values }); }
    else if (radio?.phase === 'readback' && !radio.busy) { bus.emit('radio:readback', { ok: !radio.readback.some((r) => r.sent !== r.heard) }); wait(2); }
    else if (radio?.crib && !radio.busy) { // the player says the message, as in src/speech
      const id = radio.current, req = day.script.REQUESTS[id], text = radio.crib.map((c) => `${c.label}: ${c.text}.`).join(' '); (g.spoken ??= []).push(`${id} ${radio.relay ? 'relay' : radio.mode}`);
      bus.emit('speech:on', { on: true }); wait(1); bus.emit('speech:on', { on: false }); bus.emit('speech:heard', { heard: understand(text, req, id) });
    }
    else if (st === 'intro') { bus.emit('radio:mode', { mode: 'pmr' }); bus.emit('radio:call', {}); wait(2); } else if (st === 'request') bus.emit('player:interact', { id: 'moser' }); else if (st === 'climb') { g.pos = { ...HILL }; wait(1); } else if (st === 'place') { bus.emit('player:interact', { id: 'kogel' }); wait(2); }
    else if (st === 'arrival') { g.pos = { ...HOME }; if (day.known && !day.told) bus.emit('player:interact', { id: 'moser' }); if (g.dialogs.some((d) => d.choices.some((c) => c.id === 'lamp')) && day.snapshot().power) bus.emit('light:on', {}); wait(3); if (g.closing) bus.emit('closing:done', {}); }
    else { const mode = operator === 'ham' && st === 'send1' ? 'vhf' : by; if (st !== 'send1' || operator === 'ham') { if (radio!.mode !== mode) bus.emit('radio:mode', { mode }); } bus.emit('radio:send', {}); wait(2); }
  }
  assert.ok(end, `${cases} ${JSON.stringify(vary)}: stuck in ${day.state}`); return { ...g, end };
}

test('the first evening is the known one, then unseen emergencies come first, always one of each kind', () => {
  assert.deepEqual(draw({ first: true, random: Math.random }), { cases: CASES, vary: {} });
  for (const season of seasons) for (let seed = 1; seed <= 60; seed++) {
    const random = createRng(seed), seen = [...CASES]; let last: { cases: string[]; vary: Record<string, number> } = { cases: CASES, vary: {} };
    for (let round = 0; round < 6; round++) {
      const d = draw({ season, seen, last, random }); d.cases.forEach((id, i) => { assert.equal(REQUESTS[id].arrives.how, SLOTS[i]); assert.ok(pool(SLOTS[i], season).includes(id)); assert.ok(!last.cases.includes(id), 'never twice in a row'); if (seen.includes(id)) assert.ok(pool(SLOTS[i], season).every((o) => seen.includes(o)), `${id} again, although something is new`); assert.ok(versions(id, season).includes(d.vary[id])); });
      seen.push(...d.cases.filter((id) => !seen.includes(id))); last = d;
    }
    for (const slot of SLOTS) assert.ok(pool(slot, season).every((id) => seen.includes(id)), 'after some rounds everything has come');
  }
  assert.deepEqual(draw({ season: 'winter', seen: [], last: { cases: 'x' } as unknown as { cases: string[] }, random: () => 0.99 }).cases.length, 3, 'broken data does no harm');
  for (const id of CASES) { const vary = new Set(); for (let s = 1; s < 30; s++) { const d = draw({ season: 'winter', seen: Object.keys(REQUESTS), last: null, random: createRng(s) }); if (d.cases.includes(id)) vary.add(d.vary[id]); } assert.ok(vary.has(1), `${id} comes back with other numbers`); }
});

test('all twelve first messages can be spoken, in every version, on every kind of radio with a voice, and never over mesh', () => {
  const got = new Set<string>();
  for (const cases of [0, 1, 2, 3].map((i) => SLOTS.map((slot) => Object.keys(REQUESTS).filter((id) => REQUESTS[id].arrives.how === slot)[i]))) for (const [operator, by, deaf] of [['free', 'pmr'], ['free', 'cb'], ['ham', 'vhf'], ['ham', 'uhf'], ['free', 'pmr', true], ['free', 'mesh']] as [string, ModeId, boolean?][]) for (const v of [0, 1]) {
    const g = play({ cases, vary: Object.fromEntries(cases.map((id) => [id, v])), operator, by, deaf, speak: true, save: v === 1 });
    for (const e of g.spoken ?? []) got.add(e); assert.ok(!g.spoken?.some((e) => e.endsWith('mesh')));
    if (by !== 'mesh') assert.deepEqual([...new Set(g.spoken!.map((e) => e.split(' ')[0]))].sort(), [...cases].sort(), `${cases} over ${by}`);
  }
  for (const id of Object.keys(REQUESTS)) for (const how of ['pmr', 'cb', REQUESTS[id].arrives.how === 'person' ? 'vhf' /* sent before the node stands */ : 'uhf', 'relay']) assert.ok(got.has(`${id} ${how}`), `${id} was not spoken over ${how}`);
});

test('every evening, in every season, with and without a licence, with both decisions, is played to its end', () => {
  let n = 0, i = 0;
  for (const season of seasons) inSeason(season, () => {
    for (const cases of evenings(season)) for (const operator of ['free', 'ham']) for (const pick of [0, 1]) for (const v of [0, 1]) {
      i++; const vary = Object.fromEntries(cases.map((id) => [id, versions(id, season).includes(v) ? v : 0])), g = play({ cases, vary, operator, pick, power: i % 2, by: i % 3 ? 'mesh' : 'pmr', wrong: i % 5 === 0, save: i % 4 === 0 }), { end } = g, told = tell(cases, vary); n++;
      assert.equal(end.stats.delivered, 3); assert.ok(g.two, `no choice in ${cases}`); assert.equal(g.two.length, 2); assert.notEqual(g.two[0].label, g.two[1].label);
      const first = g.two[pick].id.slice(5), order = [cases[0], first, cases.slice(1).find((id) => id !== first)!]; assert.deepEqual(g.closing.cases, order, 'the closing scene follows the decision'); assert.deepEqual(end.lines, order.map((id) => told.REQUESTS[id].result));
      assert.deepEqual(g.closing.vary, vary); const sent = g.log.filter((l) => l.status === 'bestätigt' && l.text.startsWith('Wer: ')).map((l) => l.text), right = order.map((id) => FIELDS.map((f) => `${f.label}: ${told.REQUESTS[id].options[f.id]?.find((o) => o.id === told.REQUESTS[id].answer[f.id])!.label ?? told.REQUESTS[id].answer[f.id]}`).join('. ')); for (const t of right) assert.ok(sent.includes(t), t);
      assert.ok(sent.indexOf(right[1]) < sent.indexOf(right[2]) || g.end.stats.returned > 0, 'sent in the chosen order');
      assert.equal(end.stats.helped, order.reduce((a, id) => a + told.REQUESTS[id].helped, 0)); assert.equal(end.decisions.length, 2); assert.ok(end.decisions.every((t) => !/[{}]|undefined/.test(t)), end.decisions.join());
      assert.ok(g.said.includes(told.REQUESTS[order[2]].patience!), 'whoever waits says something'); assert.equal(g.said.some((t) => t === CHOICES.pick.urgent.say || t === CHOICES.pick.later.say || t === CHOICES.pick.equal.say), true);
      if (cases[0] !== 'insulin') { const all = [...g.said, ...g.dialogs.flatMap((d) => [d.speaker, ...d.lines, ...d.choices.map((c) => c.label)]), ...end.lines, ...end.learned].join(' '); assert.doesNotMatch(all, /Moser|Insulin/, String(cases)); }
      const said = g.dialogs.flatMap((d) => d.lines).join(' '); if (told.REQUESTS[cases[0]].later) assert.ok(g.said.includes(told.REQUESTS[cases[0]].later!)); assert.doesNotMatch(said, /undefined/);
    }
  });
  assert.ok(n > 700, String(n));
});

test('callers stand in the radio log under their name, the form says what is counted, the label is what the player wrote', () => {
  for (const season of seasons) inSeason(season, () => { for (const cases of evenings(season)) {
    const g = play({ cases, vary: {} }), told = tell(cases, {}), talks = g.contacts.filter((c) => !c.id), who = (id: string) => told.DIALOGS[told.REQUESTS[id].dialogs.ask].speaker, last = talks.at(-1)!;
    assert.equal(last.name, who(cases[2])); assert.equal(last.was, told.REQUESTS[cases[2]].call!.stranger); assert.ok(talks.some((c) => c.name === who(cases[1]) && c.place === 'leuchtturm'));
    for (const id of cases) { const hint = g.forms.find((f) => f.requestId === id)!.fields.find((f) => f.id === 'count')!.hint; assert.equal(hint, told.REQUESTS[id].each); assert.equal(g.labels[id], told.REQUESTS[id].answer.urgency === 'dringend'); }
    if (season === 'summer') assert.ok(g.forms.every((f) => !/Decken/.test(JSON.stringify(f.fields))) || !cases.includes('blankets'));
  } });
  const bus = createBus(); let form = null as Form | null, radio = null as RadioState | null; bus.on('form:open', (f) => { form = f; }); bus.on('radio:state', (r) => { radio = r; });
  const day = createDay1({ bus, draw: () => ({ cases: CASES, vary: {} }), playerPos: () => HOME, places: { leuchtturm: HOME, kogel: HILL }, light: () => true, route: () => ({ ok: false, weakest: { quality: 0 } }) }); let dialog = null as Dialog | null; bus.on('dialog', (d) => { dialog = d; }); bus.on('dialog:close', () => { dialog = null; });
  day.start(); for (let i = 0; i < 60 && !form; i++) { if (dialog) bus.emit('dialog:choice', { id: dialog.choices.at(-1)!.id }); else if (day.state === 'intro') bus.emit('radio:call', {}); else bus.emit('player:interact', { id: 'moser' }); for (let k = 0; k < 15; k++) day.update(0.2); }
  bus.emit('form:submit', { requestId: form!.requestId, values: { ...REQUESTS.insulin.answer, urgency: 'normal' } }); assert.equal(radio!.messages[0].urgent, false);
});

test('the decision is a real one: the urgent message can wait, and Gerti sees the difference', () => {
  const cases = ['insulin', 'carehome', 'farm'], a = play({ cases, pick: 0 }), b = play({ cases, pick: 1 });
  assert.ok(a.said.includes(CHOICES.pick.urgent.say)); assert.ok(b.said.includes(CHOICES.pick.later.say)); assert.notDeepEqual(a.end.lines, b.end.lines); assert.notEqual(a.end.decisions[0], b.end.decisions[0]);
  assert.ok(play({ cases: ['insulin', 'medicine', 'farm'] }).said.includes(CHOICES.pick.equal.say));
  const radio = play({ cases, power: 0 }), lamp = play({ cases, power: 1 }); assert.equal(radio.closing.power, 'radio'); assert.equal(lamp.closing.power, 'lamp'); assert.ok(radio.said.includes(CHOICES.power.radio.say)); assert.ok(lamp.said.includes(CHOICES.power.lamp.say)); assert.notEqual(radio.end.decisions[1], lamp.end.decisions[1]);
  const evening = (g: ReturnType<typeof play>) => cardData({ rows: [], summary: g.end, season: SEASONS.winter, from: '17:40', weather: { label: 'x', temperature: 1 }, places: [] }, 'A').choice; assert.notEqual(evening(a), evening(b), 'the card knows it');
});

const NUMBER: Record<number, string> = { 2: 'zwei', 3: 'drei', 4: 'vier', 5: 'fünf', 6: 'sechs', 8: 'acht', 9: 'neun', 12: 'zwölf', 14: 'vierzehn', 15: 'fünfzehn', 17: 'siebzehn', 18: 'achtzehn', 20: 'zwanzig' };
test('names and numbers agree everywhere, in every version and season', () => {
  for (const season of seasons) inSeason(season, () => {
    for (const [id, r0] of Object.entries(REQUESTS)) for (const v of versions(id, season)) {
      const t = tell(id === 'insulin' ? [id] : ['insulin', id], { [id]: v }), r = t.REQUESTS[id], at = `${id} v${v} ${season}`, own = texts([r.facts ?? [], r.questions, t.DIALOGS[r.dialogs.ask].lines]).join(' ');
      if (r.answer.count > 1) { const word = NUMBER[r.answer.count]; assert.ok(word, at); assert.match(own.toLowerCase(), new RegExp(`\\b(${r.answer.count}|${word})\\b`), at); for (const q of r.questions) if (q.id === 'count') { assert.ok(q.fact!.includes(String(r.answer.count)), at); assert.ok(q.lines.join(' ').toLowerCase().includes(word), at); } }
      const where = r.options.where.find((o) => o.id === r.answer.where)!.label, no = where.match(/\d+$/)?.[0]; if (no) { const said = r.questions.find((q) => q.id === 'where')!; assert.ok(said.fact!.includes(where.replace(/^.*, /, '')), at); assert.ok(said.lines.join(' ').includes(where.replace(/^.*, /, '')), at); }
      for (const f of FIELDS) if (r.options[f.id]) { const labels = r.options[f.id]!.map((o) => o.label); assert.equal(new Set(labels).size, labels.length, `${at}: ${labels}`); }
      if (r.slip) { const { field, label } = r.slip, right = r.options[field]?.find((o) => o.id === r.answer[field])!.label ?? String(r.answer[field]); assert.notEqual(label, right, at); assert.equal(/\d/.test(label), /\d/.test(right), at); }
      const big = r.result.match(/Alle (\d+)/); if (big) assert.equal(+big[1], r.helped, at); assert.equal(r.answer.what, r0.answer.what);
      if (v) assert.notDeepEqual([r.answer, texts(r)], [r0.answer, texts(r0)], `${at} is not different`);
    }
  });
  const base = texts([day1.DIALOGS, REQUESTS, day1.CLOSING, day1.ASIDES, TALK]), known = new Set([...base, ...SWAPS.map((s) => s.to)]);
  for (const [id, all] of Object.entries(VARIANTS)) for (const v of all) for (const from of Object.keys(v.swap)) assert.ok(known.has(from), `${id}: "${from}" is said nowhere`); for (const from of Object.keys(OTHER_FIRST)) assert.ok(known.has(from), from);
});

test('two cases of one evening do not change each other', () => {
  for (const season of seasons) inSeason(season, () => {
    for (const [a, b, c] of evenings(season)) { const vary = { [a]: 1, [b]: versions(b, season).at(-1)!, [c]: 1 }, all = tell([a, b, c], vary);
      for (const id of [b, c]) { const alone = tell(a === 'insulin' ? ['insulin', id] : [a, id], { [id]: vary[id] }), strip = (r: Case) => JSON.stringify([r.answer, r.questions, r.facts, r.slip, r.result]); assert.equal(strip(all.REQUESTS[id]), strip(alone.REQUESTS[id]), `${a} ${b} ${c}: ${id}`); } }
  });
});

test('everything that is said has a line with the right voice, and strangers have voices of their own', () => {
  const lines = voiceLines({ ...day1, TALK, DOORS }), known = new Map(lines.map((l) => [l.text, l]));
  for (const season of seasons) inSeason(season, () => {
    for (const cases of evenings(season)) for (const v of [0, 1]) { const t = tell(cases, Object.fromEntries(cases.map((id) => [id, versions(id, season).includes(v) ? v : 0])));
      for (const id of cases) { const r = t.REQUESTS[id], say = [...Object.values(r.dialogs).flatMap((d) => t.DIALOGS[d].lines), ...t.CLOSING[r.arrive].lines, ...(r.questions ?? []).flatMap((q) => q.lines), ...[r.meet, r.news, r.slow, r.later, r.patience].filter(Boolean) as string[], ...texts(r.hail ?? {}), ...(r.call ? [...r.call.cry, r.call.cut, ...r.call.pleas, r.call.window] : [])]; for (const text of say) assert.ok(known.has(text), `${id} ${season}: ${text}`); } }
  });
  for (const l of lines) assert.ok(l.voice in GENDER, l.voice);
  const speaks = (id: string) => new Set([...Object.values(REQUESTS[id].dialogs).flatMap((d) => day1.DIALOGS[d].lines), ...REQUESTS[id].questions.flatMap((q) => q.lines)].map((t) => known.get(t)!.voice).filter((v) => v !== 'leitstelle'));
  const want: Record<string, keyof typeof GENDER> = { insulin: 'moser', oxygen: 'wallner', missing: 'kern', blankets: 'jakob', carehome: 'jakob', medicine: 'jakob', lift: 'petek', bus: 'sommer', farm: 'lackner', birth: 'wallner', interpreter: 'jakob', cellar: 'sommer' }; for (const id of Object.keys(REQUESTS)) assert.deepEqual([...speaks(id)], [want[id]], id);
  for (const [id, r] of Object.entries(REQUESTS)) { const d = day1.DIALOGS[r.dialogs.ask]; if (/^(Frau|Herr) /.test(d.speaker)) assert.equal(GENDER[want[id]], d.speaker.startsWith('Frau') ? 'f' : 'm', id); if (r.call) assert.equal(!!r.call.she, GENDER[want[id]] === 'f', id); const model = r.arrives.figure?.model; if (model) assert.equal(model.startsWith('woman') ? 'f' : 'm', GENDER[want[id]], id); }
  assert.ok(lines.filter((l) => l.pending).length < 165);
});

test('nobody who waits or comes along looks like somebody else in the yard or the rooms', () => {
  const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), faces = Object.fromEntries([...read('people/looks.ts').match(/ROOM_FACES = \{(.*?)\}/)![1].matchAll(/(\w+): (\d)/g)].map((m) => [m[1], +m[2]])), used = new Set();
  for (const [, id, model] of read('world/interior-life.ts').matchAll(/\['(\w+)', 'crowd', '\w+',[^\]]*?\{ model: '(\w+)' \}\]/g)) used.add(`${model}/${faces[id]}`); for (const f of ['world/scene.ts', 'people/patrol.ts']) for (const [, model, face] of read(f).matchAll(/model: '(\w+)', look: \{[^}]*?face: (\d)/g)) used.add(`${model}/${face}`);
  for (const [id, r] of Object.entries(REQUESTS)) for (const p of [r.arrives.figure, r.arrives.brings]) if (p) { const k = `${p.model}/${p.look.face}`; assert.ok(!used.has(k), `${id}: ${k}`); used.add(k); }
});

test('whoever borrows a voice is never there in the same evening as its owner', () => {
  const by = (slot: Slot) => Object.keys(REQUESTS).filter((id) => REQUESTS[id].arrives.how === slot).map((id) => day1.DIALOGS[REQUESTS[id].dialogs.ask].speaker);
  assert.ok(by('person').includes('Herr Berger') && by('person').includes('Herr Wallner')); assert.ok(by('call').includes('Frau Fink') && by('call').includes('Frau Sommer'));
});

test('a save from before the new cases, with its draw, what was seen and what is still open, goes on', () => {
  const drawn = { cases: ['oxygen', 'medicine', 'farm'], vary: { oxygen: 1, medicine: 0, farm: 1 } }, make = (draw: NonNullable<DayApi['draw']>) => createDay1({ bus: createBus(), draw, route: () => ({ ok: false }), playerPos: () => HOME });
  const first = make(() => drawn); first.start(); const old = JSON.parse(JSON.stringify(first.snapshot())), day = make(() => ({ cases: ['birth', 'interpreter', 'cellar'], vary: {} })); day.start();
  assert.ok(day.restore(old)); assert.deepEqual(day.snapshot().cases, old.cases); assert.deepEqual(day.snapshot().vary, old.vary); assert.equal(day.script.REQUESTS.oxygen.answer.count, 3);
  const before = ['insulin', 'blankets', 'lift', 'oxygen', 'missing', 'carehome', 'medicine', 'bus', 'farm'], next = draw({ season: 'summer', seen: before, last: { cases: old.cases, vary: old.vary }, random: createRng(4) });
  assert.deepEqual(next.cases, ['birth', 'interpreter', 'cellar'], 'whoever knows the nine gets the new ones first');
});

test('a save without the new parts goes on as the evening it was, and a broken one is not loaded', () => {
  const bus = createBus(), day = createDay1({ bus, route: () => ({ ok: false }), playerPos: () => HOME }); day.start(); const old: SavedState = day.snapshot(); for (const k of ['vary', 'pick', 'hold', 'found', 'power'] as const) delete old[k];
  assert.ok(day.restore(old)); assert.equal(day.script.REQUESTS.insulin.answer.where, 'nebelgasse'); assert.deepEqual(day.snapshot().vary, {}); assert.equal(day.restore({ ...old, cases: ['insulin', 'nope'] }), false);
});

test('the game itself draws: main.ts calls the draw of draw.ts, not something else of that name', () => {
  const main = readFileSync(new URL('../src/main.ts', import.meta.url), 'utf8'), name = main.match(/import \{ draw(?: as (\w+))?, versions \} from '\.\/story\/draw\.ts'/), own = name![1] ?? 'draw';
  assert.match(main, new RegExp(`: ${own}\\(\\{ season: climate\\.season`)); assert.doesNotMatch(main, new RegExp(`(?:const|let|var|function) ${own}\\b`), 'nothing in main.ts hides it');
  assert.throws(() => createDay1({ bus: createBus(), draw: () => undefined } as unknown as DayApi).start(), 'a draw that gives nothing is noticed');
});
