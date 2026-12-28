// The scenes of the film. Everything on screen is the game itself: `setup` brings it to the moment, `frame(t)` moves the camera.
// Both run inside the page; F and g (= __cq) come from stage.ts. t is in seconds from the first picture. Yard coordinates: see docs/architecture.md.
import type { Bus } from '../../src/core/bus.ts';
import type { Player } from '../../src/core/player.ts';
import type { Weather } from '../../src/core/weather.ts';
import type { Hearing } from '../../src/radio/hearing.ts';
import type { Closing } from '../../src/story/closing.ts';
import type { SavedState } from '../../src/story/day1.ts';
import type { City } from '../../src/world/city.ts';
import type { Scene as People } from '../../src/world/scene.ts';
import type { Site } from '../../src/world/site.ts';

type P3 = [x: number, y: number, z: number];
type Spot = { at: { x: number; z: number }; yaw: number; x: number; z: number };
/** The helpers of stage.ts, and what the scenes keep there. */
declare const F: {
  tall: boolean; t: number; side: number; spot: Spot; hits: number[]; rings?: number[]; long: number; q: number; slip?: number; aim?: [x: number, z: number];
  mix(a: number, b: number, k: number): number; clamp(k: number): number; ease(k: number): number; look(at: P3, to: P3, fov?: number, roll?: number): void; yard(x: number, z: number, h?: number): P3; ground(x: number, z: number, h?: number): P3;
  stand(x: number, z: number, yaw?: number): void; hand(on: boolean): void; state(state: string, more?: (p: SavedState) => void): void; top(): Spot; at(r: number, a: number, eye: number, aim: number, fov: number, roll?: number): void;
  once(name: string, when: boolean, go: () => void): void; key(code: string, down: boolean): void; talk(down: boolean): void; dial(hz: number): void; wide(): void; crop(k: number, tallX?: number): void; lamp(on: boolean): void;
};
/** window.__cq of src/main.ts */
declare const g: { bus: Bus; city: City; closing: Closing; hearing: Hearing; player: Player; scenery: People; site: Site; weather: Weather; way: { x: number; z: number } | null };
declare const __step: (n?: number) => Promise<void>;
type Body = string | (() => unknown);
/** opening: seconds of the opening before the first picture. state, setup, settle: how the game gets there. ui: with its interface, in the size page or tall. */
export type Shot = { url: string; len?: number; opening?: number; state?: string; setup?: Body; settle?: number; ui?: boolean; tall?: number[]; page?: number[]; css?: string; frame: string | ((t: number) => void) };

/** What only helps while playing stays out of the pictures: hints, tool buttons, the small map. */
const CLEAN = '.cq-ui .hint, .cq-ui .tools, .cq-ui .minimap{display:none!important}';
const NOCLOCK = '.cq-ui .gauges{display:none!important}';
/** The whole table of the readback, without a scroll bar; what differs is marked. */
const TABLE = '.cq-ui .radio, .cq-ui .radio-body{max-height:none!important;overflow:visible!important} .cq-ui .readback td.differs{background:#ffb44a;color:#15110a;font-weight:800;border-radius:4px;box-shadow:0 0 0 5px #ffb44a} .cq-ui .readback td.right{color:#8fe08a;font-weight:800}';
/** Only the receiver, large. */
const SET = '.cq-ui .dialog .line, .cq-ui .dialog .choices, .cq-ui .objective, .cq-ui .set-hint, .cq-ui .dialog header{display:none!important} .cq-ui .set.clear .vfo{width:100%!important} .cq-ui .quote{min-height:2.8em}';
const HIDE = '.cq-ui{opacity:0!important}';
// Up on the hill, where the game wants the node: F.top() gives the place, F.at() a camera around it (metres away, angle, height of the eye, height it looks at, lens, roll).
const node = (len: number, frame: (t: number) => void, wind = 0.35) => ({ url: 'season=winter&weather=clear&operator=free', state: 'climb', len, setup: `F.hand(false); const n = F.top(); F.stand(n.at.x, n.at.z, n.yaw - 0.34); F.spot = n; F.state('place'); g.site.placeNode(n.x, n.z, n.yaw); g.site.nodeState('${wind === 1 ? 'seek' : 'off'}'); if (${len} < 2) g.site.growNode(0.12); await __step(90); g.weather.burst({ air: { wind: ${wind} }, over: 0.4 }, 60);`, settle: 40, frame });
/** One device in the hand, close. In the upright film the hand is shown as well: the game only leaves it away there to have more room. */
const device = (mode: string, url: string, [x, z]: [number, number], more = '', tallX = 0.70) => ({ url, state: 'climb', setup: `F.wide(); F.stand(...Object.values(g.site.world(${x}, ${z})), g.site.yaw - 0.1); g.player.torch.intensity = 0.8; F.state('climb', (p) => { p.mode = '${mode}'; }); await __step(60); F.key('KeyR', true); F.key('KeyR', false); await __step(20); ${more}`, settle: 0, frame: `(t) => F.crop(t / 1.2, ${tallX})` });
/** A picture of the closing scene, `from` seconds after its cut. Voices are left out, so its times are always the same. */
const help = (shot: string, url: string, from: number) => ({ url, state: 'arrival', setup: `F.hand(false); const cases = '${/cases=([\w,]+)/.exec(url)![1]}'.split(','); g.bus.emit('closing:start', { time: '18:05', cases, vary: {}, power: null }); for (let i = 0; i < 2400 && g.closing.shot !== '${shot}'; i++) await __step(1);`, settle: Math.round(from * 30), frame: () => {} });

