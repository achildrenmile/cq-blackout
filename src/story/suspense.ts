// What makes the evening gripping: the node goes up by hand, a stranger is lost in the noise and won back, the light goes out,
// other people are on the air, and one number says how tense it is right now. Pure logic like day1.ts, no DOM, no three.js.
// Nothing here can be lost: whoever waits gets help, it only takes longer.
import { ASIDES, CHOICES, DIALOGS, GREETING, HAIL, NIGHT, TRAFFIC, TRUCKER } from './day1-content.ts';
import { broken } from './broken.ts';
import type { Bus } from '../core/bus.ts';
import type { AsideLine, BatteryUse, BuildStep, Events, Point, RadioState, Seek, Stand, StoryState, Work } from '../core/events.ts';
import type { ActionName, DayApi, State } from './day1.ts';
import type { Told } from './draw.ts';
import type { PersonCase } from './types.ts';

const GERTI = 'Gerti, über Funk';
/** Work with the hands: hold the action key. seconds of holding; `then`: what follows by itself. */
type WorkStep = { label: string; time: number; wait?: undefined; next: BuildStep | null } | { wait: number; label?: undefined; time?: undefined; next: BuildStep | null };
export const WORK: Record<BuildStep, WorkStep> = {
  stand: { label: 'Stativ aufstellen', time: 1.1, next: 'mast' },
  mast: { label: 'Mast hochziehen', time: 1.4, next: 'on' },
  on: { label: 'Node einschalten', time: 0.8, next: 'link' },
  link: { wait: 3, next: 'gust' }, // the lamp is yellow, the node looks for the others
  gust: { label: 'Mast festhalten!', time: 3.2, next: 'hush' },
  hush: { wait: 2.8, next: null }, // silence, nobody knows yet
};
export const GOOD = 0.7; // a place where the node may stand
const REACH = 4, SEARCH = 40, LOOK = 4.4; // metres to the tripod; seconds of searching until any place will do, seconds for the view before the bars come
const CALL = { cry: 3.4, first: 0.3, clear: 0.6, hold: 2.4, plea: 5.5, window: 45, point: 10 }; // quality to be heard at all and to be understood, seconds
const GAP = 9, CHATTER = [70, 130], CALM = 20; // seconds between two beats, between two snatches of foreign traffic, of peace after a success
const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/**
 * host (day1.ts): { bus, api, s() the saved state, script() the texts of this game, after(t, action), dialog(id), objective(), radio(text), enter(state), distanceTo(id), first() id of the first case, placed() the node is up, free() nothing is open }
 * api, all optional: survey() -> 0..1 how good the place is for the node; bestSpot() -> {x, z};
 *   signal(id, late) -> 0..1 how well 'gerti' or a caller is heard; clearer(id, late) -> {x, z} where he is heard better; light() -> can the light fail
 */
