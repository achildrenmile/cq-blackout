// node evening.ts <tag> <w>x<h> <pc|mobile> [port]: plays the evening of day two with real input, in a test build (CQ_DAY2=1).
// Env: CQ_LANG=de|en, CQ_SEASON=winter|summer, CQ_OPERATOR=free|ham, CQ_DAY='first=node&leak=honest&nodes=poor' what is remembered, CQ_PLONER=petek|cake, CQ_TRIES=nine,ploner, CQ_WRONG=1 hands in a wrong list first, CQ_KEYS=1 fills the list with the keyboard,
// CQ_READ=1 takes the time a person needs, CQ_RELOAD=1 closes the page in every scene, CQ_SIZES=1 looks at every window on all SIZES, CQ_FAST=1 no pictures.
import { human, sleep } from './human.ts';
const [tag, size, dev, port = 5440] = process.argv.slice(2), [w, h] = size.split('x').map(Number), mobile = dev === 'mobile', E = process.env, en = E.CQ_LANG === 'en', T = (de: string, e: string) => (en ? e : de), read = !!E.CQ_READ;
const SIZES = [[844, 390], [667, 375], [740, 360], [568, 320], [932, 430], [390, 664], [360, 640], [1024, 768], [768, 1024], [1280, 720]];
const g = await human({ w, h, mobile, tag, url: `http://127.0.0.1:${port}/${en ? 'en.html' : ''}?day=2&part=evening&season=${E.CQ_SEASON ?? 'winter'}&operator=${E.CQ_OPERATOR ?? 'free'}&lang=${en ? 'en' : 'de'}${E.CQ_DAY ? `&${E.CQ_DAY}` : ''}`, q: mobile ? 'low' : 'medium' });
const think = (seconds: number) => (read ? sleep(seconds * 1000) : null), problems = new Set<string>(), checked = new Set<string>(), tries = (E.CQ_TRIES ?? '').split(',').filter(Boolean);
type Story = { state: string; call: string | null; modal: { id: string } | null; sheet: Record<string, string>; tx: { busy: boolean }; mode: string };
const story = () => g.ev<Story>('__cq.morning.story.snapshot()'), RIGHT: Record<string, Record<string, string>> = { m3: { h3: 'way' }, m11: { h3: 'way', h11: 'way' }, m5: { h3: 'way', h11: 'way', h5: 'way' }, m9: { h3: 'way', h11: 'way', h5: 'way', h9: 'way' }, in1: { h3: 'here', h11: 'here', h5: 'way', h9: 'way' }, in2: { h3: 'here', h11: 'here', h5: 'here', h9: 'here' } };
const ROW = ['h3', 'h5', 'h9', 'h11'], COLUMN = ['up', 'way', 'here'], cell = (house: string, to: string) => `document.querySelectorAll('.paper .house')[${ROW.indexOf(house)}].querySelectorAll('button')[${COLUMN.indexOf(to)}]`;
const hit = async (find: string) => { await g.ev(`(()=>{document.querySelectorAll('[data-want]').forEach((e)=>e.removeAttribute('data-want'));${find}?.setAttribute('data-want','')})()`); return g.hit('[data-want]'); };
/** What a person would trip over: scrolling sideways, buttons outside, covered or too small, tiny or cut words. */
const AUDIT = `(()=>{const bad=[],W=innerWidth,H=innerHeight,name=(e)=>(e.className||e.tagName)+' "'+(e.ariaLabel||e.textContent||'').trim().slice(0,30)+'"',seen=(e)=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden';
 if(document.documentElement.scrollWidth>W)bad.push('page scrolls sideways');for(const e of document.querySelectorAll('.cq-ui .dialog, .cq-ui .dialog *'))if(seen(e)&&/auto|scroll/.test(getComputedStyle(e).overflowX)&&e.scrollWidth>e.clientWidth+1)bad.push('scrolls sideways: '+name(e));
 for(const e of document.querySelectorAll('.cq-ui .dialog button')){if(!seen(e))continue;let r=e.getBoundingClientRect();if(r.bottom>H||r.top<0){bad.push((e.closest('.paper')?'cell':'button')+' only after scrolling');e.scrollIntoView({block:'nearest'});r=e.getBoundingClientRect()}if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1)bad.push('outside: '+name(e));const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(!e.disabled&&!e.contains(t))bad.push('covered: '+name(e));if(Math.min(r.width,r.height)<40)bad.push('small '+(r.width|0)+'x'+(r.height|0)+': '+name(e));if(e.scrollWidth>e.clientWidth+1)bad.push('cut: '+name(e))}
 for(const e of document.querySelectorAll('.paper *'))if(seen(e)&&!e.children.length&&e.textContent){if(parseFloat(getComputedStyle(e).fontSize)<13)bad.push('tiny: '+name(e));const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();if(r.right>p.right+2)bad.push('sticks out: '+name(e))}return [...new Set(bad)]})()`;
