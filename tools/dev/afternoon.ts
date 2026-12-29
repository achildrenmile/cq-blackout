// node afternoon.ts <tag> <w>x<h> <pc|mobile> [port]: plays the afternoon of day two with real input, in a test build (CQ_TEST=1) or the normal one.
// Env: CQ_LANG=de|en, CQ_SEASON=winter|summer, CQ_OPERATOR=free|ham, CQ_FIRST=water|node, CQ_KOFLER=honest|evasive, CQ_MINE=schuldach|sonnwendhof|bruecke, CQ_NIKOS=hochstand|laterne, CQ_MOVE=<place> moves a node there, CQ_WANT=toni,told,ham,praise other answers,
// CQ_MAP=1 takes the places on the map and not with the buttons, CQ_KEYS=1 answers with the number keys, CQ_READ=1 takes the time a person needs, CQ_RELOAD=1 closes the page in every scene and goes on, CQ_SIZES=1 looks at the interface on all SIZES in every scene, CQ_FAST=1 no pictures.
import { sleep } from './human.ts';
import { gone, hearOut, reload, rise, seat, sit, SIZES } from './day2.ts';
const { w, h, mobile, T, read } = seat, E = process.env;
type Dialog = { speaker: string; lines: string[]; choices: { id: string; label: string }[] }; type Story = { state: string; tx: { phase: string; busy: boolean }; modal: { id: string } | null; job: number; going: string | null; mine: string; memory: object; req: Record<string, { status: string }> };
const HEAR = `(()=>{if(window.__heard)return;window.__heard=[];const b=__cq.bus;b.on('dialog',(d)=>{window.__dlg=d});b.on('radio:state',(r)=>{window.__radio=r})})()`;
const story = () => g.ev<Story>('__cq.today.story.snapshot()'), stop = (why: string): never => { console.log('FAIL', why); g.close(); process.exit(1); }, think = (s: number) => (read ? sleep(s * 1000) : null);
const shots = new Set<string>(), problems = new Set<string>(), checked = new Set<string>(), reloaded = new Set<string>(); const snap = async (n: string) => { if (!shots.has(n) && !E.CQ_FAST) { shots.add(n); await g.shot(n); } };
const mark = async (find: string, ms: number | string = 60) => { await g.ev(`(()=>{document.querySelectorAll('[data-want]').forEach((e)=>e.removeAttribute('data-want'));(${find})?.setAttribute('data-want','')})()`); return g.hit('[data-want]', ms); };
/** What a person would trip over: sideways scrolling, buttons outside, covered, too small, a map that is cut off or tiny. */
const AUDIT = `(()=>{const bad=[],W=innerWidth,H=innerHeight,name=(e)=>(e.textContent||e.ariaLabel||'').trim().slice(0,34),seen=(e)=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('[inert]');if(document.documentElement.scrollWidth>W)bad.push('page scrolls sideways');
 for(const e of document.querySelectorAll('.cq-ui button')){if(!seen(e)||e.disabled||getComputedStyle(e).pointerEvents==='none')continue;let r=e.getBoundingClientRect();if(!r.width)continue;if(r.bottom>H||r.top<0){e.scrollIntoView({block:'nearest'});r=e.getBoundingClientRect()}if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1){bad.push('outside: '+name(e));continue}
  const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!t||!(e.contains(t)||t.contains(e)))bad.push('covered: '+name(e));if(Math.min(r.width,r.height)<30)bad.push('small: '+name(e))}
 const b=document.querySelector('.dialog .box'),s=document.querySelector('.cover-map svg');if(b&&seen(b)){if(b.scrollHeight>b.clientHeight+1)bad.push('window scrolls by '+(b.scrollHeight-b.clientHeight));
  const l=document.querySelector('.dialog .line').getBoundingClientRect(),c=document.querySelector('.dialog .choices').getBoundingClientRect();const n=document.querySelector('.dialog .line'),q=b.getBoundingClientRect();if(n.scrollHeight>n.clientHeight+3)bad.push('text cut off');if(q.top<-1||q.bottom>H+1)bad.push('window higher than the screen');if(c.height&&l.bottom>c.top+2&&l.right>c.left&&l.left<c.right)bad.push('button over the text');
  if(s&&s.checkVisibility()){const r=s.getBoundingClientRect(),v=s.viewBox.baseVal,k=Math.min(r.width/v.width,r.height/v.height);if(k*v.width<240)bad.push('map only '+Math.round(k*v.width)+' px wide');if(r.bottom>H+1||r.top<-1||r.right>W+1)bad.push('map cut off');const o=[...s.querySelectorAll('.place.open .hit')].map((e)=>e.getBoundingClientRect());for(const p of o){if(p.width<32)bad.push('place only '+Math.round(p.width)+' px');const t=document.elementFromPoint(p.left+p.width/2,p.top+p.height/2);if(!t?.closest('.place.open'))bad.push('place covered')}}}return bad})()`;
