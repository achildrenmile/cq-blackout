import type { Context } from '../core/context.ts';
import type { Choice, Point } from '../core/events.ts';
import { MITZI } from '../people/mitzi.ts';
import type { Rgb } from '../people/looks.ts';
import type { Action, People, Role, Spawn } from '../people/people.ts';
import type { Figure } from '../story/types.ts';
import type { Site } from './site.ts';
import type { Station } from './station.ts';
import { climate } from '../core/climate.ts';
import { TALK } from './talk.ts';
import { OTHER_FIRST } from '../story/day1-content.ts';
// People in the Leuchtturm and the small things to do there. Coordinates are site coordinates, see interior-geo.ts.
/** Several answers: pick(id) gets the chosen one. */
export type Ask = (speaker: string, role: string, lines: string[], choices: Choice[], pick: (id: string) => void) => void;
/** What the action key offers here: its id and the words on the key. */
export type Offer = [id: string, label: string] | null;
type Place = { at: number[]; r: number; label(): string | null; run(): void };
const LIGHT: Record<'hall' | 'warm' | 'canteen' | 'corridor', Rgb> = { hall: [1.0, 0.87, 0.69], warm: [0.95, 0.68, 0.43], canteen: [0.98, 0.77, 0.54], corridor: [0.5, 0.52, 0.53] }, SEAT = 0.45, P = Math.PI;
// id, role, room, x, z, facing (0 looks at the door side), seat height, action, wishes; the first ones also exist on phones
const PEOPLE: [id: string, role: Role, room: keyof typeof LIGHT, x: number, z: number, facing: number, seat: number, action: Action, wish?: Partial<Spawn>][] = [
  ['jakob', 'helper', 'hall', 2.2, -4.28, 0, 0, 'idle'], ['vera', 'helper', 'hall', 3.02, -4.3, 0, 0, 'idle'], ['hall1', 'crowd', 'hall', 3.2, -0.76, P, SEAT, 'idle', { model: 'woman2' }], ['mitzi', MITZI.role, 'canteen', -6.55, -5.2, 0, 0, 'idle', { model: MITZI.model, look: MITZI.look }],
  ['warm1', 'crowd', 'warm', 8.95, -0.78, P, SEAT, 'talk', { model: 'man3' }], ['kid', 'crowd', 'warm', 10.45, -1.2, P, 0, 'idle', { scale: 0.74 }], ['eat1', 'crowd', 'canteen', -6.75, -0.86, P, SEAT, 'idle', { model: 'man1' }],
  ['bed1', 'crowd', 'warm', 6.35, -4.02, 0, 0.42, 'idle', { model: 'man2' }], ['eat2', 'crowd', 'canteen', -6.1, -2.22, 0, SEAT, 'talk', { model: 'man4' }], ['load', 'crowd', 'canteen', -9.75, -3.6, -P / 2, 0, 'idle', { model: 'man3' }], ['read', 'crowd', 'corridor', -0.75, -7.35, P, 0, 'idle', { model: 'man4' }],
  ['warm2', 'crowd', 'warm', 5.8, -0.78, P, SEAT, 'idle', { model: 'woman1' }], ['eat3', 'crowd', 'canteen', -9.0, -0.86, P, SEAT, 'idle', { model: 'woman2' }], ['wait', 'crowd', 'corridor', -5.9, -7.95, 0, SEAT, 'idle', { model: 'man2' }],
];
// Name in a dialog -> who that is
const SPEAKS: [name: string, id: string][] = [['Moser', 'moser'], ['Wallner', 'moser'], ['Kern', 'moser'], ['Berger', 'moser'], // 'moser' is whoever waits today
  ['Jakob', 'jakob'], ['Mitzi', 'mitzi'], ['Reiter', 'warm1']];
const COUNT = { low: 7, medium: 11, high: 14 }, MOSER_SEAT = [2.35, -0.76];
const INSIDE_STATES = ['climb', 'place', 'return', 'send2', 'dispatch'];

export type Life = ReturnType<typeof createLife>;

