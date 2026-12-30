// Speaking oneself in the afternoon and evening of day three: what counts as said, the two calls that are answered in any words, and that it is never worse than the key. The rules for all days: speech-sayings.test.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import '../lang/node.ts';
import { createBus } from '../src/core/bus.ts';
import type { SayWindow } from '../src/core/events.ts';
import { SAYINGS } from '../src/speech/sayings/index.ts';
import { understanding, type Ways } from '../src/speech/understand.ts';
import * as EN from '../src/speech/words-en.ts';
import * as DE from '../src/speech/words.ts';
import { DIALOGS as AFTERNOON } from '../src/story/day3-afternoon-content.ts';
import { AGAIN, DIALOGS as EVENING, RADIO, SAY, TEXTS } from '../src/story/day3-evening-content.ts';
import { createSayWindow } from '../src/story/say-window.ts';
import { createGame3, play3, type Game3 } from './play-day3.ts';
import type { Loose3, Part3 } from '../src/story/day3-memory.ts';

const U = { de: understanding(DE), en: understanding(EN) }, choice = (id: string, lang: keyof Ways, text: string) => U[lang].hearParts(text, SAYINGS[id], lang).choice, soon = (ms: number) => new Promise((go) => setTimeout(go, ms));
/** null: he is asked once more. */
const SAID: Record<string, Record<'de' | 'en', [string, string | null][]>> = {
  'd3e-ready': {
    de: [['Mitte ist bereit.', 'ready'], ['ja die mitte ist bereit', 'ready'], ['wir san bereit', 'ready'], ['alles fertig bei uns', 'ready'], ['passt schon die mitte ist bereit', 'ready'], ['wir sind so weit es kann losgehen', 'ready'], ['Passt schon.', 'fine'], ['na ja wird schon passen', 'fine'], ['ja', null], ['ich glaub schon', 'fine'],
      ['wir sind noch nicht bereit', null], ['nein noch nicht', null], ['die weststadt ist bereit', null], ['heute gibt es suppe', null], ['mitte', null], ['', null], ['[unk]', null]],
    en: [['Centre is ready.', 'ready'], ['the center is ready', 'ready'], ["yes we're all set", 'ready'], ['Should be fine.', 'fine'], ['yeah i think so', 'fine'], ["we're not ready yet", null], ['the west side is ready', null], ['nice weather today', null], ['', null]],
  },
  'd3a-ready': {
    de: [['Weststadt ist bereit.', 'ok'], ['alle sind bereit', 'ok'], ['die west stadt ist so weit du kannst einschalten', 'ok'], ['es kann losgehen', 'ok'], ['die sind noch nicht so weit', null], ['wir sind nicht bereit', null], ['das lindenviertel ist bereit', null], ['weststadt', null], ['wie geht es dir', null], ['', null]],
    en: [['West side is ready.', 'ok'], ['everybody is ready', 'ok'], ['all set you can switch it on', 'ok'], ["they aren't ready", null], ['the hospital quarter is ready', null], ['how are you', null], ['', null]],
  },
  'd3a-lift': {
    de: [['der petek und der lift', null], ['herr petek nimmt wieder den lift', null], ['petek ist im lift gefangen', 'ok']],
    en: [['petek and the lift', null], ['petek is trapped in the elevator', 'ok']],
  },
  'd3a-lamp': {
    de: [['frau kofler', null], ['Haben sie eine Lampe eingeschaltet?', 'ok'], ['hat überhaupt wer das licht aufgedreht', 'ok'], ['haben die keine lampe eingeschaltet', 'ok'], ['ist es dunkel', null], ['', null]],
    en: [['Did they switch on a lamp?', 'ok'], ['have they got a light on', 'ok'], ["didn't they switch on a lamp", 'ok'], ['are they at home', null], ['', null]],
  },
};
/** The wordings collected for these windows. none: he is asked once more. */
const COLLECTED: Record<string, Record<'de' | 'en', Record<string, string[]>>> = {
  'd3a-lift': {
    de: {
      ok: ['an die leitstelle noch einmal der lift im sonnwendhof', 'noch einmal der lift im sonnwendhof', 'der lift im sonnwendhof', 'im sonnwendhof steckt schon wieder der lift', 'leitstelle von funk brücke sieben noch einmal der lift im sonnwendhof kommen', 'der petek steckt wieder im lift', 'sonnwendhof lift wieder', 'herr petek ist noch einmal im aufzug stecken geblieben', 'ähm es ist wieder der lift im sonnwendhof', 'schon wieder der aufzug im sonnwendhof bitte', 'wieder der gleiche lift sonnwendhof stiege zwei', 'im sonn wend hof hängt der lift scho wieder'],
      none: ['noch einmal der lift', 'im sonnwendhof schon wieder', 'an die leitstelle', 'herr petek noch einmal', 'der lift im sonnwendhof geht wieder', 'noch einmal der lift im linden hof', 'wasser im sonnwendhof', 'nicht mit dem lift fahren', 'petek selber schuld'],
    },
    en: {
      ok: ['to dispatch the sonnwendhof lift again', 'the lift at the sonnwendhof again', 'the sonnwendhof lift', "the lift's stuck at the sonnwendhof again", 'dispatch this is radio bridge seven the lift at the sonnwendhof once more over', 'petek is stuck in the lift again', 'sonnwendhof lift again', 'herr petek got stuck in the elevator again', "um it's the lift at the sonnwendhof again", 'the elevator in the sonnwendhof again please', 'same lift again sonnwendhof staircase two'],
      none: ['the lift again', 'at the sonnwendhof again', 'to dispatch', 'herr petek again', 'the lift at the sonnwendhof is working again', 'the lift at the lindenhof again', 'water at the sonnwendhof', "don't use the lift", "petek it's your own fault"],
    },
  },
  'd3a-lamp': {
    de: {
      ok: ['haben sie eine lampe eingeschaltet', 'ist eine lampe eingeschaltet', 'haben die überhaupt ein licht aufgedreht', 'lampe eingeschaltet', 'hat dort wer eine lampe an', 'frau kofler fragen sie ob eine lampe eingeschaltet ist', 'sie sollen einmal eine lampe einschalten', 'ist bei denen das licht an', 'ähm haben die eine lampe eingeschaltet kommen', 'ham die a lampe aufgedreht', 'brennt dort eine lampe', 'haben sie schon den lichtschalter probiert', 'eine lampe haben sie eingeschaltet oder'],
      none: ['die zirbengasse', 'haben sie schon', 'eingeschaltet', 'frau kofler', 'alle lampen ausschalten', 'haben sie den herd eingeschaltet', 'die zirbengasse bekommt keinen strom', 'haben sie eine kerze', 'zirbengasse kühlschränke jetzt'],
    },
    en: {
      ok: ['did they switch on a lamp', 'have they switched on a lamp', 'is a lamp switched on', 'did they even turn on a light', 'lamp switched on', 'does anybody there have a lamp on', 'frau kofler ask them if a lamp is on', 'tell them to switch on a lamp', 'is their light on', 'um did they switch a lamp on over', 'have they tried the light switch', 'they did switch on a lamp right'],
      none: ['zirbengasse', 'did they', 'switched on', 'frau kofler', 'switch off all the lamps', 'did they switch on the cooker', "zirbengasse isn't getting any power", 'have they got a candle', 'zirbengasse fridges now'],
    },
  },
  'd3e-ready': {
    de: {
      fine: ['passt schon', 'ja passt schon', 'wird schon passen', 'eh passt', 'jo passt', 'na ja passt schon', 'das wird schon gehen', 'ich glaub schon', 'ähm passt schon irgendwie', 'schaut gut aus', 'geht schon', 'frau stromberger passt schon kommen'],
      none: ['na ja', 'schon', 'frau stromberger', 'hier funk brücke sieben', 'das passt nicht', 'wir sind noch nicht bereit', 'mitte', 'die mitte ja', 'herd aus boiler aus lampen an', 'mitte ist noch nicht bereit', 'weststadt ist bereit', 'sind sie bereit', 'bitte warten'],
      ready: ['mitte ist bereit', 'passt schon ist kein ja die mitte ist bereit', 'ja wir sind bereit', 'bereit', 'die mitte ist bereit', 'wir sind bereit', 'mitte bereit kommen', 'frau stromberger die mitte ist bereit', 'herd aus boiler aus lampen an mitte ist bereit', 'bereit ist die mitte', 'ja bereit', 'ähm ja also die mitte wäre bereit', 'mir sind bereit', 'funk brücke sieben ist bereit'],
    },
    en: {
      fine: ['should be fine', 'yeah should be fine', "it'll be fine", 'fine i guess', "yeah it's fine", 'oh well should be fine', 'i think so', 'um should be fine somehow', 'looks good', 'good enough', 'frau stromberger should be fine over'],
      none: ['oh well', 'should', 'frau stromberger', 'radio bridge seven here', "that's not fine", "we're not ready yet", 'centre', 'yes the centre', 'cooker off boiler off lamps on', 'centre is not ready yet', 'west side is ready', 'are you ready', 'please wait'],
      ready: ['centre is ready', "should be fine isn't a yes the centre is ready", "yes we're ready", 'ready', 'the centre is ready', "we're ready", 'centre ready over', 'frau stromberger the centre is ready', 'cooker off boiler off lamps on centre is ready', 'yes ready', 'um yes so the centre is ready', 'radio bridge seven is ready', 'all ready here'],
    },
  },
};
for (const [id, langs] of Object.entries(COLLECTED)) for (const lang of ['de', 'en'] as const) test(`${id} (${lang}): the collected wordings`, () => { for (const [want, texts] of Object.entries(langs[lang])) for (const text of texts) { const got = choice(id, lang, text) ?? 'none'; assert.equal(got === 'wrong' ? 'none' : got, want, text); } });
for (const [id, langs] of Object.entries(SAID)) for (const lang of ['de', 'en'] as const) test(`${id} (${lang}): right, wrong, in dialect`, () => { for (const [text, want] of langs[lang]) { const got = choice(id, lang, text); assert.equal(got === 'wrong' ? null : got, want, text); } });
test('whoever reads a choice aloud is understood, and "wrong" is no choice of any window', async () => {
  const q = '?lang=en', a = await import(`../src/story/day3-afternoon-content.ts${q}`) as { DIALOGS: typeof AFTERNOON }, e = await import(`../src/story/day3-evening-content.ts${q}`) as { DIALOGS: typeof EVENING };
  for (const [lang, d] of [['de', { ...AFTERNOON, ready: EVENING.ready }], ['en', { ...a.DIALOGS, ready: e.DIALOGS.ready }]] as const) for (const w of [d.hut, d.hutThumb, d.lift, d.lamp, d.ready]) for (const c of w.choices) { assert.notEqual(c.id, 'wrong'); assert.equal(choice(w.say, lang, c.label), c.id, c.label); }
});

