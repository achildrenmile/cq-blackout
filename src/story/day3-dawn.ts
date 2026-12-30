// Day three, section 1, early morning, "Es leuchtet": what happens, without DOM and three.js. Texts: day3-dawn-content.ts. Clock, radio, windows, save: day3-section.ts.
// Two rules of this section: whatever follows "in passing" (asides) is decided in places(), which only runs when nobody speaks, so a reload finds its way from any step. And the bang belongs to Rudi: his "oh" is the end of his sentence, only then it gets dark.
import { SAY as DAY2 } from './day2-content.ts';
import { RADIO } from './day2-midday-content.ts';
import { BEGINS, CARDS, DESK, DEVICE, DIALOGS, FIELDS, GOALS, HINT, hereHam, LAST_NIGHT, LISTENS, PLACES, PLUGS, SAY, SAYS, TELL, TEXT, VOICES } from './day3-dawn-content.ts';
import { createSection, heating, type Kit, type SectionApi, type Story } from './day3-section.ts';
import { nightReason } from './night-reason.ts';
import type { AsideLine } from '../core/events.ts';
import type { SayingPart } from './saying.ts';

/** One name for each scene; it begins with the name of the section. */
export type DawnState = 'dawn-wake' | 'dawn-glow' | 'dawn-learn' | 'dawn-note' | 'dawn-sort' | 'dawn-ask' | 'dawn-tell' | 'dawn-wait' | 'dawn-later' | 'dawn-light' | 'dawn-plugs' | 'dawn-dark';
export type DawnAction3 = 'wake' | 'up' | 'sun' | 'fire' | 'vest' | 'practise' | 'more' | 'learned' | 'note' | 'sort' | 'askEight' | 'askRudi' | 'seen' | 'tell' | 'hour' | 'shout' | 'light' | 'cheer' | 'brown' | 'rudi' | 'bang' | 'quiet';
export type DawnSpot = keyof typeof PLACES;
/** Who calls the desk. */
export type DawnCall = 'eight' | 'rudi' | 'see';
/** What is sorted, and where it can lie. */
export type DawnCard = 'eight' | 'light';
export type DawnField = 'own' | 'other' | 'told';
type Dlg = keyof typeof DIALOGS;
type Own = {
  /** The radio is being tried out with Jakob. */ practise: boolean; /** Jakob has explained the desk, now the calls come in. */ open: boolean;
  /** Calls that are done. */ done: DawnCall[]; /** The card in the hand, and the fields it came back from. */ card: DawnCard | null; wrong: DawnField[];
  /** Everybody has cheered, now the talk key glows. */ cheered: boolean;
};
/** What the stage does for this story and no other section needs. Without it, in the tests, everything happens at once. */
export type DawnApi = SectionApi<DawnSpot> & { /** A black picture; change() comes a moment later, in the dark. */ cut?(text: string, change: () => void): void };

/** What the yard has to hear when the player says it himself: where the light is, and that nobody knows when it is our turn. */
export const toTell = (): SayingPart[] => [{ id: 'light', ...TELL.light, want: 'seen' }, { id: 'when', ...TELL.when, want: 'unknown' }];
const RIGHT: Record<DawnCard, DawnField> = { eight: 'told', light: 'other' };
const CARD_OF: Partial<Record<Dlg, DawnCard>> = { eightCard: 'eight', rudiCard: 'light' };
/** Seconds: into Gerti's sentence; nobody says a word; until the lamps go brown if nobody presses the key; until Rudi speaks if nobody touches the reel; of the brown light at most; of silence after the bang. */
export const TIME = { light: 3.2, hush: 2, brown: 15, rudi: 4, sag: 16, silence: 5 };
/** How long a plug has to be pulled. The third one sticks, longer than Rudi speaks. */
const PULL = [1.2, 1.2, 40];
const isOwn = (o: Own) => [o.done, o.wrong].every(Array.isArray) && (o.card === null || Object.hasOwn(RIGHT, o.card));

export const createDawn = (api: DawnApi) => createSection({
  part: 'dawn', states: ['dawn-wake', 'dawn-glow', 'dawn-learn', 'dawn-note', 'dawn-sort', 'dawn-ask', 'dawn-tell', 'dawn-wait', 'dawn-later', 'dawn-light', 'dawn-plugs', 'dawn-dark'] satisfies DawnState[], begins: BEGINS,
  tension: { 'dawn-wake': 0.1, 'dawn-glow': 0.2, 'dawn-learn': 0.1, 'dawn-note': 0.1, 'dawn-sort': 0.2, 'dawn-ask': 0.25, 'dawn-tell': 0.35, 'dawn-wait': 0.15, 'dawn-later': 0.05, 'dawn-light': 0, 'dawn-plugs': 0.4, 'dawn-dark': 0 },
  dialogs: DIALOGS, say: SAY, asides: asides(), places: PLACES,
  /** Who speaks in person stands there. */ person: { wake: 'bed', glow: 'yard', vest: 'jakob', learn: 'jakob', learnMore: 'jakob', note: 'toni', sort: 'desk', back: 'desk', backOwn: 'desk', boss: 'boss' },
  own: (): Own => ({ practise: false, open: false, done: [], card: null, wrong: [], cheered: false }), fits: isOwn,
  story: (kit) => story(kit, api),
}, api);

