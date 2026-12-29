// Opens the built site in a real browser, on a PC and on a phone screen, in both languages, starts a game and answers Gerti with the talk key.
//   npm install --no-save playwright-core && node tools/smoke.ts <build dir>
// Uses the installed Chrome or Chromium; set CHROME=/path/to/chrome if it is not found.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import { chromium, type Locator, type Page, type Screen } from 'playwright-core';
import type {} from '../src/main.ts'; // window.__cq

const out = process.argv[2];
if (!out) throw new Error('usage: node tools/smoke.ts <build dir>');
const types: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.avif': 'image/avif', '.webp': 'image/webp' };
const server = http.createServer((q, s) => {
  const f = path.join(out, path.basename(new URL(q.url!, 'http://x').pathname) || 'index.html');
  if (!fs.existsSync(f)) { s.writeHead(404).end(); return; }
  s.writeHead(200, { 'content-type': types[path.extname(f)] ?? 'application/octet-stream' }).end(fs.readFileSync(f));
}).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

const exe = [process.env.CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium'].find((f) => f && fs.existsSync(f));
// GitHub's machines have no graphics card, so the picture is computed in software there.
const args = process.env.CI ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [];
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : { channel: 'chrome' }), args });
const screens: Record<string, Screen> = { pc: { viewport: { width: 960, height: 540 } }, phone: { viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true } };
const errors: string[] = [];
// Without a graphics card a second of the game takes many seconds: there PC and phone run one after the other, and the radio call gets more time.
const patience = process.env.CI ? 180000 : 60000;
/** Holds the talk key as a player does: T on the PC, a finger on the button on the phone. -> lets go */
async function hold(page: Page, button: Locator, touch?: boolean) {
  if (!touch) { await page.keyboard.down('KeyT'); return () => page.keyboard.up('KeyT'); }
  const box = (await button.boundingBox())!, cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }] });
  return () => cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

