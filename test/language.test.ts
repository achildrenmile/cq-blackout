// Two languages: the German source stays as it is, the English build has everything in English, and a save goes on in both.
import test from 'node:test';
import assert from 'node:assert/strict';
import type { Dialog, EventName, Form, FormValues, RadioContact, RadioState, Summary } from '../src/core/events.ts';
import type { Bus } from '../src/core/bus.ts';
import type { ModeId } from '../src/radio/propagation.ts';
import type { Day, SavedState } from '../src/story/day1.ts';
import type { Draw } from '../src/story/draw.ts';
import vm from 'node:vm';
import { stripTypeScriptTypes } from 'node:module';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import '../lang/node.ts';
import { LANGUAGES } from '../lang/languages.ts';
import { check, read, report, sources } from '../lang/check.ts';
import { page, speak } from '../lang/plugin.ts';
import { texts, translate } from '../lang/texts.ts';
import { parts } from '../lang/en/index.ts';
import type { VoiceLine } from '../src/audio/voice-lines.ts';
import { GENDER2, day2Lines } from '../src/audio/day2-lines.ts';
import { GENDER3, day3Lines } from '../src/audio/day3-lines.ts';
import { createBus } from '../src/core/bus.ts';
import type { Full } from './story-day1.test.ts';

const load = async (lang: string) => {
  const at = (file: string) => import(`../src/${file}${lang === 'de' ? '' : `?lang=${lang}`}`);
  const [day1, content, station, talk, lines, climate, seasons, call, core, draw, logbook, card, words, desk, yard] = await Promise.all(['story/day1.ts', 'story/day1-content.ts', 'story/station.ts', 'world/talk.ts', 'audio/voice-lines.ts', 'core/climate.ts', 'story/seasons.ts', 'radio/callsigns.ts', 'core/lang.ts', 'story/draw.ts', 'radio/logbook.ts', 'ui/card-data.ts', 'ui/keepsake-texts.ts', 'story/desk-text.ts', 'world/yard-talk.ts'].map(at)) as [
    typeof import('../src/story/day1.ts'), typeof import('../src/story/day1-content.ts'), typeof import('../src/story/station.ts'), typeof import('../src/world/talk.ts'), typeof import('../src/audio/voice-lines.ts'), typeof import('../src/core/climate.ts'), typeof import('../src/story/seasons.ts'), typeof import('../src/radio/callsigns.ts'),
    typeof import('../src/core/lang.ts'), typeof import('../src/story/draw.ts'), typeof import('../src/radio/logbook.ts'), typeof import('../src/ui/card-data.ts'), typeof import('../src/ui/keepsake-texts.ts'), typeof import('../src/story/desk-text.ts'), typeof import('../src/world/yard-talk.ts'),
  ];
  return { day1, content, station, talk, lines, climate, seasons, call, LANG: core.LANG, draw, logbook, card, words, desk, yard };
};
type Modules = Awaited<ReturnType<typeof load>>;
const de = await load('de'), en = await load('en');
const GERMAN = /[„äüÄÜ]|ß(?!e\b)|ö(?!hrenkogel)|\b(?:der|das|und|oder|nicht|ist|sind|ein|eine|wir|ich|mit|auf|dem|bei|noch|nach|wird|Leitstelle|Funk\w*|Strom|Meldung|Decken|Uhr|kommen)\b/;
const english = (text: unknown, where: string) => assert.doesNotMatch(String(text).replace('Südhang', '').replaceAll('Brandstätter', '').replace('Strom as in electricity', '') /* names, and Frau Stromberger explains hers */, GERMAN, `German in ${where}: ${text}`);

test('every German text has an English one, and no English one is left over', () => {
  assert.equal(report('en'), '');
  assert.equal(check('en').missing.length, 0);
});

test('texts are found in TypeScript as in JavaScript, and types are no texts', () => {
  assert.ok(sources.some((f) => f.endsWith('.ts'))); for (const f of sources.filter((e) => e.endsWith('.ts'))) assert.deepEqual(texts(read(f), f).map((t) => t.key), texts(stripTypeScriptTypes(read(f)), f.replace(/ts$/, 'js')).map((t) => t.key), f);
  const code = "type A = 'Ein Typ'; type B = { 'Noch ein Typ': `Typ ${string}` }; const a: Record<'Ein Typ', string> = { text: 'Ein Satz.' as const }, b = f<'Ein Typ'>(`Noch ${n!} Meter` satisfies string, x['Zwei Worte']!); function g(this: 'Ein Typ', c: 'Ein Typ' = 'Ein Wort.') {}";
  assert.deepEqual(texts(code, 'src/story/x.ts').map((t) => t.key), ['Ein Satz.', 'Noch {0} Meter', 'Zwei Worte', 'Ein Wort.']);
  assert.ok(translate(code, 'src/story/x.ts', { '*': { 'Ein Satz.': 'A sentence.', 'Noch {0} Meter': '{0} metres to go', 'Ein Typ': 'A type' } }).includes('{ text: "A sentence." as const }, b = f<\'Ein Typ\'>(`${n!} metres to go` satisfies string'));
});

