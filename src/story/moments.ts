// What happens on the way up the Föhrenkogel: small meetings, a different choice in every game. They never stop the player, and nobody needs them.
// A game has Gerti's radio check (weak between the houses, clear on the hill), two meetings in the streets and one in the wood right before the top.
import type { AsideLine, Point, StoryState } from '../core/events.ts';
import type { Asides } from './asides.ts';
/** ask: an offer to act; without an answer the moment ends there. voice, radio: for the recording. */
type Line = AsideLine & { ask?: string; radio?: boolean };
type Step = { say: Line; act?: undefined; wait?: undefined; reach?: undefined } | { act: string; say?: undefined; wait?: undefined; reach?: undefined } | { wait: number; say?: undefined; act?: undefined; reach?: undefined } | { reach: number; for: number; say?: undefined; act?: undefined; wait?: undefined };
/** What a moment sees of the world, see createMoments(). */
type View = { pos: Point; height: number; gone: number; signal: number; sees?: (p: Point) => boolean; busy: boolean };
type Moment = { steps: Step[] } & ({ at: 'street' | 'wood'; near: number; when?: undefined } | { at?: undefined; near?: undefined; when: (w: View & { meeting: boolean }) => boolean });
/** The meetings of one evening. home: the one that waits on the way back. */
export type Plan = { street: string[]; wood: string; home: string };
/** Where one takes place. yaw: where people look; away: where they leave to; from: out of the wood; cat, flee: where the animals sit and run. */
export type Meeting = Point & { yaw: number; away?: Point; from?: Point; cat?: Point; flee?: Point };
const G = 'Gerti, über Funk', DU = 'Du';
const say = (speaker: string, text: string, voice: string, more?: Partial<Line>): Step => ({ say: { speaker, text, voice, ...more } }), tell = (text: string): Step => ({ say: { text, quiet: true } }), wait = (s: number): Step => ({ wait: s }), act = (name: string): Step => ({ act: name });
/** Morse as the torch gives it: 1 light, 0 dark, one dit each. */
export const BLINK = [...'111010111010001110111010111'].map(Number), DIT = 0.18;

// at: slot; near: distance at which it begins; when(w): for those without a place. steps: say (with `ask`: an offer to act; without an answer it ends there), reach (metres, seconds), act, wait.
export const MOMENTS: Record<string, Moment> = {
  weak: { when: (w) => w.gone > 95 && w.height < 25 && w.signal < 0.42, steps: [say(G, 'Funkprobe! Du rauschst ganz schön. Zwischen uns stehen lauter Häuser. Geh nur weiter hinauf.', 'gerti', { radio: true, signal: true })] },
  clear: { when: (w) => w.height > 38 && w.signal > 0.9 && !w.meeting, steps: [say(G, 'Da bist du ja, ganz klar! Siehst, je höher du bist, desto weiter kommt der Funk.', 'gerti', { radio: true, signal: true })] },
  neighbour: { at: 'street', near: 26, steps: [
    say('Nachbarin', 'Hallo? Wissen Sie, was los ist? Bei uns ist alles finster.', 'neighbour1', { ask: 'Der Nachbarin antworten' }),
    { say: { speaker: DU, text: 'Der Strom ist in der ganzen Stadt weg. Im Leuchtturm Mitte gibt es Tee, Wärme und Funk.', quiet: true } },
    say('Nachbarin', 'Im Leuchtturm? Danke! Dann nehme ich die alte Frau Huber von nebenan gleich mit.', 'neighbour1'), act('leave')] },
  child: { at: 'street', near: 28, steps: [
    say('Mutter', 'Sie blinkt schon die ganze Zeit in die Nacht hinaus. Und keiner blinkt zurück.', 'neighbour4', { ask: 'Mit der Lampe zurückblinken' }), act('flash'),
    tell('Lang kurz lang kurz, lang lang kurz lang: Das ist CQ. Es heißt: Ruf an alle.'), act('joy'), say('Mutter', 'Schau, es hat dir wer geantwortet! Das vergisst sie nie.', 'neighbour4')] },
  radio: { at: 'street', near: 24, steps: [
    say('Aus dem Radio', 'Hier ist das Notprogramm. Der Strom ist in weiten Teilen des Landes weg. Schauen Sie bitte auf Ihre Nachbarn.', 'neighbour2', { radio: true }), act('talk'),
    say('Nachbar', 'Hast das gehört? Zwei Batterien, und das alte Radio redet noch. Das Handy ist tot.', 'neighbour3')] },
  light: { at: 'wood', near: 40, steps: [
    act('rustle'), tell('Da vorne bewegt sich ein Licht. Zwischen den Bäumen.'), { reach: 14, for: 40 },
    say('Mann mit Laterne', 'Nicht erschrecken, ich bin es nur! Ich suche unsere Katze. Hast du sie vielleicht gesehen?', 'neighbour2'), act('eyes'), wait(1.4),
    say('Mann mit Laterne', 'Da ist sie ja! Du alter Gauner, jetzt gehen wir heim.', 'neighbour2'), act('home')] },
  fox: { at: 'wood', near: 24, steps: [act('stare'), tell('Zwei Augen im Dunkeln. Sie schauen dich an.'), { reach: 9, for: 9 }, act('flee'), wait(0.5), tell('Ein Fuchs! Der hat sich mehr erschreckt als du.')] },
};
const HOMEWARD: StoryState[] = ['return', 'arrival'], left = (street: string[]) => of('street').find((id) => !street.includes(id))!; // who was not met on the way up waits on the way home
const of = (at: Moment['at']) => Object.keys(MOMENTS).filter((id) => MOMENTS[id].at === at), STREETS = 2, LOST = 28, PATIENCE = 15, AHEAD = 40; // metres and seconds until people give up; so many metres before a meeting nothing else should begin

