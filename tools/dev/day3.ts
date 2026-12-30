// node day3.ts <tag> <w>x<h> <pc|mobile> [port]: plays day three with real input, in a test build (CQ_TEST=1). It does what the game tells it: walks to the arrow, answers, presses the talk key, holds the action key, watches the needle, reads the last page and leaves it for the menu.
// One picture per scene, and an error of the page is written down with the scene in which it came. The sizes to look at: 1280x720 pc, 844x390 mobile, 568x320 mobile.
// Env: CQ_LANG=de|en, CQ_SEASON=winter|spring|summer|autumn, CQ_WEATHER=clear|wet|heavy|storm|fog|live, CQ_OPERATOR=free|ham, CQ_PART=dawn|forenoon|afternoon|evening where to begin, CQ_END=<section> stops when it is over, CQ_DAY='nodes=poor&dawn.news=eight' what is remembered, CQ_CHOICE=0,1,.. which answers, in turn (default the first),
// CQ_PACE=hurried takes every shortcut, says "jetzt" too early once and presses the talk key while the west holds on; CQ_PACE=reading takes the time a person needs to read; without it he is quick but patient.
// CQ_ONWARD=1 begins at the end of day two and goes straight on, CQ_RELOAD=1 closes the page in every scene, CQ_JOINTS=1 closes it while the picture is dark, CQ_WINDOWS=1 a picture of every window as well, CQ_FAST=1 no pictures, CQ_SOUND=1 listens to every sentence to its end, compares what is heard with what is shown and writes both to <tag>-heard.json, CQ_Q=low|medium|high.
import fs from 'node:fs';
import '../../lang/node.ts';
import { human, sleep } from './human.ts';
import { seat } from './day2.ts';
import { CARRY } from './listen.ts';
import type { Part3 } from '../../src/story/day3-memory.ts';
const E = process.env, [tag, size = '1280x720', dev, port = 5500] = process.argv.slice(2), [w, h] = size.split('x').map(Number), mobile = dev === 'mobile', en = E.CQ_LANG === 'en', T = (de: string, e: string) => (en ? e : de);
const query = new URLSearchParams({ day: E.CQ_ONWARD ? '2' : '3', season: E.CQ_SEASON ?? 'winter', ...(E.CQ_WEATHER ? { weather: E.CQ_WEATHER } : {}), operator: E.CQ_OPERATOR ?? 'free', lang: en ? 'en' : 'de', ...(E.CQ_ONWARD ? { part: 'evening' } : E.CQ_PART ? { part: E.CQ_PART } : {}), ...Object.fromEntries(new URLSearchParams(E.CQ_DAY ?? '')) });
const on = seat.g, g = on ?? await human({ w, h, mobile, tag, url: `http://127.0.0.1:${port}/${en ? 'en.html' : ''}?${query}`, q: E.CQ_Q ?? (mobile ? 'low' : 'medium') }), problems = seat.problems, answers = (E.CQ_CHOICE ?? '').split(',').filter(Boolean).map(Number), times: string[] = [], fps: number[] = [], closed = new Set<string>(), shots = new Set<string>();
const hurried = E.CQ_PACE === 'hurried', reading = E.CQ_PACE === 'reading'; if (E.CQ_PACE && !hurried && !reading) throw new Error(`CQ_PACE=${E.CQ_PACE}: hurried or reading`);
type Now = { part: Part3; waiting: boolean; state: string; job: { text: string; at: string } | null; key: object | null; modal: string | null; waits: string | null; mode: string; phase: string; busy: boolean; needle: { mood: 'high' | 'sinks' | 'still'; open: number; done: number } | null };
const NOW = `(()=>{const t=__cq.today,s=t.save(),y=s.story,o=t.story,v=o.needle?.()??null;return{part:y?t.part:s.part,waiting:!y,state:o.state,job:o.job?{text:o.job.text,at:o.job.at}:null,key:o.key,modal:y?.modal?.id??null,waits:o.waitsAt??o.awaits??null,mode:y?.mode??'',phase:y?.tx.phase??'',busy:!!y?.tx.busy,needle:v&&{mood:v.reading.mood,open:v.steps.filter((e)=>!e.done).length,done:v.steps.filter((e)=>e.done).length}}})()`, now = () => g.ev<Now>(NOW).catch(() => null);
const goOn = async (why: string) => { await g.ready(); if (!(await g.hit(T('Fortsetzen', 'Continue')))) problems.add(`no "continue" ${why}`); await sleep(1200); };
/** Presses one element that only the page can name, scrolled into view. */
const hitOne = async (find: string) => { if (!(await g.ev<boolean>(`(()=>{document.querySelectorAll('[data-want]').forEach((e)=>e.removeAttribute('data-want'));const e=${find};if(!e)return false;e.setAttribute('data-want','');e.scrollIntoView({block:'nearest'});return true})()`))) return false; await sleep(80); return g.hit('[data-want]'); };
/** The time a person needs for these words, and to make up his mind. */
const read = (text: string, choices = 1) => (reading ? sleep(700 + text.length * 66 + (choices > 1 ? 4000 : 0)) : null);
/** What the needle and the last page must not do on a small screen: stand outside, lie under something, scroll sideways. The page itself may scroll downwards. */
// Words on the screen let a tap through, but nobody presses a button that he cannot see.
const AUDIT = `(()=>{const bad=[],W=innerWidth,H=innerHeight,seen=(e)=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden',name=(e)=>(e.className||e.tagName)+' "'+(e.textContent||'').trim().slice(0,30)+'"';if(document.documentElement.scrollWidth>W)bad.push('the page scrolls sideways');
 const n=document.querySelector('.needle');if(n&&seen(n)){for(const e of [n,...n.querySelectorAll('button')]){if(!seen(e))continue;const r=e.getBoundingClientRect();if(r.left<-1||r.top<-1||r.right>W+1||r.bottom>H+1)bad.push('outside: '+name(e));if(e!==n&&!e.disabled){const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!e.contains(t))bad.push('covered: '+name(e)+' by '+(t?.className||t?.tagName))}}
 }
 for(const part of document.querySelectorAll('.needle>*,.plan5')){if(!seen(part)||!part.childElementCount)continue;const a=part.getBoundingClientRect();for(const s of ['.stick','.turn','.minimap','.radio','.ptt','.action','.objective','.toasts .toast']){const e=document.querySelector(s);if(!e||!seen(e))continue;const b=e.getBoundingClientRect();if(s==='.toasts .toast'&&b.bottom>H+1)bad.push('outside: '+name(e));if(a.left<b.right-2&&b.left<a.right-2&&a.top<b.bottom-2&&b.top<a.bottom-2)bad.push(part.className+' and '+s+' lie on each other')}}
 const go=document.querySelector('.onward');if(go&&seen(go)){const a=go.getBoundingClientRect();for(const e of document.querySelectorAll('.toasts .toast,.ptt,.radio-body,.needle>*')){if(!seen(e))continue;const b=e.getBoundingClientRect();if(b.width&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)bad.push('on the button to walk on: '+name(e))}} 
 const p=document.querySelector('.three-days');if(p&&seen(p))for(const e of [p,...p.querySelectorAll('*')]){if(!seen(e))continue;const r=e.getBoundingClientRect();if(r.left<-1||r.right>W+1)bad.push('sticks out: '+name(e))}return bad})()`;
