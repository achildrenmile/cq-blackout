// node midday.ts <tag> <w>x<h> <pc|mobile> [port]: plays midday of day two with real input, in a test build (CQ_DAY2=1). It begins as if the morning had just ended.
// Env: CQ_LANG=de|en, CQ_SEASON=winter|summer, CQ_OPERATOR=free|ham, CQ_FIRST=water|node, CQ_NIKO=stern|kind, CQ_BEGIN=generator|rumour, CQ_TELL=a|b|c, CQ_KOFLER=honest|evasive, CQ_WRONG=1 tries every wrong answer first,
// CQ_READ=1 takes the time a person needs, CQ_RELOAD=1 closes the page in every scene and goes on, CQ_SIZES=1 looks at the interface on all SIZES in every scene, CQ_FAST=1 no pictures, CQ_Q quality.
import { human, sleep } from './human.ts';
import { ASKS } from '../../src/story/day2-midday-content.ts';
import type { Step } from '../../src/story/guide.ts';
import type { SavedMidday } from '../../src/story/day2-midday.ts';
import type { Events } from '../../src/core/events.ts';
const [tag, size, dev, port = 5420] = process.argv.slice(2), [w, h] = size.split('x').map(Number), mobile = dev === 'mobile', E = process.env, en = E.CQ_LANG === 'en', T = (de: string, e: string) => (en ? e : de), read = !!E.CQ_READ;
const SIZES = [[844, 390], [667, 375], [568, 320], [932, 430], [390, 664], [360, 640], [768, 1024], [1280, 720]];
const g = await human({ w, h, mobile, tag, url: `http://127.0.0.1:${port}/${en ? 'en.html' : ''}?day=2&part=midday&first=${E.CQ_FIRST ?? 'node'}&niko=${E.CQ_NIKO ?? 'kind'}&season=${E.CQ_SEASON ?? 'winter'}&operator=${E.CQ_OPERATOR ?? 'free'}&lang=${en ? 'en' : 'de'}`, q: E.CQ_Q ?? (mobile ? 'low' : 'medium') });
const stop = (why: string): never => { console.log('FAIL', why); g.close(); process.exit(1); }, think = (s: number) => (read ? sleep(s * 1000) : null), problems = new Set<string>(), checked = new Set<string>(), shots = new Set<string>();
const story = () => g.ev<SavedMidday>('__cq.morning.story.snapshot()'), radio = () => g.ev<Events['radio:state'] | null>('window.__rad??null'), HEAR = `(()=>{if(window.__on)return;window.__on=1;__cq.bus.on('radio:state',(r)=>{window.__rad=r})})()`;
const snap = async (n: string) => { if (!shots.has(n) && !E.CQ_FAST) { shots.add(n); await g.shot(n); } };
const button = (find: string) => g.ev(`(()=>{document.querySelectorAll('[data-want]').forEach((e)=>e.removeAttribute('data-want'));(${find})?.setAttribute('data-want','')})()`).then(() => g.hit('[data-want]'));
/** What a person would trip over: things outside the window, a dialog under the map, a map higher than the screen, words cut off. */
const AUDIT = `(()=>{const bad=[],W=innerWidth,H=innerHeight,seen=(e)=>e&&e.offsetParent&&!e.closest('[hidden]')&&getComputedStyle(e).visibility!=='hidden',m=document.querySelector('.vera'),b=document.querySelector('.dialog .box');
 if(document.documentElement.scrollWidth>W)bad.push('page scrolls sideways');
 for(const e of document.querySelectorAll('.dialog .choices button')){if(!seen(e))continue;e.scrollIntoView({block:'nearest'});const r=e.getBoundingClientRect();if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1)bad.push('outside: '+e.textContent.slice(0,40));const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!e.contains(t))bad.push('covered: '+e.textContent.slice(0,40))}
 if(seen(b)){const s=b.scrollHeight-b.clientHeight;if(s>H*0.6)bad.push('dialog scrolls '+s);const l=document.querySelector('.dialog .line');if(l){l.scrollIntoView({block:'nearest'});const r=l.getBoundingClientRect(),c=b.getBoundingClientRect();if(r.height>c.height+1)bad.push('text '+(r.height|0)+' in a box of '+(c.height|0))}}
 if(seen(m)){const r=m.getBoundingClientRect();if(r.bottom>H+1||r.left<0||r.right>W+1)bad.push('map outside '+[r.left|0,r.right|0,r.bottom|0]);if(seen(b)&&b.getBoundingClientRect().top<r.bottom-1&&b.getBoundingClientRect().left<r.right-1)bad.push('map over the dialog by '+(r.bottom-b.getBoundingClientRect().top|0));for(const e of m.querySelectorAll('b,li span')){if(seen(e)&&e.scrollWidth>e.clientWidth+1)bad.push('map word cut: '+e.textContent)}if(!seen(b))for(const q of ['.objective','.radio','.minimap','.prompt']){const e=document.querySelector('.cq-ui '+q);if(!seen(e))continue;const c=e.getBoundingClientRect();if(c.width&&c.left<r.right-1&&c.right>r.left+1&&c.top<r.bottom-1&&c.bottom>r.top+1)bad.push('map bar over '+q)}}
 return bad})()`;