test('a new German line is reported with its file', () => { // what the list looks like when somebody adds one
  const found = texts("const a = { text: 'Schau, ein neuer Satz.' };", 'src/story/x.ts').map((t) => t.key); assert.deepEqual(found, ['Schau, ein neuer Satz.']);
  assert.ok(!Object.hasOwn(LANGUAGES.en['*'], found[0]));
});

test('the German game is built from the source as it stands', () => {
  const { transform } = speak(undefined);
  for (const f of sources) { const code = read(f); assert.equal((transform as (this: object, code: string, id: string) => unknown).call({}, code, new URL(`../${f}`, import.meta.url).pathname), null); assert.equal(translate(code, f, {}), code, f); }
  const html = read('index.html'); assert.equal(page(html, undefined), html);
});

test('English texts are English, and their places for values are the ones of the German text', () => {
  const holes = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join();
  for (const [file, words] of Object.entries(LANGUAGES.en)) for (const [from, to] of Object.entries(words)) {
    if (file !== 'index.html') assert.equal(holes(to), holes(from), from);
    english(to, file); assert.equal(/^\s/.test(to), /^\s/.test(from), `space before: ${from}`); if (from !== 'Du ') assert.equal(/\s$/.test(to), /\s$/.test(from), `space after: ${from}`);
  }
});

test('one German text has one English text', () => {
  const seen = new Map(); for (const [name, list] of Object.entries(parts)) for (const key of Object.keys(list)) { assert.ok(!seen.has(key), `"${key}" is in ${seen.get(key)}.ts and in ${name}.ts`); seen.set(key, name); }
});

test('the English page says that it is English', () => {
  const html = page(read('index.html'), LANGUAGES.en), app = JSON.parse(read('public/data/app_en.json')), german = JSON.parse(read('public/data/app.json'));
  assert.match(html, /<html lang="en">/); assert.match(html, /data\/app_en\.json/); english(/name="description" content="([^"]+)"/.exec(html)![1], 'the description'); english(app.description, 'app_en.json');
  assert.deepEqual({ ...app, lang: 0, description: 0, start_url: 0 }, { ...german, lang: 0, description: 0, start_url: 0 });
});

