// Writes src/audio/day2-recorded.ts, with `day3` src/audio/day3-recorded.ts: the lines of that day whose recordings, German and English, are there and say the present text. The game plays only these.
//   node tools/voice/recorded.ts      after recording (day2.sh does it) and after changing a text: a changed line stays silent until it is recorded again
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { VoiceLine } from '../../src/audio/voice-lines.ts';

const day = process.argv.includes('day3') ? 'day3' : 'day2', voice = day === 'day3' ? '../../public-day3/voice/' : '../../public/voice/';
const at = (file: string) => new URL(file, import.meta.url), json = (file: string) => (existsSync(at(file)) ? JSON.parse(readFileSync(at(file), 'utf8')) : {}) as Record<string, { text: string; voice: string }>;
const lines = (...args: string[]): VoiceLine[] => JSON.parse(execFileSync(process.execPath, [fileURLToPath(at('lines.ts')), day, ...args], { encoding: 'utf8' }));
/** Ids whose recording in one language fits the line. */
const good = (all: VoiceLine[], folder: string, manifest: ReturnType<typeof json>) => new Set(all.filter((l) => existsSync(at(`${voice}${folder}${l.id}.mp3`)) && manifest[l.id]?.text === l.text && manifest[l.id].voice === l.voice).map((l) => l.id));
const all = lines(), de = good(all, '', json(`manifest-${day}.json`)), en = good(lines('en'), 'en/', json(`manifest-${day}-en.json`)), ids = all.map((l) => l.id).filter((id) => de.has(id) && en.has(id));
const target = at(`../../src/audio/${day}-recorded.ts`), code = readFileSync(target, 'utf8'), list = ids.length ? `[\n${ids.map((id) => `  '${id}',\n`).join('')}]` : '[]';
writeFileSync(target, code.replace(/(RECORDED3?: string\[\] = )\[[^\]]*\]/, (_, a: string) => a + list)); console.log(`${day}: ${ids.length} of ${all.length} lines recorded in both languages`);
