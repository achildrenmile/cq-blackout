import * as THREE from 'three';
import { createRng } from './core/rng.js';
import { createBus } from './core/bus.js';
import { LEVELS, pickQuality } from './core/quality.js';
import { createPlayer } from './core/player.js';
import { loadTerrain } from './world/terrain.js';
import { loadCity } from './world/city.js';
import { createSky } from './world/sky.js';
import { createSite } from './world/site.js';
import { createScene } from './world/scene.js';
import { createLook } from './world/look.js';
import { PLACES } from './world/places.js';
import { createNetwork } from './radio/network.js';
import { createAudio } from './audio/audio.js';
import { createRadioSound } from './audio/radio-sound.js';
import { createVoice } from './audio/voice.js';
import { voiceLines } from './audio/voice-lines.js';
import * as day1 from './story/day1-content.js';
import { TALK, DOORS } from './world/talk.js';
import { createDay1 } from './story/day1.js';
import { createUI } from './ui/ui.js';

const params = new URLSearchParams(location.search);
const store = { // private mode or blocked storage must not break the game
  get(k) { try { return JSON.parse(localStorage.getItem('cq-' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('cq-' + k, JSON.stringify(v)); } catch { /* not saved */ } },
  drop(k) { try { localStorage.removeItem('cq-' + k); } catch { /* nothing to do */ } },
};
const prefs = store.get('settings') ?? {};
if (!params.has('q') && LEVELS[prefs.quality]) params.set('q', prefs.quality);
const quality = pickQuality(params), bus = createBus(), saved = store.get('save');
const ui = createUI(bus, { quality: quality.name, muted: !!prefs.muted, canContinue: !!saved?.story });
ui.setLoading(0);

const mark = params.has('test') ? (n) => console.log('boot', n, Math.round(performance.now())) : () => {};
async function boot() {
  const canvas = document.getElementById('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: quality.name !== 'low', powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio, quality.pixelRatio); renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.autoClear = false; renderer.info.autoReset = false;
  renderer.shadowMap.enabled = quality.shadows; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.12, 6000), ctx = { scene, camera, renderer, quality, bus, rng: createRng(7) };
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 78 : 68; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  mark('start');
  const sky = createSky(ctx), terrain = await loadTerrain(ctx); ui.setLoading(0.15);
  mark('terrain');
  const city = await loadCity(ctx, terrain); ui.setLoading(0.35);
  mark('city');
  const site = createSite(ctx, terrain, city), scenery = await createScene(ctx, { terrain, city, site }); ui.setLoading(0.5);
  mark('scene');
  const look = createLook(ctx, { terrain, city, site, sky });
  const player = createPlayer(ctx, { terrain: site.terrain, collide: (p, r) => scenery.collide(site.collide(p, r), r) });
  const start = site.world(3, 18), begin = () => player.place(start.x, start.z, site.yaw + 0.1);
  begin();
  await city.prime(player.pos, (p) => ui.setLoading(0.5 + p * 0.5));

  mark('chunks');
  // Radio: real paths over the real terrain
  const net = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.buildingHeightAt });
  net.addNode({ id: 'leuchtturm', ...site.door, h: 2, modes: ['mesh'] }); // box beside the door
  net.addNode({ id: 'leitstelle', x: PLACES.leitstelle.x, z: PLACES.leitstelle.z, h: city.buildingHeightAt(PLACES.leitstelle.x, PLACES.leitstelle.z) + 8 });
  const body = () => { const n = net.getNode('player'), p = site.inside > 0.5 ? site.door : player.pos; if (!n || Math.hypot(n.x - p.x, n.z - p.z) > 1.5) net.addNode({ id: 'player', x: p.x, z: p.z, h: 1.6 }); };
  const story = createDay1({ bus, places: PLACES, playerPos: () => ({ x: player.pos.x, z: player.pos.z }), hasFocus: () => !!focus(), helpReady: () => scenery.helpReady('insulin'), route: (mode, [a, b]) => { body(); return net.route(a, b, mode); } });
  const audio = createAudio(), sound = createRadioSound(bus, audio); audio.setMuted(!!prefs.muted);
  const voice = createVoice(bus, audio, { lines: voiceLines({ ...day1, TALK, DOORS }) });

  let playing = false, paused = false, nodeUp = false, near = null, promptText = null, saveIn = 3;
  const reset = () => { nodeUp = false; net.removeNode('kreuzbergl'); site.node.visible = false; scenery.reset(); };
  bus.on('node:placed', ({ x, z }) => { net.addNode({ id: 'kreuzbergl', x, z, h: 3, modes: ['mesh'] }); site.placeNode(x + 2.1 * -Math.sin(player.yaw), z + 2.1 * -Math.cos(player.yaw)); nodeUp = net.route('leuchtturm', 'leitstelle', 'mesh').ok; });
  bus.on('ui:start', ({ continue: resume }) => {
    audio.unlock(); playing = true; reset(); const s = resume && store.get('save');
    if (s?.player) player.place(s.player.x, s.player.z, s.player.yaw); else begin();
    if (!s || !story.restore(s.story)) story.start();
  });
  bus.on('ui:restart', () => { store.drop('save'); reset(); begin(); playing = true; story.start(); });
  bus.on('ui:pause', ({ on }) => { paused = on; });
  bus.on('end', () => store.drop('save'));
  bus.on('settings', (s) => {
    store.set('settings', s); audio.setMuted(s.muted);
    if (s.quality !== quality.name) { save(); params.delete('q'); location.href = location.pathname + (params.size ? '?' + params : ''); }
  });
  bus.on('player:step', () => audio.step(site.inside > 0.4 || terrain.coverAt(player.pos.x, player.pos.z) === 5 ? 'asphalt' : 'snow'));
  const save = () => { if (playing && !['intro', 'done'].includes(story.state)) store.set('save', { story: story.snapshot(), player: { x: player.pos.x, z: player.pos.z, yaw: player.yaw } }); };
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  const dist = (p) => Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
  function focus() { // what the action button does here
    const m = scenery.moser(), own = scenery.focus(player.pos, player.yaw);
    if (m && dist(m) < 3.4 && !['intro', 'arrival', 'done'].includes(story.state)) return ['moser', 'Mit Frau Moser sprechen'];
    if (!nodeUp && ['climb', 'place', 'send2', 'return', 'dispatch'].includes(story.state) && dist(PLACES.kreuzbergl) < 30) return ['kreuzbergl', 'Node aufstellen'];
    return own;
  }
  bus.on('input:action', () => { const f = focus(); if (f) bus.emit('player:interact', { id: f[0] }); });
  function sense() {
    const n = Object.values(PLACES).find((p) => dist(p) < 32)?.id ?? null;
    if (n !== near) { near = n; if (n) bus.emit('player:near', { id: n }); }
    const t = focus()?.[1] ?? null; if (t !== promptText) { promptText = t; bus.emit('prompt', { text: t }); }
  }
  const b = terrain.bounds, roads = [];
  for (const c of city.data.chunks.values()) if (Math.hypot(c.ox - PLACES.kreuzbergl.x, c.oz + 500 - PLACES.kreuzbergl.z) < 3600) for (const r of city.data.read(c).roads) if (r.cls === 0 && r.width >= 5) roads.push(r.pts.map(([x, z]) => ({ x, z })));
  ui.setMapData({ places: Object.values(PLACES), bounds: b, heightAt: terrain.heightAt, roads });

  mark('story');
  let last = performance.now(), time = 0, slow = 0, frames = 0, since = last, fps = 0;
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; time += dt;
    if (!playing) { player.update(0); bus.emit('input:look', { dx: Math.sin(time * 0.12) * 0.05, dy: 0 }); } // slow drift behind the title
    if (playing && !paused) {
      player.update(dt); if (!ui.blocked || story.state !== 'done') story.update(dt); sense();
      if ((saveIn -= dt) < 0) { saveIn = 5; save(); }
    }
    scenery.update(dt, time, player.pos, story.state); city.update(dt, time, player.pos); sky.update(dt, time, player.pos); site.update(dt, time, player.pos); look.update(dt, time, player.pos);
    const g = dist(site.front), hush = site.inside; audio.ambience({ generator: Math.max(0, 1 - g / 70) ** 1.6 * (1 - 0.6 * hush), wind: (0.35 + Math.min(0.5, player.pos.y / 160)) * (1 - 0.8 * hush), inside: hush });
    ui.update({ player: { x: player.pos.x, z: player.pos.z, heading: -player.yaw } });
    renderer.info.reset(); renderer.clear(); sky.renderBack(renderer); renderer.render(scene, camera);
    frames++; if (now - since > 1000) { fps = (frames * 1000) / (now - since); frames = 0; since = now; slow = fps < 27 ? slow + 1 : 0; if (slow > 3 && ratio > 0.7 && !document.hidden) { ratio = Math.max(0.7, ratio * 0.85); renderer.setPixelRatio(ratio); resize(); slow = 0; } }
  }
  await renderer.compileAsync(scene, camera).catch(() => {});
  mark('shaders');
  if (params.has('cam')) { const [x, z, yaw, pitch, up] = params.get('cam').split(',').map(Number); player.place(x, z, yaw); bus.emit('input:look', { dx: 0, dy: -(pitch || 0) / 0.0024 }); player.pos.y += (up || 1.7) - 1.7; }
  renderer.setAnimationLoop(frame); ui.setLoading(1); mark('ready'); voice.preload();
  if (params.has('test')) window.__cq = { ready: true, bus, player, story, ui, site, scenery, net, city, terrain, PLACES, audio, get stats() { const r = renderer.info.render; return { fps: +fps.toFixed(1), calls: r.calls, tris: r.triangles, ratio, state: story.state, x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) }; } };
}
boot().catch((e) => { console.error(e); ui.setLoading(0, 'Das Spiel konnte nicht geladen werden. Der Browser braucht WebGL 2 und eine Verbindung.'); });
