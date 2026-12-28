import test from 'node:test';
import assert from 'node:assert/strict';
import type { RadioState } from '../src/core/events.ts';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { createBus } from '../src/core/bus.ts';
import * as day1 from '../src/story/day1-content.ts';
import { DOORS, TALK } from '../src/world/talk.ts';
import { CONTACTS } from '../src/story/station.ts';
import { GENDER, PHRASES, PITCH, voiceLines } from '../src/audio/voice-lines.ts';
import { createVoice } from '../src/audio/voice.ts';

const root = new URL('../', import.meta.url);
const lines = voiceLines({ ...day1, TALK, DOORS, CONTACTS });
const again = 'run tools/voice/generate.py, see tools/voice/README.md';

test('every spoken line has a voice file made from its present text', () => {
  const manifest = JSON.parse(readFileSync(new URL('tools/voice/manifest.json', root), 'utf8')), missing = [];
  assert.equal(new Set(lines.map((l) => l.id)).size, lines.length, 'ids are unique');
  for (const l of lines) {
    const file = new URL(`public/voice/${l.id}.mp3`, root), made = existsSync(file) && statSync(file).size > 2000 && manifest[l.id]?.text === l.text && manifest[l.id].voice === l.voice;
    if (l.pending) assert.ok(!made, `${l.id} is recorded now: take it out of PENDING in src/audio/voice-lines.ts`); else assert.ok(made, `no voice file for ${l.id} "${l.text}", or its text has changed: ${again}`);
    if (!made) missing.push(`${l.id} (${l.voice}): ${l.text}`);
  }
  assert.deepEqual(missing, [], `not recorded yet, the game shows them silently: ${again}`);
});

test('no two spoken lines share a file', () => {
  const ids = lines.map((l) => l.id); assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
});

test('women sound like women and men like men', () => {
  const manifest = JSON.parse(readFileSync(new URL('tools/voice/manifest.json', root), 'utf8'));
  for (const l of lines.filter((e) => !e.pending)) {
    const [low, high] = PITCH[GENDER[l.voice]], hz = manifest[l.id]?.pitch; assert.ok(hz, `no recording for ${l.id}`);
    assert.ok(hz >= low && hz <= high, `${l.id}: ${l.voice} speaks at ${hz} Hz, expected ${low} to ${high}`);
  }
});

// Frau Moser is a known case: high voice, dark throat. Take her out of here once she has a new voice.
const DARK = ['moser'];
test('women also sound like women over the radio, not only by their pitch', () => {
  const manifest = JSON.parse(readFileSync(new URL('tools/voice/manifest.json', root), 'utf8'));
  for (const l of lines.filter((e) => !e.pending)) {
    const { timbre, low, pitch } = manifest[l.id], woman = GENDER[l.voice] === 'f'; assert.ok(timbre, `${l.id} is not measured: run tools/voice/timbre.py`);
    if (!DARK.includes(l.voice)) assert.ok((woman ? timbre.woman : -timbre.woman) >= 0.3, `${l.id}: ${l.voice} (${GENDER[l.voice]}) has a timbre of ${timbre.woman}, -1 is like the men, 1 like the women`);
    if (woman) assert.ok(low <= 0.06, `${l.id}: ${Math.round(low * 100)} % of it is creaky or low, median ${pitch} Hz`);
    if ('same' in timbre) assert.ok(timbre.same >= 0.6, `${l.id} does not sound like ${l.voice} any more (${timbre.same})`);
  }
});

test('the radio filter that timbre.py measures with is the one in the game', () => {
  const audio = readFileSync(new URL('src/audio/audio.ts', root), 'utf8'), py = readFileSync(new URL('tools/voice/timbre.py', root), 'utf8');
  const [, f, q, end, q2] = audio.match(/const presence = filter\('peaking', (\d+), ([\d.]+), filter\('lowpass', (\d+), ([\d.]+), master\)\)/)!, [, gain] = audio.match(/presence\.gain\.value = (\d+)/)!, [, start, q1] = audio.match(/const speaker = filter\('highpass', (\d+), ([\d.]+), presence\)/)!;
  const stages = [...py.match(/^RADIO = (.*)$/m)![1].matchAll(/\('(\w+)', (\d+), ([\d.]+), (\d+)\)/g)].map(([, kind, ...n]) => [kind, ...n.map(Number)]);
  assert.deepEqual(stages, [['highpass', +start, +q1, 0], ['peaking', +f, +q, +gain], ['lowpass', +end, +q2, 0]]);
});

test('behind strange doors speaks nobody the player knows from somewhere else', () => {
  const known = new Set(lines.filter((l) => !l.door && !l.stranger).map((l) => l.voice)), doors = lines.filter((l) => l.door || l.stranger);
  assert.ok(doors.length >= 4); for (const l of doors) assert.ok(!known.has(l.voice), `${l.id}: ${l.voice} is also heard elsewhere`);
});

