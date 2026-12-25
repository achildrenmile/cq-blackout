// The scenes of the film. Everything on screen is the game itself: `setup` brings it to the moment, `frame(t)` moves the camera.
// Both run inside the page; F and g (= __cq) come from stage.mjs. t is in seconds from the first picture. Yard coordinates: see docs/architecture.md.
const HIDE = '.cq-ui{opacity:0!important}';
const FIRE = (t) => { const k = t / 4.8; F.look(F.yard(F.mix(4.9, 4.55, k), F.mix(12.3, 11.5, k), 1.5), F.yard(4.25, 8.2, 1.32), F.tall ? 62 : 44); };
const fire = (climate, from, more = '', settle = 330) => ({ url: climate, state: 'request', len: 1.2, setup: `F.hand(false); F.stand(...Object.values(g.site.world(3, 13.5)), g.site.yaw); ${more}`, settle, frame: `(t) => (${FIRE})(t + ${from})` });

export const SCENES = {
  // ---- the opening of the game, its own lamps and its own blackout -------------------------------------------------
  evening: { url: 'season=winter&weather=clear', opening: 2, len: 3.6, frame: (t) => { const c = g.site.front, k = t / 3.6, y = F.ground(c.x + 90, c.z)[1]; F.look([c.x + F.mix(18, 84, k), y + F.mix(50, 37, F.ease(k)), c.z + F.mix(36, 16, k)], [c.x + 430, y + F.mix(-6, 4, k), c.z + F.mix(-10, 26, k)], F.tall ? 78 : 58); } },
  street: { url: 'season=winter&weather=clear', opening: 11.25, len: 2.4, frame: () => {} },
  outage: { url: 'season=winter&weather=clear', opening: 14.55, len: 4.8,
    // The blackout of the opening, ring by ring; the hits of the music are at HITS.
    frame: (t) => { const c = g.site.front, k = t / 4.8, y = F.ground(c.x + 90, c.z)[1], R = [0, 700, 900, 1700], H = F.hits; let r = 0; H.forEach((h, i) => { r = F.mix(r, R[i + 1], F.ease((t - h) / 0.22)); });
      g.city.grid.z = r; F.look([c.x + F.mix(40, 74, k), y + F.mix(64, 56, k), c.z + F.mix(22, 14, k)], [c.x + 430, y + F.mix(-14, -6, k), c.z + 22], F.tall ? 78 : 58); } },
  stars: { url: 'season=winter&weather=clear', opening: 28.9, len: 2.8, frame: (t) => { const p = F.from ??= { at: F.cam.position.toArray(), yaw: F.cam.rotation.y }, a = F.mix(0.02, 0.98, F.ease(t / 3.4)), s = -Math.sin(p.yaw), c = -Math.cos(p.yaw), m = t * 1.2; F.look([p.at[0] + s * m, p.at[1], p.at[2] + c * m], [p.at[0] + s * (m + Math.cos(a) * 40), p.at[1] + Math.sin(a) * 40, p.at[2] + c * (m + Math.cos(a) * 40)], F.tall ? 80 : 68); } },
  dive: { url: 'season=winter&weather=clear', opening: 36.3, len: 8, frame: (t) => { const L = F.long ?? 5.8, k = F.ease(t / L), z = t > L ? (t - L) * 0.55 : 0, p = g.site.world(F.mix(-46, -11, k), F.mix(176, 40, k) - z), f = g.site.world(F.mix(4, 0, k), 0), e = F.ground(p.x, p.z)[1]; F.look([p.x, F.mix(g.site.base + 72, e + 13, F.ease(k) ** 3), p.z], [f.x, g.site.base + F.mix(9, F.tall ? 6 : 5.5, k), f.z], F.mix(64, F.tall ? 74 : 52, k)); } },

  // ---- the mission ---------------------------------------------------------------------------------------------------
  fire: { url: 'season=winter&weather=clear', state: 'request', len: 2.4, setup: () => { F.hand(false); F.stand(...Object.values(g.site.world(-7, 15)), g.site.yaw); }, settle: 150, frame: (t) => { const k = t / 2.4; F.look(F.yard(F.mix(-12.9, -12.2, k), F.mix(11.6, 11.0, k), 1.6), F.yard(-9.5, 9.4, 1.5), F.tall ? 60 : 42); } },
  moser: { url: 'season=winter&weather=clear', state: 'request', len: 3.6, setup: () => { F.hand(false); g.player.torch.intensity = 1.5; F.stand(...Object.values(g.site.world(2.2, 9.6)), g.site.yaw); g.scenery.people.setAction('moser', 'talk'); }, settle: 120, frame: (t) => { const k = t / 3.6; F.look(F.yard(F.mix(2.75, 2.5, k), F.mix(8.7, 8.3, k), 1.6), F.yard(1.55, 6.2, 1.5), F.tall ? 40 : F.mix(28, 25, k)); } },
  climb: { url: 'season=winter&weather=heavy', state: 'climb', len: 2.4, setup: () => { F.stand(-1398, -470, 0.2); g.weather.burst({ label: 'Schneesturm', temp: -6, air: { cloud: 1, fall: 1, fog: 0.75, wind: 1 } }, 80); }, settle: 330,
    frame: () => { g.bus.emit('input:run', { on: false }); g.bus.emit('input:move', { x: 0, y: 1 }); const w = g.way; if (!w) return; let e = Math.atan2(g.player.pos.x - w.x, g.player.pos.z - w.z) - g.player.yaw; e -= 2 * Math.PI * Math.round(e / (2 * Math.PI)); g.bus.emit('input:look', { dx: -e * 0.05 / 0.0024, dy: 0 }); } },
  node: { url: 'season=winter&weather=clear', state: 'climb', len: 2.4, setup: () => { F.hand(false); F.stand(-1430, -600, 0.05); g.bus.emit('node:placed', { x: -1430, z: -600, yaw: 0.05 }); }, settle: 120,
    frame: (t) => { const k = F.ease((t + 0.3) / 3.1), a = F.mix(1.0, 0.55, k), r = F.mix(2.2, 5.2, k), y = F.ground(-1430, -602)[1]; F.look([-1430 + Math.sin(a) * r, y + F.mix(0.8, 1.5, k), -602 + Math.cos(a) * r], [-1430, y + F.mix(1.9, 2.35, k), -602], F.tall ? 64 : 50); } },
  message: { url: 'season=winter&weather=clear&operator=free', ui: true, state: 'climb', len: 3.6,
    setup: async () => { F.stand(-1429.3, -599, 0.12); g.bus.emit('node:placed', { x: -1430, z: -600, yaw: 0.05 });
      F.state('send2', (p) => { p.mode = 'mesh'; p.linked = true; Object.assign(p.req.insulin, { status: 'ready', values: { who: 'karl', what: 'insulin', where: 'nebelgasse', count: 1, urgency: 'dringend' } }); p.req.blankets.status = 'done'; });
      const send = () => g.bus.emit('radio:send', { messageId: 'insulin' }), read = (ok) => g.bus.emit('radio:readback', { ok }); await __step(60); send(); await __step(70); send(); await __step(70); read(false); await __step(70); read(true); }, settle: 0,
    frame: () => { g.bus.emit('input:look', { dx: 0.35, dy: -0.12 }); } },
  ambulance: { url: 'season=winter&weather=clear', state: 'arrival', len: 3.6, setup: () => { F.hand(false); F.stand(...Object.values(g.site.world(7, 15)), g.site.yaw + Math.PI); }, settle: 860,
    frame: (t) => { const c = g.scenery.cars.position('insulin'), k = t / 3.6; F.aim ??= [c.x, c.z]; F.aim[0] += (c.x - F.aim[0]) * 0.25; F.aim[1] += (c.z - F.aim[1]) * 0.25; F.look(F.yard(F.mix(7.5, 6.6, k), F.mix(14.6, 14.2, k), 1.5), F.ground(F.aim[0], F.aim[1], 1.5), F.tall ? 50 : 46); } },

  // ---- what else there is ----------------------------------------------------------------------------------------------
  station: { url: 'season=autumn&weather=clear&operator=ham', ui: true, state: 'request', len: 2.4, setup: async () => { F.hand(false); g.player.torch.intensity = 0.4; F.stand(...Object.values(g.site.world(-1.6, -3.6)), g.site.yaw); await __step(60); g.bus.emit('player:interact', { id: 'in:station' }); await __step(6); g.bus.emit('dialog:choice', { id: 'world:voice' }); }, settle: 40,
    frame: (t) => { const k = t / 2.4; F.look(F.yard(F.mix(-0.7, -0.95, k), F.mix(-3.2, -3.35, k), 1.6), F.yard(-3.55, -5.0, 0.86), F.tall ? 62 : 50); } },
  thunder: { url: 'season=summer&weather=storm', state: 'request', len: 2.4, setup: async () => { F.hand(false); F.stand(...Object.values(g.site.world(-4, 18)), g.site.yaw); await __step(150); for (let i = 0; i < 1500 && g.flash() < 0.5; i++) await __step(1); }, settle: 0, frame: (t) => { const k = t / 2.4; F.look(F.yard(F.mix(-15, -14, k), F.mix(17.5, 16.6, k), 2.1), F.yard(0.5, 3, 2.1), F.tall ? 66 : 50); } },
  winter: fire('season=winter&weather=heavy', 0, `g.weather.burst({ label: 'Schneesturm', temp: -6, air: { cloud: 1, fall: 1, fog: 0.3, wind: 1 } }, 80);`),
  spring: fire('season=spring&weather=clear', 1.2),
  summer: fire('season=summer&weather=storm', 2.4, 'await __step(200); for (let i = 0; i < 1500 && g.flash() < 0.5; i++) await __step(1);', 0),
  autumn: fire('season=autumn&weather=fog', 3.6),
  helpers: { url: 'season=winter&weather=clear', state: 'request', len: 2.4, setup: () => { F.hand(false); g.player.torch.intensity = 1.2; F.stand(...Object.values(g.site.world(12, 15)), g.site.yaw); }, settle: 60, frame: (t) => { const k = t / 2.4; F.look(F.yard(F.mix(9.9, 9.3, k), F.mix(11.6, 11.2, k), 1.55), F.yard(7.0, 6.2, 1.3), F.tall ? 58 : 35); } },
  closing: { url: 'season=winter&weather=clear', state: 'request', len: 7.2, setup: () => { F.hand(false); F.stand(...Object.values(g.site.world(0, 18)), g.site.yaw); }, settle: 60, frame: (t) => { const k = t / 7.2; F.look(F.yard(F.mix(-9, -11, k), F.mix(37, 44, k), F.mix(6.5, 8.2, k)), F.yard(0, 0, F.mix(8, 9, k)), F.tall ? 74 : 52); } },
};
export { HIDE };