async function sizes(key: string) {
  if (!E.CQ_SIZES || checked.has(key)) return; checked.add(key); await sleep(1200); // a cut may still be fading
  for (const [W, H] of SIZES) {
    await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 1200, screenOrientation: W > H ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); await sleep(350);
    for (const p of await g.ev<string[]>(AUDIT)) { problems.add(`${key} at ${W}x${H}: ${p}`); g.log('LAYOUT', `${key} at ${W}x${H}: ${p}`); } if (/mine|fill|move/.test(key) && [568, 360, 1024].includes(W)) await g.shot(`${W}-${key}`);
  }
  await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await sleep(300);
}
const want = [`place:${E.CQ_MINE ?? 'schuldach'}`, `place:${E.CQ_NIKOS ?? 'hochstand'}`, ...(E.CQ_WANT ?? '').split(',').filter(Boolean), E.CQ_WALK ? 'walk' : 'skip', 'go', 'keep', 'boss', 'careful'];
const { g, first } = await sit('afternoon', { first: E.CQ_FIRST ?? 'water', kofler: E.CQ_KOFLER }, HEAR); if (first) { await g.must(T('Neues Spiel', 'New game')); await g.must(T('Spiel starten', 'Start game')); await sleep(1600); }
let last = '', state = '', since = Date.now(), still = Date.now(), reloads = 0; const T0 = Date.now(), took: [string, number][] = [], fps: number[] = [];
while (Date.now() - T0 < 900e3) {
  if (await gone('afternoon')) { state = 'dusk'; break; } const s = await g.S().catch(() => null); if (!s) { await sleep(500); continue; } const st = await story(), key = `${st.state}${st.modal ? '-' + st.modal.id : ''}`; fps.push(s.fps);
  if (st.state !== state) { if (state) took.push([state, (Date.now() - since) / 1000]); since = Date.now(); state = st.state; g.log('STATE', state, '|', s.obj, '| fps', s.fps); }
  if (key !== last) { last = key; still = Date.now(); await sleep(st.modal?.id === 'fill' ? 700 : 350); await snap(key); if (st.modal?.id === 'fill') { await sleep(2700); await snap('fill-done'); } await sizes(key); } else if (Date.now() - still > 90e3) { await g.shot('stuck'); stop(`nothing moves in ${key}: ${JSON.stringify(s)}`); }
  if (E.CQ_RELOAD && !reloaded.has(key) && st.state !== 'dusk' && !st.going) {
    reloaded.add(key); const a = await g.S(); await reload(problems, key); const b = await story(), c = await g.S(); reloads++;
    if (b.state !== st.state || b.modal?.id !== st.modal?.id || Math.hypot(a.x - c.x, a.z - c.z) > 2) { problems.add(`reload in ${key}: ${b.state} ${b.modal?.id}`); g.log('RELOAD DIFF', key); } continue;
  }
  if (s.pause) { await g.hit(T('Weiterspielen', 'Keep playing')); await sleep(400); continue; }
  if (s.dialog) {
    const line = await g.ev<string>(`document.querySelector('.dialog .line').innerText`), choices = (await g.ev<Dialog>('window.__dlg'))?.choices ?? [], ids = choices.map((c) => c.id), n = await g.ev<number>(`[...document.querySelectorAll('.dialog .choices button')].filter((e)=>e.offsetParent).length`); if (await hearOut(700 + line.length * 66)) continue;
    if (n && n === ids.length && n > 1) {
      const moved = E.CQ_MOVE && st.modal?.id === 'move' ? `place:${E.CQ_MOVE}` : null, id = moved ?? (E.CQ_MOVE && ids.includes('move') ? 'move' : want.find((e) => ids.includes(e)) ?? ids[0]), i = ids.indexOf(id); await think(3.5); g.log('  choose', id, 'of', ids.join());
      if (E.CQ_MAP && id.startsWith('place:')) { await g.shot(`map-${id.slice(6)}`); const p = await g.ev<{ x: number; y: number }>(`(()=>{const r=document.querySelector('.cover-map .place[data-n="${i + 1}"] .plate').getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})()`); await (mobile ? g.tap(p.x, p.y) : g.click(p.x, p.y)); }
      else if (E.CQ_KEYS) await g.press(`Digit${i + 1}`); else await mark(`document.querySelectorAll('.dialog .choices button')[${i}]`);
    } else { await think(0.4); if (n) await g.hit('.dialog .choices button'); }
    await sleep(320); continue;
  }
  if (st.state === 'chart') {
    if (/Jakob/.test(s.prompt)) { if (mobile) await g.hit('.action'); else await g.press('KeyE'); await sleep(400); continue; }
    const p = await g.ev<[number, number]>('(()=>{const p=__cq.site.world(2.2,-3.5);return[p.x,p.z]})()'); await g.walk(p[0], p[1], { stop: 0.9, max: 40, run: false, arrow: true, until: (q) => /Jakob/.test(q.prompt) });
    if (!/Jakob/.test((await g.S()).prompt)) { const q = await g.ev<[number, number]>('(()=>{const p=__cq.site.world(2.2,-4.28);return[p.x,p.z]})()'); await g.walk(q[0], q[1], { stop: 0.1, max: 1.5, run: false, until: (e) => /Jakob/.test(e.prompt) }); } continue;
  }
  if (st.state === 'carry') { const p = await g.ev<{ x: number; z: number } | null>(`__cq.ui.target`); if (p) await g.walk(p.x, p.z, { stop: 1.5, max: 300, arrow: true, run: true, until: (q) => q.dialog || q.st !== 'carry' }); else await sleep(200); continue; }
  if (st.state === 'mount' && s.prompt) { await think(1); await snap(`work-${st.job}`); const until = `(()=>{const t=document.querySelector('.prompt');return !t.offsetParent||t.textContent!==${JSON.stringify(s.prompt)}||document.querySelector('.dialog').offsetParent})()`; if (mobile) await g.hit('.action', until); else await g.press('KeyE', until); await sleep(250); continue; }
  if (st.state === 'mount' && st.job < 3) { const p = await g.ev<{ x: number; z: number }>(`__cq.ui.target`); await g.walk(p.x, p.z, { stop: 1.5, max: 10, run: false, until: (q) => q.prompt }); continue; }
  if (st.state === 'hat' && st.req.tablets.status === 'ready' && !st.tx.busy) { await think(1.5); if (!s.radio) { if (mobile) await g.hit('.tool-radio'); else await g.press('KeyR'); await sleep(500); continue; } await snap('radio'); const busy = `document.querySelector('.radio').classList.contains('busy')`; if (mobile) await g.hit('.ptt', busy); else await g.press('KeyT', busy); await sleep(400); continue; }
  await sleep(250);
}
took.push([state, (Date.now() - since) / 1000]); const total = (Date.now() - T0) / 1000; if (state !== 'dusk') { await g.shot('failed'); stop(`ended in ${state}`); }
await rise('afternoon', total, took.map(([n, t]) => `${n} ${t.toFixed(0)}`).join(', '), fps, problems, `${reloads} reloads, ${checked.size} windows on ${SIZES.length} sizes`);
