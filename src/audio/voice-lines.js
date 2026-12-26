// Which sentences are spoken, by whom, and in which file. Used by the game, by tools/voice and by the test.

import { CHOICES, OTHER_FIRST, VARIANTS } from '../story/day1-content.js';
import { SWAPS } from '../story/seasons.js';
import { spoken } from '../story/moments.js';
import { ANSWER, phonetic } from '../radio/callsigns.js';

const VOICES = { mentor: 'gerti', dispatch: 'leitstelle' };
/** Women speak with a woman's voice, men with a man's: the test checks the pitch of every recording. */
export const GENDER = { wallner: 'm', kern: 'f', sommer: 'f', lackner: 'm', gerti: 'f', moser: 'f', mitzi: 'f', jakob: 'm', petek: 'm', reiter: 'm', leitstelle: 'm', seewalden: 'f', hamburg: 'f', hochau: 'm', wien: 'm', neighbour1: 'f', neighbour2: 'm', neighbour3: 'm', neighbour4: 'f', air1: 'f', air2: 'm', driver1: 'm', driver2: 'm' };
export const PITCH = { f: [170, 320], m: [70, 165] }; // Hz, median
const BY_NAME = [['Moser', 'moser'], ['Jakob', 'jakob'], ['Petek', 'petek'], ['Wallner', 'wallner'], ['Kern', 'kern'], ['Sommer', 'sommer'], ['Lackner', 'lackner']];
const KNOWN_AIR = { seewalden: 1, hochau: 1 }; // the player can meet them at the station too
/** Written, but not yet recorded: the game shows these sentences and stays silent. Take an id out as soon as its file is there; the test watches both. */
export const PENDING = [
  'cry-heard', 'cry-again', 'dark', 'news-insulin', 'slow-insulin', 'hail-insulin-talk',
  'hail-insulin-tell', 
  'hail-cry', 'hail-place', 'hail-lost', 'hail-wait', 'hail-dark', 
  'air-pmr-1-1', 'air-ham-0-0', 
  // the changing cases and the decisions
  'oxygen-0', 'oxygen-1', 'oxygenMore-0', 'chatOxygen-0', 'chatOxygenSoon-0', 'dispatchOxygen-0', 'dispatchOxygen-1', 'missing-0', 'missing-1', 'missingMore-0',
  'chatMissing-0', 'chatMissingSoon-0', 'dispatchMissing-0', 'dispatchMissing-1', 'carehome-1', 'dispatchCarehome-0', 'medicine-1', 'medicine-2', 'dispatchMedicine-0',
  'bus-0', 'busMore-0', 'busMore-1', 'busMore-2', 'dispatchBus-0', 'dispatchBus-1', 'farm-0', 'farmMore-0', 'farmMore-1', 'farmMore-2', 'dispatchFarm-0',
  'dispatchFarm-1', 'pick-0', 'pick-1', 'power-0', 'arriveOxygen-0', 'arriveOxygen-1', 'arriveMissing-0', 'arriveMissing-1', 'arriveCarehome-0', 'arriveMedicine-0',
  'arriveBus-0', 'arriveFarm-0', 'cry-heard-she', 'cry-again-she', 'wait-blankets', 'wait-lift', 'oxygen-who-0', 'oxygen-what-0', 'oxygen-count-0', 'oxygen-where-0',
  'oxygen-urgency-0', 'meet-oxygen', 'news-oxygen', 'hail-oxygen-talk', 'hail-oxygen-tell', 'missing-who-0', 'missing-look-0', 'missing-where-0', 'missing-urgency-0',
  'meet-missing', 'news-missing', 'slow-missing', 'later-missing', 'hail-missing-talk', 'hail-missing-tell', 'carehome-count-0', 'carehome-how-0', 'wait-carehome',
  'medicine-count-0', 'medicine-why-0', 'wait-medicine', 'bus-count-0', 'bus-how-0', 'wait-bus', 'call-bus-0', 'call-bus-1', 'call-bus-2', 'call-bus-3', 'call-bus-4',
  'call-bus-5', 'call-bus-6', 'farm-where-0', 'farm-cows-0', 'wait-farm', 'call-farm-0', 'call-farm-1', 'call-farm-2', 'call-farm-3', 'call-farm-4', 'call-farm-5',
  'call-farm-6', 'pick-urgent', 'pick-later', 'pick-equal', 'power-radio', 'power-lamp', 'hail-cry-she', 'wait-blankets-mild', 'adviceWhy-1-other', 'blankets-2-other',
  'placed-2-other', 'dispatchBlankets-0-v1', 'arriveBlankets-0-v1', 'insulin-where-0-v1', 'blankets-count-0-v1', 'lift-where-0-v1', 'oxygen-count-0-v1',
  'oxygen-where-0-v1', 'missing-where-0-v1', 'carehome-count-0-v1', 'medicine-count-0-v1', 'bus-count-0-v1', 'farm-where-0-v1', 'jakob-request-0-other',
  'jakob-climb-0-other',
  // after the review by a radio amateur
  'relay-ham', 'station-relais-1-0', 'station-ssb-loop-0', 'station-ssb-loop-1', 'station-qo100-loop-0', 'station-qo100-loop-1', 'leitstelle-3', 'leitstelle-4',
];

