import * as THREE from 'three';
import { climate } from '../core/climate.ts';
import { CASES, CHOICES } from './day1-content.ts';
import { tell } from './draw.ts';
import { createFarm, farmAt } from '../world/farm.ts';
import type { Sound } from '../audio/audio.ts';
import type { Events, Vehicle } from '../core/events.ts';
import type { Context } from '../core/context.ts';
import type { Action, Load, Pose, Spawn } from '../people/people.ts';
import type { Hum, SceneWorld, Scenery, Spot } from './types.ts';
// The closing scene: the ambulance comes, Frau Moser says thank you and drives to her father, the other two get their help,
// and from above candle after candle appears in the dark windows. The power stays off, day 1 is over.
// The opening ends with a flight down to the one lit house. This one flies up again from there.
const ease = (k: number) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, mix = (a: number, b: number, k: number) => a + (b - a) * k;
const RISE = 13; // seconds of the flight up, the end page comes before it is over
// Yard, in metres of the site. The road runs from the lower right to the upper left.
const COME: Spot[] = [[17.9, 52.2], [13.9, 48.9], [5.3, 41.2], [-0.6, 33.6]], STOP: Spot = [-4.2, 27], ROAD: Spot[] = [[-11.5, 25.9], [-20, 18.3], [-28.5, 10.7], [-36.9, 2.9], [-45.4, -4.7], [-53.9, -12.7], [-62.6, -20.7], [-71, -28.7], [-77.5, -35.7], [-90.1, -22.6], [-104.6, -7.4]];
// Sonnwendhof, a block of flats 160 m away, in metres of the world
type Neighbour = [x: number, z: number, model: string, face: number];
const SONN: Record<'cam' | 'look' | 'truck' | 'petek' | 'fire', Spot> & { heading: number; folk: Neighbour[]; neighbours: Neighbour[] } = { cam: [-1454.4, 51.6], look: [-1446.6, 56.4], truck: [-1441.2, 51.7], heading: -1.39, folk: [[-1449.6, 57.6, 'woman1', 0], [-1448.5, 57.0, 'man2', 3], [-1450.6, 57.0, 'man1', 0]], neighbours: [[-1449.6, 57.6, 'woman2', 4], [-1448.5, 57.0, 'man2', 0], [-1450.6, 57.0, 'man1', 0]], petek: [-1446.7, 57.6], fire: [-1445.6, 55.6] };

// The Kogelhof (world/farm.ts), in metres of the farm: fire engine, farmer, his wife, fire fighter
const HOF: Record<'cam' | 'look' | 'truck' | 'to' | 'farmer' | 'wife' | 'fire', Spot> & { crew: [Spot, Spot] } = { cam: [-1.6, 15.6], look: [-.7, 0], truck: [-9.6, 5.4], to: [0, 4.0], farmer: [1.5, 4.0], wife: [-1.3, 2.6], fire: [.35, 4.7], crew: [[7.35, 1.35], [-3.6, 3.4]] };

// Who is seen in which picture of TELL. On phones hardly anybody of them has been in the yard before.
const FACES: Record<string, string[]> = { car: ['man3', 'woman2'], nurse: ['woman2'], boxes: ['woman1', 'man2', 'man3'], guests: ['man1', 'man2', 'man4', 'woman1', 'woman2'], farm: ['man3', 'woman2'], interpreter: ['woman1', 'man4', 'woman2'], cellar: ['man1', 'man2', 'woman1', 'woman2'], fire: ['man1', 'man2', 'man3', 'woman1'] };