export function createLife(ctx: Context, { site, people, moserAt }: { site: Site; people: People | undefined; moserAt: Point }) {
  const { bus, quality } = ctx, W = site.world, room = site.interior, list = PEOPLE.slice(0, COUNT[quality.name] ?? 11), out = site.yaw;
  let me: Point = site.front, taken = false, mine = false, talking: ((pick: string) => void) | null = null, state = 'intro', moser = 'yard', who: Pick<Figure, 'role'> & Partial<Figure> = { role: 'resident' }, other = false, partner: string | null = null, sounds = () => false, relieved = () => false, walking: number[][] | null = null, warmed = false, back = false;
  list.forEach(([id, role, r, x, z, f, seat, action, wish]) => { people?.spawn({ id, role, ...W(x, z), facing: out + f, room: LIGHT[r], ...wish }); if (seat) people?.sit(id, seat); else room.person(id, { x, z }); if (action !== 'idle') people?.setAction(id, action); });
  /** Somebody else may wait today, see arrives.figure in day1-content.ts. */
  bus.on('story:cast', ({ first, cases }) => { other = cases[0] !== 'insulin'; const next = first.arrives.figure ?? { role: 'resident' }; if (JSON.stringify(next) === JSON.stringify(who)) return; who = next; seat(moser === 'bench' ? 'bench' : 'yard'); });
  function seat(where: string) { // she waits in the warm while the player is on the way
    moser = where; people?.remove('moser'); room.person('moser', null); walking = null;
    if (where === 'bench') { people?.spawn({ id: 'moser', ...who, ...W(MOSER_SEAT[0], MOSER_SEAT[1]), facing: out + P, room: LIGHT.hall }); people?.sit('moser', SEAT); } else people?.spawn({ id: 'moser', ...who, ...moserAt, facing: out });
  }
  function leave() { // the car is there: she walks out to the yard
    moser = 'leaving'; walking = [[1.0, -1.7], [0, -0.9], [0, 2.2], [1.6, 6.2]]; people?.sit('moser', 0);
    const next = () => { const q = walking?.shift(); if (!q) { if (moser === 'leaving') seat('yard'); return; } const p = W(q[0], q[1]); people!.walkTo('moser', p.x, p.z, next); }; if (people) next(); else moser = 'yard';
  }

  // Whoever speaks in a dialog turns to the player, stays with him, and moves the mouth while the voice is heard.
  const guests = new Set<string>(); // people of day two: they speak like whoever waits in the yard
  const near = (e: Point | null | undefined) => e && Math.hypot(e.x - me.x, e.z - me.z) < 6;
  function meet(id: string | null) { if (partner === id) return; if (partner) { people!.attend(partner, false); if (standing(partner)) { people!.setAction(partner, 'idle'); if (partner === 'moser') people!.face('moser', out); } } partner = id; if (id) people!.attend(id, true); }
  const standing = (id: string) => (id === 'moser' && moser === 'yard') || guests.has(id);
  bus.on('dialog', ({ speaker }) => { const id = people && SPEAKS.find(([n]) => speaker?.includes(n) && !speaker.includes('Funk'))?.[1]; meet(id && near(people!.eyes(id)) ? id : null); });
  for (const t of ['dialog:close', 'form:open', 'end', 'closing:start'] as const) bus.on(t, () => meet(null));

  // ---- things to do ----------------------------------------------------------
  const say = (speaker: string, role: string, lines: string[], label: string, then?: () => void) => { mine = true; talking = then ?? (() => {}); bus.emit('dialog', { speaker, role, lines, choices: [{ id: 'world:ok', label }] }); mine = false; };
  let shown = 0;
  for (const t of ['dialog', 'form:open', 'end'] as const) bus.on(t, () => { shown++; if (!mine) talking = null; });
  bus.on('dialog:choice', ({ id }) => { if (!id?.startsWith('world:') || !talking) return; const f = talking, was = shown; talking = null; f(id.slice(6)); if (shown === was) bus.emit('dialog:close', {}); }); // one dialog may follow the other without closing in between
  const ask: Ask = (speaker, role, lines, choices, pick) => { mine = true; talking = pick; bus.emit('dialog', { speaker, role, lines, choices: choices.map((c) => ({ id: `world:${c.id}`, label: c.label })) }); mine = false; };
  let station: Station | null = null; bus.on('node:packed', () => { taken = true; });
  const toast = (text: string) => bus.emit('toast', { text }), nodeHere = () => room.node.visible;
  const spots: Record<string, Place> = {
    'in:node': { at: [-3.7, -3.75], r: 1.5, label: () => (!nodeHere() ? null : state === 'climb' ? 'Mesh-Node mitnehmen' : 'Mesh-Node ansehen'), run() {
      if (state === 'climb') { bus.emit('node:taken', {}); toast('Node eingepackt. Auf zum Föhrenkogel.'); } else toast('Eine Box mit Antenne. Sie gibt Textnachrichten weiter.'); } },
    'in:board': { at: [0, -8.1], r: 1.7, label: () => 'Anschlagtafel lesen', run: () => say('Anschlagtafel', 'notice', ['„Oma Hedi: Wir sind bei Tante Gitti. Alles gut! Lukas und Mama.“', '„Suche Windeln, Größe 4.“ Darunter in anderer Schrift: „Liegen an der Anmeldung.“', (climate.snow ? '„Beim Nachbarn klopfen. Alle in ein Zimmer, das bleibt warm. Kerzen nie allein lassen.“' : '„Beim Nachbarn klopfen. Wasser abfüllen. Kerzen nie allein lassen.“')], 'Weiter') },
    'in:jakob': { at: [2.2, -3.5], r: 1.75, label: () => 'Mit Jakob sprechen', run() {
      const J: Record<string, string[]> = TALK.jakob, lines = state === 'climb' ? [...(nodeHere() ? J.nodeHere : J.nodeTaken), ...J.climb] : ['intro', 'request', 'dispatch', 'arrival'].includes(state) ? J[state] : J.other;
      say('Jakob', 'helper', other ? lines.map((l) => OTHER_FIRST[l] ?? l) : lines, 'Danke, Jakob.'); } },
    'in:map': { at: [-3.0, -5.4], r: 1.6, label: () => 'Karte ansehen', run: () => say('Karte am Funktisch', 'notice', ['Jemand hat die Gegend mit Filzstift gezeichnet. Der Föhrenkogel liegt genau zwischen uns und der Leitstelle.', 'Eine blaue Linie geht vom Leuchtturm hinauf und auf der anderen Seite hinunter. Daneben steht: „guter Platz!“'], 'Aha.') },
    'in:station': { at: [-2.35, -5.0], r: 1.7, label: () => station?.label() ?? null, run: () => station!.open(ask) },
    'in:tea': { at: [-6.6, -4.2], r: 1.6, label: () => 'Tee nehmen', run: () => say('Mitzi', 'helper', warmed ? TALK.mitzi.again : TALK.mitzi.tea, 'Danke, das tut gut.', () => { warmed = true; toast(climate.snow ? 'Du wärmst dir die Hände am Häferl.' : 'Der Tee tut gut.'); }) },
    'in:phones': { at: [-10.4, -3.75], r: 1.35, label: () => 'Ladetisch ansehen', run: () => toast('Elf Handys hängen am Generatorstrom. Netz hat keines, aber die Taschenlampe geht wieder.') },
    'in:family': { at: [9.3, -1.2], r: 2.2, label: () => 'Mit der Familie sprechen', run: () => say('Herr Reiter', 'resident', TALK.reiter.family, 'Schlaft dann gut.') },
  };
  // Outdoors, in the yard
  const yard: Record<string, Place> = {
    'yard:power': { at: site.power.at, r: 3.4, label: () => 'Notstromaggregat ansehen', run: () => say('Notstromaggregat', 'notice', ['Der Diesel brummt gleichmäßig. Er macht Licht und lädt die Akkus der Funkgeräte und die Handys im Leuchtturm.', 'Auf einem Zettel am Gehäuse steht: „Nur im Freien! Abgase im Haus sind lebensgefährlich. Tanken nur, wenn der Motor aus und kalt ist.“'], 'Gut zu wissen.') },
    'yard:small': { at: site.power.small, r: 2.4, label: () => 'Kleines Aggregat ansehen', run: () => toast('Ein tragbares Aggregat mit Benzinmotor. Es reicht für das Licht am Zelt und das Teewasser.') },
  };
  bus.on('player:interact', ({ id }) => (spots[id] ?? yard[id])?.run());
  return {
    moser: () => (moser === 'bench' ? W(MOSER_SEAT[0], -1.5) : moser === 'leaving' ? null : moserAt),
    /** heard(): a voice sounds just now. glad(): Frau Moser knows that help comes. */ setMood(heard: () => boolean, glad: () => boolean) { sounds = heard; relieved = glad; },
    /** Somebody more who can speak: the name in a dialog, the id in people.ts. */ knows(name: string, id: string) { SPEAKS.push([name, id]); }, /** The same person stands somewhere else now, as another figure. */ stands(name: string, id: string) { const e = SPEAKS.find(([n]) => n === name); if (e) e[1] = id; if (id !== 'jakob') guests.add(id); },
    /** Eyes of the person who speaks, null if it is a voice on the radio or somebody behind a wall. */
    speaker(name: string) { const id = SPEAKS.find(([n]) => name.includes(n))?.[1], e = id && people?.eyes(id); if (!e) return null; const indoors = site.local(e.x, e.z).z < 0; return indoors === site.inside > 0.5 || (state === 'arrival' && Math.hypot(e.x - me.x, e.z - me.z) < 40) ? e : null; },
    outside: () => moser === 'yard', /** Role, model and look of whoever waits. */ get figure() { return who; }, /** For the closing scene: she stands in the yard, or somebody else plays on. */ wait() { if (moser !== 'yard') seat('yard'); }, gone() { people?.remove('moser'); room.person('moser', null); walking = null; moser = 'gone'; }, useStation(v: Station) { station = v; },
    /** Where to go for the node: to the door, and inside in front of it. */ nodeAt: () => (site.inside > 0.02 ? W(-3.0, -3.4) : { x: site.door.x, z: site.door.z, label: 'Tür zum Leuchtturm', through: true }), get taken() { return taken; }, resume(v: boolean | undefined) { taken = !!v; back = true; }, // part of the save
    reset() { taken = false; warmed = false; if (moser !== 'yard') seat('yard'); },
    focus(pos: Point, yaw: number): Offer {
      const l = site.local(pos.x, pos.z); let best: Offer = null, near = 9;
      if (site.inside < 0.6) { // look at it, stand near it
        if (site.inside > 0) return null; const a = yaw - site.yaw;
        for (const [id, s] of Object.entries(yard)) { const dx = s.at[0] - l.x, dz = s.at[1] - l.z, d = Math.hypot(dx, dz); if (d < s.r && (-Math.sin(a) * dx - Math.cos(a) * dz) / (d || 1) > 0.6) return [id, s.label()!]; } return null;
      }
      for (const [id, s] of Object.entries(spots)) { const dx = s.at[0] - l.x, dz = s.at[1] - l.z, d = Math.hypot(dx, dz); if (d > s.r || room.room(l.x, l.z) !== room.room(s.at[0], Math.max(-8, s.at[1]))) continue; const a = yaw - site.yaw, face = (-Math.sin(a) * dx - Math.cos(a) * dz) / (d || 1); if (face < 0.45) continue; const k = d - face; const t = s.label(); if (t && k < near) { near = k; best = [id, t]; } }
      return best;
    },
    update(p: Point, story: string) {
      me = p; state = story; people?.mood('moser', relieved() || (state === 'arrival' && partner === 'moser') ? 1 : 0);
      if (partner && standing(partner)) { const e = people!.position(partner); if (e) people!.face(partner, Math.atan2(p.x - e.x, p.z - e.z)); people!.setAction(partner, sounds() ? 'talk' : 'idle'); }
      const v = site.view, l = site.local(p.x, p.z), away = Math.hypot(l.x, l.z);
      room.node.visible = ['intro', 'request', 'compose', 'send1', 'advice'].includes(state) || (state === 'climb' && !taken);
      const want = INSIDE_STATES.includes(state); if (want && moser === 'yard' && (back || away > 30 || site.inside > 0.9 && !v.outdoors)) seat('bench'); else if (!want && moser === 'bench') { if (away > 40 || !['arrival'].includes(state)) seat('yard'); else leave(); }
      if (state !== 'intro') back = false;
      for (const [id] of list) people?.setHidden(id, !v.rooms); if (moser === 'bench') people?.setHidden('moser', !v.rooms);
    },
  };
}