// ---- played ----
const knows = (id: string | null) => id === 'gerti' || Object.hasOwn(SAYINGS, id!);
type Late = Game3 & { heard: string[]; able: boolean };
function game(memory: Loose3 = {}): Late { const g = createGame3({ memory, speaks: (id) => out.able && knows(id) }), out = Object.assign(g, { heard: [] as string[], able: true }); g.bus.on('aside:say', ({ lines }) => { for (const l of lines) out.heard.push(l.text); }); return out; }
/** Up to a moment, as play3 plays it. */
function until(g: Late, from: Part3, here: (g: Late) => boolean) { const stop = new Error('here'); try { play3(g, { from, each: () => { if (here(g)) throw stop; } }); } catch (x) { if (x === stop) return g; throw x; } throw new Error('never came'); }
const stromberger = () => { const g = until(game(), 'evening', (x) => x.story.state === 'evening-ready' && !!x.story.key); g.tick(1); return g; };
const resch = () => { const g = until(game(), 'evening', (x) => x.story.state === 'evening-call' && !!x.story.key); g.tick(1); return g; };
const on = (g: Game3) => g.bus.emit('speech:on', { on: true }), off = (g: Game3) => g.bus.emit('speech:on', { on: false }), heard = (g: Game3, short = false) => g.bus.emit('speech:heard', { heard: null, ...(short ? { short } : {}) });
const ANSWERS = [SAY['d3e-net-petek'].text, SAY['d3e-net-kofler'].text, SAY['d3e-net-toni'].text, AGAIN.still, SAY['d3e-resch-1'].text];