export type Closing = ReturnType<typeof createClosing>;
export function createClosing(ctx: Context, { site, city, terrain, sky, scenery, audio, music, voice, ui, compile = () => {} }: SceneWorld & { scenery: Scenery; audio: Pick<Sound, 'squelch' | 'door'>; compile?: () => void }) {
  type Shot = keyof typeof SHOTS;
  /** to: walks there, then: what he does when he has arrived. */
  type Act = { action?: Action | null; pose?: Pose | null; to?: Spot; then?: () => void; load?: Load };
  const { scene, camera, bus } = ctx, { people, cars, life, stage } = scenery, W = site.world, ground = (x: number, z: number) => terrain.heightAt(x, z);
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), quat = new THREE.Quaternion(), m4 = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  let t = 0, shot: Shot | null = null, shotAt = 0, waiting: { when: number; go: () => void }[] = [], run = 0, done: (() => void) | null = null, active = false, wide = 68, hum: Hum = { generator: 0.3, wind: 0.2, inside: 0 }, script = tell(); const cast = new Set<string>(), farm = createFarm(ctx, terrain); let atFarm = false;
  void scene;

  // ---- camera: x, height above the ground, z of the eye and of what it looks at; lens is the vertical angle ----
  const view = (x: number, y: number, z: number, tx: number, ty: number, tz: number, lens = 68) => { eye.set(x, y, z); aim.set(tx, ty, tz); quat.setFromRotationMatrix(m4.lookAt(eye, aim, up)); wide = lens; };
  const yard = (x: number, h: number, z: number, tx: number, th: number, tz: number, lens: number) => { const a = W(x, z), b = W(tx, tz); view(a.x, ground(a.x, a.z) + h, a.z, b.x, ground(b.x, b.z) + th, b.z, lens); };
  const light = (k: number) => { sky.dim.hemi = k; sky.dim.moon = k; };
  const SHOTS = {
    /** Over the shoulder of Frau Moser: blue light on the snow, then the ambulance itself. */
    come: (s: number) => yard(mix(2.7, 2.45, s / 5), 1.66, mix(3.9, 4.15, s / 5), mix(-1.2, -2.6, ease(s / 4)), 1.35, 20, 46),
    thanks: (s: number) => { const k = s / 10; yard(mix(0.95, 1.12, k), 1.58, mix(8.75, 8.35, k), 1.5, 1.36, 6.2, 33); },
    /** The two who found each other. */
    found: (s: number) => { const k = s / 10; yard(mix(0.8, 0.95, k), 1.56, mix(9.0, 8.7, k), 1.22, 1.34, 6.2, innerWidth < innerHeight ? 46 : 33); },
    /** Behind the two on their way to the side door. */
    board: (s: number) => yard(mix(-1.5, -1.8, s / 3), 1.6, mix(19.2, 19.9, s / 3), -3.9, 1.42, 26, 44),
    leave: (s: number) => yard(-14.4, 1.4, 29.6, mix(-4.4, -6.2, ease(s / 2.5)), 1.45, mix(25.6, 25.2, ease(s / 2.5)), 46),
    blankets: (s: number) => { const k = s / 6; yard(mix(-4.5, -4.75, k), 1.58, mix(13.0, 12.75, k), -6.35, 1.35, 10.2, 40); },
    lift: (s: number) => { const k = s / 7, [x, z] = SONN.cam, [a, b] = SONN.look; view(mix(x, x + 0.9, k), ground(x, z) + 1.6, mix(z, z + 0.5, k), a, ground(a, b) + 1.5, b, 42); },
    /** The boxes go out to the car. */
    guests: (s: number) => { const k = s / 7; yard(mix(3.1, 2.8, k), 1.62, mix(5.0, 5.3, k), -1.5, 1.3, 17, 46); },
    farm: (s: number) => { const k = s / 7, [x, z] = farmAt([mix(HOF.cam[0], HOF.cam[0] + .9, k), mix(HOF.cam[1], HOF.cam[1] - .5, k)]), [a, b] = farmAt(HOF.look); view(x, ground(x, z) + 1.65, z, a, ground(a, b) + 1.75, b, 42); },
    rise: (s: number) => {
      const k = ease(s / RISE), q = 1 - (1 - k) ** 1.7, over = Math.max(0, s - RISE * 0.75), a = W(mix(-4, -30, k) + Math.sin(over * 0.03) * 16, mix(31, 118, k)), f = W(mix(1, -2, k), mix(4, -62, k));
      view(a.x, site.base + mix(4.5, 58, q), a.z, f.x, site.base + mix(3.4, 2, k), f.z, 60);
      city.setCandles(ease((s - 2) / (RISE - 1))); light(mix(0.8, 0.42, ease(s / 9)));
    },
  };

  // ---- actors ----
  function act(id: string, spec: Partial<Spawn>, [x, z]: Spot, [lx, lz]: Spot, { action, pose, to, then }: Act = {}) { // looks at a point; `to`: walks there
    if (!people) return; const name = `end:${id}`; cast.add(name); people.spawn({ id: name, ...spec, x, z, facing: Math.atan2(lx - x, lz - z) }); if (action) people.setAction(name, action); if (pose) people.setPose(name, pose); if (to) people.walkTo(name, to[0], to[1], then);
  }
  const w = ([x, z]: Spot): Spot => { const p = W(x, z); return [p.x, p.z]; };
  const drop = (...ids: string[]) => { for (const id of ids) { people?.remove(`end:${id}`); cast.delete(`end:${id}`); } };
  function ambulance(pts: Spot[], speed: number) { const l = pts.map((p) => W(...p)); cars?.remove('end:ambulance'); cars?.spawn({ id: 'end:ambulance', kind: 'ambulance', ...l[0], heading: Math.atan2(l[1].x - l[0].x, l[1].z - l[0].z), speed }); cars?.lights('end:ambulance', true); cars?.drive('end:ambulance', l.slice(1)); }
  function clear() { farm.hide(); for (const id of cast) people?.remove(id); cast.clear(); for (const id of ['end:ambulance', 'end:fire', 'end:car']) cars?.remove(id); }
  // What is not in the town yet is fetched as soon as the ambulance is on its way. One of each vehicle stands far outside until a new game begins:
  // so the shaders are there before the scene, and stay when a vehicle of the scene goes.
  const STOCK: Vehicle[] = ['ambulance', 'fire']; bus.on('story:cast', ({ cases }) => { tonight = cases; atFarm = cases.some((id) => script.REQUESTS[id]?.picture === 'farm'); });
  const faces = (cases: string[]) => { for (const id of cases) { const r = script.REQUESTS[id]; if (r) people?.prepare([...(FACES[r.picture ?? r.vehicle] ?? []), ...(r.arrives.brings?.model ? [r.arrives.brings.model] : [])]); } }; let tonight: string[] = [];
  bus.on('help:dispatched', ({ requestId, vehicle }) => { if (vehicle !== 'ambulance' || !script.REQUESTS[requestId] /* a message of day two */ || !people || cast.size) return; faces(tonight); const p = W(0, 3); for (const [id, role] of [['medic', 'medic'], ['fire', 'firefighter']] as const) { act(id, { role }, [p.x, p.z], [p.x, p.z + 1]); people.setHidden(`end:${id}`, true); }
    STOCK.forEach((kind, i) => cars?.spawn({ id: `stock:${kind}`, kind, ...W(i * 12, 700) })); if (atFarm) farm.prepare(); compile(); });

  const cut = (name: Shot) => { shot = name; shotAt = t; city.setRoads(name !== 'farm'); /* paths draw lines on the empty slope behind it */ sky.dim.fog = name === 'rise' ? 0.12 : 0.5; light(name === 'lift' ? 1.45 : name === 'farm' ? 1.35 : 1); };
  const at = (when: number) => new Promise<void>((go) => waiting.push({ when, go })), pause = (s: number) => at(t + s);
  /** One recorded sentence with its caption; without sound it stays long enough to be read. */
  async function say(who: string, i: number, cls = '') {
    const { speaker, role, lines } = script.CLOSING[who], radio = role === 'mentor'; ui.cinema.caption(lines[i], radio ? 'Gerti, über Funk' : speaker, cls || (radio ? 'call' : 'talk'));
    const from = t; if (!await voice.line(lines[i])) await at(from + 1.2 + lines[i].length * 0.055);
  }
  const jakob = () => act('jakob', { role: 'helper', look: { face: 0 } }, w([-6.3, 10.2]), w([-4.6, 12.9]), { action: 'talk' });
  const near = () => { stage.at = null; farm.hide(); hum.generator = 0.18; hum.wind = 0.2; drop('c1', 'c2', 'g0', 'g1', 'g2', 'g3', 'g4', 'fire', 'fire2', 'fire3', 'wife', 'petek', 'lift0', 'lift1', 'lift2'); cars?.remove('end:fire'); };
  const gear = () => people?.setHidden('end:fire', false);
  /** The colleagues of the first fire fighter: two more, one on phones. [place, looks at, options] */
  const CREW: Spawn['look'][] = [{ beard: 0.9, beardCol: 0x4a2e1c }, { tache: 1, beardCol: 0x231a14 }], crew = (...at: [place: Spot, looks: Spot, options?: Act][]) => at.slice(0, ctx.quality.name === 'low' ? 1 : 2).forEach(([a, b, o], i) => act(`fire${i + 2}`, { role: 'firefighter', look: CREW[i], load: o?.load }, a, b, o));
  /** What is told about the other cases: `picture` of the case, or its vehicle. A new kind of help needs its picture here. */
  type On = () => boolean;
  const TELL: Record<string, (on: On, line: string) => Promise<void>> & { fire(on: On, line: string, cellar?: boolean): Promise<void> } = {
    async car(on, line) { // something is carried in: blankets, or water in summer
      const load = climate.season === 'summer' ? 'crate' : 'box'; near(); cut('blankets'); jakob();
      act('c1', { role: 'patrol', load, model: 'man3', look: { face: 0 } }, w([-3.4, 7.9]), w([-9, 6.5]), { action: 'carry', to: w([-7.2, 7.6]) }); act('c2', { role: 'patrol', load, model: 'woman2', look: { face: 0 } }, w([-3.0, 9.4]), w([-9, 6.5]), { action: 'carry', to: w([-6.6, 8.0]) });
      await say(line, 0); if (!on()) return; await pause(0.1); if (!on()) return;
    },
    async nurse(on, line) { // the nurse from the care home, and a fire fighter who has filled the canisters
      near(); cut('blankets'); jakob(); act('g0', { role: 'patrol', model: 'woman2', look: { face: 4, vest: 0x4a9fc4 } }, w([-7.3, 11.1]), w([-6.1, 10.3]), { action: 'idle', pose: 'cup' });
      act('fire', { role: 'firefighter', load: 'can' }, w([-3.2, 8.9]), w([-9, 6.5]), { action: 'carry', to: w([-6.1, 8.0]) }); gear(); crew([w([-1.7, 9.6]), w([-9, 6.5]), { action: 'carry', load: 'can', to: w([-4.7, 8.7]) }]);
      await say(line, 0); if (!on()) return; await pause(0.1);
    },
    async boxes(on, line) { // the cool boxes go out to the car, the chemist stays
      near(); cut('blankets'); jakob(); act('g0', { role: 'patrol', model: 'woman1', look: { face: 1 } }, w([-7.3, 11.1]), w([-6.1, 10.3]), { action: 'idle' });
      act('c1', { role: 'patrol', load: 'cool', model: 'man3', look: { face: 0 } }, w([-8.4, 7.4]), w([-3, 8]), { action: 'carry', to: w([-3.2, 8.9]) }); act('c2', { role: 'patrol', load: 'cool', model: 'man2', look: { face: 0 } }, w([-9.6, 6.9]), w([-3, 8]), { action: 'carry', to: w([-4.4, 8.2]) });
      await say(line, 0); if (!on()) return; await pause(0.1);
    },
    async interpreter(on, line) { // the teacher has come, and the parents from Poland can tell their story at last
      near(); cut('blankets'); jakob(); act('g0', { role: 'patrol', model: 'woman1', look: { face: 4 } }, w([-7.35, 11.0]), w([-8.0, 9.4]), { action: 'talk' });
      act('g1', { role: 'patrol', model: 'man4', look: { face: 1 } }, w([-7.9, 9.3]), w([-7.2, 10.8]), { action: 'talk' }); act('g2', { role: 'patrol', model: 'woman2', look: { face: 3 } }, w([-6.2, 9.0]), w([-7.2, 10.8]), { pose: 'cup' });
      await say(line, 0); if (!on()) return; await pause(0.1);
    },
    async guests(on, line) { // the fire brigade has brought the people from the bus to the Leuchtturm
      ui.cinema.caption(); near(); drop('jakob'); cut('guests'); const p = W(...STOP), q = W(...ROAD[0]); cars?.spawn({ id: 'end:fire', kind: 'fire', ...p, heading: Math.atan2(q.x - p.x, q.z - p.z) }); cars?.lights('end:fire', true);
      ([['woman2', 0, [0.1, 13.6], [-0.7, 8.4]], ['man2', 3, [0.7, 15.2], [0.9, 9.6]], ['woman1', 2, [-0.3, 16.6], [-0.5, 10.6]], ['man4', 1, [0.6, 18.2], [0.5, 12.2]], ['man1', 0, [-0.4, 19.8], [-0.2, 13.8]]] as [string, number, Spot, Spot][]).forEach(([model, face, a, b], i) => act(`g${i}`, { role: 'patrol', model, look: { face } }, w(a), w(b), { to: w(b) }));
      act('fire', { role: 'firefighter' }, w([-4.3, 17.6]), w([-1.5, 16.5]), {}); gear(); crew([w([1.9, 17.4]), w([0.3, 16]), {}], [w([-6.4, 23.6]), w([-2, 20]), {}]);
      await pause(0.6); if (!on()) return; audio.squelch(); await say(line, 0); if (!on()) return; await pause(0.3);
    },
    async farm(on, line) { // up at the farm: the fire brigade has brought the generator
      const [ax, az] = farmAt([0, 0]), [cx, cz] = farmAt(HOF.truck), [tx, tz] = farmAt(HOF.to), f = farmAt(HOF.farmer), h = farmAt(HOF.fire);
      ui.cinema.caption(); near(); drop('jakob'); stage.at = { x: ax, z: az }; hum.generator = 0.3; hum.wind = 0.35; farm.show(); cut('farm');
      cars?.spawn({ id: 'end:fire', kind: 'fire', x: cx, z: cz, heading: Math.atan2(tx - cx, tz - cz) }); cars?.lights('end:fire', true);
      act('petek', { role: 'patrol', model: 'man3', look: { face: 4 } }, f, h, { action: 'talk' }); act('wife', { role: 'patrol', model: 'woman2', look: { face: 0 } }, farmAt(HOF.wife), farmAt(HOF.cam), { pose: 'greet' }); act('fire', { role: 'firefighter' }, h, f, {}); gear(); crew([farmAt(HOF.crew[0]), farmAt([6.6, 2.9]), {}], [farmAt(HOF.crew[1]), farmAt(HOF.wife), {}]);
      await pause(0.2); if (!on()) return; audio.squelch(); await say(line, 0); if (!on()) return; await pause(0.1);
    },
    /** The people the fire brigade has brought out of the lift, or (cellar) those who may use their cellar again: Frau Fink and her neighbours. */
    async fire(on, line, cellar = false) {
      ui.cinema.caption(); drop('jakob', 'c1', 'c2'); stage.at = { x: SONN.look[0], z: SONN.look[1] }; hum.generator = 0; hum.wind = 0.35; farm.hide(); cut('lift');
      const cam: Spot = [SONN.cam[0] + 1.5, SONN.cam[1]]; cars?.spawn({ id: 'end:fire', kind: 'fire', x: SONN.truck[0], z: SONN.truck[1], heading: SONN.heading }); cars?.lights('end:fire', true); cars?.headlights('end:fire', false); // they would blind the camera
      (cellar ? SONN.neighbours : SONN.folk).forEach(([x, z, model, face], i) => act(`lift${i}`, { role: 'patrol', model, look: { face } }, [x, z], i === 1 ? cam : [SONN.petek[0], SONN.petek[1] - 1], { pose: i === 1 ? 'greet' : null, action: i === 0 ? 'talk' : 'idle' }));
      act('petek', { role: 'patrol', ...(cellar ? { model: 'woman1', look: { face: 4 } } : { model: 'man3', look: { face: 4 } }) }, SONN.petek, [-1449.6, 57], { pose: 'cup' }); act('fire', { role: 'firefighter' }, SONN.fire, [-1449, 57.4], {}); gear(); crew([[-1444.4, 54.2], SONN.fire, {}], [[-1447.9, 55.4], [-1449, 57.4], {}]);
      await pause(0.2); if (!on()) return; audio.squelch(); await say(line, 0); if (!on()) return; await pause(0.1); if (!on()) return;
    },
    cellar: (on, line) => TELL.fire(on, line, true),
  };
  async function play(mine: number, time: string, cases: string[], power: Events['closing:start']['power']) {
    const on = () => mine === run, folk = (id: string, on_: boolean) => people?.setAction(id, on_ ? 'talk' : 'idle');
    const { arrive: opening, arrives: { brings } } = script.REQUESTS[cases[0]], who = life.figure;
    // 1. The ambulance comes
    people?.face('moser', site.yaw + Math.atan2(-6, 21)); people?.lookAt('moser', false);
    cut('come'); ambulance([...COME, STOP], 11); for (const id of cases) cars?.remove(id); { const p = W(-10.4, 18.2), q = W(-9, 14); cars?.spawn({ id: 'end:car', kind: 'car', ...p, heading: Math.atan2(q.x - p.x, q.z - p.z) }); } // out of the way of the camera
    await at(0.4); if (!on()) return; ui.cinema.black(false); ui.cinema.caption('Leuchtturm Mitte', `${time} Uhr`);
    if (brings) act('mother', brings, w([3.1, 10.8]), w([1.9, 6.6]), { to: w([2.3, 7.9]) }); // she is seen before her daughter calls
    await at(2.2); if (!on()) return;
    // 2. Thank you
    const hello = say(opening, 0); // her voice comes before her face
    await pause(0.9); if (!on()) return; cut(brings ? 'found' : 'thanks'); people?.lookAt('moser', !brings); people?.face('moser', site.yaw - (brings ? 0.85 : 0.2)); folk('moser', true); hum.generator = 0.18;
    if (brings) act('mother', brings, w([0.62, 6.75]), w([1.6, 6.2]), { to: w([0.8, 6.4]), then: () => { const a = W(0.8, 6.4), b = W(1.6, 6.2); people?.face('end:mother', Math.atan2(b.x - a.x, b.z - a.z)); } });
    act('medic', { role: 'medic' }, w([-5.2, 9.4]), w([0, 6]), brings ? { to: w([-0.35, 4.9]) } : { action: 'carry', to: w([0.55, 5.3]) }); people?.setHidden('end:medic', false);
    await hello; if (!on()) return; await pause(0.1); if (!on()) return;
    await say(opening, 1); if (!on()) return; folk('moser', false); await pause(0.2); if (!on()) return;
    // 3. She gets in, and off they go
    ui.cinema.caption(); cut('board'); life.gone();
    if (brings) act('mother', brings, w([-3.75, 22.3]), w([-3.9, 25]), { to: w([-3.95, 25.6]) });
    act('moser', who, w([-3.0, 21.7]), w([-3.4, 25]), { to: w([-3.45, 25.2]) }); act('medic', { role: 'medic' }, w([-1.9, 22.3]), w([-2.6, 25]), { action: 'carry', to: w([-2.5, 25.9]) });
    await pause(2.1); if (!on()) return; drop('moser', 'medic', 'mother'); cut('leave'); audio.door(); ambulance([STOP, ...ROAD], 1.5);
    await pause(2.2); if (!on()) return;
    // 4. The others, in their order
    for (const id of cases.slice(1)) { const { vehicle, picture = vehicle, arrive } = script.REQUESTS[id]; await TELL[picture]?.(on, arrive); if (!on()) return; }
    // 6. Up over the roofs
    clear(); stage.at = null; cut('rise'); hum.generator = 0.12; ambulance(ROAD.slice(3), 9);
    await say('arriveLift', 1); /* Gerti's thanks end every game */ if (!on()) return; audio.squelch(); ui.cinema.caption('In den Fenstern stehen Kerzen.'); await pause(2.6); if (!on()) return; if (power) { ui.cinema.caption(CHOICES.power[power].closing); await pause(2.6); if (!on()) return; } ui.cinema.caption();
    await pause(0.2); if (!on()) return; ui.cinema.title(true); await pause(2.8); if (!on()) return; ui.cinema.title(false);
    await pause(0.3); if (on()) finish();
  }
  function finish() {
    if (!done) return; const go = done; done = null; run++; waiting = []; voice.stop(); clear(); life.gone(); stage.at = null;
    if (shot !== 'rise') { cut('rise'); shotAt = t - RISE * 0.8; } // skipped: the picture behind the end page is the same
    ui.cinema.end(); go();
  }
  return {
    /** From the first picture until a new game begins: the camera is ours, also behind the end page. */
    get active() { return active; }, get playing() { return !!done; }, get ambience() { return hum; }, get time() { return t; }, get shot() { return shot; }, /** Where trees are wanted instead of around the player: the farm is far away from him. */ get wood() { return active && shot === 'farm' ? stage.at : null; },
    /** -> Promise, resolved when the scene is over or skipped. The player has to stand in the yard. */
    start({ time, cases = CASES, vary = {}, power = null }: Pick<Events['closing:start'], 'time'> & Partial<Events['closing:start']>) {
      script = tell(cases, vary); t = 0; waiting = []; active = true; camera.zoom = 1; stage.on = true; hum = { generator: 0.35, wind: 0.2, inside: 0 }; life.wait(); clear(); faces(cases); ui.cinema.begin('closing');
      return new Promise<void>((go) => { done = go; play(++run, time, cases, power); });
    },
    /** Not in the first moment: the key that answered Frau Moser must not skip her thanks. */
    skip() { if (done && t > 1.2) finish(); },
    reset() { if (done) { done = null; ui.cinema.end(); } clear(); for (const kind of STOCK) cars?.remove(`stock:${kind}`); if (!active) return; run++; waiting = []; active = false; shot = null; stage.on = false; stage.at = null; city.setCandles(0); city.setRoads(true); Object.assign(sky.dim, { hemi: 1, moon: 1, fog: 1 }); camera.fov = innerWidth < innerHeight ? 78 : 68; camera.updateProjectionMatrix(); },
    /** After the player has set the camera. */
    update(dt: number) {
      if (!active) return; t += dt;
      const due = waiting.filter((e) => e.when <= t); waiting = waiting.filter((e) => e.when > t); for (const e of due) e.go();
      if (!shot) return; SHOTS[shot](t - shotAt); camera.position.copy(eye); camera.quaternion.copy(quat); camera.rotation.setFromQuaternion(quat, 'YXZ');
      const fov = innerWidth < innerHeight ? Math.min(82, wide * 1.45) : wide; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    },
  };
}
