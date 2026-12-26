// Two languages: the German source stays as it is, the English build has everything in English, and a save goes on in both.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync } from 'node:fs';
import '../lang/node.mjs';
import { LANGUAGES } from '../lang/languages.mjs';
import { check, read, report, sources } from '../lang/check.mjs';
import { page, speak } from '../lang/plugin.mjs';
import { texts, translate } from '../lang/texts.mjs';
import { parts } from '../lang/en/index.js';
import { createBus } from '../src/core/bus.js';

const load = async (lang) => {
  const at = (file) => import(`../src/${file}${lang === 'de' ? '' : `?lang=${lang}`}`);
  const [day1, content, station, talk, lines, climate, seasons, call, core] = await Promise.all(['story/day1.js', 'story/day1-content.js', 'story/station.js', 'world/talk.js', 'audio/voice-lines.js', 'core/climate.js', 'story/seasons.js', 'radio/callsigns.js', 'core/lang.js'].map(at));
  return { day1, content, station, talk, lines, climate, seasons, call, LANG: core.LANG };
};
const de = await load('de'), en = await load('en');
const GERMAN = /[„äüÄÜ]|ß(?!e\b)|ö(?!hrenkogel)|\b(?:der|das|und|oder|nicht|ist|sind|ein|eine|wir|ich|mit|auf|dem|bei|noch|nach|wird|Leitstelle|Funk\w*|Strom|Meldung|Decken|Uhr|kommen)\b/;
const english = (text, where) => assert.doesNotMatch(String(text), GERMAN, `German in ${where}: ${text}`);

test('every German text has an English one, and no English one is left over', () => {
  assert.equal(report('en'), '');
  assert.equal(check('en').missing.length, 0);
});

test('a new German line is reported with its file', () => { // what the list looks like when somebody adds one
  const found = texts("const a = { text: 'Schau, ein neuer Satz.' };", 'src/story/x.js').map((t) => t.key); assert.deepEqual(found, ['Schau, ein neuer Satz.']);
  assert.ok(!Object.hasOwn(LANGUAGES.en['*'], found[0]));
});

test('the German game is built from the source as it stands', () => {
  const { transform } = speak(undefined);
  for (const f of sources) { const code = read(f); assert.equal(transform.call({}, code, new URL(`../${f}`, import.meta.url).pathname), null); assert.equal(translate(code, f, {}), code, f); }
  const html = read('index.html'); assert.equal(page(html, undefined), html);
});

test('English texts are English, and their places for values are the ones of the German text', () => {
  const holes = (s) => (s.match(/\{\d+\}/g) ?? []).sort().join();
  for (const [file, words] of Object.entries(LANGUAGES.en)) for (const [from, to] of Object.entries(words)) {
    if (file !== 'index.html') assert.equal(holes(to), holes(from), from);
    english(to, file); assert.equal(/^\s/.test(to), /^\s/.test(from), `space before: ${from}`); if (from !== 'Du ') assert.equal(/\s$/.test(to), /\s$/.test(from), `space after: ${from}`);
  }
});

test('one German text has one English text', () => {
  const seen = new Map(); for (const [name, list] of Object.entries(parts)) for (const key of Object.keys(list)) { assert.ok(!seen.has(key), `"${key}" is in ${seen.get(key)}.js and in ${name}.js`); seen.set(key, name); }
});

test('the English page says that it is English', () => {
  const html = page(read('index.html'), LANGUAGES.en), app = JSON.parse(read('public/data/app_en.json')), german = JSON.parse(read('public/data/app.json'));
  assert.match(html, /<html lang="en">/); assert.match(html, /data\/app_en\.json/); english(/name="description" content="([^"]+)"/.exec(html)[1], 'the description'); english(app.description, 'app_en.json');
  assert.deepEqual({ ...app, lang: 0, description: 0, start_url: 0 }, { ...german, lang: 0, description: 0, start_url: 0 });
});

