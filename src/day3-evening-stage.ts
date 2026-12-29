// Day three, section 4, evening, "Null", in the world: the yard and the hall, the way up the hill with Niko and Jakob, the lit town, and the page at the end. The story is story/day3-evening.ts, what all sections share is day3-stage.ts.
import { createStage3, type Parts3, type Stage3 } from './day3-stage.ts';
import { sees } from './day2-stage.ts';
import { createLastPage, type LastPage } from './ui/day3-page.ts';
import { createThings, type Things } from './world/day3-evening-things.ts';
import { ease } from './core/talk.ts';
import { CAST } from './people/day2-cast.ts';
import { tuck } from './people/day3-seated.ts';
import { CAST3 } from './people/day3-cast.ts';
import { PLACES } from './world/places.ts';
import { CASES } from './story/day1-content.ts';
import { tell } from './story/draw.ts';
import { AGAIN } from './story/day3-evening-content.ts';
import { createEvening3, lastLine, pageOf, soundNow, type EveningOwn, type EveningSpot, type EveningState3 } from './story/day3-evening.ts';
import { season } from './story/day3-section.ts';
import type { Day3Memory } from './story/day3-memory.ts';
import type { Point } from './core/events.ts';
import type { Spawn } from './people/people.ts';
import type { PowerSave } from './world/day3-power.ts';

type Who = 'jakob-out' | 'gerti' | 'niko' | 'paul' | 'stromberger' | 'kofler' | 'mitzi-out';
/** at: metres of the yard; room: indoors; follow: walks along with the player, so many metres to his side; on: a place on the map. sit: height of the seat. */
type Where = { at?: readonly [number, number]; room?: true; follow?: number; on?: Point; sit?: number };
const HALL: Spawn['room'] = [1.0, 0.87, 0.69], LOST = 13; // metres until somebody who walks along is simply behind the player again: nobody walks as fast as he does
const LOOK: Record<Who, Pick<Spawn, 'role' | 'model' | 'look' | 'scale'>> = {
  'jakob-out': { role: 'helper' }, gerti: { role: 'resident', model: 'woman2', look: { face: 1 } }, niko: CAST.niko, kofler: CAST.kofler, 'mitzi-out': CAST3.mitzi(),
  paul: CAST3.paul(), stromberger: CAST3.stromberger(),
};
/** The same person stands somewhere else on ordinary days, see scene.ts. */
const ELSEWHERE: Partial<Record<Who, readonly [number, number, string]>> = { 'jakob-out': [2.2, -4.28, 'jakob'], kofler: [-4.5, 14.4, 'police1'], 'mitzi-out': [-6.55, -5.2, 'mitzi'] };
const NAMES: Partial<Record<Who, string>> = { 'jakob-out': 'Jakob', kofler: 'Kofler' };
const ALL = Object.keys(LOOK) as Who[], TOWN = { spital: 'on', linden: 'on', sonnwend: 'on', west: 'on' } as const;
const MAINS: Partial<PowerSave> = { quarters: { ...TOWN, mitte: 'on' }, house: 'mains' };
const ON_HILL: EveningState3[] = ['evening-town', 'evening-call', 'evening-quiet', 'evening-vest', 'evening-page'];