/** Said in passing. `keep`: after a window it is said again. Bound to its scene, so nobody finishes a sentence in the dark. */
function asides(): Record<string, () => AsideLine> {
  const said = (id: string, speaker: string, ...states: DawnState[]) => () => ({ text: SAY[id].text, speaker, keep: true, ...(states.length ? { states } : {}) }), read = (text: string, ...states: DawnState[]) => () => ({ text, quiet: true, keep: true, ...(states.length ? { states } : {}) });
  return {
    sun: said('d3-up-sun', VOICES.gerti), fire: said('d3-up-fire', VOICES.gerti), small: said('d3-note-1', VOICES.toni), added: said('d3-note-2', VOICES.toni), us: read(TEXT.us), hard: said('d3-tell-true', VOICES.gerti),
    lie: said('d3-light-0', VOICES.gerti, 'dawn-later'), niko: said('d3-light-1', VOICES.niko, 'dawn-light'), petek: said('d3-light-2', VOICES.petek, 'dawn-light'), fish: said('d3m-rudi-0', VOICES.rudi, 'dawn-light'), what: read(TEXT.fish, 'dawn-light'), loud: read(TEXT.loud, 'dawn-light'),
    oh: said('d3m-rudi-1', VOICES.rudi, 'dawn-plugs'), lost: read(TEXT.lost, 'dawn-dark'), dark: said('d3m-rudi-2', VOICES.rudi, 'dawn-dark'),
  };
}

