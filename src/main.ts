import { preloadPeople } from './people/early.ts';
import { prepareInterior } from './world/interior.ts';
import { createPace } from './core/pace.ts';
import { createPost, useHdr } from './core/post.ts';
import { reveal } from './core/poster.ts';
import { compileAhead, warmUp } from './core/warm.ts';
import * as THREE from 'three';
import type { Context } from './core/context.ts';
import type { BuildStep, LogbookRow, Point, Seek, Settings, Stand, Summary, WeatherId, Work } from './core/events.ts';
import type { ModeId } from './radio/propagation.ts';
import type { Box, Pt } from './world/city-data.ts';
import { createRng } from './core/rng.ts';
import { createBus } from './core/bus.ts';
import { report } from './story/seasons.ts';
import { LIVE, SEASONS, bySeason, climate, clockText, setClimate } from './core/climate.ts';
import { air, createWeather } from './core/weather.ts';
import { dress } from './story/seasons.ts';
import { LEVELS, pickQuality, type QualityName } from './core/quality.ts';
import { createGuide, createRoomGuide, cityEnv } from './core/guide.ts';
import { inside } from './world/city-data.ts';
import { createHand } from './world/hand.ts';
import { createPlayer } from './core/player.ts';
import { createTalk, ease, type Spring } from './core/talk.ts';
import { startCrew } from './world/crew.ts';
import { loadTerrain } from './world/terrain.ts';
import { loadCity } from './world/city.ts';
import { loadLook, lookReady } from './world/look-materials.ts';
import { createFoliage } from './world/foliage.ts';
import { createSky } from './world/sky.ts';
import type { Day2World } from './world/day2-world.ts';
import { createSite } from './world/site.ts';
import { createObstacles, createYardGuide } from './world/obstacles.ts';
import { createScene } from './world/scene.ts';
import { createStation } from './world/station.ts';
import { createLook } from './world/look.ts';
import { CALLERS, GERTI, PLACES, WAYSIDE } from './world/places.ts';
import { createLookout } from './world/lookout.ts';
import { createHearing } from './radio/hearing.ts';
import { createNetwork } from './radio/network.ts';
import { MODES } from './radio/propagation.ts';
import { operatorOf } from './radio/operators.ts';
import { createAudio } from './audio/audio.ts';
import { createRadioSound } from './audio/radio-sound.ts';
import { createVoice } from './audio/voice.ts';
import { createReceiverSound } from './audio/receiver-sound.ts';
import { approach } from './world/routes.ts';
import { voiceLines } from './audio/voice-lines.ts';
import { day2Lines } from './audio/day2-lines.ts';
import { DAY2, DAY3, SHELF, TRIAL } from './core/flags.ts';
import { day3Lines } from './audio/day3-lines.ts';
import { sayingLines } from './audio/saying-lines.ts';
import { createToday3, goesOn3, morning3, title3, type SavedDay3, type Today3 } from './day3-day.ts';
import { afterDayTwo, isPart3, memory3From, memory3Of, overnight } from './story/day3-memory.ts';
import { choseTwo, inDay3, oneChoice, type OldSettings } from './story/day3-saves.ts';
import { createDay2Sound } from './audio/day2-cues.ts';
import { createDay3Sound } from './audio/day3-cues.ts';
import type { Last } from './day2-stage.ts';
import { byAir, createToday, goesOn, type SavedDay, type Today } from './day2-day.ts';
import { memoryFrom } from './story/day2-memory.ts';
import { isPart, type Result } from './story/day2-whole.ts';
import { MORNING, WAKE_UP } from './story/day2-content.ts';
import type { Case } from './story/types.ts';
import * as day1 from './story/day1-content.ts';
import { TALK, DOORS } from './world/talk.ts';
import { createDay1, type Day, type SavedState } from './story/day1.ts';
import { draw as drawCases, versions } from './story/draw.ts';
import type { Draw } from './story/draw.ts';
import { CONTACTS } from './story/station.ts';
import { createMusic } from './audio/music.ts';
import { volumesOf } from './audio/volume.ts';
import { createIncidents, weatherLine } from './story/incidents.ts';
import { createOutage } from './story/outage.ts';
import { createAsides } from './story/asides.ts';
import { createSayWindow } from './story/say-window.ts';
import { createMoments, woodSpot, type Meeting, type Plan } from './story/moments.ts';
import { createStage } from './world/moment-stage.ts';
import { createFallen } from './world/fallen.ts';
import { createOpening, titleViews } from './story/opening.ts';
import { createClosing } from './story/closing.ts';
import { createProgress, type Kept } from './story/progress.ts';
import { createLogbook } from './radio/logbook.ts';
import { CALLS } from './radio/callsigns.ts';
import { createUI, type Way } from './ui/ui.ts';
import { NAMES as STREETS } from './world/street-names.ts';
import { createSwitch } from './speech/switch.ts';

