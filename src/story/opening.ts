import { raw } from '../core/post.ts';
import { SEASONS, blackoutTime, climate } from '../core/climate.ts';
import { air } from '../core/weather.ts';
import * as THREE from 'three';
import { OPENING } from './day1-content.ts';
import type { Sound } from '../audio/audio.ts';
import type { Context } from '../core/context.ts';
import type { Site } from '../world/site.ts';
import type { Hum, SceneWorld } from './types.ts';
import type { Point } from '../core/events.ts';
// The opening, three quarters of a minute: the last evening with light, the moment it goes, and Gerti calling into the dark.
// One take on the real city. The camera ends where the player stands, so the game goes on without a cut.
const STREET = 8.6, OUT = 13.8, DARK = 18.6, STARS = 24.6, YARD = 28.8, DIVE = 8.2, DOWN = 11.3; // seconds at which the shots begin
const ease = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;

// The camera behind the title: a = angle around the lit house, r = distance, aside = how far it looks past the house
const titleShot = (site: Pick<Site, 'world'>, a: number, r: number, aside: number) => [site.world(Math.sin(a) * r, Math.cos(a) * r), site.world(Math.cos(a) * aside, -Math.sin(a) * aside)];
/** Every direction the title looks in, for the city: that part is built first. -> [{ x, z, dx, dz }], dx, dz of length 1 */
export const titleViews = (site: Pick<Site, 'world'>, wide = innerWidth > innerHeight) => [[.14, 58, -19], [.30, 58, -19], [.46, 58, -19], [-.05, 27, -8], [.09, 27, -8]].map(([a, r, aside]) => { const [p, f] = titleShot(site, a, r, wide ? aside : 0), l = Math.hypot(f.x - p.x, f.z - p.z); return { x: p.x, z: p.z, dx: (f.x - p.x) / l, dz: (f.z - p.z) / l }; });