test('which page is shown: the address, then the choice, then the browser', () => {
  const run = (lang, { path = '/', search = '', kept = null, browser = 'fr-FR' }) => {
    const html = page(read('index.html'), LANGUAGES[lang]), script = /<script>\n(\{[\s\S]*?)<\/script>/.exec(html)[1]; let to = null;
    vm.runInNewContext(script, { URLSearchParams, location: { search, hash: '', pathname: path, replace: (u) => { to = u; } }, navigator: { language: browser }, localStorage: { getItem() { if (kept === 'blocked') throw new Error('blocked'); return kept; } }, document: { write() {} } }); return to;
  };
  assert.equal(run('de', { browser: 'de-AT' }), null); assert.equal(run('de', { browser: 'de' }), null); assert.equal(run('de', {}), 'en.html'); assert.equal(run('de', { browser: 'en-GB', search: '?q=low' }), 'en.html?q=low');
  assert.equal(run('de', { kept: 'de' }), null); assert.equal(run('de', { browser: 'de', kept: 'en' }), 'en.html'); assert.equal(run('de', { browser: 'de', kept: 'en', search: '?lang=de' }), null); assert.equal(run('de', { browser: 'de', search: '?lang=en' }), 'en.html?lang=en');
  assert.equal(run('de', { search: '?lang=xx', browser: 'de' }), null); assert.equal(run('de', { kept: 'blocked', browser: 'de' }), null);
  for (const path of ['/en.html', '/en']) { assert.equal(run('en', { path, browser: 'de' }), null); assert.equal(run('en', { path, kept: 'de' }), './'); assert.equal(run('en', { path, kept: 'en', search: '?lang=de' }), './?lang=de'); }
});

test('the same callsigns, and none outside amateur radio', () => {
  assert.deepEqual(en.call.CALLS, de.call.CALLS); const CALL = /(?:DL\/)?OE0[A-Z]{3}(?:-\d{1,2})?/g, calls = (o) => (JSON.stringify(o).match(CALL) ?? []).sort();
  for (const id of Object.keys(de.station.CONTACTS)) assert.deepEqual(calls(en.station.CONTACTS[id]), calls(de.station.CONTACTS[id]), id);
  const { ASIDES, CLOSING, DIALOGS, OPENING, REQUESTS } = en.content; assert.deepEqual(calls({ ASIDES, CLOSING, DIALOGS, OPENING, REQUESTS, TALK: en.talk.TALK }), []);
  assert.equal(en.call.phonetic(en.call.CALLS.leitstelle), 'Oscar Echo Zero, X-ray, Lima, Sierra'); assert.equal(en.call.phonetic('73, DL/OE0HBK, out.'), '73, Delta Lima, stroke, Oscar Echo Zero, Hotel, Bravo, Kilo, out.');
  for (const c of Object.values(en.station.CONTACTS)) for (const l of c.turns.flatMap((t) => t.lines)) if (l.morse) assert.ok(c.turns.some((t) => t.lines.some((e) => e.text.includes(l.morse))), `keyed but not shown: ${l.morse}`);
});

test('ids are the same in both languages', () => {
  const ids = (o, key = '') => (o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => ids(v, k).map((s) => `${k}.${s}`)) : [key && ['id', 'do', 'role', 'hub', 'who', 'what', 'where', 'urgency', 'field', 'type', 'voice', 'signal'].includes(key) ? String(o) : '']);
  for (const name of ['FIELDS', 'REQUESTS', 'DIALOGS', 'CLOSING', 'SUMMARY', 'ASIDES', 'OPENING']) assert.deepEqual(ids(en.content[name]), ids(de.content[name]), name);
  assert.deepEqual(ids(en.station.CONTACTS), ids(de.station.CONTACTS));
  for (const s of en.seasons.SWAPS) { english(s.from, 'seasons.js'); english(s.to, 'seasons.js'); }
});

const all = (m) => m.lines.voiceLines({ ...m.content, TALK: m.talk.TALK, DOORS: m.talk.DOORS, CONTACTS: m.station.CONTACTS });
test('every spoken line exists in both languages, under the same id and by the same person', () => {
  const pick = (l) => [l.id, l.voice, l.radio, !!l.door]; assert.deepEqual(all(en).map(pick), all(de).map(pick));
  for (const l of all(en)) english(l.text, l.id);
  const story = translate(read('src/story/day1.js'), 'src/story/day1.js', LANGUAGES.en); for (const p of en.lines.PHRASES) assert.ok(story.includes(p), p);
});

