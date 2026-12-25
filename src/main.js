import { createPost, useHdr } from './core/post.js';
import * as THREE from 'three';
import { createRng } from './core/rng.js';
import { createBus } from './core/bus.js';
import { report } from './story/seasons.js';
import { LIVE, climate, setClimate } from './core/climate.js';
import { air, createWeather } from './core/weather.js';
import { dress } from './story/seasons.js';
import { LEVELS, pickQuality } from './core/quality.js';
import { createGuide, createRoomGuide, cityEnv } from './core/guide.js';
import { inside } from './world/city-data.js';
import { createHand } from './world/hand.js';
import { createPlayer } from './core/player.js';
import { createTalk } from './core/talk.js';
import { loadTerrain } from './world/terrain.js';
import { loadCity } from './world/city.js';
import { createSky } from './world/sky.js';
import { createSite } from './world/site.js';
import { createObstacles } from './world/obstacles.js';
import { createScene } from './world/scene.js';
import { createStation } from './world/station.js';
import { createLook } from './world/look.js';
import { PLACES } from './world/places.js';
import { createNetwork } from './radio/network.js';
import { MODES } from './radio/propagation.js';
import { operatorOf } from './radio/operators.js';
import { createAudio } from './audio/audio.js';
import { createRadioSound } from './audio/radio-sound.js';
import { createVoice } from './audio/voice.js';
import { voiceLines } from './audio/voice-lines.js';
import * as day1 from './story/day1-content.js';
import { TALK, DOORS } from './world/talk.js';
import { createDay1 } from './story/day1.js';
import { CONTACTS } from './story/station.js';
import { createMusic } from './audio/music.js';
import { createIncidents } from './story/incidents.js';
import { createOutage } from './story/outage.js';
import { createFallen } from './world/fallen.js';
import { createOpening } from './story/opening.js';
import { createClosing } from './story/closing.js';
import { createProgress } from './story/progress.js';
import { createUI } from './ui/ui.js';

