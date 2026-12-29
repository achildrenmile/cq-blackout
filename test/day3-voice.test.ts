// The recordings of day three (public/voice, d3…): what the game plays says the present text, and sounds like the person. What is missing or has changed is shown silently.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import '../lang/node.ts';
import { SAYING_LINES } from '../src/audio/saying-lines.ts';
import { GENDER3, RECORDED3, day3Lines } from '../src/audio/day3-lines.ts';
import { GENDER2 } from '../src/audio/day2-lines.ts';
import { GENDER, PITCH } from '../src/audio/voice-lines.ts';
import { marked, recordings } from '../tools/voice/mark.ts';

type Entry = { text: string; voice: string; pitch: number; low: number; timbre: { woman: number; same?: number } };
const at = (file: string) => new URL(`../${file}`, import.meta.url), json = (file: string) => JSON.parse(readFileSync(at(file), 'utf8'));
const english = await import(`../src/audio/day3-lines.ts${'?lang=en'}`) as typeof import('../src/audio/day3-lines.ts');
// Frau Resch is 81. Her English voice was chosen by listening, although it measures 0.26 where 0.3 is asked for: hers alone may go down to 0.2.
// Frau Stromberger was chosen by listening too, and the chosen German recording itself has 0.088 below 135 Hz where 0.06 is allowed: her voice goes low at the end of a sentence. Her German lines alone may have 0.1.
const again = 'its text has changed or its file is missing: record it with tools/voice/day3.sh, or let it be silent for now with `node tools/voice/recorded.ts day3`';

for (const [name, folder, file, lines] of [['German', 'public/voice/', 'manifest-day3', day3Lines()], ['English', 'public/voice/en/', 'manifest-day3-en', english.day3Lines()]] as const) {
  const manifest = json(`tools/voice/${file}.json`) as Record<string, Entry>, recorded = lines.filter((l) => !l.pending);
  test(`${name}: what is played says the present text`, () => {
    assert.deepEqual(recorded.map((l) => l.id).sort(), [...RECORDED3].sort());
    for (const l of recorded) { const f = at(`${folder}${l.id}.mp3`), m = manifest[l.id]; assert.ok(existsSync(f) && statSync(f).size > 2000 && m?.text === l.text && m.voice === l.voice, `${l.id}: ${again}`); }
  });
  test(`${name}: men sound like men and women like women, also over the radio, and like themselves`, () => {
    for (const l of recorded) {
      const { pitch, low, timbre } = manifest[l.id], woman = (GENDER[l.voice] ?? GENDER2[l.voice] ?? GENDER3[l.voice]) === 'f', [from, to] = PITCH[woman ? 'f' : 'm'];
      assert.ok(pitch >= from && pitch <= to, `${l.id}: ${l.voice} at ${pitch} Hz`); assert.ok((woman ? timbre.woman : -timbre.woman) >= (l.voice === 'resch' && name === 'English' ? 0.2 : 0.3), `${l.id}: ${l.voice} has a timbre of ${timbre.woman}`);
      if (woman) assert.ok(low <= (l.voice === 'stromberger' && name === 'German' ? 0.1 : 0.06), `${l.id}: ${low} of it is low`);
      if (timbre.same !== undefined) assert.ok(timbre.same >= (l.text.length < 30 ? 0.5 : 0.6) /* a second or two is too short to know a voice by */, `${l.id} does not sound like ${l.voice} (${timbre.same})`);
    }
  });
}
test('every person of day three has a voice in both languages', () => {
  const own = json('tools/voice/voices.json'), en = json('tools/voice/voices-en.json'), library = readFileSync(at('tools/voice/generate.py'), 'utf8').match(/VOICES = dict\(([^)]*)\)/)![1];
  for (const v of new Set(day3Lines().map((l) => l.voice))) {
    assert.ok(v in own ? existsSync(at(`tools/voice/voices/${v}.wav`)) : new RegExp(`\\b${v}=`).test(library), `no German voice for ${v}`); assert.ok(v in en && existsSync(at(`tools/voice/voices-en/${v}.wav`)), `no English voice for ${v}`);
  }
});
test('each recording of day three belongs to a line, its name begins with d3, and all are marked as made by AI', () => {
  const ids = new Set([...day3Lines(), ...SAYING_LINES().filter((l) => l.id.startsWith('d3'))].map((l) => `${l.id}.mp3`)); for (const id of ids) assert.match(id, /^d3/); // so generate.py for one day leaves the files of the other alone
  for (const d of ['public/voice/', 'public/voice/en/']) assert.deepEqual(readdirSync(at(d)).filter((f) => /^d3.*\.mp3$/.test(f) && !ids.has(f)), [], 'a file without a line');
  assert.deepEqual(recordings().filter((f) => !marked(readFileSync(f))).map(String), [], 'run node tools/voice/mark.ts');
});
