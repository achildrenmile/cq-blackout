// node morning.ts <tag> <w>x<h> <pc|mobile> [port]: plays the morning of day two with real input, in a test build (CQ_DAY2=1).
// Env: CQ_LANG=de|en, CQ_SEASON=winter|summer, CQ_OPERATOR=free|ham, CQ_PICK=water|node, CQ_NIKO=stern|kind, CQ_PLAYED=1 (day one lies behind the player), CQ_WALK=1 never takes the shortcut, CQ_ORDER=switch,battery,antenna what he looks at first at the node,
// CQ_READ=1 takes the time a person needs: every sentence as long as it would be spoken, and time to think (otherwise it only hurries), CQ_RELOAD=1 closes the page in every scene and goes on, CQ_SIZES=1 looks at the interface on all SIZES in every scene, CQ_FAST=1 no pictures, CQ_Q quality.
import { human, sleep } from './human.ts';
const [tag, size, dev, port = 5400] = process.argv.slice(2), [w, h] = size.split('x').map(Number), mobile = dev === 'mobile', E = process.env, lang = E.CQ_LANG ?? 'de', en = lang === 'en', T = (de: string, e: string) => (en ? e : de);
/** Phones held both ways, from the smallest on, tablets and a PC. */
const SIZES = [[844, 390], [667, 375], [740, 360], [568, 320], [932, 430], [844, 340], [390, 664], [360, 640], [1024, 768], [768, 1024], [1280, 720]];
const g = await human({ w, h, mobile, tag, url: `http://127.0.0.1:${port}/${en ? 'en.html' : ''}?day=2&season=${E.CQ_SEASON ?? 'winter'}&operator=${E.CQ_OPERATOR ?? 'free'}&lang=${lang}`, q: E.CQ_Q ?? (mobile ? 'low' : 'medium') });
const want = [E.CQ_PICK ?? 'water', E.CQ_NIKO ?? 'kind', 'write', 'try', 'work', ...(E.CQ_WALK ? ['walk'] : []), 'skip'], order = (E.CQ_ORDER ?? 'antenna,battery,switch').split(','), read = !!E.CQ_READ;
const think = (seconds: number) => (read ? sleep(seconds * 1000) : null), stop = (why: string): never => { console.log('FAIL', why); g.close(); process.exit(1); };
type Dialog = { speaker: string; lines: string[]; choices: { id: string; label: string }[] }; type Story = { state: string; press: boolean; tx: { phase: string; busy: boolean }; modal: { kind: string; id: string } | null; repair: { job: string | null; on: boolean }; first: string; petek: string; timers: unknown[]; req: Record<string, { status: string }> };
const HEAR = `(()=>{if(window.__heard)return;window.__heard=[];const b=__cq.bus;b.on('dialog',(d)=>{window.__dlg=d});b.on('radio:state',(r)=>{window.__radio=r});b.on('dialog:line',(l)=>__heard.push(l.text));b.on('aside',(l)=>l.text&&__heard.push(l.speaker+': '+l.text))})()`;
const story = () => g.ev<Story>('__cq.morning.story.snapshot()'), radio = () => g.ev<{ mode: string; phase: string; busy: boolean; current: string | null; readback: { sent: string; heard: string }[] | null; messages: { status: string }[] } | null>('window.__radio');
const shots: Record<string, number> = {}, snap = async (n: string, most = 1) => { if ((shots[n] = (shots[n] ?? 0) + 1) <= most && !E.CQ_FAST) await g.shot(n); };
/** Presses the button that is marked: with a finger, or the mouse. */
const hit = async (find: string, ms: number | string = 60) => { await g.ev(`(()=>{document.querySelectorAll('[data-want]').forEach((e)=>e.removeAttribute('data-want'));const e=${find};e?.setAttribute('data-want','')})()`); return g.hit('[data-want]', ms); };
const problems = new Set<string>(), checked = new Set<string>();
/** What a person would trip over: sideways scrolling, buttons outside, covered or too small for a finger. */
const AUDIT = `(()=>{const bad=[],W=innerWidth,H=innerHeight,name=(e)=>(e.className?.toString?.()||e.tagName).slice(0,40)+' "'+(e.textContent||e.ariaLabel||'').trim().slice(0,30)+'"',seen=(e)=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]');
 if(document.documentElement.scrollWidth>W||document.body.scrollWidth>W)bad.push('page scrolls sideways');
 for(const e of document.querySelectorAll('.cq-ui *')){if(!seen(e))continue;const s=getComputedStyle(e);if(/auto|scroll/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+1&&e.clientWidth>0)bad.push('scrolls sideways: '+name(e));}
 for(const e of document.querySelectorAll('.cq-ui button,.cq-ui label')){if(!seen(e)||e.disabled||getComputedStyle(e).pointerEvents==='none')continue;let r=e.getBoundingClientRect();if(!r.width)continue;if(r.bottom>H||r.top<0||r.right>W||r.left<0){e.scrollIntoView({block:'nearest'});r=e.getBoundingClientRect()}
  if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1){bad.push('outside: '+name(e));continue}const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!t||!(e.contains(t)||t.contains(e)&&t.closest('button,label')===e))bad.push('covered: '+name(e)+' by '+(t?name(t):'nothing'));if(Math.min(r.width,r.height)<30&&e.tagName==='BUTTON')bad.push('small '+(r.width|0)+'x'+(r.height|0)+': '+name(e))}
 for(const q of ['.dialog .line','.objective','.prompt','.aside']){const e=document.querySelector('.cq-ui '+q);if(!e||!seen(e)||e.hidden)continue;const r=e.getBoundingClientRect(),b=e.closest('.box');if(b&&b.scrollHeight>b.clientHeight+1){e.scrollIntoView({block:'nearest'});const c=b.getBoundingClientRect(),n=e.getBoundingClientRect();if(n.height>c.height)bad.push('text higher than its box: '+q)}if(r.left<-1||r.right>W+1)bad.push('text outside: '+q);if(parseFloat(getComputedStyle(e).fontSize)<13)bad.push('tiny text: '+q)}
 const L=document.querySelector('.cq-ui .dialog .line');if(L&&seen(L)){const a=L.getBoundingClientRect(),d=document.createRange();d.selectNodeContents(L);const t=d.getBoundingClientRect();for(const e of document.querySelectorAll('.cq-ui .dialog .choices button')){const c=e.getBoundingClientRect();if(c.width&&c.top<Math.max(a.bottom,t.bottom)-2)bad.push('button over the text: '+name(e))}}
 return bad})()`;