/** What the browser keeps, each under a name of its own. It may be old, or somebody has changed it: whoever reads it looks first. */
type Shelf = {
  settings: OldSettings; progress: Kept; name: string; hints: Record<string, number | boolean | undefined>; way: Plan; draw: Partial<Draw>; view: { key: string; src: FileReader['result'] };
  save: { story: SavedState; player?: Point & { yaw: number }; taken?: boolean; weather?: WeatherId; moments?: Parameters<Moments['restore']>[0]; logbook?: LogbookRow[] };
  /** Day two: the save, and what is known about the evening before. */ save2: { story: SavedDay; weather?: WeatherId; player?: Point & { yaw: number }; logbook?: LogbookRow[] }; last: Last;
  /** Day three: the save, and what day two has handed on. */ save3: { story: SavedDay3; weather?: WeatherId; player?: Point & { yaw: number }; logbook?: LogbookRow[] }; two: Result; /** Day two was there before this version, which keeps its result: it may have been played. */ early2: boolean;
};
type Moments = ReturnType<typeof createMoments>;
/** The way on foot. goal: what the pin stands on, if that is not the next step. */
type Walk = Way & { goal?: Point };
/** The field of ways to one target. from: where the player stood when no way was found. */
type Guide = { goal: Point; field: ReturnType<typeof createGuide>; from?: Point };
/** The node while it is put up. k: how far it has grown; hold: how far this step is; turn, look: the head of the player turns to the view. */
type Raised = Point & { yaw: number; k: number; lean: number; hands: number; turn: Spring; look: Spring; to: number; step?: BuildStep; hold?: number };
/** Written into the page by tools/speech.ts, null without the models. */
declare const __SPEECH__: object | null;
declare global { interface Window { /** The inside of the game, only with ?test. */ __cq: { ready: boolean; story: Day; [part: string]: unknown } } }
const params = new URLSearchParams(location.search);
const store = { // private mode or blocked storage must not break the game
  get<K extends keyof Shelf>(k: K): Shelf[K] | null { try { return JSON.parse(localStorage.getItem(SHELF + k)!); } catch { return null; } },
  set<K extends keyof Shelf>(k: K, v: Shelf[K]) { try { localStorage.setItem(SHELF + k, JSON.stringify(v)); } catch { /* not saved */ } },
  drop(k: keyof Shelf) { try { localStorage.removeItem(SHELF + k); } catch { /* nothing to do */ } },
};
/** The mark that day two leaves when the player goes straight on. Only for this tab, and only once. */
function passage(what: 'set' | 'take') { try { const was = !!sessionStorage.getItem(`${SHELF}onward`); if (what === 'set') sessionStorage.setItem(`${SHELF}onward`, '1'); else sessionStorage.removeItem(`${SHELF}onward`); return was; } catch { return false; } }
const kept = store.get('settings') ?? {}; if (DAY3 && store.get('early2') === null) store.set('early2', choseTwo(kept, store.get('save2')));
const prefs = oneChoice(kept, goesOn(store.get('save2')?.story) || goesOn3(store.get('save3')?.story)), loud = volumesOf(prefs); if (kept.firstSeason || kept.firstWeather) store.set('settings', prefs);
if (!params.has('q') && LEVELS[prefs.quality as QualityName]) params.set('q', prefs.quality!);
setClimate(params.get('season') ?? prefs.season, params.get('weather') ?? prefs.weather);
const wish = +(params.get('day') ?? prefs.day ?? 1), third = DAY3 && wish === 3, second = DAY2 && (wish === 2 || third) /* the third day is played like the second, by the same code */; // season and weather are the chosen ones on every day, only the clock begins elsewhere
if (DAY2 && second) climate.start = bySeason(MORNING);
if (DAY3 && third) climate.start = morning3();
const onward = DAY3 && third && passage('take'); // straight on from the end of day two: the page was loaded again for the new day and begins by itself
const LINES = voiceLines({ ...day1, TALK, DOORS, CONTACTS }); // all sentences, before the ones for the season are picked
dress({ dialogs: day1.DIALOGS, requests: day1.REQUESTS, summary: day1.SUMMARY, closing: day1.CLOSING, TALK, DOORS }, climate.season);
declare const __TRIAL__: boolean; // the value itself: with TRIAL the build would still write out files that nobody loads
const quality = pickQuality(params), bus = createBus(), saved = store.get(DAY3 && third ? 'save3' : DAY2 && second ? 'save2' : 'save'); if (DAY2 && second) LINES.push(...day2Lines()); if (DAY3 && third) LINES.push(...day3Lines()); if (DAY2 && second) LINES.push(...sayingLines());
let routeOnMap: () => Point[] | null = () => null, linked = () => false, operator = operatorOf(params.get('operator') ?? prefs.operator);
const progress = createProgress(bus, store, climate); // hears the end before the end page is drawn
let logbook: ReturnType<typeof createLogbook> | null = null, weatherNow: () => { label: string; temperature: number } = () => null!; // both from boot() on
const keep = { // for the card at the end; a typed name stays in this browser
  logbook: () => logbook?.rows ?? [], collection: () => progress.collection(), evening: (summary: Summary) => ({ rows: [...(logbook?.rows ?? [])], summary, season: SEASONS[climate.season], from: clockText(climate.start), weather: weatherNow(), places: Object.values(PLACES) }),
  name: { invented: (who: string) => (who === 'ham' ? CALLS.player : day1.NAMES.player), get: () => store.get('name'), set: (text: string) => (text ? store.set('name', text) : store.drop('name')) },
};
const speech = __SPEECH__ ? createSwitch(bus, { streets: STREETS, request: (id) => (today ? today.story : story)?.script.REQUESTS[id] }) : null; let story: Day = null!, today: Today | Today3 | null = null, day3: Today3 | null = null; // the player says the message himself, a test
const ui = createUI(bus, { ...keep, speech: !!__SPEECH__, speak: !!prefs.speak, next: () => ({ season: progress.nextSeason(), untried: progress.untried() }), path: () => routeOnMap(), linked: () => linked(), quality: quality.name, ...loud, minimap: prefs.minimap !== false, hints: prefs.hints !== false, learned: store.get('hints') ?? {}, saveLearned: (l) => store.set('hints', l), season: climate.season, weather: climate.weather, ...(DAY2 ? { day: DAY3 && third ? 3 : second ? 2 : 1, waits: (day: 1 | 2 | 3) => (DAY3 && day === 3 ? goesOn3(store.get('save3')?.story) : day === 2 ? goesOn(store.get('save2')?.story) : !!store.get('save')?.story) } : {}), operator: operatorOf(params.get('operator') ?? prefs.operator), canContinue: DAY3 && third ? goesOn3(saved?.story) : DAY2 && second ? goesOn(saved?.story) : !!saved?.story });
bus.on('settings', (s) => { operator = operatorOf(s.operator); store.set('settings', s); }); // from the start: the menu works while the city loads
ui.setLoading(0); if (DAY3 && onward) ui.startSoon?.(); if (prefs.speak) speech?.resume(); // loaded once before

