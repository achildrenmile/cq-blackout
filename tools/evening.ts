// Plays a whole evening of the built site in a real browser, from the title to the end, with tools/dev/mission.ts. On GitHub: .github/workflows/evening.yml.
//   bash tools/build-site.sh site && CI=1 node tools/evening.ts site --pull=12          the evening of a pull request
//   CI=1 node tools/evening.ts site --day=2026-12-26 --turn=2                          one of the three evenings of a night
//   CI=1 node tools/evening.ts site --lang=en --device=pc --season=summer --operator=ham --cases=oxygen,medicine,bus --vary=1
// CI=1 computes the picture in software, as on GitHub, and needs only Chrome or Chromium. Pictures, log and state go to --out (default: evening-out).
import fs from 'node:fs';
import path from 'node:path';
import { spawn, type ChildProcessByStdio } from 'node:child_process';
import type { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import type { Season } from '../src/core/events.ts';
import { SEASONS } from '../src/core/climate.ts';
import { SLOTS, pool } from '../src/story/draw.ts';

/** One evening as its options say it: from the command line all of them are words. */
export type Evening = { lang: string; device: string; season: string; operator: string; cases: string[]; vary: number | string };
export const TURNS = 3; // evenings in a night, so that over some nights every case of a slot gets its turn
/** A pull request gets the evening that every new player gets, with an even number in German, with an odd one in English. */
export const forPull = (number: number): Evening => ({ lang: number % 2 ? 'en' : 'de', device: 'phone', season: 'winter', operator: 'free', cases: ['insulin', 'blankets', 'lift'], vary: 0 });
/** The date alone decides. day: 'YYYY-MM-DD', turn: 1 to TURNS */
export function forNight(day: string, turn: number): Evening {
  const d = Date.parse(`${day}T00:00:00Z`) / 864e5, n = turn - 1, seasons = Object.keys(SEASONS) as Season[], season = seasons[(d + n) % seasons.length];
  if (!Number.isInteger(d) || !(turn >= 1 && turn <= TURNS)) throw new Error(`no such evening: ${day}, turn ${turn}`);
  const shift = [Math.floor(d / 5), d, Math.floor(d / 7)], cases = SLOTS.map((slot, i) => { const all = pool(slot, season); return all[(n + shift[i]) % all.length]; });
  return { lang: (n + Math.floor(d / 2)) % 2 ? 'en' : 'de', device: (d + n) % 3 ? 'phone' : 'pc', season, operator: (n + Math.floor(d / 4)) % 2 ? 'ham' : 'free', cases, vary: (n + Math.floor(d / 3)) % 2 };
}

async function play() {
  const o = Object.fromEntries(process.argv.slice(3).map((a) => /^--(\w+)=(.*)$/.exec(a)?.slice(1) ?? [a, null])), site = process.argv[2] && path.resolve(process.argv[2]);
  const known = ['pull', 'day', 'turn', 'lang', 'device', 'season', 'operator', 'cases', 'vary', 'out'], strange = Object.keys(o).filter((k) => !known.includes(k));
  if (!site || !fs.existsSync(path.join(site, 'index.html')) || strange.length) throw new Error(`usage: node tools/evening.ts <build dir> ${known.map((k) => `[--${k}=]`).join(' ')}${strange.length ? `, unknown: ${strange}` : ''}`);
  const e = o.day ? forNight(o.day, +(o.turn ?? 1)) : forPull(+(o.pull ?? 0));
  for (const k of ['lang', 'device', 'season', 'operator', 'vary'] as const) if (o[k]) e[k] = o[k]; if (o.cases) e.cases = o.cases.split(',');
  const out = path.resolve(o.out ?? 'evening-out'), port = 30000 + (process.pid % 9000), dev = (f: string) => fileURLToPath(new URL(`dev/${f}`, import.meta.url)); fs.mkdirSync(out, { recursive: true });
  const again = `CI=1 node tools/evening.ts site ${Object.entries(e).map(([k, v]) => `--${k}=${v}`).join(' ')}`;
  console.log(`This evening: ${e.lang === 'de' ? 'German' : 'English'}, ${e.device}, ${e.season}, ${e.operator === 'ham' ? 'with' : 'without'} a radio licence, cases ${e.cases.join(', ')}${+e.vary ? ' (told the second way)' : ''}\nThe same again: bash tools/build-site.sh site && ${again}\n`);
  const server = spawn(process.execPath, [dev('serve.ts'), site, String(port)], { stdio: 'inherit' }), stop = () => { server.kill(); player?.kill(); }; let player: ChildProcessByStdio<null, Readable, null> | null = null; process.on('exit', stop); for (const s of ['SIGINT', 'SIGTERM']) process.once(s, () => process.exit(1));
  for (let i = 0; !(await fetch(`http://127.0.0.1:${port}/`).then((r) => r.ok, () => false)); i++) { if (i > 50) throw new Error('the local server does not start'); await new Promise((r) => setTimeout(r, 100)); }
  const t0 = Date.now(), log = fs.createWriteStream(path.join(out, 'evening-log.txt')), phone = e.device === 'phone';
  player = spawn(process.execPath, [dev('mission.ts'), 'evening', phone ? '740x360' : '960x540', phone ? 'mobile' : 'pc', String(port)], { cwd: out, stdio: ['ignore', 'pipe', 'inherit'],
    env: { ...process.env, CQ_LANG: e.lang, CQ_Q: 'low', CQ_CLIMATE: `?season=${e.season}&operator=${e.operator}&cases=${e.cases}&vary=${e.vary}` } });
  let said = ''; player.stdout.on('data', (d) => { said += d; process.stdout.write(d); log.write(d); });
  const code = await new Promise((r) => player!.on('close', r)); log.end(`${again}\n`); stop();
  console.log(`\n${code ? 'NOT PLAYED TO THE END' : 'Played to the end'} in ${((Date.now() - t0) / 60e3).toFixed(1)} minutes. ${code ? `Pictures, log and state: ${out}. ` : ''}The same again: ${again}`);
  if (code && process.env.GITHUB_ACTIONS) console.log(`::error title=The evening was not played to the end::${(/^FAIL .*(?:\n {2}.*){0,2}/m.exec(said)?.[0] ?? 'see the log').replace(/%/g, '%25').replace(/\n */g, '%0A')}`);
  process.exitCode = code ? 1 : 0;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await play();
