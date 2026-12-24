// node shots.mjs <port> <prefix> <quality> <WxH> <mobile|pc> [names,...]
import { browser, sleep } from './cdp.mjs'; import { execFileSync } from 'child_process'; import fs from 'fs';
const [port, pre, q, size, mob, only] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const V = JSON.parse(fs.readFileSync('views.json')), names = only ? only.split(',') : Object.keys(V).filter((n) => !n.startsWith('_'));
const b = await browser({ w, h, mobile: mob === 'mobile' }); await b.cmd('Page.navigate', { url: `http://127.0.0.1:${port}/?test&q=${q}` });
for (let i = 0; i < 300 && !(await b.ev('!!window.__cq?.ready').catch(() => 0)); i++) await sleep(150);
await b.ev(`document.querySelector('.cq-ui').style.visibility='hidden';__cq.bus.emit('ui:start',{});__cq.bus.emit('ui:pause',{on:true})`); const f = [], bytes = b.bytes();
for (const n of names) { const v = V[n];
  await b.ev(`(()=>{const g=__cq,p=${JSON.stringify(v)};const s=p.site?g.site.world(p.x,p.z):p;const yaw=(p.site?g.site.yaw:0)+p.yaw;g.player.place(s.x,s.z,yaw);g.player.update(0);g.bus.emit('input:look',{dx:0,dy:-(p.pitch||0)/0.0024});g.player.update(0)})()`);
  await sleep(2600); await b.shot(`${pre}-${n}.jpg`); f.push(`${pre}-${n}.jpg`); console.log(n, JSON.stringify(await b.ev('__cq.stats'))); }
console.log('MB', (bytes / 1e6).toFixed(2), 'ERR', [...new Set(b.errs)].join('\n').slice(0, 3000)); b.close();
execFileSync('magick', ['montage', ...f, '-tile', w > h ? '2x' : '4x', '-geometry', '+4+4', '-quality', '85', `${pre}-sheet.jpg`]);