/** -> { street: [id, id], wood: id }: never the same as in the game before. */
export function choose(random: () => number, last?: Plan | null): Plan {
  for (let i = 0; ; i++) {
    const pool = of('street'), street: string[] = []; while (street.length < STREETS) street.push(...pool.splice(Math.floor(random() * pool.length), 1));
    const wood = of('wood')[Math.floor(random() * of('wood').length)], p = { street, wood, home: left(street) }; if (i > 20 || JSON.stringify(p) !== JSON.stringify(last)) return p;
  }
}

/**
 * world(): { pos, height, gone (metres from the Leuchtturm), signal (Gerti, 0..1), sees(p) (is it in front of the player), busy (a dialog, another voice) }
 * spots: { street: [{x,z}, {x,z}], wood: {x,z} }; stage: { show(id, spot), hide(id), act(id, name), at(id) -> where the person is now }
 * asides: see asides.ts; remember(plan): called when a plan is made, last(): the plan of the game before
 */
export function createMoments({ world, spots, stage, asides, random = Math.random, last = () => null, remember = () => {} }: {
  world(): View; spots: { street: Meeting[]; home: Meeting; wood: Meeting | null }; asides: Pick<Asides, 'add' | 'clear' | 'busy'>; random?: () => number; last?(): Plan | null | undefined; remember?(plan: Plan): void;
  stage: { show(id: string, spot: Meeting): void; hide(id: string): void; act(id: string, name: string): void; at(id: string): Point | null };
}) {
  let plan: Plan | null = null, done = new Set<string>(), shown = new Set<string>(), now: string | null = null, step = 0, clock = 0, offer: string | null = null, answered = false, signed = false, rest = 0, quiet = -1, soon = false;
  const spotOf = (id: string): Meeting => (plan!.wood === id ? spots.wood! : plan!.home === id ? spots.home : spots.street[plan!.street.indexOf(id)]), ids = () => ['weak', ...plan!.street, plan!.wood, 'clear'], far = (w: View, p: Point) => Math.hypot(w.pos.x - p.x, w.pos.z - p.z);
  function finish() { if (now) done.add(now); now = null; offer = null; rest = 2.5; }
  function advance() { step++; clock = 0; offer = null; answered = false; quiet = -1; if (step >= MOMENTS[now!].steps.length) finish(); else enter(); }
  function enter() {
    const s = MOMENTS[now!].steps[step];
    if (s.say) { asides.add([s.say]); offer = s.say.ask ?? null; } else if (s.act) { if (s.act === 'flash') signed = true; stage.act(now!, s.act); }
  }
  function run(dt: number, w: View) {
    const m = MOMENTS[now!], s = m.steps[step], p = m.at && spotOf(now!); clock += dt;
    if (p && far(w, p) > (step > 2 ? LOST : Math.max(LOST, m.near + 5))) { asides.clear(); finish(); return; } // walked on: that is fine too
    if (s.say && !asides.busy && s.say.ask && !answered) { if (quiet < 0) quiet = clock; if (clock - quiet > PATIENCE) finish(); return; }
    if (s.say ? answered || !asides.busy : s.act ? true : s.wait ? clock > s.wait : s.reach ? far(w, stage.at(now!) ?? p!) < s.reach : false) advance(); else if (s.reach && clock > s.for) finish();
  }
  return {
    /** The moment that is happening, or null. */ get now() { return now; }, get plan() { return plan; }, /** Somebody waits just ahead: no random incident now, and Jakob does not call. */ get soon() { return soon; }, /** What the action button offers: text or null. */ get offer() { return offer; }, /** The child has got an answer. */ get signed() { return signed; },
    answer() { if (offer) { answered = true; offer = null; } },
    /** The shortcut: what Gerti would have said about the signal between the houses and up here is over. */
    skipped() { for (const id of ['weak', 'clear']) done.add(id); },
    /** Something bigger begins: the talk is over. */
    stop() { if (now) { asides.clear(); finish(); } },
    reset() { for (const id of shown) stage.hide(id); asides.clear(); shown.clear(); done.clear(); plan = now = offer = null; signed = soon = false; rest = 0; },
    /** Every frame of the running game, only on the way up. */
    update(dt: number, state: StoryState) {
      soon = false;
      if (state === 'place' && now) { const w = world(); if (!w.busy) run(dt, w); return; } // the last one may go on at the top
      if (plan && HOMEWARD.includes(state) && !done.has(plan.home)) {
        const w = world(), id = plan.home, d = far(w, spotOf(id)); if (now && now !== id) { asides.clear(); finish(); }
        if (!shown.has(id) && d < 95) { shown.add(id); stage.show(id, spotOf(id)); } else if (shown.has(id) && d > 110) { shown.delete(id); stage.hide(id); }
        for (const o of [...shown]) if (o !== id && far(w, spotOf(o)) > 60) { stage.hide(o); shown.delete(o); }
        if (now) { if (!w.busy) run(dt, w); } else if (!w.busy && !asides.busy && (rest -= dt) <= 0 && d < MOMENTS[id].near! && (w.sees?.(spotOf(id)) ?? true)) { now = id; step = clock = 0; answered = false; quiet = -1; enter(); }
        return;
      }
      if (state !== 'climb') { if (now) { asides.clear(); finish(); } if (shown.size) { const w = world(); for (const id of [...shown]) if (state === 'request' || far(w, spotOf(id)) > 60) { stage.hide(id); shown.delete(id); } } return; }
      if (!plan) { plan = choose(random, last()); remember(plan); }
      const w = world(); let near = false;
      for (const id of [...plan.street, plan.wood]) { const d = far(w, spotOf(id)); if (!done.has(id)) { near ||= id === plan.wood && d < 50; soon ||= d < MOMENTS[id].near! + AHEAD; } if (!shown.has(id) && !done.has(id) && d < 95) { shown.add(id); stage.show(id, spotOf(id)); } else if (shown.has(id) && d > 110) { shown.delete(id); stage.hide(id); } }
      if (now) { if (!w.busy) run(dt, w); return; }
      if (w.busy || asides.busy || (rest -= dt) > 0) return;
      for (const id of ids()) { if (done.has(id)) continue; const m = MOMENTS[id]; if (m.at ? far(w, spotOf(id)) < m.near && (w.sees?.(spotOf(id)) ?? true) : !soon && m.when({ ...w, meeting: near })) { now = id; step = clock = 0; answered = false; quiet = -1; enter(); return; } }
    },
    /** Plain JSON for the save. A moment that was cut off begins again. */
    snapshot: () => plan && { plan, done: [...done], signed },
    restore(s?: { plan?: Partial<Plan>; done?: string[]; signed?: boolean } | null) {
      const good = Array.isArray(s?.plan?.street) && s.plan.street.length === STREETS && s.plan.street.every((id) => MOMENTS[id]?.at === 'street') && MOMENTS[s.plan.wood!]?.at === 'wood';
      if (!good) return; plan = { street: [...s!.plan!.street!], wood: s!.plan!.wood!, home: left(s!.plan!.street!) }; done = new Set((Array.isArray(s!.done) ? s!.done : []).filter((id) => MOMENTS[id])); signed = !!s!.signed;
    },
  };
}
/**
 * The place in the wood, beside the way about 55 m before the top, where most room is between the trees.
 * field: the guide to the hill (src/core/guide.ts); room(x, z): metres to the next tree, 0 in a house.
 */