export const SCENES: Record<string, Shot> = {
  // ---- the opening of the game, its own lamps and its own blackout -------------------------------------------------
  evening: { url: 'season=winter&weather=clear', opening: 2, frame: (t: number) => { const c = g.site.front, k = t / 2.4, y = F.ground(c.x + 90, c.z)[1]; F.look([c.x + F.mix(24, 84, k), y + F.mix(48, 37, F.ease(k)), c.z + F.mix(34, 16, k)], [c.x + 430, y + F.mix(-6, 4, k), c.z + F.mix(-6, 26, k)], F.tall ? 78 : 58); } },
  street: { url: 'season=winter&weather=clear', opening: 11.9, frame: () => {} }, // its lamps flicker and fail after 1.5 s
  outage: { url: 'season=winter&weather=clear', opening: 14.55, // the blackout of the opening, ring by ring, on the hits of the music
    frame: (t: number) => { const c = g.site.front, k = t / 3.6, y = F.ground(c.x + 90, c.z)[1], R = F.rings ?? [0, 700, 900, 1700], H = F.hits; let r = 0; H.forEach((h: number, i: number) => { r = F.mix(r, R[i + 1], F.ease((t - h) / 0.22)); });
      g.city.grid.z = r; F.look([c.x + F.mix(40, 74, k), y + F.mix(64, 56, k), c.z + F.mix(22, 14, k)], [c.x + 430, y + F.mix(-14, -6, k), c.z + 22], F.tall ? 78 : 58); } },
  dive: { url: 'season=winter&weather=clear', opening: 36.3, frame: (t: number) => { const L = F.long, k = F.ease(0.12 + 0.88 * t / L), p = g.site.world(F.mix(-46, -11, k), F.mix(176, 40, k)), f = g.site.world(F.mix(4, 0, k), 0), e = F.ground(p.x, p.z)[1]; F.look([p.x, F.mix(g.site.base + 72, e + 13, F.ease(k) ** 3), p.z], [f.x, g.site.base + F.mix(9, F.tall ? 6 : 5.5, k), f.z], F.mix(64, F.tall ? 74 : 52, k)); } },
  title: { url: 'season=winter&weather=clear', state: 'request', setup: () => { F.hand(false); F.stand(...Object.values(g.site.world(0, 18)) as [number, number], g.site.yaw); }, settle: 60, frame: (t: number) => { const k = t / 1.8; F.look(F.yard(F.mix(-7, -8.4, k), F.mix(34, 37, k), F.mix(6, 6.8, k)), F.yard(0, 0, 8), F.tall ? 74 : 52); } },

  // ---- the evening ---------------------------------------------------------------------------------------------------
  /** Gerti has called, the talk key is the answer. */
  answer: { url: 'season=winter&weather=clear', ui: true, tall: [432, 768], page: [1120, 630], css: CLEAN, setup: () => __step(40), settle: 0, frame: (t: number) => { F.once('down', t >= 0.1, () => F.talk(true)); F.once('up', t >= 0.8, () => F.talk(false)); } },
  moser: { url: 'season=winter&weather=clear', state: 'request', setup: () => { F.hand(false); g.player.torch.intensity = 1.5; F.stand(...Object.values(g.site.world(2.2, 9.6)) as [number, number], g.site.yaw); g.scenery.people!.setAction('moser', 'talk'); }, settle: 120, frame: (t: number) => { const k = t / 3.6; F.look(F.yard(F.mix(2.75, 2.5, k), F.mix(8.7, 8.3, k), F.tall ? 1.85 : 1.6), F.yard(1.55, 6.2, F.tall ? 1.15 : 1.33), F.tall ? 40 : F.mix(25.5, 23, k)); } },
  map: { url: 'season=winter&weather=clear', ui: true, tall: [432, 768], css: CLEAN, page: [960, 540], state: 'climb', setup: async () => { F.state('climb', (p) => { p.box = true; }); F.stand(...Object.values(g.site.world(0.2, 18.5)) as [number, number], g.site.yaw + 3); await __step(30); F.key('KeyM', true); F.key('KeyM', false); }, settle: 30, frame: (t: number) => { const c = document.querySelector<HTMLCanvasElement>('.cq-ui .map canvas')!; c.parentElement!.style.overflow = 'hidden'; c.style.transformOrigin = '50% 34%'; c.style.transform = `scale(${1 + 0.16 * F.ease(t / 3.8)})`; } },
  climb: { url: 'season=winter&weather=heavy', state: 'climb', setup: () => { F.wide(); F.stand(-1398, -470, 0.2); g.weather.burst({ label: 'Schneesturm', temp: -6, air: { cloud: 1, fall: 1, fog: 0.6, wind: 1 } }, 80); }, settle: 330,
    frame: () => { g.bus.emit('input:run', { on: false }); g.bus.emit('input:move', { x: 0, y: 1 }); const w = g.way; if (!w) return; let e = Math.atan2(g.player.pos.x - w.x, g.player.pos.z - w.z) - g.player.yaw; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI)); g.bus.emit('input:look', { dx: -e * 0.05 / 0.0024, dy: 0 }); } },
  // The node goes up at the place and in the steps of the game, the lamp and the wind are those of the game; only the camera stands beside it.
  raise: node(1.8, (t: number) => { const k = t / 1.8; g.site.growNode(F.mix(0.12, 1, F.ease(k * 1.1))); g.site.nodeState('off'); F.at(F.mix(2.6, 2.9, k), F.mix(0.45, 0.62, k), 0.55, 1.35, F.mix(56, 60, k)); }),
  gust: node(2.4, (t: number) => { const w = F.ease(t / 0.35) * (1 - 0.55 * F.ease((t - 1.5) / 0.7)); g.site.nodeState('seek', w * (0.30 + 0.035 * Math.sin(t * 13) + 0.025 * Math.sin(t * 7.3))); F.at(2.5, 0.35, 0.9 + 0.02 * Math.sin(t * 21), 1.75, 58, 0.025 * Math.sin(t * 5.1) * w); }, 1),
  green: node(2.4, (t: number) => { if (t < 1.2) g.site.nodeState('seek', 0.012 * Math.sin(t * 6)); else F.once('on', true, () => { const n = F.spot; g.site.placeNode(n.x, n.z, n.yaw); }); F.lamp(t > 1.2 && t < 2.2); const k = F.ease(t / 2.4); F.at(F.mix(1.9, 1.55, k), F.mix(0.35, 0.28, k), 1.5, 1.72, 46); }),
  readback: { url: 'season=winter&weather=clear&operator=free', ui: true, tall: [432, 768], css: CLEAN + NOCLOCK + TABLE, page: [1040, 585], state: 'climb',
    setup: async () => { F.hand(false); const n = F.top(); F.stand(n.at.x, n.at.z, n.yaw - 0.34); g.bus.emit('node:placed', { x: n.at.x, z: n.at.z, yaw: n.yaw });
      F.state('send2', (p) => { p.mode = 'pmr'; p.linked = true; Object.assign(p.req!.insulin, { status: 'ready', values: { who: 'karl', what: 'insulin', where: 'nebelgasse', count: 1, urgency: 'dringend' } }); });
      const send = () => g.bus.emit('radio:send', { messageId: 'insulin' }); await __step(60); send(); await __step(120); send(); await __step(120); }, settle: 0,
    frame: (t: number) => { for (const r of document.querySelectorAll<HTMLTableRowElement>('.cq-ui .readback tbody tr')) { const [a, b] = r.querySelectorAll('td'), same = a.textContent === b.textContent; b.classList.toggle('differs', !same); if (!same) F.slip = r.rowIndex; b.classList.toggle('right', same && F.slip === r.rowIndex); } F.once('no', t >= 1.9, () => g.bus.emit('radio:readback', { ok: false })); } },
  stranger: { url: 'season=winter&weather=clear&operator=free', ui: true, tall: [432, 768], css: CLEAN + NOCLOCK, page: [960, 540], state: 'climb',
    setup: async () => { const n = F.top(); F.stand(n.at.x + 6, n.at.z + 7, n.yaw + 0.2); g.bus.emit('node:placed', { x: n.at.x, z: n.at.z, yaw: n.yaw }); F.q = 0.2; g.hearing.quality = () => F.q;
      F.state('dispatch', (p) => { p.mode = 'pmr'; p.linked = true; p.req!.insulin.status = p.req!.blankets.status = 'done'; /* or Jakob's text message comes first */ p.call = { id: 'lift', phase: 'first', t: 0, good: 0 }; }); await __step(166); }, settle: 0,
    frame: (t: number) => { F.q = F.mix(0.16, 0.8, F.ease((t - 0.3) / 3.4)); g.bus.emit('input:move', { x: 0, y: 0.7 }); g.bus.emit('input:look', { dx: 1.2, dy: 0 }); } },

  // ---- the devices, each in another season -----------------------------------------------------------------------------
  pmr: device('pmr', 'season=spring&weather=clear&operator=free', [-4, 18]),
  cb: device('cb', 'season=summer&weather=clear&operator=free', [-2, 21]),
  mesh: device('mesh', 'season=autumn&weather=clear&operator=free', [-9, 20], `F.state('send2', (p) => { p.mode = 'mesh'; p.linked = true; Object.assign(p.req.insulin, { status: 'ready', values: { who: 'karl', what: 'insulin', where: 'nebelgasse', count: 1, urgency: 'dringend' } }); }); await __step(30); g.bus.emit('radio:send', { messageId: 'insulin' }); await __step(12);`, 0.62),
  ham: device('vhf', 'season=winter&weather=clear&operator=ham', [2, 20]),
  tuning: { url: 'season=autumn&weather=clear&operator=ham', ui: true, tall: [432, 768], css: CLEAN + NOCLOCK + SET, page: [960, 540], state: 'request', setup: async () => { F.hand(false); F.stand(...Object.values(g.site.world(-1.6, -3.6)) as [number, number], g.site.yaw); await __step(60); let part: number | undefined; g.bus.on('receiver:trace', (e) => { if (e.id === 'wien' && e.parts[1]) part = e.at + e.parts[1].at * 1000; }); g.bus.emit('player:interact', { id: 'in:station' }); await __step(6); g.bus.emit('dialog:choice', { id: 'world:voice' }); await __step(6); g.bus.emit('dialog:choice', { id: 'world:ssb' }); await __step(30); F.dial(3633800); while (!(performance.now() > part! - 130)) await __step(1); }, settle: 0,
    frame: (t: number) => F.dial(F.mix(3633800, 3643000, 1 - (1 - F.clamp(t / 1.4)) ** 2.2)) },

  // ---- help: the pictures of the closing scene ----------------------------------------------------------------------------
  /** Herr Berger and the crew at the ambulance that takes him to his daughter. */
  birth: help('board', 'season=spring&weather=clear&cases=birth,interpreter,farm', 0.9),
  farm: help('farm', 'season=summer&weather=clear&cases=oxygen,medicine,farm', 1.4),
  /** Frau Fink and her neighbours with the fire brigade; upright the camera stands further back, or the fire engine is out of the picture. World metres, see SONN in closing.ts. */
  cellar: { ...help('lift', 'season=autumn&weather=wet&cases=oxygen,carehome,cellar', 1.4), frame: (t: number) => { if (F.tall) F.look(F.ground(-1457.5 + 0.3 * t, 53.6, 1.6), F.ground(-1445.8, 54.8, 1.7), 60); } },
  interpreter: help('blankets', 'season=winter&weather=clear&cases=insulin,interpreter,lift', 1.2),
  /** The same arrival, from the yard beside the road. */
  ambulance: { ...help('come', 'season=winter&weather=clear&cases=insulin,blankets,lift', 2.2), frame: (t: number) => { const c = g.scenery.cars!.position('end:ambulance'), k = t / 2.4; if (!c) return; F.aim ??= [c.x, c.z]; F.aim[0] += (c.x - F.aim[0]) * 0.3; F.aim[1] += (c.z - F.aim[1]) * 0.3; F.look(F.yard(F.mix(0.8, 0.2, k), F.mix(19.6, 19.2, k), 1.35), F.ground(F.aim[0], F.aim[1], 1.35), F.tall ? 60 : 46); } },
  rise: help('rise', 'season=winter&weather=clear&cases=insulin,blankets,lift', 0.3),
  closing: help('rise', 'season=winter&weather=clear&cases=insulin,blankets,lift', 5.1),
};
export { HIDE };