async function sizes(key: string) {
  if (!E.CQ_SIZES || checked.has(key)) return; checked.add(key);
  for (const [W, H] of SIZES) {
    const touch = W < 1200; await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: touch, screenOrientation: W > H ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); await sleep(450);
    for (const p of await g.ev<string[]>(AUDIT)) { const t = `${key} at ${W}x${H}: ${p}`; if (!problems.has(t)) { problems.add(t); g.log('LAYOUT', t); } }
    if (W === 568 || (W === 360 && /box|note|repair/.test(key))) await g.shot(`${W}-${key}`);
  }
  await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await sleep(350);
}
await g.open(); await g.ev(HEAR); if (E.CQ_PLAYED) { await g.ev(`localStorage.setItem('cq-test-last',JSON.stringify({first:'insulin',lift:true}))`); }
if (E.CQ_SIZES) await sizes('title');
await g.must(T('Neues Spiel', 'New game')); if (E.CQ_SIZES) { await sleep(300); await sizes('setup'); } await snap('setup'); await g.must(T('Spiel starten', 'Start game')); await sleep(1600); await g.ev(HEAR); await g.ev('window.__dlg??=null');
let last = '', state = '', T0 = Date.now(), since = Date.now(), reloads = 0, asked = 0, still = Date.now(); const reloaded = new Set<string>(), heard: string[] = [], took: [string, number][] = [], fps: number[] = [];
await g.ev(`__cq.morning.story.snapshot().modal&&__cq.bus.emit('ui:none',{})`).catch(() => null);
while (Date.now() - T0 < 1500e3) {
  const s = await g.S().catch(() => null); if (!s) { await sleep(500); continue; }
  if (await g.ev(`!__cq.morning`)) stop('day two is not on'); const st = await story(), key = `${st.state}${st.modal ? '-' + st.modal.id : s.radio ? '-radio-' + st.tx.phase : ''}`; fps.push(s.fps);
  if (st.state !== state) { if (state) took.push([state, (Date.now() - since) / 1000]); since = Date.now(); state = st.state; g.log('STATE', state, '|', s.obj, '| fps', s.fps); }
  if (key !== last) still = Date.now(); else if (Date.now() - still > 40e3 && !read) { await g.shot('stuck'); stop(`nothing moves in ${key}: ${JSON.stringify({ ...s, tx: st.tx, radio: await radio() })}`); }
  if (key !== last) { last = key; await sleep(350); await snap(key); await sizes(key); }
  if (E.CQ_RELOAD && !reloaded.has(key) && st.state !== 'pause') { // close the page here and go on
    reloaded.add(key); const a = await g.S(); await g.b.cmd('Page.reload'); await g.ready(); await g.ev(HEAR); if (!(await g.hit(T('Fortsetzen', 'Continue')))) stop(`no "continue" in ${key}`); await sleep(1100); const b = await story(), c = await g.S(); reloads++;
    const same = b.state === st.state && (b.modal?.id === st.modal?.id || (!st.modal && !!st.timers.length)) /* or something that was on its way has come */ && Math.hypot(a.x - c.x, a.z - c.z) < 2; g.log('RELOAD', key, same ? 'same' : `DIFF ${b.state} ${b.modal?.id} moved ${Math.hypot(a.x - c.x, a.z - c.z).toFixed(1)}`); if (!same) problems.add(`reload in ${key}`); continue; }
  if (s.pause) { await g.hit(T('Weiterspielen', 'Keep playing')); await sleep(400); continue; }
  if (s.form) {
    const a = await g.ev<Record<string, string | number>>(`(()=>{const r=__cq.morning.story.script.REQUESTS.water,o=(f)=>r.options[f].findIndex((e)=>e.id===r.answer[f]);return{0:o('who'),1:o('what'),2:o('where'),4:o('urgency'),count:r.answer.count}})()`); await think(4);
    for (const i of [0, 1, 2, 4]) { await hit(`document.querySelectorAll('.form fieldset')[${i}].querySelectorAll('label')[${a[i]}]`); await think(2); }
    for (let k = 0; k < 40; k++) { const c = await g.ev<number>(`+document.querySelector('.form input.digits').value||0`); if (c === +a.count) break; await g.hit(c < +a.count ? T('[aria-label="Eins mehr"]', '[aria-label="One more"]') : T('[aria-label="Eins weniger"]', '[aria-label="One less"]'), 25); }
    await snap('form-full'); await g.hit(T('Meldung fertig', 'Message done')); await sleep(400); continue;
  }
  if (s.dialog) {
    const line = await g.ev<string>(`document.querySelector('.dialog .line').innerText`), ids = (await g.ev<Dialog>('window.__dlg'))?.choices.map((c) => c.id) ?? [], n = await g.ev<number>(`[...document.querySelectorAll('.dialog .choices button')].filter((e)=>e.offsetParent).length`);
    if (heard.at(-1) !== line) { heard.push(line); if (read) await sleep(700 + (/[○✓]/.test(line) ? line.split('\n')[0] : line).length * 66); /* the note is known by then */ }
    if (n && n === ids.length && n > 1) { // a decision
      let id = want.find((e) => ids.includes(e)); if (!id && ids.some((e) => e.startsWith('ask:')) && read && asked++ < 1) id = ids[0]; if (ids.includes('write') && read && asked++ < 1) id = ids.find((e) => e.startsWith('ask:')) ?? id;
      if (ids.some((e) => e.startsWith('part:')) && !ids.includes('work')) { const labels = (await g.ev<Dialog>('window.__dlg')).choices, next = order.shift() ?? ['antenna', 'battery', 'switch'].find((p) => labels.some((c) => c.id === `part:${p}` && !c.label.includes('('))); id = `part:${next}`; await snap('box', 3); }
      await think(3.5); g.log('  choose', id ?? ids[0], 'of', ids.join()); await hit(`document.querySelectorAll('.dialog .choices button')[${Math.max(0, ids.indexOf(id ?? ids[0]))}]`); if (st.state === 'pause') break;
    } else { await think(0.4); if (st.state === 'pause' && n === 1) { await snap('end'); await g.hit('.dialog .choices button'); break; } if (n) await g.hit('.dialog .choices button'); else if (mobile) await g.hit('.dialog .box'); else await g.press('Space'); }
    await sleep(300); continue;
  }
  const r = await radio();
  if (st.state === 'lesson' && st.press) { await think(2); if (!s.radio) { await g.press('KeyR'); await sleep(500); } if (mobile) await g.hit('.ptt', 900); else await g.press('KeyT', 900); await sleep(700); continue; }
  if (['report', 'live'].includes(st.state) && r && !r.busy) {
    if (r.phase === 'readback') { await think(5); const ok = r.readback!.every((e) => e.sent === e.heard); await snap('readback'); await g.hit(ok ? T('Stimmt alles', 'All correct') : T('Nein, berichtigen', 'No, correct it')); await sleep(400); continue; }
    if (st.state === 'live' && s.radio && !r.current && r.phase === 'idle' && r.mode === 'mesh' && st.req.water.status === 'ready') { await think(2); await hit(`[...document.querySelectorAll('.radio .modes button,.radio [data-mode]')].find((e)=>/PMR/.test(e.textContent))`); await sleep(500); continue; }
    if (r.current && s.radio) { await think(1.5); const busy = `document.querySelector('.radio').classList.contains('busy')`; if (mobile) await g.hit('.ptt', busy); else await g.press('KeyT', busy); await sleep(400); continue; }
  }
  if (['report', 'live'].includes(st.state) && !s.radio && r && !r.busy && (r.current || st.req.water.status === 'ready') && !s.dialog) { await think(1); if (mobile) await g.hit('.tool-radio'); else await g.press('KeyR'); await sleep(500); continue; }
  if (st.state === 'desk') { const p = await g.ev<{ x: number; z: number }>('__cq.site.world(2.2,-3.5)'); if (/Jakob/.test(s.prompt)) { if (mobile) await g.hit('.action'); else await g.press('KeyE'); await sleep(400); } else { await g.walk(p.x, p.z, { stop: 0.9, max: 40, run: false, arrow: true, until: (q) => /Jakob/.test(q.prompt) }); if (!/Jakob/.test((await g.S()).prompt)) await g.walk(...(await g.ev<[number, number]>('(()=>{const p=__cq.site.world(2.2,-4.28);return[p.x,p.z]})()')), { stop: 0.2, max: 1.2, run: false }); } continue; }
  if (st.state === 'way' || st.state === 'light') { const k = await g.ev<{ x: number; z: number }>('__cq.PLACES.kogel'); await g.walk(k.x, k.z, { stop: 2.2, max: 420, arrow: true, run: true, until: (q) => q.dialog || q.st !== st.state, tick: async (q, d) => { for (const m of [600, 350, 120, 60]) if (d < m && !shots['way' + m]) { await snap('way' + m); } } }); continue; }
  if (st.state === 'repair' && !st.repair.on) { const k = await g.ev<{ x: number; z: number }>('__cq.PLACES.kogel'); if (!s.prompt) { await g.walk(k.x, k.z, { stop: 1.2, max: 6, run: false, until: (q) => q.prompt }); if (!(await g.S()).prompt) await g.walk(k.x, k.z, { stop: 0.1, max: 1, run: false }); continue; }
    await think(1); await snap('work-' + (st.repair.job ?? 'look')); const until = st.repair.job ? `(()=>{const t=document.querySelector('.prompt');return !t.offsetParent||t.textContent!==${JSON.stringify(s.prompt)}||document.querySelector('.dialog').offsetParent})()` : 80; if (mobile) await g.hit('.action', until); else await g.press('KeyE', until); await sleep(250); continue; }
  await sleep(250);
}
took.push([state, (Date.now() - since) / 1000]); const total = (Date.now() - T0) / 1000;
if (state !== 'pause') { await g.shot('failed'); stop(`ended in ${state}: ${JSON.stringify(await story())}`); }
g.log('TIME', `${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')}`, took.map(([n, t]) => `${n} ${t.toFixed(0)}`).join(', ')); g.log('FPS', Math.min(...fps.filter((f) => f > 0)), 'median', fps.sort((a, b) => a - b)[fps.length >> 1]);
await sleep(2500); await g.ready(); g.log('AFTER', await g.ev(`JSON.stringify({save:localStorage.getItem('cq-test-save2'),title:!!document.querySelector('.title').offsetParent,badge:document.querySelector('.beta.test')?.textContent,own:Object.keys(localStorage)})`));
for (const e of g.b.bad) problems.add(`error: ${e.slice(0, 300)}`); console.log(problems.size ? `PROBLEMS ${problems.size}\n${[...problems].join('\n')}` : `OK ${reloads} reloads, ${checked.size} scenes on ${SIZES.length} sizes`); g.close(); process.exit(problems.size ? 2 : 0);
