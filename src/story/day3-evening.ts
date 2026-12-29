// Day three, section 4, evening, "Null": what happens, without DOM and three.js, to the end of the game. Texts: day3-evening-content.ts. Clock, radio, windows, save: day3-section.ts. In the world: day3-evening-stage.ts.
// Nobody waits for a button here who only wants to say something: those lines are said in passing (`aside`), and own.at says which of them are over. places() is only asked when nobody speaks any more.
import { AGAIN, BEGINS, DIALOGS, GOALS, LABELS, LAST, PAGE, PLACES, RADIO, SAY, TEXTS, WHO, WORK } from './day3-evening-content.ts';
import { climate } from '../core/climate.ts';
import { createSection, type Job, type Key, type SectionApi } from './day3-section.ts';
import type { Talk } from './types.ts';
import type { Day3Memory } from './day3-memory.ts';
import type { AsideLine } from '../core/events.ts';
import type { Sound3 } from '../audio/day3-sounds.ts';
import type { SoundName } from '../audio/day2-sounds.ts';

/** One name for each scene; it begins with the name of the section. zero: the house is on its generator, dark: on nothing, light: on the mains. */
export type EveningState3 = 'evening-ready' | 'evening-zero' | 'evening-dark' | 'evening-light' | 'evening-seven' | 'evening-door' | 'evening-way' | 'evening-town' | 'evening-call' | 'evening-quiet' | 'evening-vest' | 'evening-page';
export type EveningAction3 = 'crackle' | 'fine' | 'ready' | 'still' | 'clap' | 'wash' | 'later' | 'up' | 'view' | 'beep' | 'resch' | 'late' | 'vest' | 'black';
export type EveningSpot = keyof typeof PLACES;
/** at: how far the scene has come, 0 when it begins. zeroed, stopped: the first two grips, in any order. open: Frau Resch waits for an answer. late: she waits for a long time. */
export type EveningOwn = { at: number; zeroed: boolean; stopped: boolean; open: boolean; late: boolean };
const STATES = ['evening-ready', 'evening-zero', 'evening-dark', 'evening-light', 'evening-seven', 'evening-door', 'evening-way', 'evening-town', 'evening-call', 'evening-quiet', 'evening-vest', 'evening-page'] as const satisfies EveningState3[];
/** Where the radio can go, see ANSWERS in day3-memory.ts. */
const WHERE = ['charger', 'pocket', 'bedside'] as const;
/** Up on the hill: Jakob is beside the player, so Gerti at the desk answers the key. */
const ABOVE: EveningState3[] = ['evening-way', 'evening-town', 'evening-call', 'evening-quiet', 'evening-vest'];
/** Seconds. */
const T = { still: 3, clap: 2.2, view: 5, beep: 4, quiet: 5, late: 25, zip: 1 };
/** Sounds of this section that nobody has made yet; until then they are silent, see day2-cues.ts. */
export const soundNow = (name: SoundName | Sound3) => ({ name });

const says = (name: keyof typeof WHO, line: string): AsideLine => ({ speaker: WHO[name], text: SAY[line].text, voice: SAY[line].who, keep: true, ...(SAY[line].radio ? { signal: true } : {}) }), reads = (text: string): AsideLine => ({ text, quiet: true, keep: true });
const ASIDES: Record<string, () => AsideLine> = {
  strom0: () => says('stromAir', 'd3e-strom-0'), shout: () => reads(TEXTS.shout), strom1: () => says('stromAir', 'd3e-strom-1'),
  cabinet: () => reads(TEXTS.cabinet), enough: () => reads(TEXTS.enough), just: () => reads(TEXTS.just), jakob1: () => says('jakob', 'd3e-jakob-1'), jakob2: () => says('jakob', 'd3e-jakob-2'), again: () => reads(TEXTS.again), silence: () => ({ speaker: WHO.gerti, text: AGAIN.silence, voice: 'gerti', keep: true }), gerti: () => says('gerti', 'd3e-gerti-0'),
  water: () => says('mitzi', 'd3e-water'), honest: () => says('strom', 'd3e-strom-2'), guess: () => says('strom', 'd3e-strom-2b'), kofler: () => says('kofler', 'd3e-kofler-0'), toni: () => reads(TEXTS.toni),
  paul: () => reads(TEXTS.paul), niko3: () => says('niko', 'd3e-niko-3'), shopLight: () => reads(TEXTS.shopLight), shopBoard: () => reads(TEXTS.shopBoard), kind: () => reads(TEXTS.kind), stern: () => reads(TEXTS.stern),
  niko1: () => says('niko', 'd3e-niko-1'), niko2: () => says('niko', 'd3e-niko-2'), niko1b: () => says('niko', 'd3e-niko-1b'), ahead: () => reads(TEXTS.ahead),
  fox: () => ({ ...reads(TEXTS.fox), tone: 'message' }), resch0: () => says('unknown', 'd3e-resch-0'), petek: () => says('petekAir', 'd3e-net-petek'), koflerAir: () => says('koflerAir', 'd3e-net-kofler'), toniAir: () => says('toniAir', 'd3e-net-toni'), still: () => ({ speaker: WHO.gertiAir, text: AGAIN.still, voice: 'gerti', keep: true, signal: true }), resch1: () => says('resch', 'd3e-resch-1'),
  vest: () => says('jakob', 'd3e-vest-end'),
};

