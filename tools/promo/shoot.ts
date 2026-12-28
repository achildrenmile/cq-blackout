// node shoot.ts <film> <scene> [stills t,t,t] : pictures of one scene into frames/<film>-<scene>/ or, with times, single stills into probe/
// Run it in the work folder. Continues where it stopped. CQ_LOCK=<file>: works only while it holds this lock and hands it over every CQ_TURN seconds (default 45);
// between the turns the page stands still, because its clock does.
import fs from 'fs'; import { spawn, type ChildProcessByStdio } from 'child_process'; import type { Readable, Writable } from 'stream'; import { stage, run, sleep } from './stage.ts'; import { SCENES, HIDE } from './scenes.ts'; import { FILMS, folder, type Cut } from './films.ts';
const [film, name, times] = process.argv.slice(2), T0 = Date.now(), TURN = +(process.env.CQ_TURN ?? 45) * 1000, f = FILMS[film], s = SCENES[name], cut = f.cuts.find((c) => c.scene === name) ?? {} as Partial<Cut>, tall = f.h > f.w;
const total = Math.round((cut.len ?? s.len!) * 30), dir = folder(film, { ...cut, scene: name }); fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync('probe', { recursive: true });
// without the interface the canvas itself is enough, and much faster than a picture of the page; it has to be read before the browser shows and empties it
const GRAB = `new Promise((go) => __draw(() => document.getElementById('view').toBlob((e) => { const r = new FileReader(); r.onload = () => go(r.result.split(',')[1]); r.readAsDataURL(e); }, 'image/jpeg', 0.96)))`;
const file = (i: number) => `${dir}/${String(i).padStart(4, '0')}.jpg`; let first = 0; if (!times) { while (first < total && fs.existsSync(file(first))) first++; if (first === total) process.exit(0); }
let held: ChildProcessByStdio<Writable, Readable, null> | null = null, since = 0, step = 0;
const take = () => new Promise<void>((go) => { if (!process.env.CQ_LOCK) return go(); held = spawn('flock', [process.env.CQ_LOCK, 'sh', '-c', 'echo; exec cat'], { stdio: ['pipe', 'pipe', 'inherit'] }); held.stdout.once('data', () => { since = Date.now(); go(); }); });
const give = async () => { if (!held) return; const h = held; held = null; await new Promise<void>((go) => { h.once('exit', go); h.stdin.end(); }); await sleep(300); };
const turn = async () => { if (held && Date.now() - since > TURN) { await give(); await take(); } };
await take();
const page = cut.page ?? (tall ? s.tall : s.page) ?? f.css;
const b = await stage({ w: page[0], h: page[1], scale: f.w / page[0] * (s.ui ? 1 : f.over ?? 1), touch: tall && s.ui, url: `${process.env.CQ_URL ?? 'http://127.0.0.1:5255/'}?test&q=high&${s.url}` });
const click = (t: string) => b.ev(`[...document.querySelectorAll('button')].find((e) => e.textContent.includes(${JSON.stringify(t)}))?.click()`), body = (x?: string | (() => unknown)) => (typeof x === 'function' ? `(${x})()` : `(async () => { ${x} })()`);
for (let k = 0; k < 50 && !(await b.ev('__held()')); k++) await sleep(50);
await b.ev(`F.tall = ${tall}; Object.assign(F, ${JSON.stringify(cut.set ?? {})}); window.g = __cq; F.css(${JSON.stringify(HIDE)})`);
await click('Neues Spiel'); await b.ev('__step(12)'); await click('Spiel starten'); await b.ev('__step(2)');
if (s.opening) await b.ev(`__step(${Math.round(s.opening * 30)})`);
else { await b.ev(`g.bus.emit('ui:skip', {}); __step(4)`); if (s.state) await b.ev(`F.state(${JSON.stringify(s.state)})`); if (s.ui) await b.ev(`F.css(${JSON.stringify((cut.css ?? s.css ?? '') + (cut.more ?? ''))})`); await b.ev(`Promise.resolve(${body(s.setup)}).then(() => __step(${cut.settle ?? s.settle}))`); }
await b.ev(`(() => { const move = ${s.frame}; let n = -1; F.on = () => { n++; F.t = Math.max(0, n) / 30; move(F.t); }; })()`);
const shots = times ? times.split(',').map((t) => Math.round(+t * 30)) : null; let i = 0;
if (first) await b.ev(`__step(${first})`), i = first;
if (process.env.CQ_LOG) console.log(await b.ev(process.env.CQ_LOG));
if (shots) for (const n of shots) { await b.ev(`__step(${n + 1 - i})`); i = n + 1; await b.shot(`probe/${film}-${name}-${String(n).padStart(3, '0')}.jpg`); if (process.env.CQ_LOG) console.log(n, await b.ev(process.env.CQ_LOG)); }
else for (; i < total; i++) { await turn(); const a = Date.now(); if (s.ui) await b.ev('__step(1)'); const p = s.ui ? (await b.cmd('Page.captureScreenshot', { format: 'jpeg', quality: 96 })).data : await b.ev<string>(GRAB); fs.writeFileSync(file(i) + '.tmp', Buffer.from(p, 'base64')); fs.renameSync(file(i) + '.tmp', file(i)); step += Date.now() - a; }
console.log(film, name, times ? 'stills' : `${i}/${total}`, ((Date.now() - T0) / 1000).toFixed(0) + ' s', times ? '' : `${Math.round(step / (i - first))} ms a picture`, b.errs.filter((e: string) => !/KHR_parallel|^boot/.test(e)).slice(0, 3)); b.close(); await give(); process.exit(0);
