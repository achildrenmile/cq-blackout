// Renders the sounds of day two, or with CQ_SOUNDS=3 those of day three, offline in a browser, measures them and writes WAV files, and one MP3 for each section to listen to.
//   node node_modules/vite/bin/vite.js --port 5470 --strictPort --host 127.0.0.1 &
//   node tools/dev/day2-sounds.ts http://127.0.0.1:5470 <empty dir> [name,name+name …]     CHROME as for the other tools. a+b: both at once. CQ_WIND=0.35: also with that much wind outside. CQ_WAYS=1: also from indoors, under a voice, and stopped after a second
// A machine can say how long, how loud and whether it ends. Whether a blackbird sounds like a blackbird only a person can.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { browser } from './cdp.ts';
import type { SoundName } from '../../src/audio/day2-sounds.ts';
import type { Sound3 } from '../../src/audio/day3-sounds.ts';

/** What stands in the MP3, in this order. */
type Id = SoundName | Sound3; const THREE = process.env.CQ_SOUNDS === '3', DAY = THREE ? 3 : 2;
const DAY2: Record<string, [string, string][]> = {
  morgen: [['far-radio', 'Funkgerät rauscht zwei Zimmer weiter'], ['roof-drops', 'Tropfen vom Dach (Winter)'], ['blackbird', 'Eine frühe Amsel (Sommer)'], ['node-wakes', 'Der Kasten am Hügel erwacht'], ['mesh-storm', 'Alles piepst'], ['generator-stumble', 'Generator stolpert und fängt sich']],
  mittag: [['generator-stop', 'Generator bleibt stehen'], ['generator-start', 'Generator springt wieder an'], ['crowd', 'Viele Leute weiter weg'], ['truck-comes', 'Lastwagen kommt näher'], ['truck-idle', 'Lastwagen im Leerlauf'], ['horn', 'Hupe draußen'], ['horn-radio', 'Hupe aus dem CB-Funkgerät'], ['truck-reverse', 'Lastwagen fährt rückwärts'], ['air-brake', 'Druckluftbremse'], ['hose-pump', 'Schlauch und Pumpe'], ['roof-snow', 'Schnee rutscht vom Dach (Winter)'], ['roof-rattle', 'Böe, ein Blech klappert (Herbst)']],
  nachmittag: [['pmr-babble', 'Drei reden gleichzeitig auf PMR'], ['far-thump', 'Wumm (Winter)'], ['brook', 'Der Bach wird lauter (Sommer)'], ['brook-high', 'Der Bach ist schon hoch (Frühling)'], ['tree-cracks', 'Ein Baum knackt (Herbst)'], ['winch', 'Seilwinde']],
  abend: [['storm-snow', 'Wind und Schnee (Winter)'], ['storm-rain', 'Wind und Regen (Frühling, Sommer)'], ['storm-wind', 'Schwerer Sturm (Herbst)'], ['thunder-far', 'Ferner Donner (Frühling, Sommer)'], ['door-people', 'Die Tür, Leute kommen herein'], ['slope', 'Der Hang, weit weg'], ['trees-fall', 'Bäume fallen, dann die Böe (Herbst)'], ['cups', 'Die Häferl zittern']],
};
/** Day three, each file at most a minute. What begins with "scene-" is several sounds together, as in the game. */
const DAY3: Record<string, [string, string][]> = {
  'morgen-1': [['town-cheers', 'Die ganze Stadt jubelt'], ['music-window', 'Musik aus einem offenen Fenster'], ['vacuum', 'Ein Staubsauger läuft von selbst'], ['washing-machine', 'Eine Waschmaschine']],
  'morgen-2': [['grid-bang', 'Der Knall, dumpf und weit weg'], ['vacuum-stops', 'Der Staubsauger läuft aus'], ['scene-bang', 'Alles zusammen: Jubel, Knall, Stille']],
  vormittag: [['d3-hall-breath', 'Einer atmet auf, dann alle'], ['d3-bowl', 'Plastikschüssel von der Herdplatte'], ['d3-knob', 'Der Herdknopf auf null'], ['d3-cloths', 'Weiße Tücher an den Fenstern']],
  'nachmittag-1': [['clack', 'Der Schalter in der Hütte'], ['scene-hum', 'Der Trafo: ruhig, rau, gefährlich, wieder ruhig'], ['fridges', 'Kühlschränke springen an'], ['summer-street', 'Straße mit Strom (Sommer)'], ['spring-street', 'Straße mit Strom (Frühling, ohne Ventilator)']],
  'nachmittag-2': [['switches', 'Lichtschalter in den Häusern'], ['scene-switches', 'Ein Haus nach dem anderen dreht ab'], ['pings', 'Ein Ping, ein zweiter, dann vierzig']],
  'abend-1': [['switch-rotary', 'Der Drehschalter'], ['generator-ends', 'Der Generator hört für immer auf'], ['mains-on', 'Das Netz ist da'], ['clap-indoors', 'Klatschen im Haus'], ['scene-zero', 'Alles zusammen: null, Stille, Netz, Klatschen']],
  'abend-2': [['fridge-home', 'Der Kühlschrank im Leuchtturm'], ['town-hum', 'Die helle Stadt von oben'], ['radio-crackle', 'Knistern vor dem letzten Ruf'], ['zip', 'Der Reißverschluss, das letzte Geräusch']],
};
const SECTIONS = THREE ? DAY3 : DAY2;
/** Seconds, sound, level. stop: everything breaks off in so many seconds. */
type Step = [at: number, name: Id | 'stop', level: number]; type Scene = { length: number; steps: Step[] };
const SCENES: Record<string, Scene> = {
  'scene-bang': { length: 15, steps: [[0, 'town-cheers', 1], [0, 'music-window', 0.6], [0, 'vacuum', 0.5], [0, 'washing-machine', 0.4], [8, 'stop', 0.08], [8, 'grid-bang', 0.8], [8, 'vacuum-stops', 0.5]] },
  'scene-hum': { length: 16, steps: [[0, 'hum', 0.3], [3, 'hum', 0.6], [5, 'hum', 0.8], [7, 'hum', 1], [10, 'hum', 0.7], [12, 'hum', 0.5], [14, 'hum', 0.3], [15.5, 'stop', 0.8]] },
  'scene-switches': { length: 11, steps: [[0, 'hum', 0.8], ...[1, 2.3, 3.4, 4.8, 6, 7.4, 8.6].map((at): Step => [at, 'switches', 1]), [10.2, 'stop', 0.8]] },
  'scene-zero': { length: 21, steps: [[0, 'switch-rotary', 1], [2, 'generator-ends', 1], [8, 'switch-rotary', 1], [8, 'mains-on', 1], [10.2, 'clap-indoors', 1]] },
};
type Way = { /** The wind of the weather beside it, 0..1. */ wind?: number; inside?: number; speaking?: boolean; voice?: string; until?: number };
type Render = { left: string; right: string; ms: number; play: number; sources: number; seconds: number; stop: number };
const RATE = 44100, LOOP = THREE ? 12 : 16, TAIL = 4, [base, out, only] = process.argv.slice(2); if (!base || !out) throw new Error('address and folder are needed');
fs.mkdirSync(out, { recursive: true }); const page = await browser({ w: 390, h: 844, mobile: true }); await page.cmd('Page.navigate', { url: `${base}/LICENSE` }); await new Promise((r) => setTimeout(r, 1500));