test('every voice file belongs to a line', () => {
  const ids = new Set(lines.map((l) => l.id));
  const extra = readdirSync(new URL('public/voice/', root)).filter((f) => f.endsWith('.mp3') && !/^d\d/.test(f) /* day2-voice.test.ts */ && !ids.has(f.slice(0, -4)));
  assert.deepEqual(extra, [], again);
});

test('fixed phrases of the dispatch centre are the ones in the story', () => {
  const story = ['exchange', 'day1'].map((f) => readFileSync(new URL(`src/story/${f}.ts`, root), 'utf8')).join('\n');
  for (const p of PHRASES) assert.ok(story.includes(p), p);
});

// Audio that notes what it is told to say; a line ends only when finish() is called.
function setup(load = async (id: string) => id) {
  const bus = createBus();
  const said: string[] = [];
  let end: ((done: boolean) => void) | null = null;
  const audio = {
    hush() { end?.(false); end = null; },
    async say(data: Promise<unknown>, { radio }: { radio?: boolean }) {
      audio.hush();
      const id = await data;
      if (!id) return false;
      said.push(id + (radio ? ' radio' : ''));
      return new Promise((r) => { end = r; });
    },
  };
  const voice = createVoice(bus, audio as unknown as Parameters<typeof createVoice>[1], { lines, load: load as unknown as (id: string) => Promise<ArrayBuffer> });
  const settle = () => new Promise((r) => setTimeout(r, 2));
  return { bus, said, voice, settle, speaking: () => !!end, async finish() { end?.(true); end = null; await settle(); } };
}
const line = (id: string) => ({ text: lines.find((l) => l.id === id)!.text });

test('a new line replaces the old one, closing the dialog stops it', async () => {
  const t = setup();
  for (const id of ['intro-0', 'intro-1', 'moser-0']) { t.bus.emit('dialog:line', line(id)); await t.settle(); }
  assert.deepEqual(t.said, ['intro-0 radio', 'intro-1 radio', 'moser-0']);
  assert.ok(t.speaking());
  t.bus.emit('dialog:close', {});
  assert.ok(!t.speaking());
});

test('pause stops the line and says it again afterwards', async () => {
  const t = setup();
  t.bus.emit('dialog:line', line('intro-0')); await t.settle();
  t.bus.emit('ui:pause', { on: true });
  assert.ok(!t.speaking());
  t.bus.emit('ui:pause', { on: false }); await t.settle();
  assert.equal(t.said.length, 2);
});

test('the dispatch centre asks its questions one after the other on voice radio, not in mesh text', async () => {
  const t = setup();
  const text = 'Leitstelle: „Da fehlt uns noch etwas. Wo genau? Wie viele?“';
  for (const mode of ['mesh', 'pmr'] as const) {
    t.bus.emit('radio:state', { mode, busy: true, text: '' } as RadioState);
    t.bus.emit('radio:state', { mode, busy: false, text } as RadioState);
    await t.settle();
  }
  t.bus.emit('radio:state', { mode: 'pmr', busy: false, text } as RadioState); // only a refresh
  await t.finish(); await t.finish(); await t.finish();
  assert.deepEqual(t.said, ['leitstelle-1 radio', 'leitstelle-where radio', 'leitstelle-count radio']);
});

test('a text message, and words that Gerti passes on, are not spoken', async () => {
  const t = setup();
  t.bus.emit('dialog:line', { ...line('dispatchInsulin-0'), silent: true }); await t.settle(); assert.deepEqual(t.said, []);
  t.bus.emit('radio:state', { mode: 'pmr', relay: true, busy: true, text: '' } as RadioState); t.bus.emit('radio:state', { mode: 'pmr', relay: true, busy: false, text: 'Gerti gibt weiter: „Da fehlt uns noch etwas.“' } as RadioState); await t.settle(); assert.deepEqual(t.said, []);
});

test('missing files leave the game silent but running', async () => {
  const t = setup(async () => { throw new Error('404'); });
  t.bus.emit('dialog:line', line('intro-0'));
  t.bus.emit('dialog:line', { text: 'kein Text aus dem Spiel' });
  await t.voice.preload();
  assert.deepEqual(t.said, []);
});
test('every recording is marked as made by AI, and the title says so before the first voice', async () => {
  const { marked, mark, recordings, sound } = await import('../tools/voice/mark.ts'), files = recordings();
  assert.ok(files.length > 200); assert.deepEqual(files.filter((f) => !marked(readFileSync(f))).map((f) => f.pathname.split('/').at(-1)), [], 'run node tools/voice/mark.ts');
  const b = readFileSync(files[0]); assert.ok(mark(b).equals(b), 'marking twice changes nothing'); assert.equal(sound(b)[0], 0xff, 'the sound starts right after the mark');
  const ui = readFileSync(new URL('src/ui/ui.ts', root), 'utf8'); assert.ok(ui.indexOf("class: 'ai'") > ui.indexOf("overlay('title'") && ui.indexOf("class: 'ai'") < ui.indexOf('pages.home, pages.sure'));
});
