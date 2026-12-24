// node play.mjs <prefix> <w>x<h> <quality> [mobile] [path]: plays day 1 through the visible buttons only. Long walks are skipped by teleport.
import { browser, sleep } from './cdp.mjs'; import fs from 'fs';
const [pre, size, q, mob, base = 'http://127.0.0.1:5198/'] = process.argv.slice(2), [w, h] = size.split('x').map(Number), b = await browser({ w, h, mobile: mob === 'mobile' });
const t0 = Date.now(); await b.cmd('Page.navigate', { url: `${base}?test&q=${q}` });
for (let i = 0; i < 150 && !(await b.ev('!!window.__cq?.ready').catch(() => 0)); i++) await sleep(200);
console.log('load', Date.now() - t0, 'ms', (b.bytes() / 1e6).toFixed(2), 'MB'); await b.shot(`${pre}-00-title.jpg`);
await b.ev(`(() => { const D = document, A = { insulin: ['karl','insulin','nebelgasse','1','dringend'], blankets: ['gaeste','decken','leuchtturm','20','normal'], lift: ['bewohner','befreien','stiege2','3','dringend'] }, g = window.__cq; let form = ''; g.bus.on('form:open', (f) => { form = f.requestId; }); g.heard = []; g.said = []; g.bus.on('dialog', (d) => g.said.push(d.speaker + ': ' + d.lines.join(' ').slice(0, 80))); g.bus.on('log:add', (e) => g.heard.push(e.from + ' > ' + e.to + ' [' + e.status + ']')); g.trips = 0;
 const vis = (e) => e && !e.closest('[hidden]') && !e.closest('[inert]') && e.offsetParent !== null, btn = (t) => [...D.querySelectorAll('.cq-ui button')].find((e) => vis(e) && !e.disabled && e.textContent.includes(t));
 const go = (x, z) => { g.player.place(x, z, g.player.yaw); g.trips++; };
 g.bot = setInterval(() => { if (g.hold) return; const st = g.story.state;
  const start = btn('Spiel starten'); if (start) return start.click();
  const fm = D.querySelector('.overlay.form form'); if (vis(fm)) { const v = A[form]; fm.querySelectorAll('fieldset').forEach((f, i) => { const r = f.querySelector('input[type=radio][value="' + v[i] + '"]'), n = f.querySelector('input.digits'); if (r) r.click(); else if (n) { n.value = v[i]; n.dispatchEvent(new Event('input')); } }); return fm.querySelector('[type=submit]').click(); }
  const c = [...D.querySelectorAll('.dialog .choices button')].filter(vis); if (c.length) return c[0].click();
  if (st === 'done') return; const nope = btn('Nein, berichtigen'), yes = btn('Stimmt alles');
  if (yes) { const wrong = [...D.querySelectorAll('.readback tbody tr')].some((r) => r.children[1].textContent !== r.children[2].textContent); return (wrong ? nope : yes).click(); }
  if (st === 'request') { const m = g.scenery.moser(); if (Math.hypot(m.x - g.player.pos.x, m.z - g.player.pos.z) > 3) { const w = g.site.world(1.8, 8.4); go(w.x, w.z); } return D.querySelector('.action').click(); }
  if (st === 'climb') return go(g.PLACES.kreuzbergl.x + 4, g.PLACES.kreuzbergl.z + 8);
  if (st === 'place') return D.querySelector('.action').click();
  if (st === 'return' || st === 'arrival') { const w = g.site.world(5, 14); if (Math.hypot(w.x - g.player.pos.x, w.z - g.player.pos.z) > 6) go(w.x, w.z); if (st === 'arrival') return; }
  if (['send1','send2','dispatch'].includes(st)) { if (D.querySelector('.radio').hidden) return btn('') , D.querySelector('.tool-radio').click(); if (st !== 'send1') { const m = D.querySelector('[data-mode=mesh]'); if (m.getAttribute('aria-pressed') !== 'true' && !m.disabled) return m.click(); } const p = D.querySelector('.ptt'); if (vis(p) && p.getAttribute('aria-disabled') !== 'true') { p.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 })); setTimeout(() => window.dispatchEvent(new PointerEvent('pointerup')), 900); } } }, 260); })()`);
let last = '', n = 1, fps = [], stamp = Date.now();
while (Date.now() - stamp < 75000) { await sleep(350); const s = await b.ev('__cq.stats'); if (s.fps) fps.push(s.fps); if (s.state !== last) { last = s.state; await sleep(500); await b.shot(`${pre}-${String(n++).padStart(2, '0')}-${s.state}.jpg`); console.log(((Date.now() - stamp) / 1000).toFixed(1), JSON.stringify(s)); } if (s.state === 'arrival' && !b.arr) { b.arr = 1; for (let i = 0; i < 5; i++) { await sleep(3500); await b.shot(`${pre}-${String(n++).padStart(2, '0')}-arr${i}.jpg`); } } if (s.state === 'done') break; }
await sleep(700); await b.shot(`${pre}-99-end.jpg`); fps.sort((a, c) => a - c); console.log('final', last, 'fps median', fps[fps.length >> 1], 'min', fps[0]); console.log((await b.ev('__cq.heard')).join('\n')); console.log('ERR', [...new Set(b.errs)].join('\n').slice(0, 2500)); b.close();
