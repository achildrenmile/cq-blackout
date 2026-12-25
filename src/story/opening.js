import { SEASONS, blackoutTime, climate } from '../core/climate.js';
import * as THREE from 'three';
import { OPENING } from './day1-content.js';
// The opening: the last evening with light, the moment it goes, and Gerti calling into the dark.
// One take on the real city. The camera ends where the player stands, so the game goes on without a cut.
const STREET = 7.6, OUT = 12.6, DARK = 19.2, YARD = 27.6; // seconds at which the shots begin
const ease = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;

export function createOpening(ctx, { site, city, terrain, sky, audio, music, voice, ui, start }) {
  const { scene, camera } = ctx, eye = new THREE.Vector3(), aim = new THREE.Vector3(), quat = new THREE.Quaternion(), m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  let t = 0, shot = null, shotAt = 0, waiting = [], lights = null, street = null, run = 0, hum = { generator: 0, wind: 0.1, inside: 0 }, hemi = 0, moon = 0, haze = 0;
  const daylight = (k, m = k) => { sky.hemi.intensity = hemi * k; sky.moon.intensity = moon * m; }; // the night gets darker when the lamps are gone
  const ground = (x, z) => terrain.heightAt(x, z);

  // Street lamps in light: a point in the lamp head and a pool on the snow. They fail with the houses around them.
  function lamps() {
    const list = city.props.lampList().filter((l) => Math.hypot(l.x - site.front.x, l.z - site.front.z) < ctx.quality.viewDistance), n = list.length, g = new THREE.Group(), grid = { value: city.grid };
    const at = new Float32Array(n * 3), pool = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), low = new Float32Array(n * 3), out = (l) => [l.x + Math.sin(l.a) * 1.1, l.z + Math.cos(l.a) * 1.1];
    list.forEach((l, i) => { const [x, z] = out(l); at.set([x, l.y + 6.1, z], i * 3); low.set([x, ground(x, z) + 0.16, z], i * 3); });
    const alive = 'uniform vec4 grid; float alive(vec2 p){ return grid.w * step(grid.z, distance(p, grid.xy) * (0.75 + 0.5 * fract(p.x * 0.137 + p.y * 0.071))); }', add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(at, 3));
    const heads = new THREE.Points(pg, new THREE.ShaderMaterial({ ...add, uniforms: { grid, px: { value: ctx.renderer.getPixelRatio() * innerHeight / 700 } },
      vertexShader: `${alive} uniform float px; varying float a; void main(){ vec4 v = viewMatrix * vec4(position, 1.0); a = alive(position.xz) * exp(v.z * 0.0016); gl_PointSize = a > 0.0 ? px * clamp(900.0 / -v.z, 5.0, 90.0) : 0.0; gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying float a; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.72, 0.40) * a * (exp(-r * r * 30.0) * 1.6 + 0.55 * pow(max(0.0, 1.0 - r), 3.0)), 1.0); }' }));
    pool.setAttribute('position', quad.attributes.position); pool.setIndex(quad.index); pool.setAttribute('at', new THREE.InstancedBufferAttribute(low, 3)); pool.instanceCount = n;
    const pools = new THREE.Mesh(pool, new THREE.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { grid },
      vertexShader: `${alive} attribute vec3 at; varying vec2 u; varying float a; void main(){ u = position.xz * 2.0; vec3 p = at + position * 30.0; vec4 v = viewMatrix * vec4(p, 1.0); a = alive(at.xz) * exp(v.z * 0.0016); gl_Position = projectionMatrix * v; }`,
      fragmentShader: 'varying vec2 u; varying float a; void main(){ float r = length(u); gl_FragColor = vec4(vec3(1.0, 0.66, 0.34) * a * 0.85 * pow(max(0.0, 1.0 - r), 1.8), 1.0); }' }));
    for (const o of [pools, heads]) { o.frustumCulled = false; o.renderOrder = 4; g.add(o); }
    // A street to stand in: the lamp with the most lamps ahead of it.
    for (const l of list) { const d = Math.hypot(l.x - site.front.x, l.z - site.front.z); if (d < 110 || d > 420) continue; for (const s of [1, -1]) { const h = l.a + s * Math.PI / 2, dx = Math.sin(h), dz = Math.cos(h); let k = 0; for (const o of list) { const x = o.x - l.x, z = o.z - l.z, f = x * dx + z * dz; if (f > 5 && f < 240 && Math.abs(x * dz - z * dx) < 9) k++; } if (!street || k > street.k) street = { k, dx, dz, x: l.x + Math.sin(l.a) * 4.6, z: l.z + Math.cos(l.a) * 4.6 }; } }
    return g;
  }
  const look = (x, y, z, tx, ty, tz) => { eye.set(x, y, z); aim.set(tx, ty, tz); quat.setFromRotationMatrix(m4.lookAt(eye, aim, up)); };
  const clearAir = (k) => { if (scene.fog) scene.fog.density = haze * k; }; // from above the city has to be seen through any fog
  const roofs = (k) => { const c = site.front, y = ground(c.x + 90, c.z); look(c.x + mix(50, 128, k), y + mix(46, 33, ease(k)), c.z + mix(34, 6, k), c.x + 420, y + mix(2, 8, k), c.z + mix(-20, 60, k)); };
  const inStreet = (k, far) => { const s = street ?? { x: start.x, z: start.z, dx: 0, dz: 1 }, a = far + k * 7, x = s.x + s.dx * a, z = s.z + s.dz * a, y = ground(x, z); look(x, y + 1.75, z, x + s.dx * 40, y + 4.4, z + s.dz * 40); };
  const yard = (k) => { const q = ease(k), side = Math.sin(q * Math.PI) * 5, p = site.world(mix(-15, 0.2, q) - side, mix(37, 18.5, q)), f = site.world(mix(-1, 0.2, q), 0), y0 = ground(p.x, p.z); look(p.x, y0 + mix(7.5, 1.68, q), p.z, f.x, mix(site.base + 2.5, y0 + 1.68, ease(k * 1.15 - 0.15)), f.z); };
  const SHOTS = { roofs: (s) => roofs(s / 14), street: (s) => inStreet(s / 9, 0), outage: (s) => roofs(0.42 + s / 14), night: (s) => inStreet(s / 9, 5), yard: (s) => yard(s / 21) };

  const cut = (name) => { shot = name; shotAt = t; const thick = climate.fog || (climate.snow && climate.storm); clearAir(thick && (name === 'roofs' || name === 'outage') ? 0.12 : 1); };
  const at = (when) => new Promise((go) => waiting.push({ when, go }));
  const pause = (s) => at(t + s);
  async function play(mine) {
    const on = () => mine === run, hit = (level) => music.once('hit', { level });
    city.setPower(true); daylight(1.15, 0.7); cut('roofs'); ui.cinema.black(false);
    music.once('before', { level: 0.95 });
    await at(1.2); if (!on()) return; ui.cinema.caption(`Klagenfurt, ${SEASONS[climate.season].month}`, `${blackoutTime()} Uhr`);
    await at(5.0); if (!on()) return; ui.cinema.caption(OPENING.evening);
    await at(STREET); if (!on()) return; cut('street');
    await at(10.2); if (!on()) return; ui.cinema.caption();
    for (const [when, w] of [[11.2, 0.25], [11.35, 1], [11.75, 0.1], [11.95, 0.75], [12.3, 0]]) { await at(when); if (!on()) return; city.setPower(true); city.grid.w = w; if (!w) hit(0.7); }
    hum.wind = 0.35;
    await at(OUT + 0.7); if (!on()) return; cut('outage'); city.setPower(true, site.front.x + 1150, site.front.z + 100, 200);
    for (const s of [0.3, 1.7, 2.9]) at(OUT + 0.7 + s).then(() => { if (on()) hit(0.55); });
    await at(DARK - 2); if (!on()) return; music.once('siren', { level: 0.5, duck: false }); music.bed('dark', 0.6, 5);
    await at(DARK); if (!on()) return; city.setPower(false); daylight(0.45); cut('night'); hum.wind = 0.8;
    for (const [i, text] of OPENING.gone.entries()) { await at(DARK + 1 + i * 2.2); if (!on()) return; ui.cinema.caption(text, null, 'big'); hit(0.45 + i * 0.12); }
    await at(YARD - 0.8); if (!on()) return; ui.cinema.black(true); ui.cinema.caption(); audio.setNoise(0);
    await at(YARD); if (!on()) return; daylight(0.8); cut('yard'); ui.cinema.black(false); hum.generator = 0.35; hum.wind = 0.5;
    await pause(1.8); if (!on()) return; audio.squelch();
    for (const text of OPENING.call) {
      await pause(0.5); if (!on()) return; ui.cinema.caption(text, 'Gerti, über Funk', 'call');
      const from = t, heard = await voice.line(text); if (!on()) return; if (!heard) await at(from + 1.2 + text.length * 0.06); if (!on()) return;
    }
    await pause(0.4); if (!on()) return; ui.cinema.caption(); music.once('title', { level: 1 });
    await pause(2.2); if (!on()) return; ui.cinema.title(true);
    await pause(4.6); if (!on()) return; ui.cinema.title(false);
    await pause(1.1); if (on()) finish();
  }
  let done = null; // resolves start()
  function finish() {
    if (!done) return; const go = done; done = null; run++; waiting = []; city.setPower(false); daylight(1); clearAir(1); audio.setNoise(null); voice.stop();
    scene.remove(lights); for (const o of lights.children) { o.geometry.dispose(); o.material.dispose(); } lights = null; ui.cinema.end(); go();
  }
  return {
    get active() { return !!done; }, get ambience() { return hum; }, get time() { return t; },
    /** -> Promise, resolved when the opening is over or skipped. */
    start() {
      t = 0; waiting = []; haze = scene.fog?.density ?? 0; hemi = sky.hemi.intensity; moon = sky.moon.intensity; hum = { generator: 0, wind: 0.12, inside: 0 }; street = null; lights = lamps(); scene.add(lights); ui.cinema.begin();
      return new Promise((go) => { done = go; play(++run); });
    },
    skip() { if (done) { music.hush(); finish(); } },
    /** After the player has set the camera. */
    update(dt) {
      if (!done) return; t += dt;
      if (shot === 'outage') city.grid.z = 200 + Math.max(0, t - shotAt - 0.3) * 330;
      if (shot === 'outage') { const k = ease((t - shotAt) / 5); daylight(mix(1.15, 0.5, k), mix(0.7, 0.45, k)); }
      if (shot === 'yard') daylight(mix(0.6, 1, ease((t - shotAt) / 18)));
      const due = waiting.filter((w) => w.when <= t); waiting = waiting.filter((w) => w.when > t); for (const w of due) w.go();
      SHOTS[shot]?.(t - shotAt); camera.position.copy(eye); camera.quaternion.copy(quat); camera.rotation.setFromQuaternion(quat, 'YXZ');
    },
  };
}
