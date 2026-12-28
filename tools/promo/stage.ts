// Opens the real game in a headless browser and steps its clock by hand, one picture at a time.
import path from 'path'; import { pathToFileURL } from 'url';
const { browser, sleep } = await import(pathToFileURL(path.resolve('cdp.ts')).href) as typeof import('../dev/cdp.ts'); // from tools/dev, in the work folder: it starts chrome.sh there
export { sleep };

// Runs before the page. While the game loads everything is real; afterwards time only moves in __step().
const CLOCK = `(() => {
  const real = { now: performance.now.bind(performance), date: Date.now, raf: requestAnimationFrame.bind(window), set: setTimeout.bind(window), clear: clearTimeout.bind(window) };
  let held = false, t = 0, id = 1e6, frames = [], timers = []; const base = real.date(); let seed = 7;
  Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  performance.now = () => held ? t : real.now(); Date.now = () => held ? base + t : real.date();
  // Held from the first picture on: otherwise the game sees a slow computer and lowers its resolution.
  window.requestAnimationFrame = (f) => { if (!held && window.__cq?.ready) window.__hold(); if (!held) return real.raf((n) => held ? frames.push([++id, f]) : f(n)); frames.push([++id, f]); return id; };
  window.cancelAnimationFrame = (i) => { frames = frames.filter((e) => e[0] !== i); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!held) return real.set(f, ms, ...a); timers.push([++id, t + ms, f, a]); return id; };
  window.clearTimeout = (i) => { timers = timers.filter((e) => e[0] !== i); real.clear(i); };
  window.__held = () => held; window.__hold = (s = 7) => { if (held) return; t = real.now(); held = true; seed = s; };
  const css = () => { for (const a of document.getAnimations()) { a.__at ??= t; a.pause(); const end = a.effect?.getComputedTiming().endTime ?? Infinity; if (t - a.__at >= end) a.finish(); else a.currentTime = t - a.__at; } };
  const once = () => { t += 1000 / 30; const due = timers.filter((e) => e[1] <= t); timers = timers.filter((e) => e[1] > t); for (const e of due) e[2](...e[3]); const now = frames; frames = []; for (const e of now) e[1](t); css(); };
  // Several steps without a picture, or one step that is on screen when the promise resolves.
  window.__draw = (then) => real.raf(() => { once(); then(); });
  window.__step = (n = 1) => new Promise((go) => real.raf(async () => { for (let i = 0; i < n; i++) { once(); if (i % 8 === 7) await new Promise(real.raf); } real.raf(() => real.raf(go)); }));
})();`;