const params = new URLSearchParams(location.search);
const store = { // private mode or blocked storage must not break the game
  get(k) { try { return JSON.parse(localStorage.getItem('cq-' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('cq-' + k, JSON.stringify(v)); } catch { /* not saved */ } },
  drop(k) { try { localStorage.removeItem('cq-' + k); } catch { /* nothing to do */ } },
};
const prefs = store.get('settings') ?? {};
if (!params.has('q') && LEVELS[prefs.quality]) params.set('q', prefs.quality);
setClimate(params.get('season') ?? prefs.season, params.get('weather') ?? prefs.weather);
const LINES = voiceLines({ ...day1, TALK, DOORS, CONTACTS }); // all sentences, before the ones for the season are picked
dress({ dialogs: day1.DIALOGS, requests: day1.REQUESTS, summary: day1.SUMMARY, closing: day1.CLOSING, TALK, DOORS }, climate.season);
const quality = pickQuality(params), bus = createBus(), saved = store.get('save');
let routeOnMap = () => null, operator = operatorOf(params.get('operator') ?? prefs.operator);
const progress = createProgress(bus, store, climate); // hears the end before the end page is drawn
const ui = createUI(bus, { next: () => ({ season: progress.nextSeason(), untried: progress.untried() }), path: () => routeOnMap(), quality: quality.name, muted: !!prefs.muted, music: prefs.music !== false, season: climate.season, weather: climate.weather, operator: operatorOf(params.get('operator') ?? prefs.operator), canContinue: !!saved?.story });
bus.on('settings', (s) => { operator = operatorOf(s.operator); store.set('settings', s); }); // from the start: the menu works while the city loads
ui.setLoading(0);

const mark = params.has('test') ? (n) => console.log('boot', n, Math.round(performance.now())) : () => {};
async function boot() {
  const canvas = document.getElementById('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  useHdr(quality.name !== 'low'); const post = createPost(renderer, quality);
  let ratio = Math.min(devicePixelRatio, quality.pixelRatio, Math.max(1, Math.sqrt(4.2e6 / (innerWidth * innerHeight)))); renderer.setPixelRatio(ratio);
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.15; renderer.autoClear = false; renderer.info.autoReset = false;
  renderer.shadowMap.enabled = quality.shadows; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.12, 6000), ctx = { scene, camera, renderer, quality, bus, rng: createRng(7) };
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); post?.resize(); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 78 : 68; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  mark('start');
  const weather = createWeather({ onChange: (e) => bus.emit('weather', e) }), sky = createSky(ctx), terrain = await loadTerrain(ctx); ctx.heightAt = terrain.heightAt; ui.setLoading(0.15);
  mark('terrain');
  const city = await loadCity(ctx, terrain); ui.setLoading(0.35);
  mark('city');
  const site = createSite(ctx, terrain, city), scenery = await createScene(ctx, { terrain, city, site }); ui.setLoading(0.5);
  mark('scene');
  const look = createLook(ctx, { terrain, city, site, sky });
  const yard = createObstacles(site), player = createPlayer(ctx, { terrain: site.terrain, collide: (p, r) => site.collide(scenery.collide(site.inside > 0.3 ? p : yard.collide(p, r), r), r) }); // houses last: nothing pushes through a wall
  const hand = createHand(ctx, { player, site });
  const talk = createTalk({ player, camera, bus, speaker: scenery.life.speaker }); // who speaks is in view
  const spots = { ...PLACES, leuchtturm: { ...PLACES.leuchtturm, x: site.front.x, z: site.front.z } }; // where people meet, not the middle of the house
  const start = site.world(0.2, 18.5), begin = () => player.place(start.x, start.z, site.yaw + 0.1);
  begin();
  await city.prime(player.pos, (p) => ui.setLoading(0.5 + p * 0.5));

  mark('chunks');
  // Radio: real paths over the real terrain
  const net = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.buildingHeightAt });
  net.addNode({ id: 'leuchtturm', ...site.door, h: 2, modes: ['mesh'] }); // box beside the door
  net.addNode({ id: 'leitstelle', x: PLACES.leitstelle.x, z: PLACES.leitstelle.z, h: city.buildingHeightAt(PLACES.leitstelle.x, PLACES.leitstelle.z) + 8, modes: Object.keys(MODES) });
  const body = () => { const n = net.getNode('player'), p = site.inside > 0.5 ? site.door : player.pos; if (!n || Math.hypot(n.x - p.x, n.z - p.z) > 1.5) net.addNode({ id: 'player', x: p.x, z: p.z, h: 1.6, modes: Object.keys(MODES) }); };
  const story = createDay1({ bus, operator: () => operator, places: spots, spot: () => { const m = scenery.moser(); return m && { x: m.x, z: m.z }; }, playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), hasFocus: () => !!focus(), busy: () => ui.blocked || moving, route: (mode, [a, b]) => { body(); return net.route(a, b, mode); } });
  const audio = createAudio(), sound = createRadioSound(bus, audio); audio.setMuted(!!prefs.muted);
  const voice = createVoice(bus, audio, { lines: LINES });
  const station = createStation({ bus, story, weather, air }); scenery.life.useStation(station);
  const music = createMusic(bus, audio); music.set(prefs.music !== false);
  const outage = createOutage({ bus, sound: (what) => { if (dist(site.front) < 60) audio.genset(what); } });
  const fallen = createFallen(ctx, terrain), incidents = createIncidents({
    world: () => ({ outdoors: site.inside < 0.2, onHill: dist(PLACES.kogel) < 60, wayAhead: guide && way ? way.length : 0, fromHouse: dist(site.front), powered: !outage.on, busy: ui.blocked || moving }),
    act: { seen: (id) => bus.emit('incident', { id }), say: (text) => bus.emit('toast', { text }), weather: (what, seconds) => weather.burst(what, seconds), outage: () => outage.start(), branch() {
      const path = guide?.field.path(player.pos) ?? []; let far = 0; for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], d = Math.hypot(b.x - a.x, b.z - a.z); if ((far += d) > 24 && d > 0.1) { fallen.place(b.x, b.z, (b.x - a.x) / d, (b.z - a.z) / d); audio.crack(); return true; } } return false; } } });
  const opening = createOpening(ctx, { site, city, terrain, sky, audio, music, voice, ui, start }), closing = createClosing(ctx, { site, city, terrain, sky, scenery, audio, music, voice, ui });

  let playing = false, paused = false, nodeUp = false, near = null, promptText = null, saveIn = 3, guide = null, way = null, wayIn = 0, moving = false;
  const reset = () => { closing.reset(); nodeUp = false; incidents.reset(); outage.reset(); fallen.clear(); net.removeNode('kogel'); site.node.visible = false; scenery.reset(); };
  bus.on('node:placed', ({ x, z, yaw = player.yaw }) => { net.addNode({ id: 'kogel', x, z, h: 3, modes: ['mesh'] }); site.placeNode(x + 2.1 * -Math.sin(yaw), z + 2.1 * -Math.cos(yaw)); nodeUp = net.route('leuchtturm', 'leitstelle', 'mesh').ok; });
  bus.on('ui:start', ({ continue: resume }) => {
    audio.unlock(); playing = true; reset(); const s = resume && store.get('save');
    scenery.life.resume(s?.taken); if (climate.weather === LIVE && s?.weather) weather.settle(s.weather); if (s?.player) player.place(s.player.x, s.player.z, s.player.yaw); else begin();
    music.reset();
    if (s && story.restore(s.story)) { station.restore(s.story.contacts ?? []); return; }
    playing = false; opening.start().then(() => { playing = true; begin(); story.start(); });
  });
  bus.on('ui:skip', () => { opening.skip(); closing.skip(); });
  bus.on('closing:start', (e) => { incidents.reset(); outage.reset(); site.setPower(1); begin(); way = guide = null; closing.start(e).then(() => bus.emit('closing:done', {})); });
  bus.on('ui:awake', () => { audio.unlock(); if (!playing && !opening.active) music.bed('dark', 0.34, 4); }); // the first touch on the title: browsers allow sound from here on
  bus.on('ui:restart', () => { store.drop('save'); reset(); begin(); playing = true; story.start(); });
  bus.on('ui:pause', ({ on }) => { paused = on; });
  bus.on('end', () => store.drop('save'));
  bus.on('settings', (s) => {
    audio.setMuted(s.muted); music.set(s.music !== false);
    if (s.quality !== quality.name || s.season !== climate.season || s.weather !== climate.weather) { save(); for (const k of ['q', 'season', 'weather', 'operator']) params.delete(k); location.href = location.pathname + (params.size ? '?' + params : ''); }
  });
  bus.on('player:step', () => audio.step(site.inside > 0.4 || terrain.coverAt(player.pos.x, player.pos.z) === 5 ? 'asphalt' : climate.snow ? 'snow' : 'grass'));
  bus.on('weather:thunder', ({ delay }) => { if (playing || opening.active) audio.thunder(delay); });
  bus.on('weather', (e) => { const text = playing && report(e, climate.season, dist(PLACES.kogel) < 60); if (text) bus.emit('toast', { text }); });
  let shown = null; const showTemp = () => { const text = `${String(weather.temperature).replace('-', '−')} °C`; if (text !== shown) { shown = text; bus.emit('temperature', { text, label: weather.label }); } };
  const save = () => { if (playing && !['intro', 'done'].includes(story.state)) store.set('save', { story: story.snapshot(), player: { x: player.pos.x, z: player.pos.z, yaw: player.yaw }, taken: scenery.life.taken, weather: weather.state }); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); save(); });
  canvas.addEventListener('webglcontextrestored', () => location.reload()); // the save brings the player back
  addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  const dist = (p) => Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
  function focus() { // what the action button does here
    const m = scenery.moser(), own = scenery.focus(player.pos, player.yaw);
    const seen = (p) => { const d = dist(p) || 1; return ((p.x - player.pos.x) * -Math.sin(player.yaw) + (p.z - player.pos.z) * -Math.cos(player.yaw)) / d; };
    const reach = m && dist(m) < 3.4 && (scenery.life.outside() ? site.inside < 0.5 : site.inside > 0.5 && (!own || seen(m) > 0.9)); // not through the wall, and indoors the thing in view comes first
    if (reach && !['intro', 'done'].includes(story.state) && !(story.state === 'arrival' && story.told)) return ['moser', story.state === 'arrival' ? 'Frau Moser Bescheid geben' : 'Mit Frau Moser sprechen'];
    if (!nodeUp && ['climb', 'place', 'send2', 'return', 'dispatch'].includes(story.state) && dist(PLACES.kogel) < 30) return ['kogel', 'Node aufstellen'];
    if (!own && fallen.at && dist(fallen.at) < 3.2 && seen(fallen.at) > 0.4) return ['branch', 'Ast wegziehen'];
    if (outage.on && !outage.asking && (own?.[0] === 'yard:power' || (dist(site.generator) < 2.6 && seen(site.generator) > 0.3))) return ['generator', 'Aggregat prüfen'];
    return outage.on && own?.[0] === 'yard:power' ? null : own; // it does not hum now
  }
  bus.on('player:interact', ({ id }) => { if (id === 'generator') outage.look(); if (id === 'branch') { fallen.pull(); audio.rustle(); bus.emit('toast', { text: 'Der Weg ist wieder frei.' }); } });
  bus.on('input:action', () => { const f = focus(); if (f) bus.emit('player:interact', { id: f[0] }); });
  function sense() {
    const n = Object.values(spots).find((p) => dist(p) < 28)?.id ?? null;
    if (n !== near) { near = n; if (n) bus.emit('player:near', { id: n }); }
    const t = focus()?.[1] ?? null; if (t !== promptText) { promptText = t; bus.emit('prompt', { text: t, id: focus()?.[0] ?? null }); }
  }
  // The way to the current target, over streets and paths and around houses.
  const bump = (x, z) => { if (Math.hypot(x - site.front.x, z - site.front.z) > 26) return false; const q = scenery.collide(yard.collide(site.collide({ x, z }, 0.5), 0.5), 0.5); return Math.hypot(q.x - x, q.z - z) > 0.01; };
  const env = { ...cityEnv(city.data, inside, terrain), bump }, flag = new THREE.Vector3();
  function findWay(dt) {
    const t = ui.target; if (!t) { way = guide = null; return; }
    if ((wayIn -= dt) > 0) return; wayIn = 0.2;
    if (site.inside > 0.5) { // out through the door first, around tables and people
      const free = (x, z) => { const q = site.interior.collide({ x, z }, 0.4); return !q || Math.hypot(q.x - x, q.z - z) < 0.02; }, me = site.local(player.pos.x, player.pos.z), out = createRoomGuide(free, [-11.4, -9.6, 11.4, 0.3], { x: 0, z: 0.3 }).next(me) ?? { x: 0, z: 0.3 };
      wayIn = 0.5; way = { ...(me.z > -1 && Math.abs(me.x) < 0.6 ? site.world(0, 2.5) : site.world(out.x, out.z)), length: dist(t) }; return;
    }
    const goal = city.data.buildingAt(t.x, t.z) && dist(t) > 14 ? site.door : t; // through the door
    if (dist(t) < 14) { way = { ...yard.gate(player.pos, t), length: dist(t) }; return; }
    if (!guide || Math.hypot(guide.goal.x - goal.x, guide.goal.z - goal.z) > 6) guide = { goal: { x: goal.x, z: goal.z }, field: createGuide(env, player.pos, goal) };
    way = guide.field.next(player.pos); if (way) { way.skip = way.length > 150 && !moving; if (dist(site.front) < 30) Object.assign(way, yard.gate(player.pos, way)); } else if (Math.hypot((guide.from ?? player.pos).x - player.pos.x, (guide.from ?? player.pos).z - player.pos.z) > 40) guide = null; else guide.from ??= { x: player.pos.x, z: player.pos.z };
  }
  const pin = () => {
    if (!way || !playing || closing.active) return null; const d = dist(way); flag.set(way.x, terrain.heightAt(way.x, way.z) + (dist(ui.target) < 14 && way.x === ui.target.x ? 2.15 : 1.5), way.z).project(camera);
    return d < 1.6 || flag.z > 1 || Math.abs(flag.x) > 1 || Math.abs(flag.y) > 1 ? null : { x: (flag.x + 1) / 2 * innerWidth, y: (1 - flag.y) / 2 * innerHeight };
  };
  bus.on('travel:skip', () => {
    if (!way?.skip || moving) return; const to = guide.field.before(player.pos, guide.goal.x === PLACES.kogel.x ? 22 : 34), minutes = Math.max(1, Math.round(way.length / 75)); if (!to) return;
    moving = true; ui.fade(`${minutes} Minuten Fußweg später …`, () => {
      const g = guide.goal; player.place(to.x, to.z, Math.atan2(to.x - g.x, to.z - g.z)); story.pass(minutes); moving = false; wayIn = 0; near = null; save();
    });
  });
  const b = terrain.bounds, roads = [];
  for (const c of city.data.chunks.values()) if (Math.hypot(c.ox - PLACES.kogel.x, c.oz + 500 - PLACES.kogel.z) < 3600) for (const r of city.data.read(c).roads) if (r.cls === 0 && r.width >= 5) roads.push(r.pts.map(([x, z]) => ({ x, z })));
  routeOnMap = () => (guide && dist(guide.goal) > 14 ? guide.field.path(player.pos) : null);
  scenery.setWay(() => routeOnMap());
  ui.setMapData({ places: Object.values(spots), bounds: b, heightAt: terrain.heightAt, roads });

  mark('story');
  let last = performance.now(), time = 0, slow = 0, frames = 0, since = last, fps = 0;
  function frame(now) {
    const raw = (now - last) / 1000, dt = Math.min(0.05, raw); last = now; time += dt;
    if (opening.active) { player.update(0); opening.update(Math.min(0.25, raw)); }
    else if (!playing) { player.update(0); opening.behindTitle(Math.min(0.1, raw), ui.titlePage); }
    if (closing.active) { player.update(0); if (!paused) closing.update(Math.min(0.25, raw)); }
    else if (playing && !paused) {
      talk.update(moving ? 0 : dt); player.update(moving ? 0 : dt); if (!ui.blocked || story.state !== 'done') story.update(moving ? 0 : dt); sense(); findWay(dt); if (!moving) incidents.update(dt, story.state); fallen.update(dt); outage.update(dt); site.setPower(outage.level);
      if ((saveIn -= dt) < 0) { saveIn = 5; save(); }
    }
    if (!paused) weather.update(dt, playing); showTemp(); scenery.update(dt, time, player.pos, story.state); city.update(dt, time, player.pos); sky.update(dt, time, player.pos); site.update(dt, time, player.pos); look.update(dt, time, player.pos);
    const g = dist(site.front), hush = site.inside; if (playing) music.update(paused ? 0 : dt, closing.active ? 'done' : story.state, { outdoors: hush < 0.3, quiet: !audio.speaking && !paused }); const sound = { rain: climate.snow ? 0 : air.fall, hail: air.hail, crickets: climate.season === 'summer' ? Math.max(0, 1 - air.fall * 4) * (1 - 0.7 * air.wind) : 0 }, gale = 0.55 + 1.1 * air.wind; audio.ambience(opening.active || closing.active ? { ...sound, ...(opening.active ? opening : closing).ambience } : { ...sound, generator: outage.level * Math.max(0, 1 - g / 70) ** 1.6 * (1 - 0.6 * hush), wind: gale * (0.35 + Math.min(0.5, player.pos.y / 160)) * (1 - 0.8 * hush), inside: hush });
    ui.update({ player: { x: player.pos.x, z: player.pos.z, heading: -player.yaw }, way, marker: pin() });
    hand.update(paused ? 0 : dt, { active: playing && !paused && !opening.active && !closing.active && story.state !== 'done', blocked: ui.blocked });
    renderer.info.reset(); post?.begin(); renderer.clear(); sky.renderBack(renderer); renderer.render(scene, camera); post?.end();
    frames++; if (now - since > 1000) { fps = (frames * 1000) / (now - since); frames = 0; since = now; slow = fps < 27 ? slow + 1 : 0; if (slow > 3 && ratio > 0.7 && !document.hidden) { ratio = Math.max(0.7, ratio * 0.85); renderer.setPixelRatio(ratio); resize(); slow = 0; } }
  }
  post?.begin(); await renderer.compileAsync(scene, camera).catch(() => {}); renderer.setRenderTarget(null);
  mark('shaders');
  if (params.has('cam')) { const [x, z, yaw, pitch, up] = params.get('cam').split(',').map(Number); player.place(x, z, yaw); bus.emit('input:look', { dx: 0, dy: -(pitch || 0) / 0.0024 }); player.pos.y += (up || 1.7) - 1.7; }
  renderer.setAnimationLoop(frame); ui.setLoading(1); mark('ready'); music.preload().then(() => voice.preload());
  if (params.has('test')) window.__cq = { ready: true, info: renderer.info.memory, bus, player, story, ui, get way() { return way; }, site, scenery, net, city, terrain, PLACES, audio, music, opening, closing, progress, climate, weather, incidents, outage, fallen, air, flash: () => sky.flash, get stats() { const r = renderer.info.render; return { fps: +fps.toFixed(1), calls: r.calls, tris: r.triangles, ratio, state: story.state, x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) }; } };
}
boot().catch((e) => { console.error(e); ui.setLoading(0, 'Das Spiel konnte nicht geladen werden. Der Browser braucht WebGL 2 und eine Verbindung.'); });