export function createEvening3Stage(p: Parts3) {
  const { bus, site, people, life, player, sky, audio } = p, K = PLACES.kogel, dist = (q: Point) => Math.hypot(q.x - player.pos.x, q.z - player.pos.z), ground = (q: Point) => ({ ...q, y: p.heightAt(q.x, q.z) });
  // On the hill: ahead is the town. The fox stands beside the node, the rock two steps in front of it, on the other side.
  const far = Math.hypot(site.front.x - K.x, site.front.z - K.z) || 1, ahead = { x: (site.front.x - K.x) / far, z: (site.front.z - K.z) / far }, onHill = (front: number, side: number) => ({ x: K.x + ahead.x * front - ahead.z * side, z: K.z + ahead.z * front + ahead.x * side }), town = Math.atan2(ahead.x, ahead.z), ROCK = onHill(2.2, 1.7), FOX = onHill(.2, -1.1);
  const spots: Record<EveningSpot, Point> = { desk: site.world(2.2, -3.5), cabinet: site.world(7.4, 6.0), engine: site.world(9.2, 6.9), porch: site.world(0.4, 3.6), door: site.world(0.6, -1.9), shop: { x: -1397, z: -269.5 }, hill: { x: K.x, z: K.z }, rock: ROCK };
  const here = new Map<Who, Where>(); let things: Things | null = null, page: LastPage | null = null, time = 0, peek = 0, since = 0, was: EveningState3 | null = null, hum = false, asked: { question: string; choices: { id: string; label: string }[] } | null = null, black = 0; const turnYaw = { x: 0, v: 0 }, turnPitch = { x: 0, v: 0 };
  let stage: Stage3 | null = null; const leaving = new Set<Who>(); const own = () => (stage!.story.snapshot() as { own: EveningOwn }).own; let kept: EveningOwn = { at: 0, zeroed: false, stopped: false, open: false, late: false };

  /** Where the story wants somebody now. null: nobody sees him this evening, or he is where he always is. */
  function wanted(id: Who, state: EveningState3): Where | null {
    const yard = state === 'evening-zero' || state === 'evening-dark' || state === 'evening-light', off = state === 'evening-door', stay = state === 'evening-seven' || off || state === 'evening-way'; // whoever is in the hall stays there until the player is on the hill
    switch (id) {
      case 'jakob-out': return yard ? { at: [6.0, 6.3] } : off ? { at: [1.7, -2.6], room: true } : state === 'evening-way' ? { follow: 1.6 } : ON_HILL.includes(state) ? { on: ROCK, sit: .46 } : null;
      case 'gerti': return state === 'evening-dark' && kept.at >= 1 || state === 'evening-light' ? { at: [0, 2.7] } : stay ? { at: [4.0, -2.4], room: true } : null;
      case 'niko': return off ? { at: [-0.4, -1.5], room: true } : state === 'evening-way' ? { follow: -1.7 } : state === 'evening-town' ? { on: onHill(3.4, -1.9) } : null;
      case 'paul': return off || state === 'evening-way' ? { at: [0.4, -0.9], room: true } : null;
      case 'stromberger': return stay ? { at: [0.7, -3.2], room: true } : null; case 'kofler': return stay ? { at: [3.7, -3.3], room: true } : null; case 'mitzi-out': return stay ? { at: [0.6, -4.6], room: true } : null;
    }
  }
  const key = (w: Where | null | undefined) => (w ? w.follow ? 'follow' : w.on ? `${w.on.x} ${w.on.z}` : `${w.at}` : ''), now = () => stage!.story.state as EveningState3, open = (): Who[] => ALL.filter((id) => key(here.get(id)) !== key(wanted(id, now())));
  const inView = (q: Point) => site.view.outdoors && site.inside < 0.5 && dist(q) < 90 && (dist(q) < 1.5 || (-Math.sin(player.yaw) * (q.x - player.pos.x) - Math.cos(player.yaw) * (q.z - player.pos.z)) / dist(q) > 0.3);
  /** Would the player see it if somebody came or went at this place of the map now? */
  const seen = (q: Point) => { const l = site.local(q.x, q.z); return Math.hypot(l.x, l.z) < 40 ? sees(p, [l.x, l.z]) : inView(q); };
  /** Behind the player, where he does not look. */
  const behind = (side: number, back = 3) => ({ x: player.pos.x + Math.sin(player.yaw) * back + Math.cos(player.yaw) * side, z: player.pos.z + Math.cos(player.yaw) * back - Math.sin(player.yaw) * side });
  const placeOf = (w: Where) => (w.follow ? behind(w.follow) : w.on ?? site.world(...w.at!)), DOOR = site.world(0, -0.4);
  let sitter: ReturnType<NonNullable<typeof people>['spawn']> = null;
  function spawn(id: Who, q: Point, w: Where) { const root = people?.spawn({ id, ...LOOK[id], ...q, facing: w.on ? town : site.yaw, ...(site.local(q.x, q.z).z < 0 && !w.on && !w.follow ? { room: HALL } : {}) }) ?? null; if (id === 'jakob-out') sitter = root; }
  /** At once, where nobody looks, or first at another place. */
  function put(id: Who, w: Where | null, from?: Point) { const name = NAMES[id]; if (name) life.stands(name, w || id === 'kofler' ? id : 'jakob'); if (!w) { here.delete(id); people?.remove(id); return; } here.set(id, w); spawn(id, from ?? placeOf(w), w); }
  /** On his own feet, through the door if there is a wall in between. */
  function walks(id: Who, to: Point, then?: () => void) {
    const at = people?.position(id); if (!at) { then?.(); return; } const wall = Math.hypot(site.local(to.x, to.z).x, site.local(to.x, to.z).z) < 40 && (site.local(at.x, at.z).z < 0) !== (site.local(to.x, to.z).z < 0); if (!wall) { people!.walkTo(id, to.x, to.z, then); return; }
    const w = here.get(id); people!.walkTo(id, DOOR.x, DOOR.z, () => { if (here.get(id) === w) people!.walkTo(id, to.x, to.z, then); });
  }
  /** Nobody appears or vanishes before the player's eyes: whoever is seen walks, all others stand where they belong. */
  function arrange() {
    for (const id of open()) {
      const to = wanted(id, now()), at = people?.position(id), from = at && here.has(id) ? at : null, home = ELSEWHERE[id] && site.world(ELSEWHERE[id][0], ELSEWHERE[id][1]);
      if (to?.follow) { if (site.inside <= 0.02 || !from) put(id, to); /* they come out of the door after him */ continue; }
      if (from && leaving.has(id) && !to) { if (!seen(from)) { leaving.delete(id); put(id, null); } continue; }
      if (!to) { // back to where he always is, home down the path, or out of the door
        const end = home ?? (id === 'niko' ? spots.shop : DOOR); if (!from || (!seen(from) && !seen(end)) || (id === 'niko' && (dist(from) > 45 || !seen(from)))) { put(id, null); continue; } leaving.add(id); walks(id, end, () => { leaving.delete(id); if (!wanted(id, now())) put(id, null); }); continue;
      }
      const goal = placeOf(to); if (from) { leaving.delete(id); here.set(id, to); if (!seen(from) && !seen(goal)) spawn(id, goal, to); else walks(id, goal); continue; }
      if (!seen(goal) && !(home && seen(home))) { put(id, to); continue; } put(id, to, home && (to.room || seen(home)) ? home : DOOR); walks(id, goal);
    }
  }
  const settle = () => { leaving.clear(); for (const id of open()) put(id, wanted(id, now())); };
  /** Everybody is there and stands still. Niko on his way home keeps nobody waiting. */
  const settled = () => { kept = own(); return !open().some((id) => wanted(id, now())) && ![...here.keys()].some((id) => wanted(id, now()) && !here.get(id)?.follow && people?.position(id)?.walking); };
  /** Who walks along: beside and a little behind. Whoever has fallen back is behind the player again, unseen. */
  function walk(id: Who, side: number) { const at = people?.position(id); if (!at) return; const to = behind(side, 1.2); if (dist(at) > LOST && !inView(at)) { put(id, { follow: side }); return; } if (Math.hypot(at.x - to.x, at.z - to.z) > 1.4) people?.walkTo(id, to.x, to.z); else if (!at.walking) people?.face(id, Math.atan2(player.pos.x - at.x, player.pos.z - at.z)); }

  /** What came of the emergencies of day one. null: it was played before the browser kept them. */
  function results() { const last = p.last?.(); if (!last?.cases?.length) return null; const { REQUESTS } = tell(last.cases as typeof CASES, last.vary ?? {}); return last.cases.flatMap((id) => (REQUESTS[id] ? [REQUESTS[id].result] : [])); }
  const memory = () => stage!.story.result.memory as Day3Memory;
  function showPage(atOnce: boolean) {
    if (!page) { page = createLastPage(bus, p.root, { now: { season: season(), operator: memory().operator }, line: lastLine }); bus.emit('day3:page', { asks: false }); }
    if (!page.open) { page.show(pageOf(memory(), results()), atOnce); black = atOnce ? 0.1 : 1.8; } if (asked) { page.ask(asked.question, asked.choices); asked = null; }
    else if (stage!.story.over && !page.done) { page.answered(memory().evening.radio); bus.emit('day3:page', { asks: true }); }
  }
  bus.on('dialog', (d) => { if (stage?.story.state === 'evening-page') { asked = { question: d.lines.join(' '), choices: d.choices }; bus.emit('day3:page', { asks: true }); /* in the same moment, so that the window itself is never seen */ } });
  // Gerti comes to the door only when it is really still; she wears the night around her
  bus.on('aside', ({ text }) => { if (text === AGAIN.silence) people?.setPose('gerti', 'fold'); });

  function yard() {
    if (!things) { const scene = site.node?.parent; if (scene) things = createThings(scene); } if (!things) return; things.clear(); const c = site.world(7.4, 5.0); things.cabinet(ground(c), site.yaw); things.rock(ground(ROCK), town);
  }
  /** What the hands have done stands there, also after a reload. */
  function show(state: EveningState3) {
    if (!things) return; const o = kept, mains = state !== 'evening-ready'; things.dial(['evening-ready', 'evening-zero'].includes(state) ? 'generator' : state === 'evening-dark' ? (o.zeroed ? 'zero' : 'generator') : 'grid', mains);
    things.fox(ON_HILL.includes(state) ? ground(FOX) : null, town, state === 'evening-town' && since < 3 ? 'seek' : 'on');
  }
  /** The rotary switch and the generator are two things: whoever stops the generator first is in the dark one grip earlier. */
  function grips(state: EveningState3) { if (!p.power) return; const before = state === 'evening-ready' || state === 'evening-zero', dark = state === 'evening-dark'; p.power.house = before || (dark && !kept.zeroed) ? 'generator' : dark ? 'none' : 'mains'; p.power.engine = before || (dark && !kept.stopped); }
  function make(): Stage3 {
    const night = { winter: 'night', summer: 'dusk' } as const, late = { winter: 'night', summer: 'night' } as const, first: Partial<PowerSave> = { quarters: { ...TOWN, mitte: 'off' }, house: 'generator' }, beside: Partial<PowerSave> = { quarters: { ...TOWN, mitte: 'on' }, house: 'generator' };
    return createStage3<EveningSpot, EveningState3>(p, createEvening3, {
      spots, begin: { ...site.world(2.2, -2.4), yaw: site.yaw }, weather: { winter: 'clear', summer: 'clear' },
      light: { 'evening-ready': night, 'evening-zero': night, 'evening-dark': night, 'evening-light': night, 'evening-seven': night, 'evening-door': night, 'evening-way': night, 'evening-town': late, 'evening-call': late, 'evening-quiet': late, 'evening-vest': late, 'evening-page': late },
      power: { 'evening-ready': first, 'evening-zero': beside, 'evening-dark': { ...beside, house: 'none' }, 'evening-light': MAINS, 'evening-seven': MAINS, 'evening-door': MAINS, 'evening-way': MAINS, 'evening-town': MAINS, 'evening-call': MAINS, 'evening-quiet': MAINS, 'evening-vest': MAINS, 'evening-page': MAINS },
      enter() { for (const id of ALL) put(id, null); life.knows('Kofler', 'kofler'); yard(); page?.remove(); page = null; asked = null; was = null; since = 0; hum = false; leaving.clear(); },
      leave() { for (const id of ALL) put(id, null); sitter = null; things?.clear(); bus.emit('sound:stop', { name: soundNow('town-hum').name }); if (sky.dim) sky.dim.fog = 1; }, // the page stays: the player leaves it himself
      ready: settled,
      update(dt) {
        const state = stage!.story.state as EveningState3, live = was !== null; time += dt; since += dt; if ((peek -= dt) < 0 || state !== was) { peek = 0.2; kept = own(); }
        if (state !== was) { // the light follows what has just been done; after a reload it is there already
          since = live ? 0 : 9; if (live) { if (state === 'evening-zero') p.power?.set('mitte', 'on', 4); } else settle(); was = state;
        }
        grips(state); if (state === 'evening-page') { showPage(!live); if (black > 0 && (black -= dt) <= 0) audio.mute(true); return; }
        show(state); things?.update(dt, time); arrange();
        for (const [id, w] of here) { const q = people?.position(id); people?.setHidden(id, q && !w.on && !w.follow && site.local(q.x, q.z).z < 0 ? !site.view.rooms : !site.view.outdoors); if (state === 'evening-way' && w.follow) walk(id, w.follow); else if (w.sit && q && !q.walking) { people!.sit(id, w.sit); people!.face(id, town); if (id === 'jakob-out') tuck(sitter); } else if (!w.follow && q && !q.walking && dist(q) < 9) people!.face(id, Math.atan2(player.pos.x - q.x, player.pos.z - q.z)); }
        people?.setAway(Object.entries(ELSEWHERE).filter(([id]) => here.has(id as Who)).map(([, e]) => e[2])); // each of them is in one place only
        const above = dist(K) < 60; if (above !== hum) { hum = above; if (above) bus.emit('sound:play', { ...soundNow('town-hum'), level: 0.5 }); else bus.emit('sound:stop', { name: soundNow('town-hum').name }); }
        if (sky.dim) sky.dim.fog += ((above ? 0.12 : 1) - sky.dim.fog) * Math.min(1, dt * 0.9);
        if (state === 'evening-vest') look(dt);
      },
    });
  }
  /** The last words of the game are spoken in the picture: the eyes turn to Jakob, as in every talk. */
  function look(dt: number) {
    if (since < dt * 1.5) { turnYaw.v = turnPitch.v = 0; people?.setPose('jakob-out', 'fold'); } const dx = ROCK.x - player.pos.x, dz = ROCK.z - player.pos.z, to = Math.atan2(-dx, -dz), wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
    turnYaw.x = player.yaw; turnPitch.x = player.pitch; ease(turnYaw, turnYaw.x + wrap(to - turnYaw.x), 0.8, dt); ease(turnPitch, Math.atan2(-0.75, Math.hypot(dx, dz) || 1), 0.8, dt); player.turn(turnYaw.x, turnPitch.x);
  }
  stage = make(); return stage;
}
