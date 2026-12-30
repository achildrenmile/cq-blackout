// The questions after the player has spoken himself on days two and three: which ones have to be recorded, and that the panel plays them once they are (src/audio/saying-lines.ts). And the key beside a call in any words.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import '../lang/node.ts';
import { RECORDED_SAYINGS, SAYING_LINES, sayingLines } from '../src/audio/saying-lines.ts';
import { createVoice } from '../src/audio/voice.ts';
import { GENDER } from '../src/audio/voice-lines.ts';
import { GENDER2 } from '../src/audio/day2-lines.ts';
import { GENDER3 } from '../src/audio/day3-lines.ts';
import { createBus } from '../src/core/bus.ts';
import type { RadioState } from '../src/core/events.ts';

const root = new URL('../', import.meta.url), soon = () => new Promise((go) => setTimeout(go, 5));
/** `ask` and `lost` of the sayings in a content file: `Jakob: „…“`, or one for each season. */
function questions(v: unknown, out: string[] = []): string[] {
  if (!v || typeof v !== 'object') return out;
  for (const [k, e] of Object.entries(v)) { const seasons = e && typeof e === 'object' && Object.keys(e).every((s) => ['winter', 'spring', 'summer', 'autumn'].includes(s)) ? Object.values(e) : [e]; if (['ask', 'lost'].includes(k) && seasons.length && seasons.every((s) => typeof s === 'string' && /^[^„“]+: [„“].*[“”]$/.test(s))) out.push(...seasons as string[]); else questions(e, out); }
  return out;
}
for (const lang of ['de', 'en'] as const) test(`every question of a saying is in the list for the recording, word for word (${lang})`, async () => {
  const list = SAYING_LINES().map((l) => l[lang]), asked = new Set<string>(), q = lang === 'en' ? '?lang=en' : '';
  for (const f of readdirSync(new URL('src/story/', root)).filter((n) => /^day[23]-.*content\.ts$/.test(n))) for (const t of questions(await import(`../src/story/${f}${q}`))) asked.add(t);
  assert.ok(asked.size > 0); for (const t of asked) assert.ok(list.some((l) => t.endsWith(lang === 'en' ? `“${l}”` : `„${l}“`)), t); for (const l of list) assert.ok([...asked].some((t) => t.includes(l)), `nobody asks: ${l}`);
});
test('the list: ids by the part of the day, known voices, nothing twice, and what counts as recorded is there in both languages', () => {
  const all = SAYING_LINES(), ids = all.map((l) => l.id), sex = { ...GENDER, ...GENDER2, ...GENDER3 }; assert.equal(new Set(ids).size, ids.length);
  for (const l of all) { assert.match(l.id, /^d[23][dmae]-ask-/); assert.ok(sex[l.who], l.who); }
  for (const l of sayingLines()) assert.equal(l.radio, l.voice !== 'gerti', `${l.id}: Gerti stands beside him, all others are on the radio`);
  for (const id of RECORDED_SAYINGS) { assert.ok(ids.includes(id), id); for (const f of ['', 'en/']) assert.ok(existsSync(new URL(`public/voice/${f}${id}.mp3`, root)), f + id); }
});
test('what a recording says is the text of today, by the same voice', () => {
  for (const [lang, file] of [['de', 'manifest-asks.json'], ['en', 'manifest-asks-en.json']] as const) { const made = JSON.parse(readFileSync(new URL(`tools/voice/${file}`, root), 'utf8')); for (const l of SAYING_LINES()) if (RECORDED_SAYINGS.includes(l.id)) { assert.equal(made[l.id]?.text, l[lang], `${l.id}: record it again`); assert.equal(made[l.id].voice, l.who); } }
});
test('a recorded question is played when the answer comes, one that is not recorded is only read, and it stops when the key goes down', async () => {
  const say = async (recorded: string[], more: Partial<RadioState> = {}) => {
    const bus = createBus(), played: string[] = []; let hushed = 0; createVoice(bus, { say: async (data) => { played.push(String(await data)); return true; }, hush() { hushed++; } }, { lines: sayingLines(recorded), load: async (id) => id as never });
    const state = { mode: 'pmr', busy: true, text: 'Jakob hört dir zu …', ...more } as RadioState; bus.emit('radio:state', state); await soon(); assert.deepEqual(played, [], 'not while he speaks'); for (let i = 0; i < 2; i++) { bus.emit('radio:state', { ...state, busy: false, text: 'Jakob: „Und der Lift?“' }); await soon(); }
    const before = hushed; bus.emit('radio:ptt', { on: true }); assert.ok(hushed > before); return played;
  };
  assert.deepEqual(await say(['d3m-ask-lift']), ['d3m-ask-lift'], 'once'); assert.deepEqual(await say([]), []); assert.deepEqual(await say(['d3m-ask-lift'], { mode: 'mesh' }), []); assert.deepEqual(await say(['d3m-ask-lift'], { relay: true }), [], 'passed on by Vera: not his voice');
});
test('the key beside a call in any words is in the panel of days two and three only', () => {
  const ui = readFileSync(new URL('src/ui/ui.ts', root), 'utf8'); assert.match(ui, /byKey\.hidden = !\(DAY2 && \(settings\.day \?\? 1\) > 1 && r\.speak && r\.free && !r\.still && !r\.busy\)/);
});
test('days two and three: a call in any words on the device it is for, also CB and 2 m, and the panel names who hears it', async () => {
  const { createExchange } = await import('../src/story/exchange.ts'), bus = createBus(), out: RadioState[] = []; bus.on('radio:state', (r) => { out.push(r); }); let on = 'cb', who: string | undefined = 'Sie hört dir zu …';
  const x = createExchange({ bus, api: { route: () => ({ ok: true }), speaks: () => true }, toast() {}, open() {}, say() {}, words: { passes: (t) => t, readsBack: '', listens: 'Jakob hört dir zu …' }, intro: () => false, invites: () => 'Ruf sie.', free: () => s.mode === on, listens: () => who, slow: () => false, locked: () => false, occupied: () => null, order: () => '', callable: () => true, needed: () => true, ears: () => [], sending() {}, silence() {}, delivered() {} });
  const s = { operator: 'ham', mode: 'cb', text: '', battery: 100, cells: {}, modal: null, queue: [], timers: [] as { t: number; action: string }[], cases: [], req: {}, tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null }, linked: false, relay: false, fails: 0, used: [], log: [], stats: {}, elapsed: 0, contacts: [], beds: false }; x.use(s as never, { REQUESTS: {}, DIALOGS: {} } as never);
  const last = () => out.at(-1)!; x.radio(); assert.equal(last().free, true); x.speaking(true); assert.equal(last().speaking, true); x.speaking(false); assert.match(last().text, /^Sie hört/); x.spoken(null); assert.match(last().text, /^Sie hört/); assert.ok(s.timers.some((t) => t.action === 'hailed'), 'as if the key had been held');
  s.tx.busy = false; s.timers = []; who = undefined; x.speaking(true); x.speaking(false); assert.match(last().text, /^Jakob hört/); x.spoken(null); s.tx.busy = false; on = 'vhf'; x.radio(); assert.ok(!last().free, 'the wrong device: the key as always'); on = s.mode = 'mesh'; x.radio(); assert.ok(!last().free, 'a text is typed');
});
