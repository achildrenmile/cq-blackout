// Day three, for a test build (CQ_TEST=1) with ?day=3&test&power only, because it takes the number keys away from the answers: switches the power by key, to look at it. The story of the third day is not here.
import { QUARTERS } from './world/day3-quarters.ts';
import { PLACES } from './world/places.ts';
import type { Power } from './world/day3-power.ts';
import type { Sky } from './world/sky.ts';
import type { LightName } from './world/day2-light.ts';

const LIGHTS: LightName[] = ['night', 'dusk', 'noon', 'afternoon'];
/** Where to stand: x, z, degrees, 0 looks north and 90 west. */
const STANDS: [name: string, x: number, z: number, turn: number][] = [['hill', PLACES.kogel.x, PLACES.kogel.z + 3, 197], ['yard', -1353, -36, 170], ['Rosenstrasse', -1392, 20, 285], ['west', -1845, -74, 285], ['hall', -1337.5, -58, 175]];
export function createKeys({ power, sky, go, still }: { power: Power; sky: Pick<Sky, 'ask' | 'light'>; go: (x: number, z: number, turn: number) => void; still: () => void }) {
  const box = document.createElement('pre'); box.style.cssText = 'position:fixed;left:8px;top:8px;margin:0;padding:8px;background:#000a;color:#fff;font:12px/1.5 monospace;pointer-events:none;z-index:99'; document.body.append(box); let stand = -1; const more = [false, false, false, false];
  const show = () => { box.textContent = [...QUARTERS.map((q, i) => `${i + 1} ${q.padEnd(9)} ${power.now(q).padEnd(8)} ${Math.round(power.lit(q) * 100)}%`), `6 house     ${power.house}${power.engine ? ', engine runs' : ''}`, `7 light     ${sky.light}`, '8 next place', '0 all, Shift+1..5 too much', 'Shift+6 west saves  Shift+7 brown', 'Shift+8 candles     Shift+9 ridge', 'Shift+0 engine'].join('\n'); };
  addEventListener('keydown', (e) => {
    const n = /^Digit(\d)$/.exec(e.code)?.[1]; if (!n || (n === '9' && !e.shiftKey)) return; e.stopImmediatePropagation(); e.preventDefault(); const q = QUARTERS[+n - 1];
    if (e.shiftKey && n === '0') { power.engine = !power.engine; return; }
    if (e.shiftKey && +n > 5) { const k = +n - 6; more[k] = !more[k]; if (k === 0) power.saving('west', +more[0]); else if (k === 1) power.sag('all', more[1] ? .7 : 0); else if (k === 2) power.candles(more[2]); else power.ridge = +more[3]; return; }
    if (q) power.set(q, e.shiftKey ? 'tooMuch' : power.now(q) === 'on' ? 'off' : 'on');
    else if (n === '0') { const all = QUARTERS.every((o) => power.now(o) === 'on'); for (const o of QUARTERS) power.set(o, all ? 'off' : 'on'); }
    else if (n === '6') power.house = power.house === 'generator' ? 'none' : power.house === 'none' ? 'mains' : 'generator';
    else if (n === '7') { still(); sky.ask(LIGHTS[(LIGHTS.indexOf(sky.light) + 1) % LIGHTS.length], 0); }
    else { stand = (stand + 1) % STANDS.length; const [, x, z, turn] = STANDS[stand]; go(x, z, turn * Math.PI / 180); }
  }, true);
  setInterval(show, 200); show();
}
