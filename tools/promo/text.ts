// node text.ts <film> [t,t,t] : the written lines as transparent pictures in frames/<film>-text/, or stills on grey into probe/
import fs from 'fs'; import path from 'path'; import { pathToFileURL } from 'url'; import { FILMS, length } from './films.ts';
const { browser, sleep } = await import(pathToFileURL(path.resolve('cdp.ts')).href) as typeof import('../dev/cdp.ts'), [film, times] = process.argv.slice(2), f = FILMS[film], b = await browser({ w: f.w, h: f.h }), dir = `frames/${film}-text`;
fs.mkdirSync(dir, { recursive: true }); await b.cmd('Page.navigate', { url: `${process.env.CQ_URL ?? 'http://127.0.0.1:5255/'}tools/promo/text.html?film=${film}` });
for (let i = 0; i < 100 && !(await b.ev('window.done===true').catch(() => 0)); i++) await sleep(100);
if (times) for (const t of times.split(',')) { await b.ev(`document.documentElement.style.background='#345';draw(${t})`); await b.shot(`probe/text-${film}-${t}.jpg`); }
else { await b.cmd('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }); let old = '', last = null; const n = Math.round(length(f) * 30);
  for (let i = 0; i < n; i++) { const file = `${dir}/${String(i).padStart(5, '0')}.png`; const seen = await b.ev(`draw(${i / 30})`), now = seen ? await b.ev<string>(`document.getElementById('all').outerHTML + document.getElementById('black').outerHTML`) : '';
    if (now !== old || !last) { last = Buffer.from((await b.cmd('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true })).data, 'base64'); old = now; } fs.writeFileSync(file, last); } console.log(film, n, 'pictures'); }
b.close(); process.exit(0);