export const createEvening3 = (api: SectionApi<EveningSpot>) => createSection({
  part: 'evening', states: STATES, begins: BEGINS, dialogs: DIALOGS as Record<keyof typeof DIALOGS, Talk<EveningAction3>>, say: SAY, asides: ASIDES, places: PLACES,
  tension: { 'evening-ready': 0.1, 'evening-zero': 0.2, 'evening-dark': 0.35, 'evening-light': 0, 'evening-seven': 0, 'evening-door': 0, 'evening-way': 0, 'evening-town': 0, 'evening-call': 0, 'evening-quiet': 0, 'evening-vest': 0, 'evening-page': 0 },
  /** Who speaks in person stands there. The others are told of below: they speak in passing, near(...) and ready() keep the same rule. */ person: { ready: 'desk', seven: 'desk', up: 'door' },
  own: (): EveningOwn => ({ at: 0, zeroed: false, stopped: false, open: false, late: false }), fits: (own) => typeof own.at === 'number' && ['zeroed', 'stopped', 'open', 'late'].every((k) => typeof own[k as 'open'] === 'boolean'),
  story(kit) {
    const own = () => kit.s.own, sound = (name: Parameters<typeof soundNow>[0]) => api.bus.emit('sound:play', soundNow(name)), here = (spot: EveningSpot, metres?: number) => kit.near(spot, metres) && (api.ready?.() ?? true);
    /** She has just called, and nothing on the screen says what to do. After a reload or with another device in the hand that would only be an empty panel. */ let quiet = false; kit.on('radio:mode', () => { quiet = false; });
    const say = (...names: string[]) => { for (const n of names) kit.aside(n); };
    /** The next scene, from its beginning. */
    const go = (state: EveningState3) => { own().at = 0; kit.enter(state); };
    /** What is still to be done before the mains may come, and where. Both stand side by side: whoever is closer to the generator stops it first. */
    function grip(): Job<EveningSpot> | null { const j = hold(); if (j && at && j.at !== at) kit.s.k = 0; /* half a grip at the other one does not count here */ at = j?.at ?? null; return j; }
    let at: EveningSpot | null = null;
    function hold(): Job<EveningSpot> | null {
      const o = own(), zero: Job<EveningSpot> = { text: WORK.zero, at: 'cabinet', seconds: 1.6, done() { own().zeroed = true; sound('switch-rotary'); dark(); } }, stop: Job<EveningSpot> = { text: WORK.stop, at: 'engine', seconds: 1.6, done() { own().stopped = true; sound('generator-ends'); dark(); } };
      if (o.zeroed || o.stopped) return o.zeroed ? (o.stopped ? null : stop) : zero; const p = api.playerPos(), far = (id: EveningSpot) => { const q = api.spot(id); return p ? Math.hypot(p.x - q.x, p.z - q.z) : 0; }; return far('engine') < far('cabinet') ? stop : zero;
    }
    function dark() { if (kit.s.state === 'evening-zero') { go('evening-dark'); say('again'); } if (own().zeroed && own().stopped) kit.after(T.still, 'still'); }
    const niko = () => (kit.s.memory.played.two ? kit.s.memory.before.niko : null), told = (name: string) => kit.s.told.includes(name);
    /** On the hill, once Niko has said what he had to say. */ const arrived = () => own().at > 0;

    /** Somebody has called and waits for the player; both may be answered in his own words, whatever they are (`free`), on PMR, where they are. */
    const waiting = (): Key | null => {
      const { state, mode } = kit.s, o = own(), call: Partial<Key> = { answer: true, listens: RADIO.listens, ...(mode === 'pmr' ? { free: true } : {}) }; if (state === 'evening-ready' && !o.at) return { hint: mode === 'pmr' && api.speaks?.('gerti') ? RADIO.speak : RADIO.calls, says: RADIO.here, ...call };
      return state === 'evening-call' && o.open ? { hint: o.late || !quiet ? RADIO.late : RADIO.open, says: RADIO.hear, still: true, ...call } : null; // on the hill nobody tells the player what to do
    };
    /** Only tapped, or the microphone has failed: that is the key as always, and she has her answer. Nothing is asked and nothing is explained, least of all on the hill. */
    kit.on('speech:heard', ({ short }) => { const w = short && kit.s.tx.speaking ? waiting() : null; if (w) { kit.exchange.spoken(null); kit.exchange.transmit('hailed', w.says); } });

    return {
      begin() { go('evening-ready'); },
      goals: {
        'evening-ready': () => ({ text: GOALS['evening-ready'], ...(own().at ? { text: PLACES.desk.go, at: 'desk' } : {}) }), 'evening-zero': () => ({ text: GOALS['evening-zero'], at: 'cabinet' }), 'evening-dark': () => ({ text: GOALS['evening-dark'], at: grip()?.at ?? 'cabinet' }),
        'evening-light': () => ({ text: GOALS['evening-light'], at: 'porch' }), 'evening-seven': () => ({ text: GOALS['evening-seven'], at: 'desk' }), 'evening-door': () => ({ text: GOALS['evening-door'], at: 'door' }), 'evening-way': () => ({ text: GOALS['evening-way'], at: 'hill' }),
        'evening-town': () => ({ text: GOALS['evening-town'] }), 'evening-call': () => ({ text: GOALS['evening-call'] }), 'evening-quiet': () => (own().at && !kit.near('rock', 7) ? { text: PLACES.rock.go, at: 'rock' } : { text: GOALS['evening-quiet'] }), 'evening-vest': () => ({ text: GOALS['evening-vest'] }), 'evening-page': () => ({ text: GOALS['evening-page'] }),
      },
      key: waiting,
      hailed(mode) {
        const { state } = kit.s, o = own(); if (mode !== 'pmr') return false;
        if (state === 'evening-ready' && !o.at) { o.at = 1; say('strom0'); kit.say('ready'); return true; }
        if (state === 'evening-call' && o.open) { o.open = o.late = false; o.at = 4; kit.s.timers = kit.s.timers.filter((t) => t.action !== 'late'); say('petek', 'koflerAir', 'toniAir', 'still', 'resch1'); return true; }
        if (!ABOVE.includes(state)) return false; kit.toast(RADIO.desk); return true;
      },
      places() {
        const o = own(), { memory } = kit.s;
        switch (kit.s.state) {
          case 'evening-ready': if (o.at === 2) go('evening-zero'); break;
          case 'evening-zero': if (!o.at && here('cabinet')) { o.at = 1; say('cabinet', memory.before.light === 'horn' ? 'enough' : 'just', 'jakob1', 'jakob2'); } else if (o.at === 1) o.at = 2; break;
          case 'evening-dark': if (o.at === 1 && (api.ready?.() ?? true)) { o.at = 2; say('silence'); } else if (o.at === 2) o.at = 3; break;
          case 'evening-light': if (o.at === 1 && here('porch', 5)) { o.at = 2; say('gerti'); } else if (o.at === 2) go('evening-seven'); break;
          case 'evening-seven': if (!o.at && here('desk')) { o.at = 1; if (!memory.forenoon.water) say('water'); say(memory.forenoon.linden, 'kofler'); } else if (o.at === 1) { o.at = 2; kit.say('seven'); } else if (o.at === 3) go('evening-door'); break;
          case 'evening-door': if (!o.at && here('door')) { o.at = 1; say('paul', 'niko3'); } else if (o.at === 1) { o.at = 2; kit.say('up'); } break;
          case 'evening-way': {
            const shop = memory.before.kofler === 'trusts' ? 'shopLight' : 'shopBoard', n = niko(); if (o.at) break;
            if (kit.near('shop', 32) && !told(shop)) say(shop); else if (n && !told(n) && kit.near('hill', 130)) say(n); else if (kit.near('hill', 12)) o.at = 1; break;
          }
          case 'evening-town': if (o.at === 1) go('evening-call'), kit.after(T.beep, 'beep'); break;
          case 'evening-call': if (o.at === 1) { o.at = 2; kit.after(T.quiet - 1.2, 'crackle'); kit.after(T.quiet, 'resch'); } else if (o.at === 4) { go('evening-quiet'); kit.after(T.quiet, 'vest'); } break;
          case 'evening-quiet': if (o.at && here('rock', 7)) { go('evening-vest'); say('vest'); } break;
          case 'evening-vest': if (!o.at) { o.at = 1; sound('zip'); kit.after(T.zip, 'black'); } break;
        }
      },
      job() {
        const o = own(); switch (kit.s.state) {
          case 'evening-zero': return o.at === 2 ? grip() : null; // not over Jakob's words
          case 'evening-dark': return grip() ?? (o.at === 3 ? { text: WORK.grid, at: 'cabinet', seconds: 1.6, done() { sound('switch-rotary'); sound('mains-on'); go('evening-light'); kit.after(T.clap, 'clap'); } } : null);
          case 'evening-way': return arrived() ? { text: WORK.fox, at: 'hill', seconds: 2.4, done() { go('evening-town'); sound('node-wakes'); kit.after(T.view, 'view'); } } : null;
          default: return null;
        }
      },
      actions: {
        fine() { own().at = 2; say('shout', 'strom1'); }, ready() { own().at = 2; say('strom1'); },
        /** Everything is off, and nobody has said anything yet. */ still() { own().at = 1; }, clap() { own().at = 1; sound('clap-indoors'); },
        wash() { kit.s.memory.evening.washed = true; own().at = 3; }, later() { kit.s.memory.evening.washed = false; own().at = 3; say('toni'); }, up() { go('evening-way'); },
        view() { own().at = 1; say(...(api.clearSky?.() ?? climate.weather === 'clear' ? ['niko1', 'niko2'] : ['niko1b']), 'ahead'); }, beep() { own().at = 1; say('fox'); },
        /** The call comes to the right device, whatever the player has in his hand. */
        /** Her radio opens before she speaks. */ crackle() { sound('radio-crackle'); }, resch() { if (kit.s.tx.busy) { kit.after(1, 'resch'); return; } const o = own(); o.at = 3; o.open = quiet = true; kit.exchange.tune('pmr'); kit.radio(RADIO.open); say('resch0'); kit.after(T.late, 'late'); },
        late() { if (kit.s.tx.busy) { kit.after(1, 'late'); return; } /* he is just answering */ if (own().open) { own().late = true; kit.radio(RADIO.late); } }, vest() { own().at = 1; }, black() { go('evening-page'); kit.say('radio'); },
      },
      picks: () => WHERE.map((id) => ({ id, label: LABELS[id] })), picked(_, id) { const at = WHERE.find((w) => w === id); if (at) kit.s.memory.evening.radio = at; kit.end(); },
    };
  },
}, api);