export type Host = {
  bus: Bus; api: DayApi; s(): State; script(): Told; after(t: number, action: ActionName): void; dialog(id: string): void; objective(): void; enter(state: StoryState): void;
  distanceTo(id: string): number | null; first(): string; placed(): void; free(): boolean;
};
export function createSuspense(host: Host) {
  const { bus, api } = host;
  let held = false, search = 0, gap = 0, chatter = 60, calm = 0, plea = 0, seen = '', hailed: { key: string | null; at: number } = { key: null, at: -99 }, clock = 0, spot: Point | null = null;
  const S = host.s, say = (lines: AsideLine[]) => bus.emit('aside:say', { lines });
  const signal = (id: string, late = false) => { const q = api.signal?.(id, late); return Number.isFinite(q) ? q! : 1; };
  const survey = () => { const q = api.survey?.(); return Number.isFinite(q) ? q! : 1; };
  const seek = (d: Seek | null) => { const key = d ? JSON.stringify([d.title, d.text, Math.round(d.quality * 20), (d as { said?: string }).said]) : ''; if (key !== seen) { seen = key; bus.emit('seek', d); } };
  const work = (d: Work | null) => bus.emit('work', d);

  // ---- the node ---------------------------------------------------------
  const pos = () => { const p = api.playerPos?.(); return p && Number.isFinite(p.x) && Number.isFinite(p.z) ? p : null; };
  const atNode = () => { const b = S().build, p = pos(); return !b || !p || !Number.isFinite(b.at?.x) || near(p, b.at!) < REACH; };
  const goodSpot = () => survey() >= GOOD || search > SEARCH;
  function show() { const { build } = S(); if (build) bus.emit('node:build', { step: build.step, k: build.k, held }); }
  /** The action key goes down at the hill. */
  function press() {
    const s = S();
    if (!s.build) {
      if (!goodSpot()) { bus.emit('toast', { text: 'Hier ist die Verbindung zu schwach. Geh ein paar Schritte, bis die Balken voll sind.' }); return; }
      const p = pos();
      s.placing = true; s.build = { step: 'stand', k: 0, at: p ? { x: p.x, z: p.z, yaw: p.yaw } : null };
      seek(null); if (s.state === 'climb') host.enter('place');
      bus.emit('node:raise', { at: s.build.at }); host.objective();
    }
    if (!atNode() && ['stand', 'mast', 'on'].includes(s.build.step)) { const p = pos()!; s.build = { step: 'stand', k: 0, at: { x: p.x, z: p.z, yaw: p.yaw } }; bus.emit('node:raise', { at: s.build.at }); } // carried on to another place
    if (WORK[s.build.step].label && atNode()) { held = true; show(); }
  }
  const release = () => { if (!held) return; held = false; show(); };
  function finished(step: BuildStep) {
    const s = S(), { next } = WORK[step];
    held = false;
    bus.emit('node:step', { step });
    if (next) { s.build!.step = next; s.build!.k = 0; show(); return; }
    s.raise = s.build!.at; s.build = null; work(null); seek(null); calm = CALM; host.placed();
  }
  function build(dt: number) {
    const s = S(), b = s.build!, w = WORK[b.step]; if (s.linked) { s.build = null; work(null); return; }
    if (w.wait) { b.k += dt / w.wait; work(null); }
    else {
      const here = atNode(); if (!here) held = false;
      b.k = held ? b.k + dt / w.time! : b.step === 'gust' ? Math.max(0, b.k - dt * 0.12) : b.k; // the wind takes back a little, never everything
      work(here ? { text: w.label!, k: Math.min(1, b.k), held, urgent: b.step === 'gust' } : null);
    }
    if (b.step === 'link') seek({ kind: 'node', title: 'Der Node sucht Verbindung', quality: Math.min(0.6, b.k * 0.8), text: 'Noch leuchtet die Lampe gelb.' });
    else if (b.step === 'gust') seek({ kind: 'node', title: 'Verbindung weg', quality: 0, text: 'Eine Böe! Der Mast kippt!' });
    else if (b.step === 'hush') seek({ kind: 'node', title: 'Der Node sucht Verbindung', quality: 0.1 + b.k * 0.2, text: 'Er steht. Jetzt still sein und warten.' }); else seek(null);
    show(); if (b.k >= 1) finished(b.step);
  }
  /** On the hill, before the tripod stands: the bars say where it is good. */
  function searching(dt: number) {
    search += dt; const q = survey(), good = goodSpot();
    if (search > CALL.point && !good && !spot) { spot = api.bestSpot?.() ?? null; if (spot) host.objective(); }
    if (search > LOOK) seek({ kind: 'node', title: 'Platz für den Node', quality: q, text: good ? 'Hier geht es auf beide Seiten gut. Stell ihn auf!' : q > 0.45 ? 'Schon besser. Noch ein paar Schritte.' : 'Schwach. Geh herum und schau auf die Balken.' });
  }

  // ---- the stranger -----------------------------------------------------
  const caller = (id: string) => host.script().REQUESTS[id].arrives.from!;
  function startCall(id: string) {
    const s = S(); if (s.call) return; const she = host.script().REQUESTS[id].call!.she ? '-she' : '';
    s.call = { id, phase: 'first', t: 0, good: 0 }; spot = null; plea = 0;
    if (s.beats.includes('cry')) say([{ speaker: GERTI, text: host.script().ASIDES[`cry-again${she}`], states: ['dispatch'] }]);
    host.objective();
  }
  /** Choice in the first dialog: in the middle of the answer he is gone. */
  function lose() {
    const s = S(); if (!s.call) return; const c = host.script().REQUESTS[s.call.id].call!;
    Object.assign(s.call, { phase: 'lost', t: 0, good: 0 }); spot = null; plea = -4;
    say([{ speaker: c.stranger, text: `${c.cut} …`, full: c.cut, signal: caller(s.call.id), cut: true }]);
    host.objective();
  }
  function hunt(dt: number) {
    const s = S(), call = s.call!, c = host.script().REQUESTS[call.id].call!, late = call.phase === 'lost'; call.t += dt; plea += dt;
    let q = signal(caller(call.id), late); if (call.t > CALL.window) q = Math.max(q, 0.9); // he has found a window himself
    const need = late ? CALL.clear : CALL.first; call.good = Math.max(0, call.good + (q >= need ? dt : -dt * 0.7));
    if (call.t > CALL.point && q < need && !spot) { spot = api.clearer?.(caller(call.id), late) ?? null; if (spot) host.objective(); }
    const list = late ? c.pleas : c.cry, text = call.t > CALL.window ? c.window : list[Math.floor(Math.max(0, plea) / CALL.plea) % list.length];
    if (host.free()) seek({ kind: 'voice', from: caller(call.id), title: c.stranger, quality: q, text: broken(text, q) === '…' ? 'Nur Rauschen. Geh ein paar Schritte, die Balken zeigen dir den Weg.' : `„${broken(text, q)}“`, said: text });
    if (call.good < (late ? CALL.hold : CALL.cry) || !host.free() || s.tx.busy || s.tx.phase !== 'idle') return;
    seek(null); spot = null; const { dialogs } = host.script().REQUESTS[call.id];
    if (late) { call.phase = 'talk'; calm = CALM; host.dialog(dialogs.ask); } else { call.phase = 'met'; host.dialog(dialogs.first!); }
    host.objective();
  }

  // ---- on the way up ----------------------------------------------------
  /**
   * Small steps of rising stakes while the player climbs. One at a time, never over a meeting. Gerti fills the first empty streets, then it gets serious.
   * Nothing begins so close to the top that it would still be told there: the search needs the ears. Whoever takes the shortcut hears the stranger, and the news if there is room.
   */
  function beats(dt: number) {
    const s = S(); if ((gap -= dt) > 0 || !s.box || !host.free() || api.busy?.()) return;
    const done = s.beats, gone = host.distanceTo('leuchtturm') ?? 0, hill = host.distanceTo('kogel') ?? 999, first = host.script().REQUESTS[host.first()] as PersonCase, stranger = s.cases.find((id) => host.script().REQUESTS[id].call && s.req[id].status === 'new');
    const tell = (id: string, lines: AsideLine[]) => { done.push(id); gap = GAP; say(lines.map((l) => ({ states: ['climb', 'place'], ...l }))); };
    const cry = (n: number) => { const call = host.script().REQUESTS[stranger!].call!, q = Math.min(n ? 0.55 : 0.38, signal(caller(stranger!))); return [{ speaker: call.stranger, text: broken(call.cry[n], q), full: call.cry[n], signal: caller(stranger!), q }, ...(done.includes('cry') ? [] : [{ speaker: GERTI, text: host.script().ASIDES[`cry-heard${call.she ? '-she' : ''}`], signal: true }])]; };
    const G1 = (id: string, text: string) => tell(id, [{ speaker: GERTI, text, signal: true }]);
    if (hill < 45) return;
    if (hill > 260 && !done.includes('cry') && !s.again) {
      if (gone > 12 && !done.includes('drill')) { G1('drill', ASIDES['intro-exercise']); return; }
      if (gone > 48 && !done.includes('station') && s.operator !== 'ham') { G1('station', DIALOGS.advice.lines[1]); return; }
      if (gone > 48 && !done.includes('station')) { G1('station', ASIDES['relay-ham']); return; } // every amateur asks why not over the relay
      if (gone > 165 && !done.includes('first')) { G1('first', ASIDES[s.operator === 'ham' ? 'intro-ham' : 'intro-2']); return; }
    }
    if (stranger && hill < 190 && !done.includes('cry2')) { const l = cry(1); tell('cry2', l); if (!done.includes('cry')) done.push('cry'); return; }
    if (stranger && gone > 130 && hill > 260 && !done.includes('cry')) { const l = cry(0); tell('cry', l); return; }
    if (gone > 270 && hill > 70 && !done.includes('news')) { const sent = s.req[host.first()].status === 'done', text = sent ? first.slow : first.news; if (text) { tell('news', [{ speaker: GERTI, text, signal: true }]); return; } }
    if (hill < 110 && !done.includes('wind')) { if (api.stormy?.()) done.push('wind'); /* she has just told of the storm */ else tell('wind', [{ speaker: GERTI, text: ASIDES.wind, signal: true }]); bus.emit('wind', { rising: true }); }
  }

  // ---- the light --------------------------------------------------------
  function darken(restored = false) {
    const s = S(); if (!restored && (s.dark || !api.light?.())) { if (!s.dark) s.dark = 'none'; return; }
    s.dark = 'on'; calm = 0; bus.emit('light:out', { restored });
    if (!restored) say([{ speaker: GERTI, text: ASIDES.dark, states: ['arrival'], when: () => S().dark === 'on', signal: true }, { speaker: 'Jakob, über Funk', text: NIGHT.dark, states: ['arrival'], when: () => S().dark === 'on', keep: true }]);
    host.objective();
  }
  /** One full battery is left while it is dark: the radio desk or the lamp in the hall. Neither is wrong, both are seen and heard. */
  function power(what: BatteryUse, restored = false) {
    const s = S(), c = CHOICES.power[what]; s.power = what; bus.emit('light:battery', { what, restored }); if (restored) return; const when = () => S().dark === 'on';
    say([...(c.text ? [{ speaker: 'An alle, über Mesh', text: `„${c.text}“`, quiet: true, tone: 'message', states: ['arrival'], when } satisfies AsideLine] : []), { speaker: 'Jakob, über Funk', text: c.say, states: ['arrival'], when, keep: true }]);
  }
  function lit() { const s = S(); if (s.dark !== 'on') return; s.dark = 'done'; calm = CALM; say([{ speaker: 'Jakob, über Funk', text: NIGHT.light, states: ['arrival'] }]); host.objective(); }

  // ---- other people on the air ------------------------------------------
  const group = () => S().mode === 'vhf' ? 'ham' : S().mode; // the amateurs talk on 2 m, and only there the display fits
  function traffic(dt: number) {
    const s = S(), silent = () => S().tx.phase === 'idle' && !S().tx.busy; if ((chatter -= dt) > 0) return; chatter = 6; if (!silent() || !host.free() || api.busy?.() || level() > 0.45) return;
    const mode = group(), high = (host.distanceTo('kogel') ?? 999) < 160, list = TRAFFIC[mode] ?? [], i = list.findIndex((l, k) => !s.heard.includes(`${mode}${k}`) && (!l[0].high || high)); if (i < 0) return;
    s.heard.push(`${mode}${i}`); chatter = CHATTER[0] + (CHATTER[1] - CHATTER[0]) * ((clock * 7.3) % 1);
    say(list[i].map((l) => ({ speaker: l.speaker, text: l.text, when: silent, quiet: !l.voice, ...(mode === 'mesh' ? { tone: 'message' } : { noise: 0.55 }) })));
  }
  function hailKey(): [key: string, text: string] {
    const s = S(), first = host.script().REQUESTS[host.first()] as PersonCase;
    if (s.dark === 'on') return ['dark', HAIL.dark]; if (s.call && ['first', 'lost'].includes(s.call.phase)) return ['lost', HAIL.lost];
    if (['intro', 'request', 'compose'].includes(s.state)) return ['talk', first.hail.talk]; if (s.state === 'place') return ['place', HAIL.place];
    if (['climb', 'advice'].includes(s.state)) return s.beats.includes('cry') ? ['cry', s.cases.some((id) => host.script().REQUESTS[id].call?.she) ? HAIL['cry-she'] : HAIL.cry] : ['climb', HAIL.climb];
    return s.state === 'arrival' && !s.told && !(first.later && !s.found) ? ['tell', first.hail.tell] : ['wait', HAIL.wait];
  }
  /** Press to talk without a message: somebody is there, or it says why not. -> what the player says */
  const nervous = () => S().state === 'request' && S().mode === 'pmr' && hailed.key === 'talk';
  const calling = () => (nervous() ? GREETING.nervous : null) ?? (({ pmr: '„Funkbrücke 1 von Funkbrücke 7, kommen.“', cb: '„Hier Funkbrücke 7 auf Kanal 9. Hört mich wer?“', mesh: 'Du schreibst an alle: „Ist da wer?“' }) as Partial<Record<State['mode'], string>>)[S().mode] ?? null;
  /** -> text for the radio panel */
  function answer(ok: boolean) {
    const s = S();
    if (s.mode === 'pmr') {
      const q = signal('gerti'); if (q < 0.1) return 'Nur Rauschen. Hier hört dich Gerti nicht. Geh ein paar Schritte.';
      if (nervous()) { hailed = { key: 'nervous', at: clock }; say(DIALOGS.introNervous.lines.map((t) => ({ speaker: GERTI, text: t, signal: true }))); return 'Gerti antwortet.'; }
      let [key, text] = hailKey(); if (key === hailed.key && clock - hailed.at < 60) [key, text] = ['again', HAIL.again]; else hailed = { key, at: clock };
      say([{ speaker: GERTI, text, signal: true }]); return 'Gerti antwortet.';
    }
    if (s.mode === 'cb' && !ok) { if (s.heard.includes('trucker')) return 'Nur Krachen. Gerti hat kein CB, die hörst du am PMR.'; s.heard.push('trucker'); say([{ ...TRUCKER, noise: 0.5 }]); return 'Es antwortet jemand.'; }
    if (s.mode === 'mesh') return ok ? s.linked ? 'Dein Node hat dich gehört. Die Leitstelle schreibt: „Wir lesen mit.“' : s.relay ? 'Gerti gibt weiter: „Wir lesen mit.“' : 'Die Leitstelle hat dich direkt gehört und schreibt: „Wir lesen mit.“' : 'Kein anderer Node in Reichweite. Niemand hat es gelesen.';
    return null;
  }

  // ---- tension ----------------------------------------------------------
  const BASE = { intro: 0.15, request: 0.12, compose: 0.18, send1: 0.35, advice: 0.25, climb: 0.3, place: 0.45, return: 0.15, send2: 0.4, dispatch: 0.22, arrival: 0.3, done: 0 };
  /** 0 calm, 1 breathless. Above about 0.55 the heart can be heard. */
  function level() {
    const s = S(), step = s.build?.step; if (step === 'gust') return 1; if (step) return { stand: 0.45, mast: 0.5, on: 0.6, link: 0.75, hush: 0.9 }[step];
    if (s.tx.waiting) return 0.85; if (s.tx.listening) return 0.7;
    if (s.call?.phase === 'lost') return 0.85 - 0.3 * s.call.good / CALL.hold; if (s.call?.phase === 'first') return 0.5;
    if (calm > 0) return 0.08; if (s.dark === 'on') return 0.62;
    if (s.state === 'climb') { const hill = host.distanceTo('kogel') ?? 700; return 0.28 + 0.24 * Math.max(0, 1 - hill / 650) + (s.beats.includes('news') ? 0.05 : 0); }
    return BASE[s.state] ?? 0.2;
  }

  return {
    press, release, startCall, lose, darken, lit, power, calling, answer, level,
    /** What the action button offers at the hill; null: nothing, walk on. */
    label() { const { build: b } = S(); return b ? (WORK[b.step].label && atNode() ? WORK[b.step].label : null) : goodSpot() ? WORK.stand.label : null; },
    get building() { return !!S().build; }, /** The stranger is gone and is looked for. */ get lost() { return S().call?.phase === 'lost'; }, get searching() { return !S().build && S().state === 'place' && !S().linked; }, get spot() { return spot; },
    relief() { calm = CALM; },
    /** Who can be heard on the device in the hand, for the radio panel. */
    ears(): RadioState['ears'] { const s = S(); return s.mode !== 'pmr' ? [] : [{ name: 'Gerti', quality: signal('gerti') }, ...(s.call && ['first', 'lost'].includes(s.call.phase) ? [{ name: 'Unbekannt', quality: signal(caller(s.call.id), s.call.phase === 'lost') }] : [])]; },
    /** Every step of a running game. */
    update(dt: number) {
      const s = S(); clock += dt; calm = Math.max(0, calm - dt);
      if (s.build) build(dt);
      else if (s.state === 'place' && !s.linked && !s.relay && !s.placing) { if (host.free()) searching(dt); }
      else if (s.call && ['first', 'lost'].includes(s.call.phase)) hunt(dt); else seek(null);
      if (s.state === 'climb' && !s.build) beats(dt);
      if (s.state === 'place' && !s.linked && !s.beats.includes('wind')) { s.beats.push('wind'); bus.emit('wind', { rising: true }); } // no room for the words, but it does blow
      if (!['intro', 'compose', 'send1', 'advice', 'place', 'done'].includes(s.state) && !(s.call && s.call.phase !== 'talk')) traffic(dt);
    },
    /** A new game, or a saved one: what the world and the screen have to know. */
    reset() { held = false; search = gap = calm = plea = 0; chatter = 60; clock = 0; seen = ''; spot = null; hailed = { key: null, at: -99 }; bus.emit('seek', null); work(null); },
    replay() { const s = S(); if (s.build) { bus.emit('node:raise', { at: s.build.at, restored: true }); show(); } if (s.dark === 'on') { darken(true); if (s.power) power(s.power, true); } },
  };
}