test('which page is shown: the address, then the choice, then the browser', () => {
  const run = (lang: string, { path = '/', search = '', kept = null, browser = 'fr-FR' }: { path?: string; search?: string; kept?: string | null; browser?: string }) => {
    const html = page(read('index.html'), LANGUAGES[lang]), script = /<script>\n(\{[\s\S]*?)<\/script>/.exec(html)![1]; let to: string | null = null;
    vm.runInNewContext(script, { URLSearchParams, location: { search, hash: '', pathname: path, replace: (u: string) => { to = u; } }, navigator: { language: browser }, localStorage: { getItem() { if (kept === 'blocked') throw new Error('blocked'); return kept; } }, document: { write() {} } }); return to;
  };
  assert.equal(run('de', { browser: 'de-AT' }), null); assert.equal(run('de', { browser: 'de' }), null); assert.equal(run('de', {}), 'en.html'); assert.equal(run('de', { browser: 'en-GB', search: '?q=low' }), 'en.html?q=low');
  assert.equal(run('de', { kept: 'de' }), null); assert.equal(run('de', { browser: 'de', kept: 'en' }), 'en.html'); assert.equal(run('de', { browser: 'de', kept: 'en', search: '?lang=de' }), null); assert.equal(run('de', { browser: 'de', search: '?lang=en' }), 'en.html?lang=en');
  assert.equal(run('de', { search: '?lang=xx', browser: 'de' }), null); assert.equal(run('de', { kept: 'blocked', browser: 'de' }), null);
  for (const path of ['/en.html', '/en']) { assert.equal(run('en', { path, browser: 'de' }), null); assert.equal(run('en', { path, kept: 'de' }), './'); assert.equal(run('en', { path, kept: 'en', search: '?lang=de' }), './?lang=de'); }
});

test('the same callsigns, and none outside amateur radio', () => {
  assert.deepEqual(en.call.CALLS, de.call.CALLS); const CALL = /(?:DL\/)?OE0[A-Z]{3}(?:-\d{1,2})?/g, calls = (o: unknown) => (JSON.stringify(o).match(CALL) ?? []).sort();
  for (const id of Object.keys(de.station.CONTACTS)) assert.deepEqual(calls(en.station.CONTACTS[id]), calls(de.station.CONTACTS[id]), id);
  const { ASIDES, CLOSING, DIALOGS, OPENING, REQUESTS } = en.content; assert.deepEqual(calls({ ASIDES, CLOSING, DIALOGS, OPENING, REQUESTS, TALK: en.talk.TALK, YARD: en.yard.YARD, HAIL: en.content.HAIL, NIGHT: en.content.NIGHT, CHOICES: en.content.CHOICES, VARIANTS: en.content.VARIANTS }), []);
  assert.equal(en.call.phonetic(en.call.CALLS.leitstelle), 'Oscar Echo Zero, X-ray, Lima, Sierra'); assert.equal(en.call.phonetic('73, DL/OE0HBK, out.'), '73, Delta Lima, stroke, Oscar Echo Zero, Hotel, Bravo, Kilo, out.');
});

test('ids are the same in both languages', () => {
  const ids = (o: unknown, key = ''): string[] => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => ids(v, k).map((s) => `${k}.${s}`)) : [key && ['id', 'do', 'role', 'hub', 'who', 'what', 'where', 'urgency', 'field', 'type', 'voice', 'signal'].includes(key) ? String(o) : '']);
  for (const name of ['FIELDS', 'REQUESTS', 'DIALOGS', 'CLOSING', 'SUMMARY', 'ASIDES', 'OPENING', 'CHOICES', 'GREETING', 'HAIL', 'NIGHT', 'TRAFFIC', 'TRUCKER'] as const) assert.deepEqual(ids(en.content[name]), ids(de.content[name]), name);
  assert.deepEqual(ids(en.station.CONTACTS), ids(de.station.CONTACTS));
  for (const s of en.seasons.SWAPS) { english(s.from, 'seasons.ts'); english(s.to, 'seasons.ts'); }
});

const all = (m: Modules) => m.lines.voiceLines({ ...m.content, TALK: m.talk.TALK, DOORS: m.talk.DOORS, CONTACTS: m.station.CONTACTS });
test('every spoken line exists in both languages, under the same id and by the same person', () => {
  const pick = (l: VoiceLine) => [l.id, l.voice, l.radio, !!l.door]; assert.deepEqual(all(en).map(pick), all(de).map(pick));
  for (const l of all(en)) english(l.text, l.id);
  const story = ['src/story/exchange.ts', 'src/story/day1.ts'].map((f) => translate(read(f), f, LANGUAGES.en)).join('\n'); for (const p of en.lines.PHRASES) assert.ok(story.includes(p), p);
});