const audit = async (where: string) => { for (const e of await g.ev<string[]>(AUDIT).catch(() => [])) problems.add(`${where} at ${size}: ${e}`); };
/** One picture of each. */
const picture = async (name: string) => { if (shots.has(name)) return; shots.add(name); await audit(name); if (!E.CQ_FAST) await g.shot(name); };
let noted = 0; const errors = (where: string) => { for (; noted < g.b.bad.length; noted++) { const e = g.b.bad[noted].slice(0, 300); g.log('ERROR', where, '|', e); problems.add(`error in ${where}: ${e}`); } };
const MENU = `!!document.querySelector('.title')?.offsetParent&&!localStorage.getItem('cq-test-save3')&&!localStorage.getItem('cq-save3')`, PAGE = `(()=>{const p=document.querySelector('.three-days');if(!p||p.hidden)return null;return{text:p.innerText,asks:p.querySelectorAll('.question button').length,ways:p.querySelectorAll('.ways button').length}})()`;
/** The device a scene wants; in all others the one in the hand first, then one after the other. */
const DEVICE: Record<string, string> = { 'dawn-learn': 'pmr', 'dawn-ask': 'mesh', 'dawn-tell': 'pmr', 'forenoon-tell': 'pmr', 'forenoon-again': 'pmr', 'afternoon-needle': 'pmr', 'afternoon-drop': 'mesh', 'afternoon-tremble': 'pmr', 'evening-ready': 'pmr', 'evening-call': 'pmr' }, ALL = ['pmr', 'mesh', 'vhf', 'cb'];
// Which file was played while which words were on the screen. The files are told apart by the address they came from.
const sound = E.CQ_SOUND === '1';
const LISTEN = `(()=>{const c=__cq,a=c.audio,say=a.say,log=window.__heard=[],now=()=>Math.round(performance.now());a.say=function(data,o){const r={what:'say',at:now(),id:null,ok:null,state:c.today?.story.state};log.push(r);const p=say.call(this,data,o);Promise.resolve(data).then((d)=>{r.id=d&&(window.__from.get(d)??'?').split('/').pop().replace('.mp3','').replace(/^voice-(en-)?/,'')});p.then((ok)=>{r.ok=ok;r.ms=now()-r.at});return p};
 c.bus.on('dialog:line',({text,silent})=>log.push({what:'dialog',at:now(),text,silent:!!silent,state:c.today?.story.state}));c.bus.on('aside',({text})=>text&&log.push({what:'aside',at:now(),text,state:c.today?.story.state}));c.bus.on('radio:ptt',({on})=>on&&log.push({what:'ptt',at:now()}))})()`;