function story(kit: Kit<'dawn', DawnState, DawnAction3, DawnSpot, Dlg, Own>, api: DawnApi): Story<DawnState, DawnAction3, DawnSpot> {
  const told = (name: string) => kit.s.told.includes(name), known = () => kit.s.memory.played.two;
  let veiled: object | null = null; // the game that is waiting for the dark
  /** Behind a black picture. Nothing changes before it is dark: whoever closes the game until then goes through it again, and a game loaded meanwhile is left alone. */
  function cut(text: string, change: () => void) {
    const was = kit.s; if (veiled === was) return; veiled = was; const run = () => { if (veiled !== was) return; veiled = null; if (kit.s === was) change(); };
    if (api.cut) api.cut(text, run); else run();
  }
  const up = () => cut(TEXT.yard, () => { kit.enter('dawn-glow'); kit.say('glow'); });
  const hour = () => cut(TEXT.hour, () => { kit.pass(60); kit.enter('dawn-later'); });

  // ---- the desk ---------------------------------------------------------
  const calls = (): DawnCall[] => (['eight', 'rudi', ...(kit.s.operator === 'ham' ? ['see' as const] : [])] as DawnCall[]).filter((c) => !kit.s.own.done.includes(c));
  const answer = (c: DawnCall): Dlg => (c === 'rudi' && !known() ? 'rudiNew' : c);
  const sorting = () => kit.s.state === 'dawn-sort' && kit.s.own.open;
  function take(dialog: Dlg) { Object.assign(kit.s.own, { card: CARD_OF[dialog], wrong: [] }); kit.say(dialog); }
  function put(field: DawnField) {
    const { own } = kit.s, { card } = own; if (!card) return;
    if (field !== RIGHT[card]) { own.wrong.push(field); kit.say(field === 'own' ? 'backOwn' : 'back'); return; } // it lies there no more, so the third try is the right one at the latest
    own.done.push(card === 'eight' ? 'eight' : 'rudi'); own.card = null; own.wrong = []; desk(); lead(); if (card === 'eight') kit.aside('added');
  }
  /** What lies on the desk while a card is in the hand: paper above the words of the window, also after a reload. */
  function desk() {
    const { own, modal, state } = kit.s, on = state === 'dawn-sort' && !!own.card && modal?.kind === 'dialog', row = (field: string, card: string) => DESK.row.replace('{0}', field).replace('{1}', card);
    const lies: Record<DawnField, string> = { own: CARDS.glow, other: own.done.includes('rudi') ? CARDS.light : DESK.empty, told: own.done.includes('eight') ? CARDS.eight : DESK.empty };
    api.bus.emit('sheet', on ? { kind: 'page', lines: [...(Object.keys(FIELDS) as DawnField[]).map((f) => row(FIELDS[f], lies[f])), row(DESK.fresh, CARDS[own.card!])] } : null);
  }
  kit.on('dialog', desk);

  // ---- light ------------------------------------------------------------
  const brown = () => { kit.s.memory.dawn.plugs = 0; kit.enter('dawn-plugs'); kit.after(TIME.rudi, 'rudi'); kit.after(TIME.sag, 'bang'); };
  function bang() {
    if (kit.s.state !== 'dawn-plugs') return; const { dawn } = kit.s.memory; if (dawn.plugs === 2 && kit.s.k > 0) dawn.plugs = 3; // only now it comes loose
    kit.s.timers = kit.s.timers.filter((t) => t.action !== 'rudi' && t.action !== 'bang'); kit.enter('dawn-dark'); kit.after(TIME.silence, 'quiet');
  }
  /** The map lies over the picture: the light waits, and then he hears Gerti begin her sentence first. */ let hidden = false;
  /** Nobody hears him, but the key never does nothing. */
  const deaf = (text: string) => { kit.toast(text); return true; };

  /** A call or its answer in his own words: any will do, so the panel gives an example. Without his voice the key is as it was. */
  const free = (hint: string, says: string) => (api.speaks?.('gerti') ? { hint: `${hint} ${HINT.like} ${says}`, says, free: true as const } : { hint, says });

  /** What is to be done now, on the panel: a window has just closed, and the scene is still the same. */
  const lead = () => { kit.radio(self.key!()?.hint); };
  const self: Story<DawnState, DawnAction3, DawnSpot> = {
    begin() { kit.s.memory.dawn.plugs = 0; kit.enter('dawn-wake'); kit.say(known() ? 'wake' : 'story'); },
    actions: {
      wake() { kit.say('wake'); }, up, sun() { kit.aside('sun'); }, fire() { kit.aside('fire'); },
      vest() { if (known()) { kit.enter('dawn-note'); kit.say('note'); } else { kit.enter('dawn-learn'); kit.say('learn'); } },
      practise() { kit.s.own.practise = true; lead(); }, more() { kit.say('learnMore'); }, learned() { kit.enter('dawn-note'); kit.say('note'); },
      note() { kit.aside('small'); }, sort() { kit.s.own.open = true; lead(); }, askEight() { take('eightCard'); }, askRudi() { take('rudiCard'); }, seen() { kit.s.own.done.push('see'); lead(); },
      tell() { kit.enter('dawn-tell'); }, hour, light() { if (api.covered?.()) { hidden = true; kit.after(0.5, 'light'); return; } if (hidden) { hidden = false; kit.after(TIME.light, 'light'); return; } kit.enter('dawn-light'); kit.after(TIME.hush, 'cheer'); },
      cheer() { for (const name of ['niko', 'petek', 'fish', ...(known() ? [] : ['what'])]) kit.aside(name); }, shout() { kit.aside('loud'); }, brown() { if (kit.s.state !== 'dawn-light') return; if (kit.s.modal || kit.s.waits.length || kit.s.tx.busy || api.busy?.()) kit.after(2, 'brown'); else brown(); },
      rudi() { if (kit.s.state === 'dawn-plugs') kit.aside('oh'); }, /** By itself, never under the map or into Rudi's words. */ bang() { if (kit.s.state === 'dawn-plugs' && api.busy?.()) kit.after(0.5, 'bang'); else bang(); }, quiet() { if (kit.s.memory.dawn.plugs) kit.aside('lost'); kit.aside('dark'); },
    },
    goals: {
      'dawn-wake': () => ({ text: GOALS['dawn-wake'], at: 'bed' }), 'dawn-glow': () => ({ text: GOALS['dawn-glow'], at: 'yard' }), 'dawn-learn': () => ({ text: GOALS['dawn-learn'], at: 'jakob' }), 'dawn-note': () => ({ text: GOALS['dawn-note'], at: 'toni' }), 'dawn-sort': () => ({ text: GOALS['dawn-sort'], at: 'desk' }),
      'dawn-ask': () => ({ text: GOALS['dawn-ask'], ...(kit.s.mode === 'mesh' && !kit.exchange.route().ok ? { at: 'desk' as const } : {}) }), 'dawn-tell': () => (kit.near('yard') ? { text: GOALS['dawn-tell'] } : { text: PLACES.yard.go, at: 'yard' }), 'dawn-wait': () => ({ text: GOALS['dawn-wait'], at: 'boss' }), 'dawn-later': () => ({ text: GOALS['dawn-later'], at: 'late' }),
      'dawn-light': () => ({ text: GOALS['dawn-light'] }), 'dawn-plugs': () => ({ text: GOALS['dawn-plugs'] }), 'dawn-dark': () => ({ text: GOALS['dawn-dark'] }),
    },
    key() {
      const { state, own, mode } = kit.s; if (state === 'dawn-learn') return own.practise ? { ...(mode === 'pmr' ? free(HINT.learn, SAYS.learn) : { hint: HINT.learn, says: SAYS.learn }), jakob: true } : null; if (state === 'dawn-ask') return { hint: HINT.ask, says: mode === 'mesh' ? SAYS.ask : SAYS.here };
      if (sorting()) { const open = calls(), says = mode === 'vhf' ? hereHam() : SAYS.here; if (!open.length) return null; if (!kit.near('desk')) return { hint: HINT.far, says }; const hint = open.map((c) => HINT.calls[c]).join(' '); return open.some((c) => DEVICE[c] === mode) ? { ...free(hint, says), listens: LISTENS[open.find((c) => DEVICE[c] === mode)!] } : { hint, says }; }
      if (state === 'dawn-tell') return told('us') && !told('hard') && kit.near('yard') ? { hint: HINT.tell, says: mode === 'pmr' ? SAYS.tell : SAYS.here, listens: LISTENS.yard, say: { id: 'd3d-tell', lost: TELL.lost, parts: toTell() } } : null; if (state === 'dawn-light') return own.cheered && !told('loud') ? { hint: HINT.light, says: SAYS.all } : null; return null;
    },
    hailed(mode) {
      const { state, own } = kit.s; if (state === 'dawn-plugs' || (state === 'dawn-light' && (!own.cheered || told('loud')))) return deaf(TEXT.loud); if (state === 'dawn-dark') return deaf(RADIO.nobody); if (state === 'dawn-light') { kit.say('shout'); return true; }
      if (state === 'dawn-learn' && own.practise && mode === 'pmr' && (api.signal?.() ?? 1) >= 0.1) { own.practise = false; kit.say('heard'); return true; }
      if (sorting() && kit.near('desk')) { const c = calls().find((e) => DEVICE[e] === mode); if (!c) return false; kit.say(answer(c)); return true; }
      if (state === 'dawn-ask' && mode === 'mesh' && kit.exchange.route().ok) { kit.say('answer'); return true; }
      if (state === 'dawn-tell' && told('us') && mode === 'pmr' && kit.near('yard')) { kit.aside('hard'); return true; } return false;
    },
    /** Nobody speaks, no window is open: what comes next. */
    places() {
      const { state, own } = kit.s;
      if (state === 'dawn-wake') up(); else if (state === 'dawn-glow') kit.say(told('sun') || told('fire') ? 'vest' : 'glow');
      else if (state === 'dawn-note') { if (told('small')) { kit.enter('dawn-sort'); kit.say('sort'); } else kit.say('note'); }
      else if (state === 'dawn-sort') { if (own.open && !calls().length) kit.enter('dawn-ask'); }
      else if (state === 'dawn-tell') { if (told('hard')) { kit.enter('dawn-wait'); kit.say('boss'); } else if (kit.near('yard')) kit.aside('us'); }
      else if (state === 'dawn-wait') hour(); else if (state === 'dawn-later') { if (kit.near('late')) { kit.aside('lie'); kit.after(TIME.light, 'light'); } }
      else if (state === 'dawn-light') { if (told('loud')) brown(); else if (told('fish') && !own.cheered) { own.cheered = true; kit.after(TIME.brown, 'brown'); kit.radio(HINT.light); } }
      else if (state === 'dawn-plugs') { if (told('oh')) bang(); } else if (state === 'dawn-dark' && told('dark')) kit.end();
    },
    job() {
      const { state, memory: { dawn } } = kit.s; if (state !== 'dawn-plugs' || dawn.plugs > 2) return null;
      return { text: PLUGS[heating()][dawn.plugs], at: 'reel', seconds: PULL[dawn.plugs], done() { if (dawn.plugs < 2) { dawn.plugs = dawn.plugs ? 2 : 1; kit.aside('oh'); } else bang(); } };
    },
    picks() { const { own } = kit.s; return own.card ? (Object.keys(FIELDS) as DawnField[]).filter((f) => !own.wrong.includes(f)).map((id) => ({ id, label: FIELDS[id] })) : []; },
    picked(_, id) { put(id as DawnField); },
    /** The minute of radio of day two, recorded there. */
    told: { night: () => LAST_NIGHT[nightReason()], ...Object.fromEntries(['d2-learn-0', 'd2-learn-1', 'd2-learn-2', 'd2-learn-3', 'd2-learn-4'].map((id) => [id, () => DAY2[id].text])) },
  };
  return self;
}
