// node day2-light.ts <folder> <port> [w]x[h] [pc|mobile]: pictures of every light of day two and what a picture costs, in a test build (CQ_DAY2=1). Run it from a folder for scraps.
// Env: CQ_SEASON=winter|summer, CQ_Q=low|medium|high, CQ_LIGHTS=noon,dusk only these, CQ_SPOTS=yard,hill only these, CQ_MEASURE=1 numbers instead of pictures.
import { browser, sleep } from './cdp.ts';
import type { LightName } from '../../src/world/day2-light.ts';
const [dir, port, size = '1280x720', dev = 'pc'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), E = process.env, season = E.CQ_SEASON ?? 'winter', q = E.CQ_Q ?? 'high';
const LIGHTS = (E.CQ_LIGHTS?.split(',') ?? ['night', 'dawn', 'sunrise', 'morning', 'noon', 'afternoon', 'gather', 'dusk']) as LightName[];
// Where the camera stands: x, z of the yard (or of the town), degrees to turn left from the look at the door, up, height
const SPOTS: Record<string, [x: number, z: number, turn: number, up: number, height: number, town?: boolean]> = { yard: [1, 17, 0, 2, 1.7], house: [-2, 6, 180, 8, 1.7], south: [-1397, -269, 180, 10, 1.7, true], street: [-1447, 62, 90, 3, 1.7, true], hill: [-1427, -583, 197, -6, 1.7, true], desk: [1.2, -2.2, 165, 0, 1.7], face: [-4.5, 15.9, 0, 0, 1.6], gate: [9, 12, 150, 0, 1.7] };
const b = await browser({ w, h, mobile: dev === 'mobile' }), t0 = Date.now(); await b.cmd('Page.navigate', { url: `http://127.0.0.1:${port}/?day=2&part=afternoon&season=${season}&q=${q}&test` });
for (let i = 0; !(await b.ev<boolean>('!!window.__cq?.ready').catch(() => false)); i++) { if (i > 600) { console.log('FAIL', b.errs); b.close(); process.exit(1); } await sleep(100); }
const load = Date.now() - t0, spots = E.CQ_SPOTS?.split(',') ?? Object.keys(SPOTS);
await b.ev(`(()=>{const c=__cq;c.bus.emit('ui:restart');c.morning.update=()=>{};const s=document.createElement('style');s.textContent='.cq-ui{display:none!important}';document.head.append(s)})()`); await sleep(2500); const out: Record<string, unknown>[] = [];
for (const l of LIGHTS) for (const s of spots) {
  const [x, z, turn, up, height, town] = SPOTS[s];
  await b.ev(`(()=>{const c=__cq,p=${town} ? {x:${x},z:${z}} : c.site.world(${x},${z});c.bus.emit('dialog:close');c.sky.ask('${l}',0);c.player.place(p.x,p.z,(${town}?0:c.site.yaw)+${turn * Math.PI / 180});c.bus.emit('input:look',{dx:0,dy:-(${up * Math.PI / 180}-c.player.pitch)/0.0024})})()`); await sleep(town ? 1800 : 700);
  if (!E.CQ_MEASURE) { await b.shot(`${dir}/${season}-${q}-${l}-${s}.jpg`); continue; }
  // The work of the processor for one picture: the loop of the game is taken over for a moment
  const n = await b.ev<object>(`new Promise((done)=>{const c=__cq,at=[],raf=window.requestAnimationFrame;let last=0;window.requestAnimationFrame=(f)=>raf((t)=>{const a=performance.now();f(t);at.push(performance.now()-a);if(at.length>=240&&!last){last=1;window.requestAnimationFrame=raf;at.sort((x,y)=>x-y);done({ms:+at[120].toFixed(2),ms90:+at[216].toFixed(2),fps:c.stats.fps,calls:c.stats.calls,tris:c.stats.tris})}})})`); out.push({ l, s, ...n });
}
if (E.CQ_MEASURE) { console.log(JSON.stringify({ season, q, size, load, bytes: b.bytes() })); console.table(out); }
if (b.errs.length) console.log([...new Set(b.errs)].slice(0, 6)); b.close(); process.exit(0);