// ---- the same game in both languages ----
const OUT = ['objective', 'dialog', 'form:open', 'radio:state', 'log:add', 'toast', 'end', 'aside:say', 'seek', 'work', 'radio:contact', 'closing:start'] as const;
const HOME = { x: 0, z: 0 }, HILL = { x: -1500, z: -900 }, FIRST = { cases: ['insulin', 'blankets', 'lift'], vary: {} };
type Seen = [type: EventName, data: { [K in 'phase' | 'mode' | 'busy' | 'state']?: unknown } & { choices?: { id: string }[]; fields?: { id: string }[] } | null];
/** dialog, form: null while nothing is open. tries: how often each form was sent. */
type Game = {
  bus: Bus; events: Seen[]; pos: { x: number; z: number }; node: unknown; dialog: Full<Dialog>; form: Full<Form>; radio: Full<RadioState>; tries: Record<string, number>; hasty: number; closing?: boolean;
  day: Day; wait(t: number): void; step(n: number): void;
};
/** Evenings with every case and every other version of it. */
const EVENINGS: Draw[] = [FIRST, { cases: ['insulin', 'blankets', 'lift'], vary: { insulin: 1, blankets: 1, lift: 1 } }, { cases: ['oxygen', 'carehome', 'bus'], vary: {} }, { cases: ['oxygen', 'carehome', 'bus'], vary: { oxygen: 1, carehome: 1, bus: 1 } }, { cases: ['missing', 'medicine', 'farm'], vary: {} }, { cases: ['missing', 'medicine', 'farm'], vary: { missing: 1, medicine: 1, farm: 1 } }, { cases: ['birth', 'interpreter', 'cellar'], vary: {} }, { cases: ['birth', 'interpreter', 'cellar'], vary: { birth: 1, interpreter: 1, cellar: 1 } }];
function game(m: Modules, operator: string, by: ModeId, evening: Draw = FIRST) {
  const bus = createBus(), g = { bus, events: [], pos: { ...HOME }, node: null, dialog: null, form: null, radio: null, tries: {}, hasty: 0 } as unknown as Game; // null: not yet there, or closed
  for (const type of OUT) bus.on(type, (data) => g.events.push([type, data as Seen[1]]));
  bus.on('dialog', (d) => { g.dialog = d as Full<Dialog>; }); bus.on('dialog:close', () => { g.dialog = null!; }); bus.on('form:open', (f) => { g.form = f as Full<Form>; }); bus.on('form:submit', () => { g.form = null!; }); bus.on('radio:state', (r) => { g.radio = r as Full<RadioState>; }); bus.on('node:placed', (n) => { g.node = n; }); bus.on('closing:start', () => { g.closing = true; });
  g.day = m.day1.createDay1({ bus, draw: () => evening, light: () => true, operator: () => operator, playerPos: () => g.pos, places: { leuchtturm: HOME, kogel: HILL }, route: (mode) => { const ok = !!g.node && (mode === 'mesh' || by !== 'mesh'); return { ok, path: [], weakest: { quality: ok ? 0.8 : 0 } }; } });
  g.wait = (t: number) => { for (let i = 0; i < t * 10; i++) g.day.update(0.1); };
  g.step = (n: number) => {
    const { day } = g, was = day.state;
    if (g.dialog) { const c = g.dialog.choices; bus.emit('dialog:choice', { id: (c.find((e) => e.id === 'nervous' || e.id === 'why' || e.id === 'beds' || e.id.startsWith('ask:')) ?? c[n % 2 ? c.length - 1 : 0]).id }); }
    else if (g.form) { const r = day.script.REQUESTS[g.form.requestId], v: FormValues = { ...r.answer }; const round = (g.tries[g.form.requestId] = (g.tries[g.form.requestId] ?? 0) + 1); if (round === 1) delete v.where; if (round === 2 && r.options?.who) v.who = r.options.who.find((o) => o.id !== r.answer.who)!.id; bus.emit('form:submit', { requestId: g.form.requestId, values: v }); }
    else if (g.radio?.phase === 'readback' && !g.radio.busy) { bus.emit('radio:readback', { ok: !g.hasty++ || !g.radio.readback.some((r) => r.sent !== r.heard) }); g.wait(2); }
    else if (was === 'intro') { bus.emit('radio:mode', { mode: 'pmr' }); bus.emit('radio:call', {}); g.wait(2); }
    else if (was === 'request') bus.emit('player:interact', { id: 'moser' });
    else if (was === 'climb') { g.pos = { ...HILL }; g.wait(1); }
    else if (was === 'place') { bus.emit('player:interact', { id: 'kogel' }); g.wait(3); if (n % 2) day.contact('dmr'); }
    else if (was === 'arrival') { g.pos = { ...HOME }; if (day.known && !day.told) bus.emit('player:interact', { id: 'moser' }); if (day.snapshot().power) bus.emit('light:on', {}); g.wait(4); if (g.closing) bus.emit('closing:done', {}); }
    else if (was === 'return') { g.pos = { ...HOME }; g.wait(7); }
    else { if (was !== 'send1' && g.radio.mode !== by) bus.emit('radio:mode', { mode: by }); bus.emit('radio:send', { messageId: g.radio.current }); g.wait(3); }
  };
  return g;
}
const strings = (o: unknown): string[] => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : []);
const shape = (events: Seen[]) => events.map(([type, d]) => [type, d?.phase, d?.mode, d?.busy, d?.state, d?.choices?.map((c) => c.id).join(), d?.fields?.map((f) => f.id).join()].join());