type Lang = 'de' | 'en';
const languages: Record<Lang, string[]> = { de: ['Neues Spiel', 'Spiel starten', 'Überspringen', 'Funkbrücke', 'Gerti antworten', 'Auf Sendung', 'Da ist wer!', ''], en: ['New game', 'Start game', 'Skip', 'Radio Bridge', 'answer Gerti', 'On the air', 'There is somebody!', 'en.html'] };
const visit = async ([name, screen, lang]: [name: string, screen: Screen, lang: Lang]) => {
  const [fresh, start, skip, word, answer, onAir, heard, file] = languages[lang];
  const bad = (m: string) => errors.push(`${name}: ${m}`), t0 = Date.now();
  const ctx = await browser.newContext(screen), page = await ctx.newPage();
  page.on('pageerror', (e) => bad(`script error: ${e.message}`));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) bad(`${r.status()} for ${r.url().replace(base, '')}`); });
  await ctx.route((u) => u.origin !== base && u.protocol.startsWith('http'), (r) => { bad(`asks another server: ${r.request().url()}`); return r.abort(); });
  const press = (text: string) => page.locator('.cq-ui button:visible', { hasText: text }).first()[screen.hasTouch ? 'tap' : 'click']({ timeout: 60000 });
  try {
    await page.goto(`${base}/?test&q=low&lang=${lang}`, { timeout: 60000 });
    await page.waitForFunction(() => window.__cq?.ready, null, { timeout: 60000 });
    console.log(`${name}: title after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    if (path.basename(new URL(page.url()).pathname) !== file) bad(`wrong page: ${page.url()}`);
    const build = await page.locator('.cq-ui .build').textContent();
    if (!{ de: /^Version \d+\.\d+\.\d+ Beta · (\d\d\.\d\d\.\d{4} · [0-9a-f]{7}|lokal)$/, en: /^Version \d+\.\d+\.\d+ Beta · (\d{1,2} [A-Z][a-z]{2} \d{4} · [0-9a-f]{7}|local)$/ }[lang].test(build!)) bad(`no build version on the title: ${build}`);
    await press(fresh);
    await press(start);
    await press(skip); // the opening
    const says = (words: string) => page.waitForFunction((w: string) => { const a = document.querySelector<HTMLElement>('.cq-ui .aside'); return a && !a.hidden && a.textContent.includes(w) && a.textContent; }, words, { timeout: patience, polling: 100 }).then((h) => h.jsonValue() as Promise<string>); // it waits until there is a text
    const line = await says(word); // Gerti calls into the dark, again and again
    if (!line.startsWith('Gerti')) bad(`somebody else calls first: ${line}`);
    if ((await page.screenshot({ timeout: 60000, path: process.env.SHOTS && path.join(process.env.SHOTS, `${name}.png`) })).length < 20000) bad('the picture stays blank');
    console.log(`${name}: Gerti calls after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    const talk = page.locator('.cq-ui button.ptt');
    await talk.waitFor({ timeout: patience });
    await page.waitForFunction((w: string) => document.querySelector('.cq-ui .ptt')!.textContent.includes(w), answer, { timeout: patience, polling: 100 });
    if (await page.evaluate(() => window.__cq.story.state) !== 'intro') bad('the story goes on before anybody has answered');
    const letGo = await hold(page, talk, screen.hasTouch);
    try { await page.waitForFunction((w: string) => document.querySelector('.cq-ui .ptt')!.textContent.includes(w), onAir, { timeout: patience, polling: 50 }); } finally { await letGo(); }
    await says(heard);
    const state = await page.evaluate(() => window.__cq.story.state);
    if (state !== 'request') bad(`Gerti has answered, but the story is at: ${state}`);
    console.log(`${name}: Gerti has heard the player after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  } catch (e) { bad((e as Error).message.split('\n').slice(0, 3).join(' ')); }
  await ctx.close();
};
/** A later day, chosen in the menu as a player does: the world is built again, and the first window opens. */
async function laterDay(name: string, button: string, part: string, title: string) {
  const bad = (m: string) => errors.push(`${name}: ${m}`), t0 = Date.now(), ctx = await browser.newContext(screens.pc), page = await ctx.newPage(); page.on('pageerror', (e) => bad(`script error: ${e.message}`));
  const press = (text: string) => page.locator('.cq-ui button:visible', { hasText: text }).first().click({ timeout: 60000 }), ready = () => page.waitForFunction(() => window.__cq?.ready, null, { timeout: 60000 });
  try {
    await page.goto(`${base}/?test&q=low&lang=de`, { timeout: 60000 }); await ready(); await press('Neues Spiel'); await press(button); await page.waitForFunction(() => window.__cq?.ready && !!(window.__cq as { today?: object }).today, null, { timeout: 60000 });
    await press('Spiel starten'); /* the same page of the menu is open again */ await page.waitForFunction(([part, title]) => (window.__cq as { today?: { part?: string } }).today?.part === part && document.querySelector('.cq-ui .dialog')?.textContent?.includes(title), [part, title], { timeout: patience, polling: 100 });
    console.log(`${name}: “${title}” opens after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  } catch (e) { bad((e as Error).message.split('\n').slice(0, 3).join(' ')); }
  await ctx.close();
}
for (const lang of Object.keys(languages) as Lang[]) { const all = Object.entries(screens).map(([n, s]): [string, Screen, Lang] => [`${n}-${lang}`, s, lang]); if (process.env.CI) for (const s of all) await visit(s); else await Promise.all(all.map(visit)); }
await laterDay('day two', 'Zweiter Tag', 'morning', 'Gerti'); await laterDay('day three', 'Dritter Tag', 'dawn', 'Was bisher war'); await browser.close(); server.close();
if (errors.length) { console.error(errors.map((e) => `FAIL ${e}`).join('\n')); process.exit(1); }
console.log('ok, the game starts on PC and phone in both languages and Gerti hears the player');
