// Which sentences are spoken, by whom, and in which file. Used by the game, by tools/voice and by the test.

import { SWAPS } from '../story/seasons.js';
import { spoken } from '../story/moments.js';
import { ANSWER, phonetic } from '../radio/callsigns.js';

const VOICES = { mentor: 'gerti', dispatch: 'leitstelle' };
/** Women speak with a woman's voice, men with a man's: the test checks the pitch of every recording. */
export const GENDER = { gerti: 'f', moser: 'f', mitzi: 'f', jakob: 'm', petek: 'm', reiter: 'm', leitstelle: 'm', seewalden: 'f', hamburg: 'f', hochau: 'm', wien: 'm', neighbour1: 'f', neighbour2: 'm', neighbour3: 'm', neighbour4: 'f', air1: 'f', air2: 'm', driver1: 'm', driver2: 'm' };
export const PITCH = { f: [170, 320], m: [70, 165] }; // Hz, median
const BY_NAME = [['Moser', 'moser'], ['Jakob', 'jakob'], ['Petek', 'petek']];
const KNOWN_AIR = { seewalden: 1, hochau: 1 }; // the player can meet them at the station too
/** Written, but not yet recorded: the game shows these sentences and stays silent. Take an id out as soon as its file is there; the test watches both. */
export const PENDING = [
  'intro-yes',
  'blankets-1', 'liftMore-0', 'liftMore-1', 'cry-heard', 'cry-again', 'wind', 'dark', 'news-insulin', 'slow-insulin', 'hail-insulin-talk',
  'hail-insulin-tell', 'blankets-count-0', 'blankets-why-0', 'lift-where-0', 'lift-how-0', 'call-lift-0', 'call-lift-1', 'call-lift-2', 'call-lift-3',
  'call-lift-4', 'call-lift-5', 'call-lift-6', 'hail-climb', 'hail-cry', 'hail-place', 'hail-lost', 'hail-wait', 'hail-dark', 'hail-again',
  'night-dark', 'night-light', 'air-pmr-1-0', 'air-pmr-1-1', 'air-cb-0-0', 'air-cb-0-1', 'air-ham-0-0', 'air-ham-0-1', 'air-trucker',
  'blankets-1-mild', 'liftMore-1-mild', 'blankets-count-0-mild', 'blankets-why-0-mild',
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
    for (const k of ['news', 'slow']) if (r[k]) add(`${k}-${id}`, r[k], 'gerti', true);
    for (const [k, text] of Object.entries(r.hail ?? {})) add(`hail-${id}-${k}`, text, 'gerti', true);
    if (r.call) [...r.call.cry, r.call.cut, ...r.call.pleas, r.call.window].forEach((text, i) => add(`call-${id}-${i}`, text, who(d), true));
  }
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
  for (const l of [...list]) { const s = SWAPS.find((e) => e.from === l.text); if (s) list.push({ ...l, id: `${l.id}-mild`, text: s.to }); } // outside winter
  for (const l of list) if (PENDING.includes(l.id)) l.pending = true;
  for (const l of list) { const say = phonetic(l.text); if (say !== l.text) l.say = say; } // callsigns are spelled
  return list;
}

/** Fixed sentences of the dispatch centre in src/story/day1.js; the test checks that they are still there. */
export const PHRASES = [
  'Hier Leitstelle. Senden Sie Ihre Meldung, kommen.',
  'Da fehlt uns noch etwas.',
  'Das ist uns noch nicht klar, bitte prüfen Sie es.',
];