test('one game played in both languages goes the same way, and nothing German is seen in English', () => {
  for (const evening of EVENINGS) for (const [operator, by] of [['free', 'mesh'], ['free', 'pmr'], ['ham', 'vhf']] as const) {
    const a = game(de, operator, by, evening), b = game(en, operator, by, evening); a.day.start(); b.day.start();
    for (let n = 0; n < 300 && a.day.state !== 'done'; n++) { a.step(n); b.step(n); assert.equal(b.day.state, a.day.state, `step ${n}`); }
    assert.equal(a.day.state, 'done', `${evening.cases} ${operator} ${by}`); assert.deepEqual(shape(b.events), shape(a.events)); for (const [type, d] of b.events) for (const s of strings(d)) english(s, type);
  }
});

test('a save holds no sentences and goes on in the other language', () => {
  for (const [from, to] of [[de, en], [en, de]]) for (const [evening, operator, by] of [[FIRST, 'free', 'pmr'], [EVENINGS[3], 'ham', 'vhf'], [EVENINGS[4], 'free', 'mesh']] as const) {
    const g = game(from, operator, by, evening); g.day.start();
    for (let n = 0; n < 300 && g.day.state !== 'done'; n++) {
      const save = JSON.parse(JSON.stringify(g.day.snapshot())); for (const s of strings(save)) assert.doesNotMatch(s, /\s/, `a sentence in the save: ${s}`);
      const h = game(to, operator, by); h.node = g.node; h.pos = { ...g.pos }; assert.ok(h.day.restore(save)); assert.equal(h.day.state, g.day.state);
      if (to === en) for (const [type, d] of h.events) for (const s of strings(d)) english(s, `${type} after loading`);
      assert.deepEqual(h.radio?.readback?.map((r) => r.id), g.radio?.readback?.map((r) => r.id)); assert.equal(h.events.filter(([t]) => t === 'log:add').length, save.log.length);
      if (h.radio.readback) assert.deepEqual(h.radio.readback.map((r) => r.sent !== r.heard), g.radio.readback.map((r) => r.sent !== r.heard));
      g.step(n);
    }
    assert.equal(g.day.state, 'done');
  }
});

test('a save from before, with German sentences in it, still loads in both', () => {
  const g = game(de, 'free', 'pmr'); g.day.start(); for (let n = 0; n < 200 && !(g.form?.question); n++) g.step(n); assert.ok(g.form?.question);
  const save = g.day.snapshot(), old = { ...save, text: 'Nur Rauschen. Keine Antwort.', log: [{ time: '17:30', from: 'Funkbrücke 7', to: 'Leitstelle', text: 'Ruf über PMR', status: 'keine Antwort' }], modal: { ...save.modal, ask: undefined, question: g.form.question } };
  for (const m of [de, en]) {
    const h = game(m, 'free', 'pmr'); h.node = g.node; assert.ok(h.day.restore(JSON.parse(JSON.stringify(old)))); const lines = h.events.filter(([t]) => t === 'log:add').map(([, e]) => e);
    if (m === de) { assert.equal(h.form.question, g.form.question); assert.deepEqual(lines, old.log); } else { english(h.form.question, 'the form'); assert.deepEqual(lines, []); assert.equal(h.day.snapshot().log.length, 1); }
  }
});

test('the names and numbers of a changed case are changed everywhere, as in German', () => {
  const words = new Map(Object.entries(LANGUAGES.en).flatMap(([f, list]) => (f === '*' || f.startsWith('src/story/') ? Object.entries(list) : [])));
  const same = (d: unknown, e: unknown, where: string) => { if (typeof d === 'string') { if (words.has(d)) assert.equal(e, words.get(d), where); } else if (d && typeof d === 'object') for (const k of Object.keys(d)) same((d as Record<string, unknown>)[k], (e as Record<string, unknown>)[k], `${where}.${k}`); };
  for (const { cases, vary } of EVENINGS) same(de.draw.tell(cases, vary), en.draw.tell(cases, vary), cases.join());
});