export function createOpening(ctx: Context, { site, city, terrain, sky, audio, music, voice, ui, start, torch }: SceneWorld & { audio: Pick<Sound, 'setNoise' | 'squelch'>; start: Point; torch: THREE.Light }) {
  type Shot = keyof typeof SHOTS;
  /** Where the camera stands in a street and which way it runs. k: so many lamps ahead. */
  type Street = Point & { dx: number; dz: number; k: number };
  const { scene, camera } = ctx, eye = new THREE.Vector3(), aim = new THREE.Vector3(), quat = new THREE.Quaternion(), m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  let titleTime = 0, near = 0, t = 0, shot: Shot | null = null, shotAt = 0, waiting: { when: number; go: () => void }[] = [], lights: ReturnType<typeof lamps> | null = null, street: Street | null = null, run = 0, hum: Hum = { generator: 0, wind: 0.1, inside: 0 };
  const daylight = (k: number, m = k) => { sky.dim.hemi = k; sky.dim.moon = m; }; // the night gets darker when the lamps are gone
  const ground = (x: number, z: number) => terrain.heightAt(x, z);

  // Street lamps in light: a point in the lamp head and a pool on the snow. They fail with the houses around them.
  function lamps() {
    const list = city.props.lampList().filter((l) => Math.hypot(l.x - site.front.x, l.z - site.front.z) < ctx.quality.viewDistance), n = list.length, g = new THREE.Group(), grid = { value: city.grid };
    const at = new Float32Array(n * 3), pool = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), low = new Float32Array(n * 3), out = (l: Point & { a: number }) => [l.x + Math.sin(l.a) * 1.1, l.z + Math.cos(l.a) * 1.1];
    list.forEach((l, i) => { const [x, z] = out(l); at.set([x, l.y + 6.1, z], i * 3); low.set([x, ground(x, z) + 0.16, z], i * 3); });
    const alive = 'uniform vec4 grid; float alive(vec2 p){ return grid.w * step(grid.z, distance(p, grid.xy) * (0.75 + 0.5 * fract(p.x * 0.137 + p.y * 0.071))); }', add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(at, 3));
    const heads = new THREE.Points(pg, new THREE.ShaderMaterial({ ...add, uniforms: { grid, px: { value: ctx.renderer.getPixelRatio() * innerHeight / 700 } },
      vertexShader: `${alive} uniform float px; varying float a; void main(){ vec4 v = viewMatrix * vec4(position, 1.0); a = alive(position.xz) * exp(v.z * 0.0016); gl_PointSize = a > 0.0 ? px * clamp(900.0 / -v.z, 5.0, 90.0) : 0.0; gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.72, 0.40) * a * (exp(-r * r * 30.0) * 1.6 + 0.55 * pow(max(0.0, 1.0 - r), 3.0)), 1.0); ' + raw() + ' }' }));
    pool.setAttribute('position', quad.attributes.position); pool.setIndex(quad.index); pool.setAttribute('at', new THREE.InstancedBufferAttribute(low, 3)); pool.instanceCount = n;
    const pools = new THREE.Mesh(pool, new THREE.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { grid },
      vertexShader: `${alive} attribute vec3 at; varying vec2 u; varying float a; void main(){ u = position.xz * 2.0; vec3 p = at + position * 30.0; vec4 v = viewMatrix * vec4(p, 1.0); a = alive(at.xz) * exp(v.z * 0.0016); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec2 u; varying float a; void main(){ float r = length(u); gl_FragColor = vec4(vec3(1.0, 0.66, 0.34) * a * 0.85 * pow(max(0.0, 1.0 - r), 1.8), 1.0); ' + raw() + ' }' }));
    for (const o of [pools, heads]) { o.frustumCulled = false; o.renderOrder = 4; g.add(o); }
    // A street to stand in: the lamp with the most lamps ahead of it.
    for (const l of list) { const d = Math.hypot(l.x - site.front.x, l.z - site.front.z); if (d < 110 || d > 420) continue; for (const s of [1, -1]) { const h = l.a + s * Math.PI / 2, dx = Math.sin(h), dz = Math.cos(h); let k = 0; for (const o of list) { const x = o.x - l.x, z = o.z - l.z, f = x * dx + z * dz; if (f > 5 && f < 240 && Math.abs(x * dz - z * dx) < 9) k++; } if (!street || k > street.k) street = { k, dx, dz, x: l.x + Math.sin(l.a) * 4.6, z: l.z + Math.cos(l.a) * 4.6 }; } }
    return g;
  }
  const look = (x: number, y: number, z: number, tx: number, ty: number, tz: number) => { eye.set(x, y, z); aim.set(tx, ty, tz); quat.setFromRotationMatrix(m4.lookAt(eye, aim, up)); };
  const clearAir = (k: number) => { sky.dim.fog = k; }; // from above the city has to be seen through any fog
  const roofs = (k: number) => { const c = site.front, y = ground(c.x + 90, c.z); look(c.x + mix(50, 128, k), y + mix(46, 33, ease(k)), c.z + mix(34, 6, k), c.x + 420, y + mix(2, 8, k), c.z + mix(-20, 60, k)); };
  const inStreet = (k: number, far: number) => { const s = street ?? { x: start.x, z: start.z, dx: 0, dz: 1 }, a = far + k * 7, x = s.x + s.dx * a, z = s.z + s.dz * a, y = ground(x, z); look(x, y + 1.75, z, x + s.dx * 40, y + 4.4, z + s.dz * 40); };
  const stars = (s: number) => { const k = ease(s / 4.6), q = street ?? { x: start.x, z: start.z, dx: 0, dz: 1 }, a = 12 + s * 0.35, x = q.x + q.dx * a, z = q.z + q.dz * a, y = ground(x, z) + 1.75, up = mix(0.06, 0.60, k); look(x, y, z, x + q.dx * Math.cos(up) * 40, y + Math.sin(up) * 40, z + q.dz * Math.cos(up) * 40); };
  // From high over the dark roofs down to the one place with light.
  const FAR = { x: -46, z: 176, y: 72 };
  const dive = (s: number): void => { const k = ease(s / DIVE); if (k >= 1) return yard((s - DIVE) / DOWN); const p = site.world(mix(FAR.x, -15, k), mix(FAR.z, 37, k)), f = site.world(mix(4, -1, k), mix(2, 0, k)), end = ground(p.x, p.z); look(p.x, mix(site.base + FAR.y, end + 7.5, ease(k ** 0.8)), p.z, f.x, mix(site.base + 9, site.base + 2.5, k), f.z); };
  const yard = (k: number) => { const q = ease(k), side = Math.sin(q * Math.PI) * 5, p = site.world(mix(-15, 0.2, q) - side, mix(37, 18.5, q)), f = site.world(mix(-1, 0.2, q), 0), y0 = ground(p.x, p.z); look(p.x, y0 + mix(7.5, 1.68, q), p.z, f.x, mix(site.base + 2.5, y0 + 1.68, ease(k * 1.15 - 0.15)), f.z); };
  const SHOTS = { roofs: (s: number) => roofs(s / 14), street: (s: number) => inStreet(s / 9, 0), outage: (s: number) => roofs(0.42 + s / 14), night: (s: number) => inStreet(s / 9, 5), stars, yard: dive, alone: (s: number) => { const p = site.world(FAR.x - 26 + s * 2.2, FAR.z + 26 - s * 2.2), f = site.world(4, 2); look(p.x, site.base + FAR.y + 8 - s * 0.7, p.z, f.x, site.base + 9, f.z); } };

  // Over every roof on the way with room to spare: the height the flight needs, widened and smoothed so that the camera swings and does not jump.
  let lift: number[] | null = null; const STEP = 0.25, REACH = 7;
  function planFlight() {
    const n = Math.ceil((DIVE + DOWN) / STEP) + 1, need: number[] = [];
    for (let i = 0; i < n; i++) { SHOTS.yard(i * STEP); let top = -1e9; for (let r = 0; r <= REACH; r += 3.5) for (let a = 0; a < 6.28; a += r ? 0.785 : 7) { const x = eye.x + Math.sin(a) * r, z = eye.z + Math.cos(a) * r, h = city.buildingHeightAt(x, z); if (h > 0) top = Math.max(top, ground(x, z) + h + 6.5); } need.push(Math.max(0, top - eye.y)); }
    const over = (f: (l: number[]) => number, w: number) => (list: number[]) => list.map((_, i) => f(list.slice(Math.max(0, i - w), i + w + 1))), wide = over((l) => Math.max(...l), 8)(need); lift = over((l) => l.reduce((a, b) => a + b, 0) / l.length, 4)(over((l) => l.reduce((a, b) => a + b, 0) / l.length, 4)(wide));
  }
  const flight = (s: number) => { dive(s); const i = Math.min(lift!.length - 1.001, s / STEP), a = Math.floor(i), up = mix(lift![a], lift![a + 1], i - a) * ease((DIVE + DOWN - s) / 5); if (up > 0.01) look(eye.x, eye.y + up, eye.z, aim.x, aim.y, aim.z); };
  const cut = (name: Shot) => { shot = name; shotAt = t;  clearAir(name === 'roofs' || name === 'outage' ? 0.12 : 1); };
  const at = (when: number) => new Promise<void>((go) => waiting.push({ when, go }));
  const pause = (s: number) => at(t + s);
  async function play(mine: number) {
    const on = () => mine === run, hit = (level: number) => music.once('hit', { level });
    city.setPower(true); daylight(1.15, 0.7); cut('roofs'); ui.cinema.black(false);
    music.once('before', { level: 0.95 });
    await at(1.8); if (!on()) return; ui.cinema.caption(`Auenbruck, ${SEASONS[climate.season].month}`, `${blackoutTime()} Uhr`);
    await at(5.6); if (!on()) return; ui.cinema.caption(OPENING.evening);
    await at(STREET); if (!on()) return; cut('street');
    await at(11.2); if (!on()) return; ui.cinema.caption();
    for (const [when, w] of [[12.3, 0.25], [12.45, 1], [12.85, 0.1], [13.05, 0.75], [13.4, 0]]) { await at(when); if (!on()) return; city.setPower(true); city.grid.w = w; if (!w) hit(0.7); }
    hum.wind = 0.35;
    await at(OUT + 0.7); if (!on()) return; cut('outage'); city.setPower(true, site.front.x + 1150, site.front.z + 100, 200);
    for (const s of [0.3, 1.7, 2.9]) at(OUT + 0.7 + s).then(() => { if (on()) hit(0.55); });
    await at(DARK - 2); if (!on()) return; music.once('siren', { level: 0.5, duck: false }); music.bed('dark', 0.6, 5);
    await at(DARK); if (!on()) return; city.setPower(false); daylight(0.6); cut('night'); hum.wind = 0.8;
    for (const [i, text] of OPENING.gone.entries()) { await at(DARK + 0.6 + i * 1.7); if (!on()) return; ui.cinema.caption(text, null, 'big'); hit(0.45 + i * 0.12); }
    await at(STARS); if (!on()) return; ui.cinema.caption(); const open = air.fall < 0.1 && air.fog < 0.3; cut(open ? 'stars' : 'alone'); daylight(open ? 0.6 : 0.8, open ? 0.75 : 0.8); hum.wind = 0.45; // in snow, rain or fog nobody sees a star
    await at(STARS + 0.6); if (!on()) return; ui.cinema.caption(OPENING.stars);
    await at(YARD - 0.45); if (!on()) return; ui.cinema.black(true); ui.cinema.caption(); audio.setNoise(0);
    await at(YARD); if (!on()) return; daylight(0.55); cut('yard'); ui.cinema.black(false); hum.generator = 0.1; hum.wind = 0.6;
    await pause(1.2); if (!on()) return; audio.squelch();
    for (const text of OPENING.call) {
      await pause(0.35); if (!on()) return; ui.cinema.caption(text, 'Gerti, über Funk', 'call');
      const from = t, heard = await voice.line(text); if (!on()) return; if (!heard) await at(from + 1.2 + text.length * 0.06); if (!on()) return;
    }
    await pause(0.4); if (!on()) return; ui.cinema.caption(); music.once('title', { level: 1 });
    await pause(0.5); if (!on()) return; ui.cinema.title(true);
    await pause(2.6); if (!on()) return; ui.cinema.title(false);
    await pause(0.5); if (on()) finish(true);
  }
  let done: ((seen: boolean) => void) | null = null; // resolves start()
  function finish(seen = false) {
    if (!done) return; const go = done; done = null; run++; waiting = []; city.setPower(false); daylight(1); clearAir(1); sky.dim.clear = 0; torch.intensity = 11; audio.setNoise(null); voice.stop();
    scene.remove(lights!); for (const o of lights!.children as THREE.Points<THREE.BufferGeometry, THREE.Material>[]) { o.geometry.dispose(); o.material.dispose(); } lights = null; ui.cinema.end(); go(seen);
  }
  return {
    get active() { return !!done; }, get ambience() { return hum; }, get time() { return t; },
    /** -> Promise, resolved when the opening is over (true) or skipped (false). */
    start() {
      t = 0; waiting = []; hum = { generator: 0, wind: 0.12, inside: 0 }; street = null; lights = lamps(); scene.add(lights); torch.intensity = 0; planFlight(); ui.cinema.begin();
      return new Promise<boolean>((go) => { done = go; play(++run); });
    },
    /** The view behind the title: a slow swing around the one lit house in the dark city, closer on the page for a new game. */
    behindTitle(dt: number, page: string) {
      titleTime += dt; near += ((page === 'setup' ? 1 : 0) - near) * Math.min(1, dt * 1.6);
      const wide = innerWidth > innerHeight, a = Math.sin(titleTime * 0.045) * mix(0.16, 0.07, near) + mix(0.30, 0.02, near), r = mix(58, 27, near), [p, f] = titleShot(site, a, r, wide ? mix(-19, -8, near) : 0), floor = ground(p.x, p.z);
      look(p.x, Math.max(site.base + mix(15, 6, near), floor + 3), p.z, f.x, site.base + (wide ? mix(6.5, 4.5, near) : mix(-7, 0, near)), f.z); camera.position.copy(eye); camera.quaternion.copy(quat); camera.rotation.setFromQuaternion(quat, 'YXZ');
    },
    skip() { if (done) { music.hush(); finish(); } },
    /** After the player has set the camera. */
    update(dt: number) {
      if (!done) return; t += dt;
      if (shot === 'outage') city.grid.z = 200 + Math.max(0, t - shotAt - 0.3) * 450;
      if (shot === 'outage') { const k = ease((t - shotAt) / 4); daylight(mix(1.15, 0.5, k), mix(0.7, 0.45, k)); }
      if (shot === 'yard') { const s = t - shotAt; daylight(mix(0.55, 1, ease((s - 5) / 14))); sky.dim.clear *= Math.max(0, 1 - dt / 3); torch.intensity = 11 * ease((s - DIVE - DOWN + 3) / 3); hum.generator = mix(0.05, 0.4, ease(s / 12)); }
      if (shot === 'stars') sky.dim.clear = ease((t - shotAt + 0.4) / 2.2);
      const due = waiting.filter((w) => w.when <= t); waiting = waiting.filter((w) => w.when > t); for (const w of due) w.go();
      (shot === 'yard' ? flight : SHOTS[shot!])?.(t - shotAt); camera.position.copy(eye); camera.quaternion.copy(quat); camera.rotation.setFromQuaternion(quat, 'YXZ');
    },
  };
}
