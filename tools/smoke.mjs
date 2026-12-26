// Opens the built site in a real browser, on a PC and on a phone screen, in both languages, starts a game and talks to Gerti.
//   npm install --no-save playwright-core && node tools/smoke.mjs <build dir>
// Uses the installed Chrome or Chromium; set CHROME=/path/to/chrome if it is not found.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';

const out = process.argv[2];
if (!out) throw new Error('usage: node tools/smoke.mjs <build dir>');
const types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.avif': 'image/avif', '.webp': 'image/webp' };
const server = http.createServer((q, s) => {
  const f = path.join(out, path.basename(new URL(q.url, 'http://x').pathname) || 'index.html');
  if (!fs.existsSync(f)) { s.writeHead(404).end(); return; }
  s.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}`;

const exe = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && fs.existsSync(f));
// GitHub's machines have no graphics card, so the picture is computed in software there.
const args = process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [];
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : { channel: 'chrome' }), args });
const screens = { pc: { viewport: { width: 960, height: 540 } }, phone: { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true } };
const errors = [];

const languages = { de: ['Neues Spiel', 'Spiel starten', 'Überspringen', 'Funkbrücke', ''], en: ['New game', 'Start game', 'Skip', 'Radio Bridge', 'en.html'] };
for (const [lang, [fresh, start, skip, word, file]] of Object.entries(languages)) await Promise.all(Object.entries(screens).map(async ([screenName, screen]) => {
  const name = `${screenName}-${lang}`;
  const bad = (m) => errors.push(`${name}: ${m}`), t0 = Date.now();
  const ctx = await browser.newContext(screen), page = await ctx.newPage();
  page.on('pageerror', (e) => bad(`script error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) !/voice-en-/.test(r.url()) && bad(`${r.status()} for ${r.url().replace(base, '')}`); });
  await ctx.route((u) => u.origin !== base && u.protocol.startsWith('http'), (r) => { bad(`asks another server: ${r.request().url()}`); return r.abort(); });
  const press = (text) => page.locator('.cq-ui button:visible', { hasText: text }).first()[screen.hasTouch ? 'tap' : 'click']({ timeout: 60000 });
  try {
    await page.goto(`${base}/?test&q=low&lang=${lang}`, { timeout: 60000 });
    await page.waitForFunction(() => window.__cq?.ready, null, { timeout: 60000 });
    console.log(`${name}: title after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    if (path.basename(new URL(page.url()).pathname) !== file) bad(`wrong page: ${page.url()}`);
    await press(fresh);
    await press(start);
    await press(skip); // the opening
    await page.locator('.dialog .box').waitFor({ timeout: 60000 });
    const line = await page.locator('.dialog .line').textContent();
    if (!line.includes(word)) bad(`unexpected first words: ${line}`);
    if ((await page.screenshot({ timeout: 60000, path: process.env.SHOTS && path.join(process.env.SHOTS, `${name}.png`) })).length < 20000) bad('the picture stays blank');
    console.log(`${name}: Gerti is on the radio after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  } catch (e) { bad(e.message.split('\n').slice(0, 3).join(' ')); }
  await ctx.close();
}));
await browser.close(); server.close();
if (errors.length) { console.error(errors.map((e) => `FAIL ${e}`).join('\n')); process.exit(1); }
console.log('ok, the game starts on PC and phone in both languages');