async function sizes(key: string) {
  if (!E.CQ_SIZES || checked.has(key)) return; checked.add(key);
  for (const [W, H] of SIZES) { await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 1200, screenOrientation: W > H ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); await sleep(400);
    for (const p of await g.ev<string[]>(AUDIT)) { const t = `${key} at ${W}x${H}: ${p}`; problems.add(t); g.log('LAYOUT', t); } if ((W === 568 || W === 360) && /towers|bridge|tell/.test(key)) await g.shot(`${W}-${key}`); }
  await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await sleep(300);
}
await g.open(); await g.ev(HEAR); await g.must(T('Neues Spiel', 'New game')); await g.must(T('Spiel starten', 'Start game')); await sleep(1800); await g.ev(HEAR);
let state = '', last = '', line = '', begun = Date.now(), since = begun, still = begun, reloads = 0; const reloaded = new Set<string>(), took: [string, number][] = [], fps: number[] = [];
while (Date.now() - begun < 1500e3) {
  const s = await g.S().catch(() => null); if (!s) { await sleep(400); continue; } const st = await story(), key = `${st.state}${st.modal ? `-${st.modal.id}` : st.key ? '-key' : ''}${st.light === 'off' ? '-dark' : ''}`; fps.push(s.fps);
  if (st.state !== state) { if (state) took.push([state, (Date.now() - since) / 1000]); since = Date.now(); state = st.state!; g.log('STATE', state, '|', s.obj, '| fps', s.fps); }
  if (key !== last) { last = key; still = Date.now(); await sleep(350); await snap(key); await sizes(key); } else if (Date.now() - still > 60e3 && !read) { await g.shot('stuck'); stop(`nothing moves in ${key}: ${JSON.stringify({ ...s, st, radio: await radio() })}`); }
  if (E.CQ_RELOAD && !reloaded.has(key) && st.state !== 'over') { reloaded.add(key); const a = await g.S(), before = await story(); await g.b.cmd('Page.reload'); await g.ready(); if (!(await g.hit(T('Fortsetzen', 'Continue')))) stop(`no "continue" in ${key}`); await sleep(1000); await g.ev(HEAR); const b = await story(), c = await g.S(), far = Math.hypot(a.x - c.x, a.z - c.z); reloads++;
    const same = b.state === before.state && b.modal?.id === before.modal?.id && far < 3; g.log('RELOAD', key, same ? 'same' : `DIFF ${b.state} ${b.modal?.id} moved ${far.toFixed(1)}`); if (!same) problems.add(`reload in ${key}`); continue; }
  if (s.pause) { await g.hit(T('Weiterspielen', 'Keep playing')); await sleep(400); continue; }
  if (s.dialog && st.modal) {
    const text = await g.ev<string>(`document.querySelector('.dialog .line').innerText`), n = await g.ev<number>(`[...document.querySelectorAll('.dialog .choices button:not(.next)')].filter((e)=>e.offsetParent).length`);
    if (line !== text) { line = text; if (read) await sleep(700 + text.length * 66); } const id = st.modal.id, asks = ASKS[id as Step];
    if (!n) { if (mobile) await g.hit('.dialog .next'); else await g.press('Space'); await sleep(250); continue; }
    let i = 0; if (asks) { const open = asks.answers.filter((a) => !st.ride!.tried.includes(a.id)), right = open.findIndex((a) => a.right), wrong = open.findIndex((a) => !a.right); i = E.CQ_WRONG && wrong >= 0 ? wrong : right; }
    else if (id === 'cough') i = E.CQ_BEGIN === 'rumour' ? 1 : 0; else if (id === 'tell') i = 'abc'.indexOf(E.CQ_TELL ?? 'b'); else if (id === 'wrong') i = 1; else if (id === 'koflerShop') i = E.CQ_KOFLER === 'evasive' ? 1 : 0;
    await think(n > 1 ? 3.5 : 0.4); if (id === 'card') { await g.hit('.dialog .choices button'); break; } if (n > 1) g.log('  choose', id, i); await button(`document.querySelectorAll('.dialog .choices button')[${i}]`); await sleep(300); continue;
  }
  if (await g.ev<boolean>('!!__cq.morning.story.work')) { const what = state === 'unplug' ? [-7.4, 6.6] : [9.2, 8.7]; if (!s.prompt) { const p = await g.ev<{ x: number; z: number }>(`__cq.site.world(${what})`); await g.walk(p.x, p.z, { stop: 1.4, max: 60, arrow: true, run: true, until: (q) => q.prompt }); continue; }
    await think(1); await snap(`${key}-work`); const until = `(()=>{const t=document.querySelector('.prompt');return !t.offsetParent||t.textContent!==${JSON.stringify(s.prompt)}||document.querySelector('.dialog').offsetParent})()`; if (mobile) await g.hit('.action', until); else await g.press('KeyE', until); await sleep(250); continue; }
  const r = (await radio()) ?? { mode: st.mode, busy: st.tx!.busy }; // nothing heard yet right after a reload
  if (st.key && r && !r.busy) { const want = state === 'question' ? 'mesh' : state === 'cb' ? 'cb' : 'pmr'; if (!s.radio) { await think(1); if (mobile) await g.hit('.tool-radio'); else await g.press('KeyR'); await sleep(500); continue; }
    if (r.mode !== want) { await think(1); await button(`[...document.querySelectorAll('.radio .modes button')].find((e)=>/${want}/i.test(e.textContent))`); await sleep(400); continue; }
    await think(1.5); await snap(`${key}-radio`); const busy = `document.querySelector('.radio').classList.contains('busy')||!!document.querySelector('.dialog').offsetParent`; if (mobile) await g.hit('.ptt', busy); else await g.press('KeyT', busy); await sleep(400); continue; }
  if (['down', 'truth', 'milk', 'hose', 'noon', 'cb', 'drive'].includes(state)) { const p = await g.ev<{ x: number; z: number; own?: boolean } | null>(`(()=>{const t=__cq.ui.target;if(!t)return null;if(!t.through)return{x:t.x,z:t.z};const s=__cq.site,l=s.local(__cq.player.pos.x,__cq.player.pos.z);return l.z>7||Math.abs(l.x)>12?{x:t.x,z:t.z}:{...s.world(0,Math.abs(l.x)<0.4&&l.z<4?-2:2.6),own:true}})()`); if (p) await g.walk(p.x, p.z, { stop: p.own ? 0.3 : 1.2, max: p.own ? 12 : 25 /* a cut lets go of the keys, so they are pressed anew */, arrow: !p.own, run: true, until: (q) => q.dialog || q.st !== state }); await sleep(250); continue; }
  await sleep(250);
}
took.push([state, (Date.now() - since) / 1000]); const total = (Date.now() - begun) / 1000; if (state !== 'over') { await g.shot('failed'); stop(`ended in ${state}: ${JSON.stringify(await story())}`); }
g.log('TIME', `${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')}`, took.map(([n, t]) => `${n} ${t.toFixed(0)}`).join(', ')); fps.sort((a, b) => a - b); g.log('FPS', fps.find((f) => f > 0), 'median', fps[fps.length >> 1]);
await sleep(2500); await g.ready(); g.log('AFTER', await g.ev(`JSON.stringify({save:localStorage.getItem('cq-test-save2'),title:!!document.querySelector('.title').offsetParent})`));
for (const e of g.b.bad) problems.add(`error: ${e.slice(0, 300)}`); console.log(problems.size ? `PROBLEMS ${problems.size}\n${[...problems].join('\n')}` : `OK ${reloads} reloads, ${checked.size} scenes on ${SIZES.length} sizes`); g.close(); process.exit(problems.size ? 2 : 0);