/** Runs in the page. name null: nothing but the graph of the game, or a voice. */
async function render(names: Id[], way: Way, RATE: number, LOOP: number, TAIL: number, three: boolean, scene: Scene | null): Promise<Render> {
  const load = (f: string) => import(/* @vite-ignore */ f), { createAudio } = (await load('/src/audio/audio.ts')) as typeof import('../../src/audio/audio.ts'), { SOUNDS, createSoundboard } = (await load('/src/audio/day2-sounds.ts')) as typeof import('../../src/audio/day2-sounds.ts'), table = (three ? ((await load('/src/audio/day3-sounds.ts')) as typeof import('../../src/audio/day3-sounds.ts')).SOUNDS3 : SOUNDS) as Record<Id, typeof SOUNDS[SoundName]>;
  const r = names.length ? table[names[0]] : null, stop = scene?.length ?? way.until ?? (r ? (r.loop ? LOOP : r.length) : 8), seconds = stop + TAIL, ctx = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE), audio = createAudio({ context: ctx as unknown as AudioContext }); await audio.unlock(); audio.ambience({ inside: way.inside ?? 0, wind: way.wind ?? 0 });
  if (way.voice) { const bytes = await (await fetch(way.voice)).arrayBuffer(); audio.say(bytes); await new Promise((d) => setTimeout(d, 400)); }
  if (three) await ((await load('/src/audio/day3-sounds.ts')) as typeof import('../../src/audio/day3-sounds.ts')).prepare(ctx); const board = createSoundboard<Id>({ plug: () => audio.plug(), speaking: () => !!way.speaking, sounds: table }), steps = [...(scene?.steps ?? [])]; let sources = 0; const p0 = performance.now(); for (const n of names) board.play(n); const play = performance.now() - p0;
  for (let at = 0.1; at < seconds - 0.1; at += 0.1) ctx.suspend(at).then(() => { for (; steps.length && steps[0][0] <= ctx.currentTime; steps.shift()) { const [, name, level] = steps[0]; if (name === 'stop') board.stop(undefined, level); else board.play(name, { level }); } if (!scene && ctx.currentTime >= stop && board.names.length && (r?.loop || way.until || names.length > 1)) for (const n of names) board.stop(n); board.update(); sources = Math.max(sources, board.sources); ctx.resume(); });
  const t0 = performance.now(), b = await ctx.startRendering(), ms = performance.now() - t0;
  const pack = (c: number) => { const f = new Uint8Array(b.getChannelData(c).buffer); let s = ''; for (let i = 0; i < f.length; i += 32768) s += String.fromCharCode(...f.subarray(i, i + 32768)); return btoa(s); };
  return { left: pack(0), right: pack(1), ms, play, sources, seconds, stop };
}
const run = (name: string | null, way: Way = {}) => page.ev<Render>(`(${render.toString()})(${JSON.stringify(!name || name in SCENES ? [] : name.split('+'))}, ${JSON.stringify(way)}, ${RATE}, ${LOOP}, ${TAIL}, ${THREE}, ${JSON.stringify(SCENES[name ?? ''] ?? null)})`);
const samples = (b: string) => { const d = Buffer.from(b, 'base64'); return new Float32Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength)); };
function wav(file: string, l: Float32Array, r: Float32Array) {
  const h = Buffer.alloc(44), d = Buffer.alloc(l.length * 4); l.forEach((v, i) => { d.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 4); d.writeInt16LE(Math.round(Math.max(-1, Math.min(1, r[i])) * 32767), i * 4 + 2); });
  h.write('RIFF'); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40); fs.writeFileSync(file, Buffer.concat([h, d]));
}
const db = (v: number) => (v > 0 ? 20 * Math.log10(v) : -Infinity), max = (a: Float32Array, from = 0, to = a.length) => { let m = 0; for (let i = Math.max(0, from | 0); i < Math.min(a.length, to | 0); i++) m = Math.max(m, Math.abs(a[i])); return m; };
function measure(id: string, r: Render) {
  const l = samples(r.left), q = samples(r.right), file = path.join(out, `${id}.wav`); wav(file, l, q);
  // heard: from the first to the last moment above -60 dB.
  let first = -1, last = 0; for (let i = 0; i < l.length; i++) if (Math.abs(l[i]) > 0.001) { if (first < 0) first = i; last = i; }
  const three = (() => { let m = 0; const n = RATE * 0.4 | 0; for (let i = 0; i + n < l.length; i += n / 4 | 0) { let e = 0; for (let j = i; j < i + n; j++) e += l[j] * l[j] + q[j] * q[j]; m = Math.max(m, e / n / 2); } return db(Math.sqrt(m)); })();
  return { id, file, heard: first < 0 ? 0 : (last - first) / RATE, end: last / RATE, peak: db(Math.max(max(l), max(q))), rms400: three, start: db(max(l, 0, RATE * 0.032)), after: db(Math.max(max(l, (r.seconds - 1) * RATE), max(q, (r.seconds - 1) * RATE))), ms: r.ms, perSecond: r.ms / r.seconds, play: r.play, sources: r.sources };
}
/** Loudness of the whole file, EBU R128. */
const lufs = (file: string) => { const p = execFileSync('bash', ['-c', 'ffmpeg -hide_banner -nostats -i "$0" -af ebur128 -f null - 2>&1 | grep "I:" | tail -1', file], { encoding: 'utf8' }); return +(/(-?[\d.]+) LUFS/.exec(p)?.[1] ?? NaN); };