test('the radio log, the card and the radio desk in English', () => {
  const book = (m: Modules) => { const bus = createBus(), b = m.logbook.createLogbook({ bus, path: () => ({ m: 1234, q: 0.8 }) }); bus.emit('clock', { text: '18:00' }); bus.emit('radio:contact', { place: 'leuchtturm', name: m.content.DIALOGS.intro.speaker, who: 'intro', mode: 'pmr' }); bus.emit('radio:contact', { place: 'leitstelle', name: m.content.NAMES.leitstelle, who: null, mode: 'mesh', id: 'insulin' }); for (const id of Object.keys(m.station.CONTACTS)) bus.emit('contact', { id }); return b; };
  const a = book(de), b = book(en), c = book(en); assert.deepEqual(b.rows.map((r) => r.id), a.rows.map((r) => r.id));
  c.restore(JSON.parse(JSON.stringify(a.snapshot())), {}, (who) => en.content.DIALOGS[who!]?.speaker ?? en.content.NAMES.leitstelle); assert.deepEqual(c.rows, b.rows, 'a log written in German');
  for (const [i, r] of b.rows.entries()) { const x = en.logbook.explain(r), y = de.logbook.explain(a.rows[i]); assert.deepEqual([x.got, x.gave, x.call, x.own], [y.got, y.gave, y.call, y.own], (r.id ?? r.name)!); english(en.card.nameOf(r), r.id!); english(en.card.wayName(r), r.id!); assert.doesNotMatch(en.card.nameOf(r), /OE0/); }
  const summary = { title: en.content.SUMMARY.title, time: '20:30', closing: en.content.SUMMARY.closing, stats: { corrections: 1 }, decisions: [en.content.CHOICES.power.lamp.end] } as unknown as Summary, season = { label: 'Winter', month: 'January' };
  for (const rows of [b.rows, b.rows.slice(0, 2)]) for (const t of strings(en.card.cardData({ rows, summary, season, from: '17:30', weather: { label: 'Snow', temperature: -3 }, places: [] }, 'Kim'))) english(t, 'the card');
  for (const f of Object.values(en.desk.DESK)) for (const t of strings(f)) english(t, 'the radio desk'); for (const t of strings(en.yard.YARD)) english(t, 'yard-talk.ts');
  assert.equal(en.words.far(3400), '3.4 km'); assert.equal(de.words.far(3400), '3,4 km'); assert.equal(en.words.far(230000), 'about 230 km');
});

const recordings = new URL('../public/voice/en/', import.meta.url), silent = { skip: !existsSync(recordings) && 'not recorded yet' };
test('English recordings, as soon as there are any, belong to the present lines', silent, () => {
  const manifest = JSON.parse(readFileSync(new URL('../tools/voice/manifest-en.json', import.meta.url), 'utf8'));
  for (const l of all(en)) { assert.ok(existsSync(new URL(`${l.id}.mp3`, recordings)), `no recording of ${l.id}`); assert.equal(manifest[l.id]?.text, l.text, `the text of ${l.id} has changed`); assert.equal(manifest[l.id].voice, l.voice, l.id); }
  const ids = new Set(all(en).map((l) => `${l.id}.mp3`)); assert.deepEqual(readdirSync(recordings).filter((f) => !/^d\d/.test(f) /* day2-voice.test.ts */ && !ids.has(f)), [], 'a file without a line');
});

test('English men sound like men and women like women, also over the radio', silent, () => {
  const manifest = JSON.parse(readFileSync(new URL('../tools/voice/manifest-en.json', import.meta.url), 'utf8')), { GENDER, PITCH } = en.lines;
  for (const l of all(en)) {
    const { pitch, low, timbre } = manifest[l.id], woman = GENDER[l.voice] === 'f', [from, to] = PITCH[GENDER[l.voice]];
    assert.ok(pitch >= from && pitch <= to, `${l.id}: ${l.voice} at ${pitch} Hz`); assert.ok((woman ? timbre.woman : -timbre.woman) >= 0.3, `${l.id}: ${l.voice} has a timbre of ${timbre.woman}`); assert.ok(timbre.same >= (l.text.length < 30 ? 0.5 : 0.6) /* a second or two is too short to know a voice by */, `${l.id} does not sound like ${l.voice} (${timbre.same})`); if (woman) assert.ok(low <= 0.06, `${l.id}: ${low} of it is low`);
  }
});

test('every English speaker has a planned voice of the right sex', async () => {
  const plan = JSON.parse(readFileSync(new URL('../tools/voice/voices-en.json', import.meta.url), 'utf8')) as Record<string, { sex: string; made: string }>, { GENDER } = en.lines;
  assert.deepEqual(Object.keys(plan).sort(), [...new Set([...all(en), ...day2Lines(), ...day3Lines().filter((l) => l.voice !== 'resch') /* her voice has not been chosen yet */].map((l) => l.voice))].sort());
  for (const [who, v] of Object.entries(plan)) { assert.equal(v.sex, GENDER[who] ?? GENDER2[who] ?? GENDER3[who], who); assert.match(v.made, v.sex === 'f' ? /^Female voice\./ : /^Male voice\./, who); assert.doesNotMatch(v.made, v.sex === 'f' ? /\bmasculine\b/ : /\bfeminine\b/, who); }
});
