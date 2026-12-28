// node day3-power.ts <folder> <port> [w]x[h] [pc|mobile]: pictures of the town while the power comes back, or what a picture costs. Needs a test build with CQ_DAY3=1; with CQ_DAY=1 any build. Run it from a folder for scraps.
// Env: CQ_SEASON=winter|summer, CQ_Q=low|medium|high, CQ_DAY=1 the evening without any of it, CQ_SHOTS=hill-all,yard-all only these, CQ_MEASURE=1 numbers instead of pictures.
import { browser, sleep } from './cdp.ts';
import { GATE_LAMP } from '../../src/world/day3-lamps.ts';
import type { Quarter } from '../../src/world/day3-quarters.ts';
import type { House } from '../../src/world/day3-grid.ts';
import type { LightName } from '../../src/world/day2-light.ts';
const [dir, port, size = '1280x720', dev = 'pc'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), E = process.env, season = E.CQ_SEASON ?? 'winter', q = E.CQ_Q ?? 'high', day = +(E.CQ_DAY ?? 3);
// x, z on the map, degrees to turn left from north, degrees up, metres above the ground
type View = [x: number, z: number, turn: number, up: number, height?: number, house?: true]; // house: x, z and turn as seen from the door of the Leuchtturm, inwards is minus z
const HILL: View = [-1427, -538, 180, -4], EAST: View = [-1420, -538, 235, -3], WEST: View = [-1434, -558, 128, -4], YARD: View = [1, 17, 0, 2, 1.7, true], STREET: View = [-1392, 20, 285, 2], SCHOOL: View = [-1700, -228, 95, 3], CROSS: View = [-1381, 19, 288, 3], ZIRBEN: View = [-1893, 60, 340, 2], RIDGE: View = [-1353, -36, 90, 8], DAWN: View = [-1427, -575, -58, 4], GATE: View = [-1356, -30, 60, 6], NEAR: View = [-1356, -14, 60, 8], HALL: View = [1.5, -1.2, 25, 4, 1.7, true], CANTEEN: View = [-5.2, -1.2, 60, 4, 1.7, true];
type Quarters = Partial<Record<Quarter, 'on' | 'off'>>;
const ALL: Quarters = { spital: 'on', linden: 'on', sonnwend: 'on', west: 'on', mitte: 'on' };
/** wait: seconds after `then` was asked. */
type Shot = { at: View; light?: LightName; on?: Quarters; house?: House; then?: [Quarter, 'on' | 'tooMuch', number]; wait?: number; /** Anything else, as code; `power` is there. */ also?: string };
const plugs = (n: number) => `power.sag('all',${.25 + .2 * n},0);power.relief(${JSON.stringify(GATE_LAMP)},${n / 3})`;
const SHOTS: Record<string, Shot> = {
  'hill-dark': { at: HILL }, 'hill-spital': { at: EAST, on: { spital: 'on' } }, 'hill-all': { at: HILL, on: ALL }, 'hill-east': { at: EAST, on: ALL }, 'hill-west': { at: WEST, on: ALL }, 'hill-dusk': { at: HILL, light: 'dusk', on: ALL },
  'yard-dark': { at: YARD }, 'yard-all': { at: YARD, on: ALL }, 'yard-mains': { at: YARD, on: ALL, house: 'mains' }, 'street-dark': { at: STREET }, 'street-all': { at: STREET, on: ALL }, 'street-half': { at: STREET, on: { sonnwend: 'on' } },
  'west-coming': { at: SCHOOL, then: ['west', 'on', 8], wait: 3.5 }, 'west-on': { at: SCHOOL, on: { west: 'on' } }, 'west-brown': { at: SCHOOL, on: { west: 'on' }, then: ['west', 'tooMuch', 4], wait: 2.5 }, 'west-noon': { at: SCHOOL, light: 'noon', on: { west: 'on' } }, 'west-afternoon': { at: SCHOOL, light: 'afternoon', on: { west: 'on' } },
  'gate-on': { at: STREET, on: ALL }, 'gate-brown': { at: STREET, on: ALL, also: "power.sag('all',0.55,0)" }, 'gate-relief': { at: STREET, on: ALL, also: "power.sag('all',0.8,0);power.relief({x:-1383,z:9},1,16)" },
  'west-saving-half': { at: SCHOOL, on: ALL, also: "power.saving('west',0.5,0)" }, 'west-saving': { at: SCHOOL, on: ALL, also: "power.saving('west',1,0)" }, 'zirben-candles': { at: ZIRBEN, on: ALL, also: 'power.candles(true)' }, 'streets-held': { at: SCHOOL, on: ALL, also: "power.street('schulstrasse',false);power.street('zirbengasse',false);power.street('stollenweg',false)" }, 'west-darker': { at: SCHOOL, on: ALL, also: "power.sag('all',.35,0)" }, 'zirben-lamps': { at: ZIRBEN, on: ALL },
  ridge: { at: RIDGE, also: 'power.ridge=1' }, 'ridge-half': { at: RIDGE, also: 'power.ridge=.5' }, dawn: { at: DAWN, also: 'power.dawn=1' },
  'gate-first': { at: NEAR, also: `setTimeout(()=>power.set('all','on',8,${JSON.stringify(GATE_LAMP)}),1750)` }, 'gate-second': { at: GATE, also: `setTimeout(()=>power.set('all','on',8,${JSON.stringify(GATE_LAMP)}),700)` }, 'plug-0': { at: NEAR, on: ALL, also: plugs(0) }, 'plug-3': { at: NEAR, on: ALL, also: plugs(3) }, 'yard-none': { at: YARD, on: ALL, house: 'none' },
  'cross-noon': { at: CROSS, light: 'noon', on: ALL }, 'cross-noon-dark': { at: CROSS, light: 'noon' }, 'cross-night': { at: CROSS, on: ALL }, 'hall-generator': { at: HALL }, 'hall-none': { at: HALL, house: 'none' }, 'canteen-generator': { at: CANTEEN }, 'canteen-mains': { at: CANTEEN, on: ALL, house: 'mains' }, 'hall-mains': { at: HALL, on: ALL, house: 'mains' },
};
const b = await browser({ w, h, mobile: dev === 'mobile' }), t0 = Date.now(); await b.cmd('Page.navigate', { url: `http://127.0.0.1:${port}/?day=${day}&season=${season}&weather=clear&q=${q}&test` });
for (let i = 0; !(await b.ev<boolean>('!!window.__cq?.ready').catch(() => false)); i++) { if (i > 600) { console.log('FAIL', b.errs); b.close(); process.exit(1); } await sleep(100); }
const load = Date.now() - t0, out: Record<string, unknown>[] = [], wish = E.CQ_SHOTS?.split(','), names = Object.keys(SHOTS).filter((n) => (wish ? wish.includes(n) : true) && (day === 3 || n.endsWith('-dark')));
await b.ev(`(()=>{const c=__cq;c.bus.emit('ui:restart');if(${day === 3})c.today.update=()=>{};const s=document.createElement('style');s.textContent='.cq-ui,body>pre{display:none!important}';document.head.append(s);const f=c.player.update;c.eye=null;c.player.update=(dt)=>{if(!c.eye){f(dt);return}c.camera??=null}})()`); await sleep(3500);
for (const n of names) {
  const { at: [x, z, turn, up, height = 1.7, inside], light = 'night', on = {}, house = 'generator', then, wait = 0, also = '' } = SHOTS[n];
  await b.ev(`(()=>{const c=__cq;c.eye=null;c.bus.emit('dialog:close');${day === 3 ? `c.sky.ask('${light}',0);c.power.restore({quarters:${JSON.stringify(on)},house:'${house}'});c.power.ridge=c.power.dawn=0;c.power.relief(null);{const power=c.power;${also}}` : ''}{const at=${inside ? `c.site.world(${x},${z})` : `{x:${x},z:${z}}`};c.player.place(at.x,at.z,${turn * Math.PI / 180}+${inside ? 'c.site.yaw' : 0})}c.bus.emit('input:look',{dx:0,dy:-(${up * Math.PI / 180}-c.player.pitch)/0.0024});c.player.update(0.001);c.player.pos.y+=${height}-1.7;c.eye=1})()`);
  await sleep(2600); if (then) { await b.ev(`__cq.power.set('${then[0]}','${then[1]}',${then[2]})`); await sleep(wait * 1000); }
  if (!E.CQ_MEASURE) { await b.shot(`${dir}/${season}-${q}-${n}.jpg`); console.log(n, JSON.stringify(await b.ev('({...__cq.stats,...__cq.power?.count,glow:__cq.power?.glow})'))); continue; }
  // One picture, processor and card: the loop of the game is taken over for a moment, and reading one pixel back waits for the card.
  out.push({ n, ...(await b.ev<object>(`new Promise((done)=>{const c=__cq,gl=c.renderer.getContext(),px=new Uint8Array(4),at=[],cpu=[],raf=window.requestAnimationFrame;let last=0;window.requestAnimationFrame=(f)=>raf((t)=>{const a=performance.now();f(t);cpu.push(performance.now()-a);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);at.push(performance.now()-a);if(at.length>=300&&!last){last=1;window.requestAnimationFrame=raf;for(const l of [at,cpu])l.sort((x,y)=>x-y);done({ms:+at[150].toFixed(2),ms90:+at[270].toFixed(2),cpu:+cpu[150].toFixed(2),calls:c.stats.calls,tris:c.stats.tris})}})})`)) });
}
if (E.CQ_MEASURE) { console.log(JSON.stringify({ day, season, q, size, load, bytes: b.bytes() })); console.table(out); }
if (b.errs.length) console.log([...new Set(b.errs)].slice(0, 6)); b.close(); process.exit(0);