type Heard = { what: 'say' | 'dialog' | 'aside' | 'ptt'; at: number; id?: string | null; ok?: boolean | null; ms?: number; text?: string; silent?: boolean; state?: string };
const of = en ? '?lang=en' : '', { day3Lines } = await import(`../../src/audio/day3-lines.ts${of}`) as typeof import('../../src/audio/day3-lines.ts'), LINES = new Map(day3Lines().map((l) => [l.id, l.text]));
const { day2Lines } = await import(`../../src/audio/day2-lines.ts${of}`) as typeof import('../../src/audio/day2-lines.ts'), OLDER = new Map(day2Lines().map((l) => [l.id, l.text])); // Jakob shows the radio with his sentences of day two; from the first evening there are Gerti's calls, `hail-…`
/** What was wrong between the ear and the eye. */
async function listened() {
  const log = await g.ev<Heard[]>('window.__heard??[]'), said = log.filter((e) => e.what === 'say'), texts = new Set(LINES.values()); fs.writeFileSync(`${tag}-heard.json`, JSON.stringify(log));
  for (const e of log) if ((e.what === 'dialog' || e.what === 'aside') && !e.silent && texts.has(e.text!)) { const v = said.find((r) => r.at >= e.at - 40 && r.at < e.at + 1500 && r.id && LINES.get(r.id) === e.text); if (!v) problems.add(`silent in ${e.state}: ${e.text}`); }
  for (const r of said) { const shown = log.filter((e) => e.text && e.at <= r.at + 40).at(-1)?.text; const line = LINES.get(r.id ?? '') ?? OLDER.get(r.id ?? ''); if (!r.id) problems.add(`no file for ${shown}`); else if (line ? shown !== line : !r.id.startsWith('hail')) problems.add(`${r.id} is heard while the screen says ${shown}`); if (r.ok === false) { const next = log.find((e) => e !== r && e.at >= r.at + (r.ms ?? 0) - 60); problems.add(`cut off after ${r.ms} ms: ${r.id} in ${r.state}, then ${next?.what} ${next?.id ?? next?.text ?? ''}`); } }
  g.log('HEARD', new Set(said.filter((r) => r.ok && LINES.has(r.id!)).map((r) => r.id)).size, 'of', LINES.size, 'lines to their end');
}
if (sound && !on) await g.b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: CARRY });
if (!on) await g.open(); if (sound) await g.ev(LISTEN); if (!on) { await g.must(T('Neues Spiel', 'New game')); await g.must(T('Spiel starten', 'Start game')); await sleep(1800); }
const SHELF = await g.ev<string>(`Object.keys(localStorage).some((k)=>k.startsWith('cq-test-'))?'cq-test-':'cq-'`), CARRIED = `({part:__cq.today.part,state:__cq.today.story.state,season:__cq.climate.season,weather:__cq.climate.weather,day:JSON.parse(localStorage.getItem('${SHELF}settings')).day})`;
if (on) { // day two has just been played in this browser
  const s = await g.ev<{ part: string; season: string; weather: string; day: number }>(CARRIED); g.log('DAY THREE', JSON.stringify(s)); if (s.part !== 'dawn' || s.day !== 3 || s.season !== (E.CQ_SEASON ?? 'winter') || (E.CQ_WEATHER && s.weather !== E.CQ_WEATHER)) problems.add(`day three did not follow: ${JSON.stringify(s)}`);
}
if (E.CQ_ONWARD) { await g.ev(`void setTimeout(()=>__cq.bus.emit('evening:end',{onward:true}),50)`); await sleep(1500); await g.ready(); if (sound) await g.ev(LISTEN); const s = await g.ev<{ third: string; season: string; day: number }>(`({third:__cq.today.part,season:__cq.climate.season,day:JSON.parse(localStorage.getItem('${SHELF}settings')).day})`); if (s.third !== 'dawn' || s.day !== 3 || s.season !== (E.CQ_SEASON ?? 'winter')) problems.add(`day three did not follow: ${JSON.stringify(s)}`); await sleep(2500); if (await g.ev(`!!document.querySelector('.title')?.offsetParent`)) problems.add('the menu is in the way after day two'); }
let state = '', part = '', key = '', move = '', since = Date.now(), still = Date.now(), begun = Date.now(), calls = 0, grips = 0, nearest = 1e9, answered = false, left = false; const T0 = Date.now(), once = new Set<string>();
const done = (p: string) => { times.push(`${p} ${((Date.now() - begun) / 1000).toFixed(0)} s`); begun = Date.now(); }, first = (what: string) => !once.has(what) && !!once.add(what);
const door = (to: { x: number; z: number }) => g.ev<boolean>(`Math.hypot(${to.x}-__cq.site.door.x,${to.z}-__cq.site.door.z)<0.3`);
/** Goes there; coming nearer counts as getting on. Whoever is in a hurry takes the shortcut when there is one. */
async function go(to: { x: number; z: number }, stop: number, dialogEnds = false) {
  if (hurried && await g.ev<boolean>(`!!document.querySelector('.skip')?.offsetParent`) && first(`skip ${key}`)) { g.log('SHORTCUT', key); if (mobile) await g.hit('.skip'); else await g.press('KeyG'); await sleep(2600); return 'skipped'; }
  // The pin on the door of the Leuchtturm: a person walks in, he does not stop on the threshold.
  if (await door(to)) { const s = await g.S(); if (Math.hypot(to.x - s.x, to.z - s.z) < 2) { const i = await g.ev<{ x: number; z: number }>('(()=>{const p=__cq.site.world(0,-2.6);return{x:p.x,z:p.z}})()'); await g.walk(i.x, i.z, { stop: 0.8, max: 8, run: false }); return 'inside'; } stop = 0.9; }
  if (mobile && (await g.S()).radio) { await g.hit('.onward'); await sleep(400); } // on glass the radio covers the half to look around with
  const p = await g.walk(to.x, to.z, { stop, max: 200, arrow: true, ...(dialogEnds ? { until: (q) => q.dialog } : {}) }); if (p.d < nearest - 3) { nearest = p.d; still = Date.now(); } if (p.res === 'there') await sleep(120); return p.res;
}
/** Where a scene happens, if that is not where the pin is: in metres of the yard, or due west. */
const VIEW: Record<string, [number, number] | 'west' | 'hut'> = { 'afternoon-needle': 'hut', 'afternoon-hold': 'hut', 'afternoon-tremble': 'hut', 'dawn-glow': 'west', 'dawn-light': [5.9, 25.7], 'dawn-plugs': [5.9, 22.6], 'dawn-dark': [5.9, 25.7], 'evening-town': [0, 0] };
/** Looks there, or at what the pin shows. */
const face = async (state: string) => { const v = VIEW[state], to = await g.ev<{ x: number; z: number } | null>(v === 'hut' ? '({x:-1796.9,z:-232.5})' : v === 'west' ? '({x:__cq.player.pos.x-50,z:__cq.player.pos.z})' : v ? `(()=>{const p=__cq.site.world(${v});return{x:p.x,z:p.z}})()` : '__cq.ui.target'); if (to) await turn(to); };
/** Turns on the spot, with the mouse alone. */
let mx = w / 2, my = h / 2; const moved = g.move; g.move = (x, y) => { my = y; return moved(x, y); }; // the height stays where it was: only the way sideways turns him
async function turn(to: { x: number; z: number }) {
  await g.move(mx, my);
  for (let i = 0; i < 25; i++) { const s = await g.S(); if (!s.lock || s.dialog) return; let e = Math.atan2(-(to.x - s.x), -(to.z - s.z)) - s.yaw; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI)); if (Math.abs(e) < 0.06) return; await g.move(mx += Math.max(-260, Math.min(260, -e / 0.0024)), my); await sleep(70); }
}
/** Nothing of the game may come through the last page: no captured mouse, no pause menu. */
const free = async (where: string) => { await g.press('Escape'); await sleep(400); const s = await g.S(); if (s.lock) problems.add(`${where}: the game holds the mouse`); if (s.pause) problems.add(`${where}: the pause menu is open beneath`); if (s.dialog) problems.add(`${where}: the window of the question is to be seen`); };
/** CQ_LAST: every way to answer the last page. The save is put back after each, and the page opened again. */
async function everyAnswer() {
  const save = await g.ev<string>('JSON.stringify({...localStorage})'), heard = new Map<string, string>();
  for (const [how, i, mouse] of [['key 1', 0, false], ['key 2', 1, false], ['key 3', 2, false], ['mouse on 1', 0, true], ['mouse on 2', 1, true], ['mouse on 3', 2, true]] as const) {
    if (mouse) await hitOne(`document.querySelectorAll('.three-days .question button')[${i}]`); else await g.press(`Digit${i + 1}`);
    await sleep(1200); const said = await g.ev<string>(`document.querySelector('.three-days .said')?.textContent??''`), saved = await g.ev<boolean>(`!!(localStorage.getItem('cq-test-save3')??localStorage.getItem('cq-save3'))`); g.log('ANSWER', how, '|', said); await picture(`last-${how.replaceAll(' ', '-')}`);
    if (!said) problems.add(`last page: ${how} does nothing`); if (!saved) problems.add(`last page: ${how}: the save is gone before the page was left`); if (mouse && heard.get(`key ${i + 1}`) !== said) problems.add(`last page: ${how} says something else than the key`); heard.set(how, said);
    if (how === 'key 1') { await g.b.cmd('Page.reload'); await goOn('after the last answer'); await sleep(2500); const again = await g.ev<{ said: string; ways: number }>(`({said:document.querySelector('.three-days .said')?.textContent??'',ways:document.querySelectorAll('.three-days .ways button').length})`); if (again.said !== said || !again.ways) problems.add(`last page: after a reload it says "${again.said}" and offers ${again.ways} ways on`); await picture('last-reloaded'); }
    await g.b.cmd('Page.reload'); await g.ready(); await g.ev(`(()=>{const s=${save};localStorage.clear();for(const k in s)localStorage.setItem(k,s[k])})()`); await g.b.cmd('Page.reload'); await goOn(`on the last page after ${how}`);
    for (const t = Date.now(); !(await g.ev<{ asks: number } | null>(PAGE).catch(() => null))?.asks;) { if (Date.now() - t > 20e3) { problems.add(`last page: it does not come back after ${how}`); return; } await sleep(300); } await sleep(3200);
  }
}
/** Whether the browser still draws at all: when it does not, the game stands still without any fault of its own. */
const ALIVE = `new Promise((r)=>{let n=0;const f=()=>{n++;requestAnimationFrame(f)};requestAnimationFrame(f);setTimeout(()=>r('frames of the browser in 1 s: '+n+', hidden: '+document.hidden+', context lost: '+!!document.querySelector('canvas')?.getContext('webgl2')?.isContextLost()+', clock '+document.querySelector('.clock')?.textContent),1000)})`;
/** Holds the talk key, with this device in the hand. */
async function talk(mode: string | null, ms = 900) {
  if (!(await g.S()).radio) { if (mobile) await g.hit('.tool-radio'); else await g.press('KeyR'); await sleep(500); }
  if (mode && (await now())?.mode !== mode) { await hitOne(`document.querySelector('.radio [data-mode=${mode}]')`); await sleep(300); }
  if (mobile) await g.hit('.ptt', ms); else await g.press('KeyT', ms);
}
while (true) {
  errors(key || 'the menu'); if (Date.now() - T0 > (reading ? 5400e3 : 2400e3)) { problems.add('never ended'); break; }
  // The last page: it is no window of the game, and the save is gone as soon as it is answered.
  const page = await g.ev<{ text: string; asks: number; ways: number } | null>(PAGE).catch(() => null);
  if (page && !left) {
    if (key !== 'the last page') { key = 'the last page'; still = Date.now(); g.log('PAGE', page.text.replace(/\s*\n\s*/g, ' | ')); await sleep(1500); } else if (Date.now() - still > 60e3) { problems.add('the last page cannot be left'); break; }
    if (page.asks) { if (first('page')) { await sleep(3000); await free('last page'); } await picture('evening-page'); if (E.CQ_LAST && first('every answer')) { await everyAnswer(); still = Date.now(); } if (E.CQ_RELOAD && first('reload page')) { await g.b.cmd('Page.reload'); await goOn('on the last page'); await sleep(800); if (!(await g.ev(PAGE))) problems.add('reload on the last page: it is gone'); continue; } await read(page.text, page.asks); const i = Math.min(page.asks - 1, answers.shift() ?? 0); if (hurried && !mobile) await g.press(`Digit${i + 1}`); else await hitOne(`document.querySelectorAll('.three-days .question button')[${i}]`); await sleep(500); continue; }
    if (page.ways) { if (sound && first('listened')) await listened(); /* leaving loads the page again */ if (first('ways')) await free('ways on'); answered = true; if (!(await g.ev(`!!(localStorage.getItem('cq-test-save3')??localStorage.getItem('cq-save3'))`))) problems.add('a reload now would lose the last page'); await picture('evening-page-ways'); await read(page.text.slice(-600)); left = await hitOne(`[...document.querySelectorAll('.three-days .ways button')].at(-1)`); if (left) { g.log('LEFT the last page'); still = Date.now(); } await sleep(1500); continue; }
    await sleep(200); continue;
  }
  if (part === 'evening' && await g.ev<boolean>(MENU).catch(() => false)) { done(part); if (!answered) problems.add('back in the menu without the last page'); await picture('menu-after'); break; }
  const s = await g.S().catch(() => null), n = s && await now();
  if (!s || !n || left) { if (Date.now() - still > 60e3) { problems.add(`the page is gone in ${key}`); break; } await sleep(200); continue; }
  if (n.part !== part) { for (const e of await g.broken().catch(() => [])) problems.add(`${n.part}: ${e}`); if (part) { done(part); if (E.CQ_END === part) break; } part = n.part; } fps.push(s.fps);
  if (n.waiting) { if (E.CQ_JOINTS && !closed.has(part)) { closed.add(part); await g.b.cmd('Page.reload'); await goOn(`while it was dark before ${part}`); const after = await now(); if (after?.part !== part) problems.add(`closed in the dark: ${part} became ${after?.part}`); } await sleep(100); still = Date.now(); continue; }
  if (n.state !== state) { state = n.state; calls = 0; g.log('STATE', state, '|', s.obj, '| fps', s.fps, `| ${((Date.now() - since) / 1000).toFixed(0)} s`); since = Date.now(); }
  key = `${n.state}-${n.modal ?? n.waits ?? 'free'}`; const at = JSON.stringify([key, n.job?.text, !!n.key, n.phase, n.busy, n.needle]);
  if (at !== move) { move = at; still = Date.now(); nearest = 1e9; grips = 0; await sleep(400); if (!mobile && !s.dialog && !shots.has(n.state)) await face(n.state); await picture(n.state); if (n.needle) await picture(`needle-${n.needle.mood}`); if (E.CQ_WINDOWS && n.modal) await picture(key); }
  else if (Date.now() - still > 60e3) { g.log('ALIVE', await g.ev(ALIVE)); await g.shot('stuck'); problems.add(`nothing moves in ${key}: ${JSON.stringify({ s, n })}`); break; }
  if (Date.now() - since > 3500) await picture(`${n.state}-later`);
  if (n.state === 'forenoon-cloths' && Date.now() - since > 13e3) await picture('forenoon-cloths-all'); // one after the other, until they hang everywhere
  if (E.CQ_RELOAD && !closed.has(key)) { closed.add(key); await g.b.cmd('Page.reload'); await goOn(`in ${key}`); const b = await now(); if (b?.state !== n.state || (n.modal && b.modal !== n.modal)) problems.add(`reload in ${key}: ${b?.state} ${b?.modal}`); continue; }
  if (s.pause) { await g.hit(T('Weiterspielen', 'Keep playing')); await sleep(400); continue; }
  if (sound && (s.dialog || n.key) && await g.ev<boolean>(`(()=>{const l=window.__heard.filter((e)=>e.what!=='ptt').at(-1);return __cq.audio.speaking||!!l&&(l.what!=='say'?performance.now()-l.at<700:l.ok===null)||!!document.querySelector('.toast.aside:not([hidden])')&&!document.querySelector('.dialog .box')?.offsetParent})()`)) { still = Date.now(); await sleep(150); continue; }
  if (s.dialog) { const d = await g.ev<{ line: string; count: number }>(`({line:document.querySelector('.dialog .line').innerText,count:document.querySelectorAll('.dialog .choices button').length})`); await read(d.line, d.count); await hitOne(`document.querySelectorAll('.dialog .choices button')[${Math.min(d.count - 1, d.count > 1 ? answers.shift() ?? 0 : 0)}]`); await sleep(350); continue; }
  if (n.busy) { await sleep(200); continue; }
  const to = await g.ev<{ x: number; z: number } | null>('__cq.ui.target'), far = to ? Math.hypot(to.x - s.x, to.z - s.z) : 0;
  if (n.waits && to && far < 3 && Date.now() - still > 10e3 && first(`late ${key}`)) { await g.shot(`late-${n.waits}`); problems.add(`nobody comes to ${n.waits} in ${key} for 10 s: stuck at a door?`); }
  if (n.waits) { if (to) await go(to, 1.5, true); else await sleep(200); continue; }
  if (n.phase === 'readback') { const same = await g.ev<boolean>(`[...document.querySelectorAll('.readback tbody tr')].every((r)=>r.children[1].textContent===r.children[2].textContent)`); await read('', 2); await g.hit(same ? T('Stimmt alles', 'All correct') : T('Nein, berichtigen', 'No, correct it')); await sleep(400); continue; }
  if (n.state === 'afternoon-needle' && n.needle) { // Frau Stromberger: one street after the other, and only when the needle stands still
    if (far > 3 && to) { await go(to, 1.5); continue; }
    if (n.needle.open > 1 && first(`street ${n.needle.done}`)) { if (mobile) await hitOne(`[...document.querySelectorAll('.needle .streets button:not([disabled])')].filter((e)=>e.offsetParent).at(-1)`); else await g.press('KeyE'); await sleep(300); continue; } // another street than the one it offers
    if (!n.key || (n.needle.mood !== 'still' && !(hurried && n.needle.done === 1 && first('too early')))) { await sleep(150); continue; }
    g.log('NOW', n.needle.mood, 'done', n.needle.done); await talk('pmr'); await audit('needle with the radio open'); await sleep(800); continue;
  }
  if (n.state === 'afternoon-tremble' && !(hurried && n.key && first('rescue'))) { await sleep(200); continue; } // the right thing is to leave the key alone
  if (n.key || n.phase === 'message') {
    if (to && far > 3 && first(`near ${key} ${calls}`)) { await go(to, 1.5); continue; }
    const mode = DEVICE[n.state] ?? (calls ? ALL[(calls - 1) % ALL.length] : null); calls++; await talk(mode, n.state === 'forenoon-tell' && reading ? 6000 : 900); await sleep(2200); continue;
  }
  if (n.job && to) { // the cable reel, the cooker, the switch and the generator: the pin goes on by itself, and what does not give way is taken from nearer
    if (await go(to, Math.max(0.7, 1.8 - grips * 0.4)) !== 'there' && !grips) continue;
    grips++; const over = `__cq.today.story.job?.text!==${JSON.stringify(n.job.text)}||__cq.today.story.state!==${JSON.stringify(n.state)}`; if (mobile) await g.hit('.action', over); else await g.press('KeyE', over); await sleep(300); continue;
  }
  if (to && (far > 1.5 || await door(to))) await go(to, 1.5, true); else await sleep(300);
}
errors(key); if (sound && first('listened')) await listened(); const sorted = fps.filter((f) => f > 0).sort((a, b) => a - b); g.log('TIME', times.join(', ')); g.log('FPS', sorted[0], 'median', sorted[sorted.length >> 1]); g.log('SEEN', shots.size, [...shots].join(' '));
console.log(problems.size ? `PROBLEMS ${problems.size}\n${[...problems].join('\n')}` : 'OK'); g.close(); process.exit(problems.size ? 2 : 0);