const mark = (n: string) => performance.mark(n), test = params.has('test');
const breathe = () => new Promise<void>((go) => setTimeout(go)); // lets the menu react between two pieces of work
const audio = createAudio({ onState: () => soundWaits() }), music = createMusic(bus, audio); audio.setVolume(loud.volume, loud.musicVolume); music.set(loud.musicVolume > 0);
let playing = false, opening: ReturnType<typeof createOpening> = null!, save = () => {};
const wakeUp = () => { audio.unlock(); if (!playing && !opening?.active) music.bed('dark', 0.34, 1.5); };
let sayWaits: ReturnType<typeof setTimeout> | undefined; const waits = () => audio.waiting && !audio.muted, soundWaits = () => { clearTimeout(sayWaits); if (waits()) sayWaits = setTimeout(() => ui.soundWaits(waits()), 700); else ui.soundWaits(false); }; // often it comes by itself
bus.on('ui:awake', wakeUp); // the first touch on the title: browsers allow sound from here on
bus.on('settings', (s) => {
  audio.setVolume(s.volume, s.musicVolume); music.set(s.musicVolume > 0); soundWaits();
  if (s.quality !== quality.name || s.season !== climate.season || s.weather !== climate.weather || (DAY2 && (s.day ?? 1) !== (DAY3 && third ? 3 : second ? 2 : 1))) { save(); for (const k of ['q', 'season', 'weather', 'operator', 'day']) params.delete(k); location.href = location.pathname + (params.size ? '?' + params : ''); }
});
async function boot() {
  startCrew(quality.name); preloadPeople(quality.name); // ground, town and rooms, files and clothes of the people: all in workers
  loadLook(quality); lookReady('twigs').then(() => createFoliage(quality.name === 'low')); // painting the trees takes a worker longest of all, so it begins first
  await new Promise<void>((go) => { requestAnimationFrame(() => setTimeout(go)); setTimeout(go, 120); }); // the menu is on the screen first
  if (loud.volume) { audio.unlock(); soundWaits(); } // where the browser allows it the title sounds by itself, elsewhere it waits for the first touch
  const canvas = document.getElementById('view') as HTMLCanvasElement;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  useHdr(quality.name !== 'low'); const post = createPost(renderer, quality);
  const pace = createPace(Math.min(devicePixelRatio, quality.pixelRatio, Math.max(1, Math.sqrt(4.2e6 / (innerWidth * innerHeight))))); renderer.setPixelRatio(pace.ratio);
  renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.15; renderer.autoClear = false; renderer.debug.checkShaderErrors = params.get('test') === 'shaders'; /* asking for the logs makes the page wait for every shader */ renderer.info.autoReset = false;
  renderer.shadowMap.enabled = quality.shadows; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(68, 1, 0.12, 6000), ctx: Context = { scene, camera, renderer, quality, bus, rng: createRng(7) };
  const resize = () => { pace.redraw(); renderer.setSize(innerWidth, innerHeight, false); post?.resize(); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 78 : 68; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  mark('start'); post?.compile();
  const weather = createWeather({ onChange: (e) => bus.emit('weather', e) }), daylight = DAY2 && second ? await import('./world/day2-light.ts') : null, grid = DAY3 && third ? await import('./world/day3-power.ts') : null, sky = (DAY3 && grid && (ctx.power = grid.createPower(ctx)), DAY2 && daylight && (ctx.day = daylight.createDaylight(ctx)), createSky(ctx)), terrain = await loadTerrain(ctx); ctx.heightAt = terrain.heightAt; ui.setLoading(0.15); await breathe();
  mark('terrain');
  const rooms = prepareInterior(quality.name), city = await loadCity(ctx, terrain); await rooms; ui.setLoading(0.35); await breathe();
  mark('city'); if (loud.volume && loud.musicVolume) wakeUp(); // the music of the title, once the town has been loaded: ready for the first touch
  const site = createSite(ctx, terrain, city); await breathe(); if (DAY3) await ctx.power?.join({ data: city.data, terrain, site, back: sky.back });
  const scenery = await createScene(ctx, { terrain, city, site }); ui.setLoading(0.5);
  mark('scene'); const tunes = music.preload(); // the world's files are here: now the music, so that an early start does not begin silent
  let more: Day2World | null = null; if (DAY2 && second) more = (await import('./world/day2-world.ts')).createDay2World(ctx, { site, people: scenery.people, cars: scenery.cars, path: scenery.path, heightAt: terrain.heightAt, weather }); // people, vehicles, brook and storm of day two
  await breathe(); const look = createLook(ctx, { terrain, city, site });
  await breathe(); const yard = createObstacles(site), player = createPlayer(ctx, { terrain: site.terrain, collide: (p, r) => { if (DAY2 && site.inside < 0.3 && !(DAY3 && third)) (today as Today | null)?.collide(p, r); const q = site.collide(scenery.collide(site.inside > 0.3 ? p : yard.collide(p, r), r), r); return DAY2 && more ? more.collide(q, r) : q; } }); // houses last: nothing pushes through a wall
  const hand = createHand(ctx, { player, site }); if (DAY2) ctx.day?.join({ city, site, torch: player.torch });
  const talk = createTalk({ player, camera, bus, speaker: (name) => (DAY2 && today && byAir(name) ? null : scenery.life.speaker(name)) }); // who speaks is in view
  const spots = { ...PLACES, leuchtturm: { ...PLACES.leuchtturm, x: site.front.x, z: site.front.z } }; // where people meet, not the middle of the house
  const start = site.world(0.2, 18.5), begin = () => player.place(start.x, start.z, site.yaw + 0.1);
  begin();
  const fallen = createFallen(ctx, terrain);
  await breathe(); let ahead = 0; compileAhead(renderer, scene, camera, post);
  await city.prime(player.pos, titleViews(site), (p) => { ui.setLoading(0.5 + p * 0.3); if (ahead < 1 && city.group.children.length || ahead < 2 && p > 0.6) { ahead++; compileAhead(renderer, scene, camera, post); } }); // again with the first houses and streets, and once more for what came later

  mark('chunks');
  // Radio: real paths over the real terrain
  const net = createNetwork({ groundAt: terrain.heightAt, clutterAt: city.buildingHeightAt });
  net.addNode({ id: 'leuchtturm', ...site.door, h: 2, modes: ['mesh'] }); // box beside the door
  net.addNode({ id: 'leitstelle', x: PLACES.leitstelle.x, z: PLACES.leitstelle.z, h: city.buildingHeightAt(PLACES.leitstelle.x, PLACES.leitstelle.z) + 8, modes: Object.keys(MODES) as ModeId[] });
  net.addNode({ id: 'gerti', ...GERTI, h: 1.6, modes: ['pmr'], relay: false });
  for (const [id, c] of Object.entries(CALLERS)) net.addNode({ id, x: c.x, z: c.z, h: 1.6, modes: ['pmr'], relay: false });
  const lookout = createLookout(), stands = (x: number, z: number) => { if (city.data.buildingAt(x, z)) return false; const q = scenery.collide(yard.collide(site.collide({ x, z }, 0.5), 0.5), 0.5); return Math.hypot(q.x - x, q.z - z) < 0.05; };
  const hearing = createHearing({ callers: CALLERS, free: stands, pos: () => (site.inside > 0.5 ? site.door : player.pos), margin(id, x, z) { net.addNode({ id: 'ear', x, z, h: 1.6, modes: ['pmr'], relay: false }); return net.link('ear', id, 'pmr')?.margin ?? -30; } });
  const viewYaw = (p: Stand | THREE.Vector3) => Math.atan2(p.x - site.front.x, p.z - site.front.z) + 0.34; // over the town, the node a little to the side of it
  const body = () => { const n = net.getNode('player'), p = site.inside > 0.5 ? site.door : player.pos; if (!n || Math.hypot(n.x - p.x, n.z - p.z) > 1.5) net.addNode({ id: 'player', x: p.x, z: p.z, h: 1.6, modes: Object.keys(MODES) as ModeId[] }); };
  const walks: Record<string, Point> = { gerti: GERTI, leuchtturm: PLACES.leuchtturm, leitstelle: PLACES.leitstelle }; // from where a contact may come; other places are not on the map
  logbook = createLogbook({ bus, path(place, mode) {
    const to = walks[place] ?? (CALLERS as typeof walks)[place]; if (!to) return null; body(); const me = net.getNode('player')!, r = net.getNode(place)?.modes.includes(mode) ? net.route('player', place, mode) : null, spot = ({ x, z }: Point): Pt => [Math.round(x), Math.round(z)];
    return { m: Math.hypot(me.x - to.x, me.z - to.z), q: r?.ok ? r.weakest?.quality ?? null : null, line: r?.ok ? r.path.map((id) => spot(net.getNode(id)!)) : [spot(me), spot(to)] };
  } });
  weatherNow = () => ({ label: weather.label, temperature: weather.temperature });
  let blew = -1e9; bus.on('incident', ({ id }) => { if (['blizzard', 'gale', 'cloudburst', 'hail'].includes(id)) blew = performance.now(); });
  // First the evening that teaches best, then always other emergencies. ?cases=oxygen,farm,... and ?vary=1 are for tests.
  function nextDraw() {
    const wish = params.get('cases')?.split(',').filter((id) => day1.REQUESTS[id]);
    return wish?.length === 3 ? { cases: wish, vary: Object.fromEntries(wish.map((id) => [id, versions(id, climate.season).includes(+params.get('vary')!) ? +params.get('vary')! : 0])) }
      : drawCases({ season: climate.season, first: !progress.rounds && !progress.seen.missions.length, seen: progress.seen.missions, last: store.get('draw'), random: createRng(crypto.getRandomValues(new Uint32Array(1))[0]) });
  }
  bus.on('end', ({ summary }) => store.set('draw', { cases: summary.cases, vary: summary.vary })); // only what was played to its end counts
  story = createDay1({ bus, speaks: (id) => !!speech?.speaks(id), stormy: () => performance.now() - blew < 60000, operator: () => operator, places: spots, spot: (id) => { if (id === 'node') return scenery.life.nodeAt(); const m = id === 'generator' ? site.generator : scenery.moser(); return m && { x: m.x, z: m.z }; }, sees: () => (dist(site.front) < 90 || dist(PLACES.kogel) < 40) && site.inside < 0.3 && /* also from the hill: the one light goes out */ ((site.front.x - player.pos.x) * -Math.sin(player.yaw) + (site.front.z - player.pos.z) * -Math.cos(player.yaw)) > 0.75 * dist(site.front), playerPos: () => ({ x: player.pos.x, z: player.pos.z, yaw: raised?.yaw ?? (dist(PLACES.kogel) < 20 ? viewYaw(player.pos) : player.yaw) }), hasFocus: () => !!focus(), blocked: () => ui.blocked || moving,
    survey: () => lookout.survey(player.pos), bestSpot: () => lookout.spot(), signal: (id, late) => hearing.quality(id, late), clearer: (id, late) => hearing.clearer(id, late), light: () => true, draw: () => ({ ...nextDraw(), again: progress.rounds > 0 }), busy: () => ui.blocked || moving || asides.busy || !!moments.now || moments.soon, route: (mode, [a, b]) => { body(); return net.route(a, b, mode); } });
  /** The day that is played. The story of the other one is never started, so it does nothing. */
  const play = () => (DAY2 && today ? today.story : story);
  const sound = createRadioSound(bus, audio);
  const voice = createVoice(bus, audio, { lines: LINES }); createReceiverSound(bus, audio, voice);
  let ownVoice = false; bus.on('speech:on', ({ on }) => { if (on) ownVoice = true; }); bus.on('speech:heard', () => { ownVoice = false; }); if (DAY2 && second) createSayWindow(bus, (id) => !!speech?.speaks(id));
  const asides = createAsides({ bus, hold: () => seek?.kind === 'voice' || contact, say: (text, quality) => voice.line(text, { quality }), stop: () => voice.stop(), speaking: () => audio.speaking, mic: () => second && ownVoice, blocked: () => ui.blocked || moving, state: () => play().state });
  const stage = createStage(ctx, { terrain, people: scenery.people, sound: audio, torch: player.torch });
  const moments = createMoments({ spots: { street: WAYSIDE.street, home: WAYSIDE.home, get wood() { return wood(); } }, stage, asides, last: () => store.get('way'), remember: (p) => store.set('way', p), world: () => ({ pos: player.pos, height: player.pos.y, gone: dist(site.front), signal: gerti, sees: (p) => (p.x - player.pos.x) * -Math.sin(player.yaw) + (p.z - player.pos.z) * -Math.cos(player.yaw) > 0.5 * dist(p), busy: ui.blocked || moving }) }); scenery.setQuiet(() => !!moments.now);
  if (DAY2 && second) { const parts = { bus, site, people: scenery.people, life: scenery.life, player, net, sky, stage, asides, audio, heightAt: terrain.heightAt, body, blocked: () => ui.blocked || moving, onward: () => !!way?.skip, operator: () => operator, speaks: (id: string | null) => !!speech?.speaks(id), last: () => store.get('last'), rounds: () => progress.rounds, lifted: () => progress.seen.missions.includes('lift') }; const given: Parameters<typeof createToday>[0] = { ...parts, town: { data: city.data, heightAt: terrain.heightAt, coverAt: terrain.coverAt, buildingHeightAt: city.buildingHeightAt }, settleDay: () => weather.settleDay(), calm: (on) => weather.calm(on), root: ui.root, roofAt: city.buildingHeightAt, outage: () => outage, fade: (text, change) => { moving = true; ui.fade(text, () => { moving = false; change(); }); }, keep: () => save(), more }; today = DAY3 && third ? day3 = createToday3({ ...given, burst: (what, seconds) => weather.burst(what, seconds), nextSeason: () => progress.nextSeason(), power: ctx.power ?? null }) : createToday(given); }
  const noises = DAY2 && second ? createDay2Sound({ bus, audio, ear: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), inside: () => site.inside, state: () => play().state, local: site.world, generator: site.generator, node: PLACES.kogel }) : null;
  const noises3 = DAY3 && third ? createDay3Sound({ bus, audio, ear: () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw }), inside: () => site.inside, engine: () => ctx.power?.engine ?? true, state: () => play().state, local: site.world }) : null;
  const station = createStation({ bus, story, weather, air }); scenery.life.useStation(station);
  const outage = createOutage({ bus, sound: (what) => { if (!(DAY2 && second) /* has its own */ && dist(site.front) < 60) audio.genset(what); } });
  let beyond = 0; // metres left to the target once the fallen branch lies behind the player
  /** Gerti's words are heard over the radio, everything else is a note to read. */
  const tell = (text: string, when?: () => boolean) => { const line = weatherLine(text); if (line) bus.emit('aside:say', { lines: [line] }); else bus.emit('toast', { text, wait: true, when }); };
  const incidents = createIncidents({
    world: () => ({ outdoors: site.inside < 0.2, onHill: dist(PLACES.kogel) < 60, wayAhead: guide && way ? way.length : 0, fromHouse: dist(site.front), powered: !outage.on, busy: ui.blocked || moving || story.tension > 0.6 || // one thing at a time
         asides.busy || !!moments.now || moments.soon }),
    act: { seen: (id) => bus.emit('incident', { id }), say: tell, ahead: () => { const p = fallen.at; return !!p && dist(p) < 45 && (way?.length ?? 0) > beyond; }, weather: (what, seconds) => weather.burst(what, seconds), outage: () => outage.start(), branch() {
      const path = guide?.field.path(player.pos) ?? []; let far = 0; for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], d = Math.hypot(b.x - a.x, b.z - a.z); if ((far += d) > 24 && d > 0.1) { fallen.place(b.x, b.z, (b.x - a.x) / d, (b.z - a.z) / d); beyond = (way?.length ?? 0) - far; audio.crack(); return true; } } return false; } } });
  opening = createOpening(ctx, { site, city, terrain, sky, audio, music, voice, ui, start, torch: player.torch });
  const closing = createClosing(ctx, { site, city, terrain, sky, scenery, audio, music, voice, ui, compile: () => compileAhead(renderer, scene, camera, post) });

  let paused = false, nodeUp = false, near: string | null = null, promptText: string | null = null, saveIn = 3, guide: Guide | null = null, way: Walk | null = null, wayIn = 0, aimed: typeof ui.target = null, moving = false, raised: Raised | null = null, gerti = 0, gertiIn = 0, hears = false, hello = 99, wave = false, flood = 1, seek: Seek | null = null, work: Work | null = null, tickIn = 0, slideIn = 0, beatIn = 0, tense = 0, gustIn = 0, plead = '', contact = false;
  const reset = () => { closing.reset(); nodeUp = false; raised = null; hello = 99; wave = false; moments.reset(); stage.reset(); inWood = null; incidents.reset(); outage.reset(); fallen.clear(); lookout.reset(); hearing.reset(); seek = null; work = null; gustIn = 0; net.removeNode('kogel'); site.node.visible = false; scenery.reset(); };
  const NODE = 2.8; // metres in front of the player
  bus.on('node:placed', ({ x, z, yaw = player.yaw, restored }) => { net.addNode({ id: 'kogel', x, z, h: 3, modes: ['mesh'] }); site.placeNode(x + NODE * -Math.sin(yaw), z + NODE * -Math.cos(yaw), yaw); nodeUp = net.route('leuchtturm', 'leitstelle', 'mesh').ok;
    if (!restored && raised && nodeUp) { hello = 0; wave = moments.signed; audio.beep('ack'); music.once('title', { level: 0.75 }); } raised = null; });
  // The player turns to the view over the town, and the node grows a little to the side of it, step by step in his hands (suspense.ts).
  bus.on('node:raise', ({ at, restored }) => { const p = at ?? player.pos, yaw = at?.yaw ?? viewYaw(p), to = yaw - 0.34; raised = { yaw, x: p.x - NODE * Math.sin(yaw), z: p.z - NODE * Math.cos(yaw), k: 0, lean: 0, hands: player.hands, turn: { x: player.yaw, v: 0 }, look: { x: player.pitch, v: 0 }, to: player.yaw + Math.atan2(Math.sin(to - player.yaw), Math.cos(to - player.yaw)) }; if (restored) raised.hands = -1; moments.stop(); });
  bus.on('node:build', ({ step, k }) => { if (!raised) return; const was = raised.step; raised.step = step; raised.k = ({ stand: 0.3 * k, mast: 0.3 + 0.62 * k } as Partial<Record<BuildStep, number>>)[step] ?? 1; raised.hold = k;
    if (step === was) return; if (step === 'gust') { audio.gust(5.5); gustIn = 0; weather.burst({ air: { wind: 1, cloud: 0.9 }, over: 1.2 }, 8); } if (step === 'hush') weather.burst({ air: { wind: 0.12 }, over: 2 }, 14); });
  bus.on('node:step', ({ step }) => { if (step === 'stand' || step === 'mast') audio.node('lock'); if (step === 'on') audio.node('on'); });
  bus.on('siren', () => music.far());
  bus.on('wind', () => weather.burst({ label: 'Auffrischender Wind', air: { wind: 0.7 }, over: 14 }, 90));
  let lamp = false; bus.on('light:battery', ({ what }) => { lamp = what === 'lamp'; }); // the last battery burns in the hall
  for (const t of ['light:on', 'log:reset', 'closing:start'] as const) bus.on(t, () => { lamp = false; });
  bus.on('light:out', ({ restored }) => { incidents.reset(); outage.start('fuel', { seconds: 110, restored }); });
  bus.on('seek', (d) => { const was = seek; seek = d; if (d?.kind === 'voice' && !was) plead = d.said; if (was?.kind === 'voice' && !d) { audio.squelch(); voice.stop(); } if (d?.kind === 'voice' && d.said !== plead) { plead = d.said; voice.line(d.said, { quality: d.quality }); } });
  bus.on('radio:state', (r) => { contact = r.busy || r.listening || r.speaking || r.phase !== 'idle'; }); // on the air, or waiting for an answer: nobody talks into it
  bus.on('work', (d) => { if (!work?.held && d?.held) slideIn = 0; work = d; });
  if (DAY2) bus.on('end', ({ summary }) => store.set('last', { first: summary.cases[0], lift: summary.cases.includes('lift'), cases: summary.cases, vary: summary.vary }));
  /** Changing weather goes on as it was when the page was closed. Before the story is restored, which may bring a storm of its own. */
  const sameWeather = (id?: WeatherId) => { if (climate.weather === LIVE && id) weather.settle(id); };
  /** Day three: from its save, or with what day two has left behind. */
  function wake3(day: Today3, resume: boolean) {
    audio.unlock(); playing = true; reset(); music.reset(); const s = resume ? store.get('save3') : null; sameWeather(s?.weather);
    if (s && day.restore(s.story)) { if (s.player) player.place(s.player.x, s.player.z, s.player.yaw); logbook!.restore(s.logbook, undefined, day.nameFor); return; }
    const part = params.get('part'), from = TRIAL && !resume && isPart3(part) ? part : 'dawn', two = store.get('two'), one = progress.rounds > 0, left = two ? afterDayTwo(two.memory, one) : memory3Of({ played: { one, early: store.get('early2') || !!store.get('save2') } }), before = onward ? left : { ...left, operator }, known = TRIAL ? memory3From(params, before) : before; // who begins in the menu chooses there who he is
    playing = false; ui.fade(title3(from), () => { playing = true; day.start(from, known, overnight(two?.handed)); });
  }
  /** Straight on from day two: the page comes back in day three and begins. Somebody who is in the middle of a day three comes into its menu instead, which asks before it begins anew. */
  function handOn() {
    if (!inDay3(store.get('save3')?.story)) { store.drop('save3'); passage('set'); } store.set('settings', { ...store.get('settings'), day: 3, season: climate.season, weather: climate.weather });
    for (const k of ['day', 'part', 'season', 'weather', 'operator']) params.delete(k); history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : ''));
  }
  /** Day two has no opening and no closing scene yet. */
  function wake(resume: boolean) {
    if (DAY3 && day3) { wake3(day3, resume); return; }
    audio.unlock(); playing = true; reset(); music.reset(); const s = resume ? store.get('save2') : null; sameWeather(s?.weather);
    if (s && (today as Today).restore(s.story)) { if (s.player) player.place(s.player.x, s.player.z, s.player.yaw); logbook!.restore(s.logbook, undefined, today!.nameFor); return; }
    const part = params.get('part'), from = TRIAL && !resume && isPart(part) ? part : 'morning'; // a test build can begin with any section, see memoryFrom
    playing = false; ui.fade(from === 'morning' ? WAKE_UP : null, () => { playing = true; (today as Today).start(from, memoryFrom(params, operator)); });
  }
  bus.on('ui:start', ({ continue: resume }) => {
    if (DAY2 && today) { wake(resume); return; }
    audio.unlock(); playing = true; reset(); const s = resume ? store.get('save') : null;
    scenery.life.resume(s?.taken); sameWeather(s?.weather); if (s?.player) player.place(s.player.x, s.player.z, s.player.yaw); else begin();
    music.reset();
    if (s && story.restore(s.story)) { logbook!.restore(s.logbook, s.story, story.nameFor); station.restore(s.story.contacts ?? []); moments.restore(s.moments); return; }
    playing = false; opening.start().then((seen) => { playing = true; begin(); story.start({ knows: seen }); });
  });
  bus.on('ui:skip', () => { opening.skip(); closing.skip(); });
  bus.on('closing:start', (e) => { incidents.reset(); outage.reset(); site.setPower(1); begin(); way = guide = null; closing.start(e).then(() => bus.emit('closing:done', {})); });
  if (DAY2) bus.on('evening:end', ({ onward: straight }) => { if (today && !(DAY3 && day3)) { store.set('two', (today as Today).result); /* kept for the day after */ if (DAY3 && straight) handOn(); } store.drop('save2'); playing = false; location.reload(); });
  if (DAY3) bus.on('day3:end', ({ part }) => { if (part === 'evening') { save(); playing = false; } }); /* section 4: its page stays until the player leaves it, and so does the save, for a reload */
  if (DAY3) bus.on('day3:leave', (wish) => { playing = false; store.drop('save3'); const s = store.get('settings') ?? {}; store.set('settings', { ...s, ...wish }); for (const k of ['day', 'part', 'season', 'weather', 'operator']) params.delete(k); history.replaceState(null, '', location.pathname + (params.size ? `?${params}` : '')); location.reload(); });
  bus.on('ui:restart', () => { if (DAY2 && today) { store.drop(DAY3 && day3 ? 'save3' : 'save2'); wake(false); return; } store.drop('save'); reset(); begin(); playing = true; story.start(); });
  bus.on('ui:pause', ({ on }) => { paused = on; });
  bus.on('end', () => store.drop('save'));
  bus.on('player:step', () => audio.step(site.inside > 0.4 || terrain.coverAt(player.pos.x, player.pos.z) === 5 ? 'asphalt' : climate.snow ? 'snow' : 'grass'));
  bus.on('weather:thunder', ({ delay }) => { if (!playing && !opening.active) return; if (!(DAY3 && noises3)) { audio.thunder(delay); return; }
    setTimeout(() => { if (!noises3.still) audio.thunder(0); }, delay * 1000); /* a silence of the story may begin between flash and clap */ });
  bus.on('weather', (e) => { const text = playing && !(DAY2 && second) /* Gerti sleeps in the morning and stands beside the player later */ && report(e, climate.season, dist(PLACES.kogel) < 60); if (text) tell(text); });
  let shown: string | null = null; const showTemp = () => { const text = site.inside > 0.5 ? '' : `${String(weather.temperature).replace('-', '−')} °C`; if (text !== shown) { shown = text; bus.emit('temperature', { text, label: weather.label }); } };
  const save3 = (day: Today3) => { if (playing) store.set('save3', { story: day.save(), weather: weather.state, player: { x: player.pos.x, z: player.pos.z, yaw: player.yaw }, logbook: logbook!.snapshot() }); };
  save = () => { if (DAY3 && day3) { save3(day3); return; } if (DAY2 && today) { const s = playing && (today as Today).save(); if (s) store.set('save2', { story: s, weather: weather.state, player: { x: player.pos.x, z: player.pos.z, yaw: player.yaw }, logbook: logbook!.snapshot() }); return; } if (playing && !['intro', 'done'].includes(story.state)) store.set('save', { story: story.snapshot(), player: { x: player.pos.x, z: player.pos.z, yaw: player.yaw }, taken: scenery.life.taken, weather: weather.state, moments: moments.snapshot(), logbook: logbook!.snapshot() }); };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); save(); });
  canvas.addEventListener('webglcontextrestored', () => location.reload()); // the save brings the player back
  addEventListener('pagehide', () => save()); document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  const dist = (p: Point) => Math.hypot(p.x - player.pos.x, p.z - player.pos.z);
  function focus(): [id: string, label: string] | null { // what the action button does here
    const m = scenery.moser(), own = scenery.focus(player.pos, player.yaw);
    const seen = (p: Point) => { const d = dist(p) || 1; return ((p.x - player.pos.x) * -Math.sin(player.yaw) + (p.z - player.pos.z) * -Math.cos(player.yaw)) / d; };
    if (DAY2 && today) return today.focus(own, seen);
    const reach = m && dist(m) < 3.4 && (dist(m) < 0.8 || seen(m) > 0.3) && (scenery.life.outside() ? site.inside < 0.5 : site.inside > 0.5 && (!own || seen(m) > 0.9)); // not through the wall, and indoors the thing in view comes first
    if (reach && !['intro', 'done'].includes(story.state) && !(story.state === 'arrival' && (story.told || outage.on)) /* while it is dark the goal is the generator, she waits */) return ['moser', story.goal.prompts[story.state === 'arrival' && story.known ? 1 : 0]];
    if (moments.offer && dist(stage.at(moments.now)!) < 9) return ['moment', moments.offer];
    if (raised || (!nodeUp && dist(PLACES.kogel) < 12.5)) { const w = story.work; if (w) return ['kogel', w]; if (raised && dist(raised) < 6) return null; }
    if (!own && fallen.at && dist(fallen.at) < 3.2 && seen(fallen.at) > 0.4) return ['branch', 'Ast wegziehen'];
    if (outage.on && !outage.asking && (own?.[0] === 'yard:power' || (dist(site.generator) < 2.6 && seen(site.generator) > 0.3))) return ['generator', 'Aggregat prüfen'];
    return outage.on && own?.[0] === 'yard:power' ? null : own; // it does not hum now
  }
  bus.on('player:interact', ({ id }) => { if (id === 'moment') moments.answer(); if (id === 'generator') outage.look(); if (id === 'branch') { fallen.pull(); audio.rustle(); bus.emit('toast', { text: 'Der Weg ist wieder frei.' }); } });
  bus.on('input:action', () => { const f = focus() ?? (story.searching ? ['kogel'] : null); /* too early: the story says why */ if (f) { bus.emit('player:interact', { id: f[0] }); } });
  function sense() {
    const n = Object.values(spots).find((p) => dist(p) < (p.id === 'kogel' ? 10 : 28))?.id ?? null;
    if (n !== near) { near = n; if (n) bus.emit('player:near', { id: n }); }
    const t = focus()?.[1] ?? null; if (t !== promptText) { promptText = t; bus.emit('prompt', { text: t, id: focus()?.[0] ?? null }); }
  }
  // The way to the current target, over streets and paths and around houses.
  const bump = (x: number, z: number) => { if (Math.hypot(x - site.front.x, z - site.front.z) > 26) return false; const q = scenery.collide(yard.collide(site.collide({ x, z }, 0.5), 0.5), 0.5); return Math.hypot(q.x - x, q.z - z) > 0.01; };
  const env = { ...cityEnv(city.data, inside, terrain), bump }, flag = new THREE.Vector3();
  const yardWay = createYardGuide(site, (p, r) => site.collide(scenery.solid(yard.collide(p, r), r), r));
  function findWay(dt: number) {
    const t = ui.target; if (!t) { way = guide = null; return; }
    if (t !== aimed) { aimed = t; wayIn = 0; } // never the old way with the name of the new target
    if ((wayIn -= dt) > 0) return; wayIn = 0.2;
    const goal = city.data.buildingAt(t.x, t.z) && dist(t) > 14 ? site.door : t; // through the door
    const lead = (from: Point) => { if (!guide || Math.hypot(guide.goal.x - goal.x, guide.goal.z - goal.z) > 6) guide = { goal: { x: goal.x, z: goal.z }, field: createGuide(env, from, goal) }; return guide.field.next(from); };
    if (site.inside > 0.5) { // out through the door first, around tables and people; the metres count from the door
      const free = (x: number, z: number) => { const q = site.interior.collide({ x, z }, 0.4); return !q || Math.hypot(q.x - x, q.z - z) < 0.02; }, me = site.local(player.pos.x, player.pos.z), room: Box = [-11.4, -9.6, 11.4, 0.3], out = createRoomGuide(free, room, { x: 0, z: 0.3 }).next(me) ?? { x: 0, z: 0.3 };
      const door = site.world(0, 2.5), left = Math.hypot(t.x - door.x, t.z - door.z), home = city.data.buildingAt(t.x, t.z) && left < 40; // the target is this very house
      if (home && t.z !== site.door.z) { const l = site.local(t.x, t.z), next = createRoomGuide(free, room, l).next(me); wayIn = 0.3; way = { ...(next ? site.world(next.x, next.z) : t), length: dist(t), goal: t, out: null }; return; } // something in this house
      wayIn = 0.5; way = { ...(me.z > -1 && Math.abs(me.x) < 0.6 ? door : site.world(out.x, out.z)), length: home ? 0 : left < 14 ? left : lead(door)?.length ?? left, out: home ? null : door }; return;
    }
    if (dist(t) < 14) { way = { ...(yardWay(player.pos, t) ?? yard.gate(player.pos, t)), length: dist(t), goal: t }; return; }
    way = lead(player.pos); if (way) { way.skip = way.length > 190 && !moving; if (dist(site.front) < 30) { const g = yard.gate(player.pos, way); Object.assign(way, yardWay(player.pos, g) ?? g); } } else if (Math.hypot((guide!.from ?? player.pos).x - player.pos.x, (guide!.from ?? player.pos).z - player.pos.z) > 40) guide = null; else guide!.from ??= { x: player.pos.x, z: player.pos.z };
  }
  const pin = () => {
    if (!way || !playing || closing.active) return null; const p = way.goal ?? way, d = dist(p); flag.set(p.x, terrain.heightAt(p.x, p.z) + (way.goal ? 2.15 : 1.5), p.z).project(camera);
    return d < 1.6 || flag.z > 1 || Math.abs(flag.x) > 1 || Math.abs(flag.y) > 1 ? null : { x: (flag.x + 1) / 2 * innerWidth, y: (1 - flag.y) / 2 * innerHeight };
  };
  bus.on('travel:skip', () => {
    const door = DAY2 && today ? way?.out : null; if (!(way?.skip || door) || moving || !guide) return; const to = guide.field.before(door ?? player.pos, guide.goal.x === PLACES.kogel.x ? 150 : 34), minutes = Math.max(1, Math.round(way!.length / 75)); if (!to) return; // day two asks in a dialog, which may be answered in the doorway
    pace.skip(performance.now(), 5000);
    moving = true; voice.stop(); ui.fade(`${minutes} Minuten Fußweg später …`, () => {
      const g = guide!.goal; player.place(to.x, to.z, Math.atan2(to.x - g.x, to.z - g.z)); play().pass(minutes); moving = false; wayIn = 0; near = null; if (story.state === 'climb') moments.skipped(); save();
    });
  });
  routeOnMap = () => (guide && dist(guide.goal) > 14 ? way?.out ? [{ x: player.pos.x, z: player.pos.z }, ...guide.field.path(way.out)] : guide.field.path(player.pos) : null);
  linked = () => (DAY2 && today ? today.linked : nodeUp);
  scenery.setWay(() => routeOnMap()); scenery.life.setMood(() => audio.speaking, () => story.told);
  ui.setMapData({ places: Object.values(PLACES), heightAt: terrain.heightAt, town: env, supply: () => approach(city.data, site.front.x, site.front.z, 620) });

  let inWood: Meeting | null = null; const NOWHERE = { x: 1e6, z: 1e6 } as Meeting; // so far away that it never begins
  function wood() { // chosen once per game, as soon as the last part of the way is certain
    if (!inWood && way && way.length < 130 && guide?.goal.x === PLACES.kogel.x) { const trees = city.props.standing(); inWood = woodSpot(guide.field, player.pos, (x, z) => (city.data.buildingAt(x, z) ? 0 : trees.reduce((d, t) => Math.min(d, Math.hypot(t.x - x, t.z - z)), 99))); }
    return inWood ?? NOWHERE;
  }
  // Small things on the way: what Gerti's radio sounds like here, the meetings, and Jakob's greeting with the flood light.
  function wayside(dt: number) {
    if (DAY2 && today) return 1; // its own small things: today.update()
    hearing.update(dt); const line = asides.now, late = story.lost;
    if ((gertiIn -= dt) < 0 && (hears || story.state === 'climb')) { gertiIn = 0.4; body(); gerti = net.link('player', 'gerti', 'pmr')?.quality ?? 0; if (hears) { const q = line?.noise ?? line?.q ?? (typeof line?.signal === 'string' ? hearing.quality(line.signal, late) : gerti); audio.setNoise(q); bus.emit('aside:signal', { quality: q }); } }
    if (seek?.kind === 'voice' && !hears) audio.setNoise(seek.quality);
    // The search for the place: ticks like a detector, faster and higher the better it is.
    if (seek?.kind === 'node' && story.searching && (tickIn -= dt) < 0) { tickIn = 1.15 - 1.0 * seek.quality ** 0.8; audio.tick(seek.quality); }
    if (raised) { const { step, k, hold } = raised, r = raised; if (dt && r.hands === player.hands) { ease(r.turn, r.to, 0.7, dt); ease(r.look, innerHeight < 480 ? -0.17 : -0.05, 0.7, dt); player.turn(r.turn.x, r.look.x); }
      if (work?.held && (slideIn -= dt) < 0) { slideIn = ({ stand: 0.34, mast: 0.17, gust: 0.42 } as Partial<Record<BuildStep, number>>)[step!] ?? 9; audio.node(({ stand: 'stand', mast: 'mast', gust: 'creak' } as Partial<Record<BuildStep, 'stand' | 'mast' | 'creak'>>)[step!]!, hold); }
      const goal = step === 'gust' ? 0.34 * (1 - hold!) + 0.05 : 0; r.lean += (goal - r.lean) * Math.min(1, dt * 3); gustIn += dt; const shiver = step === 'gust' ? 0.03 * Math.sin(gustIn * 13) + 0.02 * Math.sin(gustIn * 7.3) : 0;
      site.placeNode(r.x, r.z, r.yaw); site.growNode(k); site.nodeState(['link', 'gust', 'hush'].includes(step!) ? 'seek' : 'off', r.lean + shiver); }
    moments.update(dt, story.state); asides.update(dt); stage.update(dt, player.pos, asides.now?.speaker, site.lamp, dist(PLACES.kogel) < 40 ? { ...site.front, y: terrain.heightAt(site.front.x, site.front.z) + 7, k: outage.level * flood } : null);
    const h = !!(asides.now?.signal || asides.now?.noise); if (h !== hears) { hears = h; if (h) gertiIn = 0; else audio.squelch(); }
    if (wave && hello > 6 && !ui.blocked && !asides.busy && story.state !== 'place') { wave = false; const c = WAYSIDE.street[moments.plan!.street.indexOf('child')]; stage.greetFrom({ x: c.x, y: terrain.heightAt(c.x, c.z) + 7, z: c.z }); asides.add([{ text: 'Unten in der Siedlung blinkt ein kleines Licht: lang kurz lang kurz. Die Kleine ruft CQ, und sie meint dich.', quiet: true }]); }
    const clear = (raised || hello < 26 || story.state === 'place') && dist(PLACES.kogel) < 60 ? 0.12 : 1; if (sky.dim.fog !== clear) { sky.dim.fog += (clear - sky.dim.fog) * Math.min(1, dt * 0.9); if (Math.abs(clear - sky.dim.fog) < 0.01) sky.dim.fog = clear; } // up here the mist opens for the view
    hello += dt; const beat = hello - 2.4; return (flood = beat > 0 && beat < 22 && beat % 3.6 < 2.1 && beat % 0.7 > 0.4 ? 0 : 1); // three times dark, then a pause
  }

  /** The heart beats when it gets tight, and the edge of the picture darkens with it. */
  function pulse(dt: number) {
    const goal = opening.active || closing.active || !playing ? 0 : play().tension; tense += (goal - tense) * (1 - Math.exp(-dt * (goal > tense ? 2.2 : 1.2)));
    if (tense > 0.58 && !audio.speaking && !ui.blocked && (beatIn -= dt) < 0) { beatIn = 1.12 - 0.5 * tense; audio.heart(0.25 + 1.1 * (tense - 0.58)); ui.beat(); }
    ui.tense(ui.blocked ? 0 : tense);
  }

  mark('story');
  // Moonlight hardly moves: its shadows are drawn anew in every second picture. Its matrix belongs to the map, so both are of the same moment.
  let odd = false; const shade = renderer.shadowMap;
  const draw = () => { const rest = quality.name === 'medium' && shade.autoUpdate && (odd = !odd); if (rest) shade.autoUpdate = false; renderer.info.reset(); post?.begin(); renderer.clear(); sky.renderBack(renderer); renderer.render(scene, camera); post?.end(); if (rest) shade.autoUpdate = true; };
  let last = performance.now(), time = 0;
  function frame(now: number, show = true) {
    const raw = (now - last) / 1000, dt = Math.min(ui.still ? 0.25 : 0.05, raw); last = now; time += dt;
    if (opening.active) { player.update(0); ui.cinema.hold(audio.asleep); opening.update(audio.asleep ? 0 : Math.min(0.25, raw)); } // without sound the pictures wait for the voice
    else if (!playing) { player.update(0); opening.behindTitle(Math.min(0.1, raw), ui.titlePage); }
    if (closing.active) { player.update(0); ui.cinema.hold(closing.playing && audio.asleep); closing.update(closing.playing && audio.asleep ? 0 : Math.min(0.25, raw)); }
    else if (playing && !paused) {
      talk.update(moving ? 0 : dt); for (let left = dt; left > 0; left -= 0.05) player.update(moving ? 0 : Math.min(left, 0.05)); if (!ui.blocked || story.state !== 'done') play().update(moving ? 0 : dt); sense(); findWay(dt); if (!moving && !(DAY2 && today)) incidents.update(dt, story.state); fallen.update(dt); outage.update(dt, dist(site.front) < 60); pulse(dt); site.setPower(outage.level * wayside(moving ? 0 : dt) * (DAY3 && ctx.power ? ctx.power.feed : 1), outage.on && lamp ? 0.24 : 0);
      if ((saveIn -= dt) < 0) { saveIn = 5; save(); }
    }
    if (!paused) weather.update(dt, playing); showTemp(); scenery.update(dt, time, player.pos, play().state); if (DAY2 && playing && !paused) today?.update(moving ? 0 : dt); city.update(dt, time, player.pos, closing.wood ?? player.pos); sky.update(dt, time, player.pos); site.update(dt, time, player.pos); look.update(dt, time, player.pos); if (DAY2) { ctx.day?.update(dt); more?.update(dt, time, player.pos); } if (DAY3) ctx.power?.update(dt, time, player.pos);
    if (DAY2 && playing) noises?.update(dt, !paused && !moving); if (DAY3 && playing) noises3?.update(dt, !paused && !moving);
    const g = dist(site.front), hush = site.inside; if (playing) music.update(paused ? 0 : dt, closing.active ? 'done' : play().state, { outdoors: hush < 0.3, quiet: !audio.speaking && !paused && !(DAY3 && noises3?.still), tension: tense, hold: raised?.step === 'hush', ...(DAY3 && noises3 ? { cut: noises3.silent } : {}) }); const rest = DAY3 && noises3 ? noises3.hush : 1; const sound = { rain: climate.snow ? 0 : air.fall * rest, hail: air.hail * rest, crickets: climate.season === 'summer' ? Math.max(0, 1 - air.fall * 4) * (1 - 0.7 * air.wind) * rest : 0 }, gale = (0.55 + 1.1 * air.wind) * rest; audio.ambience(opening.active || closing.active ? { ...sound, ...(opening.active ? opening : closing).ambience } : { ...sound, generator: rest * outage.level * (DAY3 && ctx.power ? +ctx.power.engine : 1) * Math.max(0, 1 - g / 70) ** 1.6 * (1 - 0.6 * hush), wind: gale * (0.35 + Math.min(0.5, player.pos.y / 160)) * (1 - 0.8 * hush), inside: hush });
    ui.update({ player: { x: player.pos.x, z: player.pos.z, heading: -player.yaw }, way, marker: pin(), indoors: site.inside > 0.5 });
    hand.update(paused ? 0 : dt, { active: playing && !paused && !raised && !opening.active && !closing.active && story.state !== 'done', blocked: ui.blocked });
    if (!show) return; const finer = pace.judge(now, ui.still); if (finer) { renderer.setPixelRatio(finer); resize(); } draw();
  }
  if (params.has('cam')) { const [x, z, yaw, pitch, up] = params.get('cam')!.split(',').map(Number); player.place(x, z, yaw); bus.emit('input:look', { dx: 0, dy: -(pitch || 0) / 0.0024 }); player.pos.y += (up || 1.7) - 1.7; }
  await Promise.all([city.props.ready, terrain.pictures, look.ready, hand.ready, site.interior.ready]); mark('foliage'); // painted by workers, the trees are empty before
  frame(last, false); await warmUp({ renderer, scene, camera, post, draw, onProgress: (p) => ui.setLoading(0.8 + 0.2 * p) }).catch(console.warn); mark('warm'); // only saves time later, so a failure here stops nothing
  last = performance.now(); frame(last); reveal(canvas, store, second); pace.skip(last); renderer.setAnimationLoop((now) => { if (pace.due(now, ui.still)) frame(now); }); ui.setLoading(1); mark('ready'); tunes.then(() => voice.preload(DAY3 && third ? 'd3' : DAY2 && second ? 'd2' : ''));
  if (test) window.__cq = { ready: true, ...(DAY2 ? { today, sky, noises, more } : {}), ...(DAY3 ? { power: ctx.power, noises3 } : {}), renderer, info: renderer.info.memory, bus, player, story, ui, get way() { return way; }, site, scenery, net, city, terrain, PLACES, audio, music, opening, closing, progress, climate, weather, incidents, outage, fallen, air, hearing, lookout, get seek() { return seek; }, get work() { return work; }, get tense() { return tense; }, flash: () => sky.flash, get stats() { const r = renderer.info.render; return { fps: +pace.fps.toFixed(1), calls: r.calls, tris: r.triangles, ratio: pace.ratio, state: play().state, x: +player.pos.x.toFixed(1), z: +player.pos.z.toFixed(1) }; } };
  if (__TRIAL__ && test && ctx.power && params.has('power')) (await import('./day3-keys.ts')).createKeys({ power: ctx.power, sky, go: (x, z, turn) => player.place(x, z, turn), still: () => { if (today) today.update = () => {}; } });
}
boot().catch((e) => { console.error(e); ui.setLoading(0, 'Das Spiel konnte nicht geladen werden. Der Browser braucht WebGL 2 und eine Verbindung.'); });