// ---- the same game in both languages ----
const OUT = ['objective', 'dialog', 'form:open', 'radio:state', 'log:add', 'toast', 'end', 'aside:say'];
function game(m, operator, by) {
  const bus = createBus(), g = { bus, events: [], pos: { x: 0, z: 0 }, node: null, dialog: null, form: null, radio: null, tries: {}, hasty: 0 };
  for (const type of OUT) bus.on(type, (data) => g.events.push([type, data]));
  bus.on('dialog', (d) => { g.dialog = d; }); bus.on('dialog:close', () => { g.dialog = null; }); bus.on('form:open', (f) => { g.form = f; }); bus.on('form:submit', () => { g.form = null; }); bus.on('radio:state', (r) => { g.radio = r; }); bus.on('node:placed', (n) => { g.node = n; });
  g.day = m.day1.createDay1({ bus, operator: () => operator, playerPos: () => g.pos, places: [{ id: 'leuchtturm', x: 0, z: 0 }, { id: 'kogel', x: -1500, z: -900 }], route: (mode) => { const ok = !!g.node && (mode === 'mesh' || by !== 'mesh'); return { ok, path: [], weakest: { quality: ok ? 0.8 : 0 } }; } });
  g.wait = (t) => { for (let i = 0; i < t * 10; i++) g.day.update(0.1); };
  g.step = (n) => {
    const { day } = g, was = day.state;
    if (g.dialog) { const c = g.dialog.choices; bus.emit('dialog:choice', { id: (c.find((e) => e.id === 'nervous' || e.id === 'why' || e.id === 'beds' || e.id.startsWith('ask:')) ?? c[0]).id }); }
    else if (g.form) { const r = m.content.REQUESTS[g.form.requestId], v = { ...r.answer }; const round = (g.tries[g.form.requestId] = (g.tries[g.form.requestId] ?? 0) + 1); if (round === 1) delete v.where; if (round === 2 && r.options?.who) v.who = r.options.who.find((o) => o.id !== r.answer.who).id; bus.emit('form:submit', { requestId: g.form.requestId, values: v }); }
    else if (g.radio?.phase === 'readback' && !g.radio.busy) { bus.emit('radio:readback', { ok: !g.hasty++ || !g.radio.readback.some((r) => r.sent !== r.heard) }); g.wait(2); }
    else if (was === 'request') bus.emit('player:interact', { id: 'moser' });
    else if (was === 'climb') { g.pos = { x: -1500, z: -900 }; g.wait(1); }
    else if (was === 'place') { bus.emit('player:interact', { id: 'kogel' }); g.wait(3); if (n % 2) day.contact('dmr'); }
    else if (was === 'arrival') { g.pos = { x: 0, z: 0 }; if (!day.told) bus.emit('player:interact', { id: 'moser' }); else { g.wait(4); bus.emit('closing:done', {}); } }
    else if (was === 'return') { g.pos = { x: 0, z: 0 }; g.wait(7); }
    else { if (was !== 'send1' && g.radio.mode !== by) bus.emit('radio:mode', { mode: by }); bus.emit('radio:send', { messageId: g.radio.current }); g.wait(3); }
  };
  return g;
}
const strings = (o) => (typeof o === 'string' ? [o] : o && typeof o === 'object' ? Object.values(o).flatMap(strings) : []);
const shape = (events) => events.map(([type, d]) => [type, d.phase, d.mode, d.busy, d.state, d.choices?.map((c) => c.id).join(), d.fields?.map((f) => f.id).join()].join());