test('Frau Stromberger is answered in any words; without the microphone all is as before', () => {
  const g = stromberger(); assert.equal(g.radio.speak, true); assert.equal(g.radio.free, true); assert.equal(g.radio.text, RADIO.speak); on(g); g.tick(3); assert.equal(g.radio.speaking, true); assert.ok(!g.heard.includes(SAY['d3e-strom-0'].text), 'nobody answers while he speaks'); off(g); heard(g); g.tick(1); assert.ok(g.heard.includes(SAY['d3e-strom-0'].text)); assert.equal(g.radio.speak, undefined);
  const c = stromberger(); c.bus.emit('radio:mode', { mode: 'cb' }); assert.ok(!c.radio.speak, 'she calls on PMR'); c.bus.emit('radio:mode', { mode: 'pmr' }); on(c); off(c); assert.equal(c.radio.text, RADIO.listens); heard(c); assert.equal(c.radio.text, RADIO.listens);
  const k = stromberger(); k.able = false; k.bus.emit('speech:state', { state: 'off', text: '' }); assert.equal(k.radio.speak, undefined); assert.equal(k.radio.text, RADIO.calls); assert.equal(k.talk(), 'call'); k.tick(2); assert.ok(k.heard.includes(SAY['d3e-strom-0'].text));
});
test('on the hill: any words, a short tap, a microphone that fails: she has her answer each time, and nothing is asked or explained', () => {
  for (const how of ['words', 'tap', 'fails', 'silent']) {
    const g = resch(), panel: string[] = []; g.bus.on('radio:state', (r) => { panel.push(r.text); }); assert.equal(g.radio.speak, true); assert.equal(g.radio.text, RADIO.open, 'nothing tells him what to do'); assert.equal(g.radio.still, true, 'no key button and no notice'); on(g);
    if (how === 'words') { g.tick(26); assert.equal(g.radio.speaking, true); assert.ok(!panel.includes(RADIO.late), 'she does not grow impatient while he speaks'); off(g); heard(g); } else if (how === 'tap') heard(g, true); else if (how === 'fails') { g.able = false; g.bus.emit('speech:state', { state: 'failed', text: '' }); heard(g, true); } else { off(g); g.tick(26); }
    for (let i = 0; i < 40 && g.story.state === 'evening-call'; i++) g.tick(0.1); assert.deepEqual(g.heard.slice(-5), ANSWERS, how); assert.doesNotMatch(panel.join('\n'), /Halt die Taste|nicht|\?|noch einmal|Jakob/, how); assert.equal(g.heard.filter((t) => t === ANSWERS[4]).length, 1);
    g.goTo('rock'); while (!g.ends && g.story.state !== 'evening-page') g.tick(0.5); assert.equal(g.heard.at(-1), 'Gut, jetzt kann ich die Zitronenfarbene wieder ausziehen.', 'the last word is his');
  }
});
test('switched off while she waits, or a reload while he speaks: she still waits, or has heard him', () => {
  const g = resch(); g.able = false; g.bus.emit('speech:state', { state: 'off', text: '' }); assert.equal(g.radio.text, RADIO.open, 'no empty panel'); assert.equal(g.talk(), 'call'); g.tick(2); assert.ok(g.heard.includes(ANSWERS[4]));
  const a = resch(); on(a); const b = game(); Object.assign(b.pos, a.pos); assert.ok(b.whole.restore(a.save())); b.tick(50); assert.ok(b.heard.includes(ANSWERS[4]));
});
/** A window of the story, with the real talk key above its choices. */
async function said(g: Late, id: string, option: string | null) { let w: SayWindow | null = null; g.bus.on('say:state', (x) => { w = x; }); createSayWindow(g.bus, (x) => g.able && knows(x), { shown: 1 }); const d = g.dialog!; g.bus.emit('dialog', d); assert.equal(d.say, id); assert.equal(w!.ready, true); on(g); off(g); g.bus.emit('speech:heard', { heard: null, said: { id, parts: { choice: option } } }); await soon(10); return w as SayWindow | null; }
test('the windows: "bereit" and "passt schon" lead where the tapped choices lead, and "noch nicht" only asks once more', async () => {
  const open = (id: string, from: Part3, memory?: Loose3) => until(game(memory), from, (g) => g.dialog?.say === id);
  let g = open('d3e-ready', 'evening'); await said(g, 'd3e-ready', 'fine'); g.tick(1); assert.ok(g.heard.includes(TEXTS.shout));
  g = open('d3e-ready', 'evening'); await said(g, 'd3e-ready', 'ready'); g.tick(1); assert.ok(!g.heard.includes(TEXTS.shout)); assert.ok(g.heard.includes(SAY['d3e-strom-1'].text));
  g = open('d3a-ready', 'afternoon'); const w = await said(g, 'd3a-ready', 'wrong'); assert.equal(w!.ready, true); assert.match(w!.text, /noch einmal/); assert.ok(g.dialog, 'the choice is still there');
  g = open('d3a-ready', 'afternoon'); await said(g, 'd3a-ready', 'ok'); assert.equal(g.story.state, 'afternoon-hut');
  g = open('d3a-lift', 'afternoon', { forenoon: { lift: false } }); assert.match(g.dialog!.choices[0].label, /PMR/); await said(g, 'd3a-lift', 'ok'); g.tick(1); assert.equal(g.dialog!.speaker, 'Leitstelle, über Mesh');
  g = open('d3a-lamp', 'afternoon', { forenoon: { lamp: false } }); await said(g, 'd3a-lamp', 'ok'); g.tick(1); assert.deepEqual(g.dialog!.lines, ['Lampe eingeschaltet hat auch keiner. ... Jetzt schon. Die haben längst Strom und sitzen bei der Kerze.']);
});
test('afternoon: the needle, the request over mesh and the two who want an answer stay on the key', () => {
  const g = game(), seen = new Set<string>(); play3(g, { from: 'afternoon', each: () => { if (g.story.key && g.whole.part === 'afternoon') { seen.add(g.story.state); assert.ok(!g.radio.speak, g.story.state); } } }); for (const s of ['afternoon-needle', 'afternoon-drop', 'afternoon-tremble', 'afternoon-bars']) assert.ok(seen.has(s), s);
});
test('both sections with the voice and with the key, in every season, reach the end', () => { for (const season of ['winter', 'spring', 'summer', 'autumn'] as const) for (const voice of [true, false]) { const g = createGame3({ season, voice, speaks: knows }), did = play3(g, { from: 'afternoon' }); assert.equal(g.ends, 1); assert.equal(did.filter((d) => d === 'voice:any 1').length, voice ? 2 : 0); } });
