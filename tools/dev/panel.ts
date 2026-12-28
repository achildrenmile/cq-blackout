// Is everything in the radio panel in view? Puts the longest texts of real evenings (test/fixtures/panel-states.json) into it, in every size, German and English.
// Serve a build with serve.ts, then in a scratch folder: node panel.ts <port>. Ends with 1 when something has to be scrolled, is cut off or lies under something else.
import fs from 'node:fs';
import type { RadioState } from '../../src/core/events.ts';
import { human, sleep } from './human.ts';

const SIZES = { pc: ['960x540', '1280x720'], mobile: ['740x360', '844x390', '667x375', '360x640', '390x844'] };
const START = { de: ['Neues Spiel', 'Spiel starten', 'Überspringen'], en: ['New game', 'Start game', 'Skip'] };
const states = JSON.parse(fs.readFileSync(new URL('../../test/fixtures/panel-states.json', import.meta.url), 'utf8')) as Record<keyof typeof START, RadioState[]>;
/** Runs in the page: shows a state and says at once what is wrong with it, before the story sends its own. */
const LOOK = `(state)=>{__cq.bus.emit('radio:state',{...state,needed:true});const all=(s)=>[...document.querySelectorAll('.cq-ui '+s)].filter(e=>e.offsetParent&&getComputedStyle(e).visibility!=='hidden'),body=all('.radio-body')[0],bad=[];
 if(!body)return ['the panel is closed'];body.scrollTop=0;const box=body.getBoundingClientRect(),name=(e)=>'"'+e.textContent.slice(0,24)+'"';if(body.scrollHeight>body.clientHeight)bad.push('scrolls by '+(body.scrollHeight-body.clientHeight));if(body.scrollWidth>body.clientWidth)bad.push('scrolls sideways');
 for(const e of all('.radio-body :is(.display,tr,.messages button)')){const r=e.getBoundingClientRect();if(r.bottom>box.bottom+1||r.top<box.top-1)bad.push('cut off '+name(e))}const note=all('.dev small')[0],go=all('.onward')[0];if(note&&go&&[...note.childNodes].some(n=>{const r=document.createRange();r.selectNodeContents(n);return r.getBoundingClientRect().right>go.getBoundingClientRect().left-2}))bad.push('the name of the device touches the button');for(const e of all('.messages span'))if(e.scrollWidth>e.clientWidth+1)bad.push('shortened '+name(e));
 for(const e of all('.radio button')){const r=e.getBoundingClientRect();for(const [x,y] of [[.5,.5],[.06,.15],[.94,.15],[.06,.85],[.94,.85]]){const t=document.elementFromPoint(r.left+r.width*x,r.top+r.height*y);if(!t||!(e===t||e.contains(t))){bad.push('covered '+name(e));break}}}return bad}`;

const port = process.argv[2]; let wrong = 0;
for (const lang of ['de', 'en'] as const) for (const device of ['pc', 'mobile'] as const) {
  const mobile = device === 'mobile', sizes = SIZES[device].map((s) => s.split('x').map(Number)), g = await human({ w: sizes[0][0], h: sizes[0][1], mobile, q: 'low', tag: `panel-${lang}`, url: `http://127.0.0.1:${port}/${lang === 'en' ? 'en.html' : ''}?lang=${lang}` });
  await g.open(); for (const text of START[lang]) await g.must(text); await sleep(2500);
  for (const [width, height] of sizes) {
    await g.b.cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile }); await g.ev(`(${LOOK})(${JSON.stringify(states[lang][0])})`); await sleep(900);
    for (const [i, state] of states[lang].entries()) for (const text of await g.ev<string[]>(`(${LOOK})(${JSON.stringify(state)})`)) { wrong++; console.log(`${lang} ${width}x${height} state ${i} (${state.phase}, ${state.mode}): ${text}`); }
    if (process.env.SHOTS) { const i = +process.env.SHOTS; await g.ev(`(${LOOK})(${JSON.stringify(states[lang][i])})`); await g.shot(`${width}x${height}-${i}`); }
  }
  g.close();
}
console.log(wrong ? `${wrong} times something is not in view` : 'ok, everything in the radio panel is in view'); process.exit(wrong ? 1 : 0);