/** -> [{ id, text, voice, radio }], file: voice/<id>.mp3 */
export function voiceLines({ DIALOGS, REQUESTS, FIELDS, TALK = {}, DOORS = [], OPENING, CLOSING = {}, ASIDES = {}, CONTACTS = {}, HAIL = {}, NIGHT = {}, TRAFFIC = {}, TRUCKER = null }) {
  const list = [];
  const add = (id, text, voice, radio, door, stranger) => { if (!list.some((l) => l.text === text && l.voice === voice && l.radio === radio)) list.push({ id, text, voice, radio, ...(door ? { door } : {}), ...(stranger ? { stranger } : {}) }); }; // the same sentence is recorded once
  const who = (d) => VOICES[d.role] ?? d.voice ?? BY_NAME.find(([name]) => d.speaker.includes(name))[1];
  const onAir = (d) => d.role === 'radio-call' || (!!d.hub && REQUESTS[d.hub].arrives?.how === 'text'); // residents and helpers stand in front of you, except when they call
  for (const [id, d] of Object.entries(DIALOGS)) {
    const radio = d.role in VOICES || onAir(d);
    d.lines.forEach((text, i) => add(`${id}-${i}`, text, who(d), radio));
  }
  OPENING?.call.forEach((text, i) => add(`opening-${i}`, text, 'gerti', true));
  for (const [id, d] of Object.entries(CLOSING)) d.lines.forEach((text, i) => add(`${id}-${i}`, text, who(d), d.role in VOICES));
  for (const [id, text] of Object.entries(ASIDES)) add(id, text, 'gerti', true);
  for (const l of spoken()) add(l.id, l.text, l.voice, !!l.radio, false, l.voice !== 'gerti'); // strangers share the voices behind the doors
  for (const [id, r] of Object.entries(REQUESTS)) {
    const d = Object.values(DIALOGS).find((e) => e.hub === id);
    for (const q of r.questions ?? []) q.lines.forEach((text, i) => add(`${id}-${q.id}-${i}`, text, who(d), onAir(d)));
    for (const k of ['meet', 'news', 'slow', 'later']) if (r[k]) add(`${k}-${id}`, r[k], 'gerti', true);
    for (const [k, text] of Object.entries(r.hail ?? {})) add(`hail-${id}-${k}`, text, 'gerti', true);
    if (r.patience) add(`wait-${id}`, r.patience, who(d), true);
    if (r.call) [...r.call.cry, r.call.cut, ...r.call.pleas, r.call.window].forEach((text, i) => add(`call-${id}-${i}`, text, who(d), true));
  }
  for (const [k, c] of Object.entries(CHOICES.pick)) add(`pick-${k}`, c.say, 'gerti', true);
  for (const [k, c] of Object.entries(CHOICES.power)) add(`power-${k}`, c.say, 'jakob', true);
  for (const [id, text] of Object.entries(HAIL)) add(`hail-${id}`, text, 'gerti', true);
  for (const [id, text] of Object.entries(NIGHT)) add(`night-${id}`, text, 'jakob', true);
  for (const [mode, all] of Object.entries(TRAFFIC)) all.forEach((talk, k) => talk.forEach((l, i) => { if (l.voice) add(`air-${mode}-${k}-${i}`, l.text, l.voice, true, false, !(l.voice in KNOWN_AIR)); })); // strangers share the voices behind the doors
  if (TRUCKER) add('air-trucker', TRUCKER.text, TRUCKER.voice, true, false, true);
  // The dispatch centre on voice radio. day1.js puts its questions together from these sentences.
  [ANSWER.call, ...ANSWER.reports, ANSWER.bye].forEach((text, i) => add(`leitstelle-ham-${i}`, text, 'leitstelle', true));
  PHRASES.forEach((text, i) => add(`leitstelle-${i}`, text, 'leitstelle', true));
  for (const f of FIELDS) add(`leitstelle-${f.id}`, f.ask, 'leitstelle', true);
  for (const [name, topics] of Object.entries(TALK)) {
    for (const [topic, texts] of Object.entries(topics)) texts.forEach((text, i) => add(`${name}-${topic}-${i}`, text, name, false));
  }
  DOORS.forEach((d, i) => { if (d.voice) add(`door-${i}`, d.text, d.voice, false, true); });
  for (const [id, c] of Object.entries(CONTACTS)) c.turns.forEach((t, k) => t.lines.forEach((l, i) => { if (l.voice) add(`station-${id}-${k}-${i}`, l.text, l.voice, true); }));
  for (const [id, c] of Object.entries(CONTACTS)) c.tune?.loop.forEach((text, i) => add(`station-${id}-loop-${i}`, text, c.turns.flatMap((t) => t.lines).find((l) => l.voice).voice, true));
  for (const l of [...list]) { const s = SWAPS.find((e) => e.from === l.text); if (s) list.push({ ...l, id: `${l.id}-mild`, text: s.to }); } // outside winter
  // The same case with other numbers, and an evening that begins with somebody else (story/draw.js).
  const more = (id, l, text) => { if (!list.some((e) => e.text === text && e.voice === l.voice && e.radio === l.radio)) list.push({ ...l, id, text }); };
  for (const l of [...list]) { for (const all of Object.values(VARIANTS)) all.forEach((v, i) => { if (Object.hasOwn(v.swap, l.text)) more(`${l.id}-v${i + 1}`, l, v.swap[l.text]); }); if (Object.hasOwn(OTHER_FIRST, l.text)) more(`${l.id}-other`, l, OTHER_FIRST[l.text]); }
  for (const l of list) if (PENDING.includes(l.id)) l.pending = true;
  for (const l of list) { const say = phonetic(l.text); if (say !== l.text) l.say = say; } // callsigns are spelled
  return list;
}

/** Fixed sentences of the dispatch centre in src/story/day1.js; the test checks that they are still there. */
export const PHRASES = [
  'Hier Leitstelle. Senden Sie Ihre Meldung, kommen.',
  'Da fehlt uns noch etwas.',
  'Das ist uns noch nicht klar, bitte prüfen Sie es.',
  'Wir hören Sie gut, kommen.',
  'Wir hören Sie nur schwach, kommen.',
];