test('one game played in both languages goes the same way, and nothing German is seen in English', () => {
  for (const [operator, by] of [['free', 'mesh'], ['free', 'pmr'], ['ham', 'vhf']]) {
    const a = game(de, operator, by), b = game(en, operator, by); a.day.start(); b.day.start();
    for (let n = 0; n < 160 && a.day.state !== 'done'; n++) { a.step(n); b.step(n); assert.equal(b.day.state, a.day.state, `step ${n}`); }
    assert.equal(a.day.state, 'done', `${operator} ${by}`); assert.deepEqual(shape(b.events), shape(a.events)); for (const [type, d] of b.events) for (const s of strings(d)) english(s, type);
  }
});

test('a save holds no sentences and goes on in the other language', () => {
  for (const [from, to] of [[de, en], [en, de]]) for (const [operator, by] of [['free', 'pmr'], ['ham', 'vhf'], ['free', 'mesh']]) {
    const g = game(from, operator, by); g.day.start();
    for (let n = 0; n < 160 && g.day.state !== 'done'; n++) {
      const save = JSON.parse(JSON.stringify(g.day.snapshot())); for (const s of strings(save)) assert.doesNotMatch(s, /\s/, `a sentence in the save: ${s}`);
      const h = game(to, operator, by); h.node = g.node; assert.ok(h.day.restore(save)); assert.equal(h.day.state, g.day.state);
      if (to === en) for (const [type, d] of h.events) for (const s of strings(d)) english(s, `${type} after loading`);
      assert.deepEqual(h.radio?.readback?.map((r) => r.id), g.radio?.readback?.map((r) => r.id)); assert.equal(h.events.filter(([t]) => t === 'log:add').length, save.log.length);
      if (h.radio.readback) assert.deepEqual(h.radio.readback.map((r) => r.sent !== r.heard), g.radio.readback.map((r) => r.sent !== r.heard));
      g.step(n);
    }
    assert.equal(g.day.state, 'done');
  }
});

test('a save from before, with German sentences in it, still loads in both', () => {
  const g = game(de, 'free', 'pmr'); g.day.start(); for (let n = 0; n < 200 && !(g.form?.question); n++) g.step(0); assert.ok(g.form?.question);
  const save = g.day.snapshot(), old = { ...save, text: 'Nur Rauschen. Keine Antwort.', log: [{ time: '17:30', from: 'Funkbrücke 7', to: 'Leitstelle', text: 'Ruf über PMR', status: 'keine Antwort' }], modal: { ...save.modal, ask: undefined, question: g.form.question } };
  for (const m of [de, en]) {
    const h = game(m, 'free', 'pmr'); h.node = g.node; assert.ok(h.day.restore(JSON.parse(JSON.stringify(old)))); const lines = h.events.filter(([t]) => t === 'log:add').map(([, e]) => e);
    if (m === de) { assert.equal(h.form.question, g.form.question); assert.deepEqual(lines, old.log); } else { english(h.form.question, 'the form'); assert.deepEqual(lines, []); assert.equal(h.day.snapshot().log.length, 1); }
  }
});

test('English recordings, as soon as there are any, belong to the present lines', { skip: !existsSync(new URL('../public/voice/en/', import.meta.url)) && 'not recorded yet' }, () => {
  const manifest = JSON.parse(readFileSync(new URL('../tools/voice/manifest-en.json', import.meta.url)));
  for (const l of all(en)) { assert.ok(existsSync(new URL(`../public/voice/en/${l.id}.mp3`, import.meta.url)), `no recording of ${l.id}`); assert.equal(manifest[l.id]?.text, l.text, `the text of ${l.id} has changed`); }
});

test('every English speaker has a planned voice of the right sex', async () => {
  const plan = JSON.parse(readFileSync(new URL('../tools/voice/voices-en.json', import.meta.url))), { GENDER } = en.lines;
  assert.deepEqual(Object.keys(plan).sort(), [...new Set(all(en).map((l) => l.voice))].sort());
  for (const [who, v] of Object.entries(plan)) { assert.equal(v.sex, GENDER[who], who); assert.match(v.made, v.sex === 'f' ? /^Female voice\./ : /^Male voice\./, who); assert.doesNotMatch(v.made, v.sex === 'f' ? /\bmasculine\b/ : /\bfeminine\b/, who); }
});