export function woodSpot(field: { before(p: Point, left: number): Point | null }, pos: Point, room: (x: number, z: number) => number) {
  let best: Meeting | null = null, most = -1;
  for (const left of [58, 52, 46]) {
    const p = field.before(pos, left), q = field.before(pos, left - 9); if (!p || !q) continue; const l = Math.hypot(q.x - p.x, q.z - p.z); if (l < 3) continue; const dx = (q.x - p.x) / l, dz = (q.z - p.z) / l;
    for (const side of [1, -1]) for (const o of [4.5, 6]) { // to: metres along the way and to the side
      const to = (along: number, out: number) => ({ x: p.x + dx * along - dz * out * side, z: p.z + dz * along + dx * out * side }), at = to(0, o), r = Math.min(4, room(at.x, at.z)); if (r <= most) continue;
      most = r; best = { ...at, yaw: Math.atan2(-dx, -dz), from: to(5, o + 9), cat: to(3, -4), flee: { x: dx * 6 - dz * 14 * side, z: dz * 6 + dx * 14 * side } }; // from: out of the wood; cat, flee: where the animals sit and run
    }
  }
  return best;
}
/** Everything that is recorded, for voice-lines.ts. */
export const spoken = () => Object.entries(MOMENTS).flatMap(([id, m]) => m.steps.filter((s) => s.say?.voice).map((s, i) => ({ id: `way-${id}-${i}`, ...s.say as Line & { voice: string } })));