async function sizes(key: string) {
  if (!E.CQ_SIZES || checked.has(key)) return; checked.add(key);
  for (const [W, H] of SIZES) {
    await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 1200, screenOrientation: W > H ? { type: 'landscapePrimary', angle: 90 } : { type: 'portraitPrimary', angle: 0 } }); await sleep(300);
    for (const p of await g.ev<string[]>(AUDIT)) problems.add(`${key} at ${W}x${H}: ${p}`); if (/-(m11|page|who)$/.test(key) && [568, 360, 768].includes(W)) await g.shot(`${W}-${key}`);
  }
  await g.b.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile }); await sleep(300);
}
await g.open(); await g.must(T('Neues Spiel', 'New game')); await g.must(T('Spiel starten', 'Start game')); await sleep(1800);
let last = '', state = '', since = Date.now(), wrong = !!E.CQ_WRONG, still = Date.now(), reloads = 0, over = false; const T0 = Date.now(), took: string[] = [], fps: number[] = [], reloaded = new Set<string>(), shots = new Set<string>(), said = new Set<string>();
while (Date.now() - T0 < 1200e3 && !over) {
  const s = await g.S().catch(() => null), st = s && await story().catch(() => null); if (!s || !st) { await sleep(300); continue; } fps.push(s.fps);
  const key = `${st.state}-${st.modal?.id ?? st.call ?? 'radio'}`; if (st.state !== state) { if (state) took.push(`${state} ${((Date.now() - since) / 1000).toFixed(0)}`); since = Date.now(); state = st.state; g.log('STATE', state, '|', s.obj, '| fps', s.fps); }
  if (key !== last) { last = key; still = Date.now(); await sleep(250); if (!E.CQ_FAST && !shots.has(key)) { shots.add(key); await g.shot(key); } await sizes(key); } else if (Date.now() - still > 45e3) { await g.shot('stuck'); console.log('FAIL nothing moves in', key, JSON.stringify({ s, st })); g.close(); process.exit(1); }
  if (E.CQ_RELOAD && !reloaded.has(key)) { reloaded.add(key); await g.b.cmd('Page.reload'); await g.ready(); if (!(await g.hit(T('Fortsetzen', 'Continue')))) problems.add(`no "continue" in ${key}`); await sleep(900); const b = await story(); reloads++; if (b.state !== st.state || b.modal?.id !== st.modal?.id || JSON.stringify(b.sheet) !== JSON.stringify(st.sheet)) problems.add(`reload in ${key}: ${b.state} ${b.modal?.id}`); continue; }
  if (s.pause) { await g.hit(T('Weiterspielen', 'Keep playing')); await sleep(400); continue; }
  if (s.dialog && st.modal) {
    const line = await g.ev<string>(`document.querySelector('.dialog .line').innerText`), id = st.modal.id; if (!said.has(line)) { said.add(line); if (read) await sleep(700 + line.length * 66 + (id === 'page' ? 14000 : 0)); }
    const want = RIGHT[id]; if (want) {
      const off = ROW.find((e) => st.sheet[e] !== (want[e] ?? 'up'));
      if (wrong) { wrong = false; await hit(cell('h9', 'here')); await sleep(200); await g.hit('.dialog .choices button'); await sleep(400); await g.shot('pencil'); continue; }
      if (off) { const to = want[off] ?? 'up'; await think(2.5); if (E.CQ_KEYS) { for (let n = 0; n < 9; n++) { const at = await g.ev<[number, number]>(`(()=>{const r=[...document.querySelectorAll('.paper .house')],i=r.findIndex((e)=>e.contains(document.activeElement));return [i,i<0?-1:[...r[i].querySelectorAll('button')].indexOf(document.activeElement)]})()`), goal = [ROW.indexOf(off), COLUMN.indexOf(to)]; if (at[0] < 0) problems.add(`no focus in ${key}`); if (at[0] === goal[0] && at[1] === goal[1]) break; await g.press(at[0] < goal[0] ? 'ArrowDown' : at[0] > goal[0] ? 'ArrowUp' : at[1] < goal[1] ? 'ArrowRight' : 'ArrowLeft', 40); await sleep(60); } await g.press('Space'); } else await hit(cell(off, to)); await sleep(200);
        if ((await story()).sheet[off] !== to) problems.add(`the list did not take ${off} in ${key}`); continue; }
      await think(1); if (E.CQ_KEYS) await g.press('Digit1'); else await g.hit('.dialog .choices button'); await sleep(350); continue;
    }
    const ids = await g.ev<string[]>(`[...document.querySelectorAll('.dialog .choices button')].map((e)=>e.innerText)`), wish = id === 'who' ? (tries.shift() ?? 'rudi') : id === 'ploner' ? E.CQ_PLONER ?? 'petek' : null; let i = 0;
    if (id === 'who' && wish) i = wish === 'rudi' ? ids.length - 1 : ids.findIndex((e) => (wish === 'nine' ? /neun|nine/ : /Ploner/).test(e)); if (id === 'ploner' && wish === 'cake') i = 1; if (ids.length > 1) await think(4); else await think(0.8); if (id === 'tomorrow') over = true;
    await hit(`document.querySelectorAll('.dialog .choices button')[${Math.max(0, i)}]`); await sleep(300); continue;
  }
  if (st.tx.busy) { await sleep(200); continue; } if (!s.radio) { await think(1.5); if (mobile) await g.hit('.tool-radio'); else await g.press('KeyR'); await sleep(500); continue; }
  const mode = st.call === 'seewalden' ? 'vhf' : st.call === 'rudi' ? 'cb' : 'mesh'; if (st.mode !== mode) { await think(2.5); await hit(`document.querySelector('.radio [data-mode=${mode}]')`); await sleep(400); continue; }
  await think(1); if (mobile) await g.hit('.ptt', 900); else await g.press('KeyT', 900); await sleep(500);
}
took.push(`${state} ${((Date.now() - since) / 1000).toFixed(0)}`); const total = (Date.now() - T0) / 1000; g.log('TIME', `${Math.floor(total / 60)}:${String(Math.round(total % 60)).padStart(2, '0')}`, took.join(', ')); fps.sort((a, b) => a - b); g.log('FPS median', fps[fps.length >> 1]);
await sleep(2500); await g.ready(); const kept = await g.ev<string | null>(`localStorage.getItem('cq-test-save2')`); if (kept) problems.add('a save is left over'); if (!over) problems.add('never ended'); for (const e of g.b.bad) problems.add(`error: ${e.slice(0, 300)}`);
console.log(problems.size ? `PROBLEMS ${problems.size}\n${[...problems].join('\n')}` : `OK ${reloads} reloads, ${checked.size} windows on ${SIZES.length} sizes`); g.close(); process.exit(problems.size ? 2 : 0);