const names: string[] = only ? only.split(',') : Object.values(SECTIONS).flat().map(([n]) => n), kept = path.join(out, 'measured.json'), rows: Record<string, unknown>[] = only && fs.existsSync(kept) ? JSON.parse(fs.readFileSync(kept, 'utf8')) : []; // some made anew, the others stay
const say = (id: string, r: Render) => { const m = measure(id, r), row = { id, heard: +m.heard.toFixed(1), end: +m.end.toFixed(1), peak: +m.peak.toFixed(1), LUFS: lufs(m.file), rms400: +m.rms400.toFixed(1), start: Math.round(m.start), after: m.after, 'ms/s': +m.perSecond.toFixed(1), 'play ms': +m.play.toFixed(1), sources: m.sources }; const was = rows.findIndex((e) => e.id === id); if (was < 0) rows.push(row); else rows[was] = row; console.log(JSON.stringify(row)); };
if (!only) { say('graph', await run(null)); for (const v of ['advice-0', 'air-cb-0-0', 'air-trucker', 'arriveBirth-0']) if (fs.existsSync(`public/voice/${v}.mp3`)) say(`voice-${v}`, await run(null, { voice: `/voice/${v}.mp3` })); }
for (const n of names) { say(n, await run(n)); if (process.env.CQ_WIND) say(`${n}+wind`, await run(n, { wind: +process.env.CQ_WIND })); if (process.env.CQ_WAYS && !(n in SCENES)) { say(`${n}.inside`, await run(n, { inside: 1 })); say(`${n}.ducked`, await run(n, { speaking: true })); say(`${n}.early`, await run(n, { until: 1 })); } }
fs.writeFileSync(kept, JSON.stringify(rows, null, 1));
if (page.bad.length) console.log('errors in the page:', page.bad); page.close();