export type Page3 = { head: string; lead: string; days: { title: string; lines: string[] }[] };
/** The page about the three days: only what has happened in this game. results: what came of the emergencies of day one, null: nobody knows any more which they were. */
export function pageOf(m: Day3Memory, results: readonly string[] | null): Page3 {
  const { forenoon: f, before: b } = m, when = (is: boolean, text: string) => (is ? [text] : []), day = (title: string, played: boolean, lines: string[]) => ({ title, lines: played ? lines : [PAGE.others] });
  return {
    head: PAGE.head, lead: PAGE.lead, days: [
      day(PAGE.one, m.played.one, [...(results ?? []), PAGE.fox]),
      m.played.early ? { title: PAGE.two, lines: [PAGE.fourteen] } : day(PAGE.two, m.played.two, [b.first === 'water' ? PAGE.water : PAGE.node, b.kofler === 'trusts' ? PAGE.shop : PAGE.board, ...(b.nodes ? [b.nodes === 'good' ? PAGE.reached : PAGE.ran] : []), PAGE.fourteen]),
      day(PAGE.three, true, [PAGE.unknown, ...when(m.dawn.plugs > 0, PAGE.plugs), ...when(!f.lift, PAGE.lift), ...when(!f.lamp, PAGE.lamp), ...when(!f.heat, PAGE.heat), ...when(!f.water, PAGE.coffee), f.linden === 'honest' ? PAGE.honest : PAGE.guess, f.walked === 'toni' ? PAGE.toni : PAGE.kofler,
        m.afternoon.hasty ? PAGE.hasty : PAGE.calm, PAGE.quarter, m.afternoon.rescue === 'waited' ? PAGE.waited : PAGE.pressed, m.evening.washed ? PAGE.washed : PAGE.ladle, PAGE.bath]),
    ],
  };
}
/** The answer to the question of the page stays as its last line. */
export const lastLine = (at: string) => LAST[at as keyof typeof LAST] ?? LAST.charger;