// Camera and small helpers for the scenes. The camera is taken over after the player has set it and before anything is drawn.
const HELP = `(() => {
  const g = window.__cq, cam = g.player.torch.parent, V = cam.position.constructor, up = new V(0, 1, 0); let view = null; const fov0 = cam.fov, F = window.F = { g, cam, scene: cam.parent, t: 0 };
  F.mix = (a, b, k) => a + (b - a) * k; F.clamp = (k) => Math.min(1, Math.max(0, k)); F.ease = (k) => { k = F.clamp(k); return k * k * (3 - 2 * k); };
  /** Camera at [x, y, z] looking at [x, y, z]; world metres. follow: detail is built around this place. */
  F.look = (at, to, fov = fov0, roll = 0) => { view = { at, to, fov, roll }; };
  F.free = () => { view = null; cam.fov = fov0; cam.updateProjectionMatrix(); };
  /** Yard coordinates of the Leuchtturm, height above the ground there. */
  F.yard = (x, z, h = 0) => { const p = g.site.world(x, z); return [p.x, g.site.terrain.heightAt(p.x, p.z) + h, p.z]; };
  F.ground = (x, z, h = 0) => [x, g.terrain.heightAt(x, z) + h, z];
  F.stand = (x, z, yaw = 0) => g.player.place(x, z, yaw);
  const w = g.weather, update = w.update.bind(w); w.update = (dt, run) => { update(dt, run); F.on?.(); if (!view) return; const { at, to, fov, roll } = view; cam.position.set(...at); cam.up.copy(up); cam.lookAt(new V(...to)); if (roll) cam.rotateZ(roll); if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); } };
  /** The radio in the hand belongs to the player's eyes, not to a free camera. */
  F.hand = (on) => { const h = cam.children.find((o) => o.type === 'Group'); if (on) delete h.visible; else Object.defineProperty(h, 'visible', { configurable: true, get: () => false, set() {} }); };
  /** Straight to a state of the mission, as after loading a save. */
  F.state = (state, more) => { const p = g.story.snapshot(); Object.assign(p, { state, modal: null, queue: [], timers: [] }); more?.(p); g.story.restore(p); };
  /** Up on the hill, as main.ts does it: the player stands on the best place of this game, the node 2.8 m before him, the lit yard beside it. */
  F.top = () => { const at = g.lookout.spot(), yaw = Math.atan2(at.x - g.site.front.x, at.z - g.site.front.z) + 0.34; return { at, yaw, x: at.x - 2.8 * Math.sin(yaw), z: at.z - 2.8 * Math.cos(yaw) }; };
  F.at = (r, a, eye, aim, fov, roll = 0) => { const n = F.spot, b = n.yaw - 0.34 + a, y = F.ground(n.x, n.z)[1], x = n.x + Math.sin(b) * r, z = n.z + Math.cos(b) * r; F.look([x, Math.max(y + eye, F.ground(x, z)[1] + 0.3), z], [n.x + F.side * Math.cos(b), y + aim, n.z - F.side * Math.sin(b)], F.tall ? Math.min(80, fov * 1.25) : fov, roll); }; F.side = 0;
  const done = new Set(); F.once = (name, when, go) => { if (when && !done.has(name)) { done.add(name); go(); } };
  F.key = (code, down) => dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
  /** The talk key, or the button for the thumb on a phone. */
  F.talk = (down) => { const b = document.querySelector('.cq-ui .ptt'); if (F.tall) b.dispatchEvent(new PointerEvent(down ? 'pointerdown' : 'pointerup', { bubbles: true, pointerId: 1, pointerType: 'touch', button: 0 })); else F.key('KeyT', down); };
  /** Turns the knob of the receiver to a frequency, in its finest steps. */
  F.dial = (hz) => { const [less, more] = document.querySelectorAll('.cq-ui .nudge'); F.hz ??= 3570500; const n = Math.round((hz - F.hz) / 20); for (let i = Math.abs(n); i > 0; i--) (n > 0 ? more : less).click(); F.hz += n * 20; };
  /** The game hides the hand in upright windows; for a picture of the device it believes to be in a wide one. */
  F.wide = () => { if (innerWidth < innerHeight) Object.defineProperty(window, 'innerWidth', { configurable: true, get: () => 1700 }); };
  F.crop = (k, tallX = 0.70) => { const W = innerHeight * cam.aspect, H = innerHeight, z = F.mix(0.50, 0.46, k), w = W * z, h = H * z, cx = F.tall ? tallX : 0.66; cam.setViewOffset(W, H, Math.min(W - w, W * cx - w / 2), H - h - h * (F.lift ?? 0), w, h); };
  /** Keeps the lamp of the node lit: the game lets it flash for a quarter of a second only. */
  F.lamp = (on) => { const led = F.led ??= g.site.node.children[0].children[1]; if (on && !F.lit) Object.defineProperty(led, 'visible', { configurable: true, get: () => true, set() {} }); if (!on && F.lit) { delete led.visible; led.visible = false; } F.lit = on; };
  g.audio.say = async () => false; // nothing is recorded from the page; without this the closing scene waits for the real length of the voices
  const s = document.createElement('style'); s.id = 'promo'; document.head.append(s); F.css = (t) => { s.textContent = t; };
})()`;

export async function stage({ w, h, scale = 1, url, touch = false }: { w: number; h: number; scale?: number; url: string; touch?: boolean }) {
  const b = await browser({ w, h });
  await b.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile: touch }); if (touch) await b.cmd('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 }); // the game then shows its interface for phones
  await b.cmd('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK });
  await b.cmd('Page.navigate', { url });
  for (let i = 0; i < 400 && !(await b.ev('!!window.__cq?.ready').catch(() => 0)); i++) await sleep(100);
  if (!(await b.ev('!!window.__cq?.ready'))) throw new Error('the game did not start: ' + b.errs.join('\n'));
  await b.ev(HELP);
  return b;
}
export const run = (b: Awaited<ReturnType<typeof stage>>, f: (...a: never[]) => unknown, ...a: unknown[]) => b.ev(`(${f})(${a.map((x) => JSON.stringify(x)).join(',')})`);