for (const [section, list] of Object.entries(SECTIONS)) { if (list.some(([n]) => !rows.some((r) => r.id === n))) continue; // one second of silence between two; the names are chapters of the file
  let at = 0; const meta = [';FFMETADATA1', `title=CQ Blackout, Tag ${DAY}, Geräusche: ${section}`], inputs: string[] = [], chain: string[] = [];
  list.forEach(([n, label], i) => { const row = rows.find((r) => r.id === n)!, end = (row.end as number) + 0.3; inputs.push('-i', path.join(out, `${n}.wav`)); chain.push(`[${i}]atrim=0:${end},apad=pad_dur=${i < list.length - 1 ? 1 : 0}[a${i}]`); const next = at + end + 1; meta.push('[CHAPTER]', 'TIMEBASE=1/1000', `START=${Math.round(at * 1000)}`, `END=${Math.round(next * 1000)}`, `title=${i + 1}. ${label}`); console.log(section, `${Math.floor(at / 60)}:${String(Math.floor(at % 60)).padStart(2, '0')}`, `${i + 1}. ${label}`); at = next; });
  const about = path.join(out, `${section}.txt`); fs.writeFileSync(about, meta.join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', ...inputs, '-i', about, '-filter_complex', `${chain.join(';')};${list.map((_, i) => `[a${i}]`).join('')}concat=n=${list.length}:v=0:a=1[o]`, '-map', '[o]', '-map_metadata', String(list.length), '-map_chapters', String(list.length), '-c:a', 'libmp3lame', '-b:a', '192k', path.join(out, `tag${DAY}-geraeusche-${section}.mp3`)]);
}
process.exit(0);
