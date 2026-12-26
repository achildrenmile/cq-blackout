// Day-1 mission: state machine without DOM and three.js. Texts live in day1-content.js.
//
// api = {
//   bus,                      story subscribes itself on creation; do not forward bus events to handle()
//   route(mode, [from, to]),  -> { ok, path, weakest }
//   playerPos(),              -> { x, z, yaw? }
//   now(),                    optional: 'HH:MM' or minutes since midnight; default is an own clock
//   spot(id),                 optional: { x, z } of a person, for 'moser'
//   busy(),                   optional: true while something else is open on screen
//   places,                   optional: [{ id, name, x, z }] for objective targets
// }
import { climate } from '../core/climate.js';
import { HANDHELD, KIT, OPERATORS, operatorOf } from '../radio/operators.js';
import { ANSWER, CALLS } from '../radio/callsigns.js';
import { toLocal } from '../core/geo.js';
import { LANG } from '../core/lang.js';
import { CONTACTS } from './station.js';
import { ASIDES, DIALOGS, FIELDS, NAMES, REQUESTS, SUMMARY } from './day1-content.js';

export const STATES = ['intro', 'request', 'compose', 'send1', 'advice', 'climb', 'place', 'return', 'send2', 'dispatch', 'arrival', 'done'];
export const HANDLED = ['dialog:choice', 'form:submit', 'radio:mode', 'radio:send', 'radio:readback', 'player:near', 'player:interact', 'input:action', 'closing:done'];

const FALLBACK_PLACES = { leuchtturm: { x: 0, z: 0 }, kogel: toLocal(46.631, 14.291) };
const CLOCK_SPEED = 6; // game seconds per real second
const NEAR = 35;
const NEAR_HILL = 10; // the lookout; the node closes the gap up to 30 m around it (test/world.test.js)
const T = { transmit: 1.6, noise: 2.2, place: 2.9, proud: 2.6, blankets: 20, back: 15, comes: 1.5, closing: 90 };
const FAILS_UNTIL_RELAY = 3;

const clone = (v) => JSON.parse(JSON.stringify(v));

function fresh() {
  return {
    v: 1, state: 'intro', operator: 'free', forAll: false, contacts: [], beds: false, started: false, elapsed: 0, mode: 'pmr', text: '', battery: 100, cells: {},
    modal: null, queue: [], timers: [],
    req: Object.fromEntries(Object.keys(REQUESTS).map((id) => [id, { status: 'new', values: {}, asked: [], slipped: false }])),
    tx: { id: null, phase: 'idle', busy: false, heard: null, hint: null },
    node: null, raise: null, knows: false, linked: false, relay: false, fails: 0, placeFails: 0, at: null,
    told: false, used: [], log: [], stats: { questions: 0, corrections: 0, missed: 0, returned: 0, noPath: 0 },
  };
}

export function createDay1(api) {
  const { bus } = api;
  let s = fresh();
  let quality = 0;
  let poll = 0;
  let lastClock = '';
  let goal = '';
  let closing = 0; // seconds since the closing scene has begun, not saved: a reload shows it again

  // ---- helpers ----------------------------------------------------------
  const place = (id) => {
    const list = api.places;
    const p = Array.isArray(list) ? list.find((e) => e.id === id) : list?.[id];
    return p ?? FALLBACK_PLACES[id];
  };
  const distanceTo = (id) => {
    const p = api.playerPos?.();
    if (!p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return null;
    const q = place(id);
    return Math.hypot(p.x - q.x, p.z - q.z);
  };
  const isNear = (id, radius = id === 'kogel' ? NEAR_HILL : NEAR) => {
    const d = distanceTo(id);
    return d === null ? s.at === id : d <= radius;
  };
  const after = (t, action) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const clock = () => {
    const n = api.now?.();
    if (typeof n === 'string') return n;
    const min = Number.isFinite(n) ? n : climate.start + (s.elapsed * CLOCK_SPEED) / 60;
    const m = ((Math.floor(min) % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  const toast = (text) => bus.emit('toast', { text });
  const modes = () => OPERATORS[s.operator].modes;
  const talking = () => s.mode !== 'mesh'; // voice radio, not text
  /** How the dispatch centre reaches the player: over mesh it writes, when Gerti has to pass it on it is not heard itself, and in amateur radio both sides give their callsigns. */
  const heardBy = () => (s.relay && (talking() || !s.linked) ? 'relay' : !talking() ? 'mesh' : ['vhf', 'uhf'].includes(s.mode) ? 'ham' : 'voice');
  const centre = (text) => ({ relay: `Gerti gibt weiter: „${text}“`, ham: `Leitstelle: „${ANSWER.call} ${text}“` })[heardBy()] ?? `Leitstelle: „${text}“`;
  /** What the player says to call the centre, as it is usual on each kind of radio. */
  const calling = () => (['vhf', 'uhf'].includes(s.mode) ? `„${CALLS.leitstelle} von ${CALLS.player}, Funkbrücke 7, kommen.“` : `„Leitstelle von Funkbrücke 7${{ pmr: ' auf Kanal 8', cb: ' auf Kanal 9' }[s.mode] ?? ''}, kommen.“`);
  // The log keeps ids and no texts, so that a save goes on in another language. from, to: keys of NAMES; what: key of ENTRY; status: key of STATUS.
  const ENTRY = {
    node: () => 'Node am Föhrenkogel läuft', missing: (bad) => questionText('missing', bad), unclear: (bad) => questionText('unclear', bad), call: (mode) => `Ruf über ${HANDHELD[mode].name}`,
    message: (id, values) => messageText(id, values), title: (id) => REQUESTS[id].title, beds: () => 'Hochau hat zehn Feldbetten frei', contact: (id) => CONTACTS[id].note,
  };
  const STATUS = { linked: 'verbunden', question: 'Rückfrage', silence: 'keine Antwort', confirmed: 'bestätigt', here: 'Hilfe ist da', contact: 'Funkkontakt' };
  function written({ time, from, to, what, args, status, text }) {
    if (!what) return LANG === 'de' && text ? { time, from, to, text, status } : null; // a save from before: its texts are German
    return ENTRY[what] ? { time, from: NAMES[from] ?? CONTACTS[from]?.speaker ?? '', to: NAMES[to], text: ENTRY[what](...args), status: STATUS[status] } : null;
  }
  function log(from, to, what, args, status) {
    const entry = { time: clock(), from, to, what, args, status };
    s.log.push(entry);
    bus.emit('log:add', written(entry));
  }
  function route(mode = s.mode) {
    if (s.relay) return { ok: true, relay: true, quality: 0.6 };
    let r = null;
    try { r = api.route(mode, ['player', 'leitstelle']); } catch { /* unknown node: no path */ }
    const w = typeof r?.weakest === 'number' ? r.weakest : r?.weakest?.quality;
    const q = Number.isFinite(w) ? Math.max(0, Math.min(1, w)) : r?.ok ? 0.7 : 0.05;
    return { ok: !!r?.ok, quality: r?.ok ? Math.max(q, 0.2) : Math.min(q, 0.15) };
  }

  // ---- messages ---------------------------------------------------------
  const ready = () => Object.keys(REQUESTS).filter((id) => s.req[id].status === 'ready')
    .sort((a, b) => REQUESTS[b].priority - REQUESTS[a].priority);
  const labelOf = (id, field, value) => {
    if (value === undefined || value === null || value === '') return 'fehlt';
    return REQUESTS[id].options[field]?.find((o) => o.id === value)?.label ?? String(value);
  };
  const missing = (id) => FIELDS.map((f) => f.id).filter((f) => ['', null, undefined].includes(s.req[id].values[f]));
  /** Fields that differ from what the people have said. The dispatch centre cannot know that at once, it only finds out later. */
  const wrong = (id) => FIELDS.map((f) => f.id).filter((f) => String(s.req[id].values[f] ?? '') !== String(REQUESTS[id].answer[f]));
  const askFor = (fields) => fields.map((f) => FIELDS.find((e) => e.id === f).ask).join(' ');
  const messageText = (id, values) => FIELDS.map((f) => `${f.label}: ${labelOf(id, f.id, values[f.id])}`).join('. ');
  /** What the form asks for: 'missing', 'unclear' (both from the dispatch centre) or 'own'. */
  const questionText = (ask, bad) => ({ missing: `Da fehlt uns noch etwas. ${askFor(bad)}`, unclear: `Das ist uns noch nicht klar, bitte prüfen Sie es. ${askFor(bad)}` })[ask] ?? 'Was soll anders heißen? Schau in deine Notizen.';
  const facts = (id) => {
    const q = REQUESTS[id].questions;
    return q ? q.filter((e) => s.req[id].asked.includes(e.id)).map((e) => e.fact) : REQUESTS[id].facts;
  };

  // ---- output -----------------------------------------------------------
  function target(id, label) { const p = place(id); return { id, x: p.x, z: p.z, label }; }
  function objective() {
    const send = (id) => ({ text: `Sende an die Leitstelle: ${REQUESTS[id].title}` });
    const next = ready()[0];
    const table = {
      intro: () => ({ text: 'Hör zu, was Gerti sagt' }),
      request: () => ({ text: 'Sprich mit Frau Moser', target: { ...target('leuchtturm', 'Frau Moser'), ...api.spot?.('moser') } }),
      compose: () => ({ text: 'Schreib die Meldung' }),
      send1: () => ({ text: !next && s.req.insulin.status === 'checking' ? 'Bleib am Funk' : s.forAll ? 'Hör zu, was Gerti sagt' : 'Ruf die Leitstelle' }),
      advice: () => ({ text: 'Hör zu, was Gerti rät' }),
      climb: () => ({ text: 'Bring den Node auf den Föhrenkogel', target: target('kogel', 'Föhrenkogel') }),
      place: () => ({ text: 'Stell den Node auf', target: target('kogel', 'Föhrenkogel') }),
      return: () => ({ text: 'Geh zurück zum Leuchtturm oder sende von unterwegs', target: target('leuchtturm', 'Leuchtturm Mitte') }),
      send2: () => ({ text: !next && s.req.insulin.status === 'checking' ? 'Bleib am Funk' : s.mode === 'mesh' || s.relay || s.operator === 'ham' ? 'Sende an die Leitstelle: Insulin für Karl Moser' : 'Nimm das Mesh-Gerät und sende: Insulin für Karl Moser' }),
      dispatch: () => {
        if (!next) return { text: 'Bleib am Funk' };
        return s.fails && !s.linked && !s.relay ? { ...send(next), target: target('kogel', 'Föhrenkogel') } : send(next);
      },
      arrival: () => (!s.told ? { text: 'Sag es Frau Moser: Der Rettungswagen kommt', target: { ...target('leuchtturm', 'Frau Moser'), ...api.spot?.('moser') } } : isNear('leuchtturm') ? { text: 'Der Rettungswagen kommt' } : { text: 'Geh zum Leuchtturm, die Hilfe kommt', target: target('leuchtturm', 'Leuchtturm Mitte') }),
      done: () => ({ text: 'Für heute ist es geschafft' }),
    };
    bus.emit('objective', table[s.state]());
  }
  function radio(text) {
    if (text !== undefined) s.text = text;
    const { tx } = s;
    const rows = tx.phase === 'readback' && tx.heard && FIELDS.map((f) => ({
      id: f.id, label: f.label, sent: labelOf(tx.id, f.id, s.req[tx.id].values[f.id]), heard: tx.heard[f.id], hint: tx.hint === f.id,
    }));
    bus.emit('radio:state', {
      mode: s.mode, relay: heardBy() === 'relay', modes: modes(), quality, busy: tx.busy, text: s.text,
      needed: ['send1', 'send2', 'dispatch'].includes(s.state) && (tx.phase !== 'idle' || ready().length > 0) && !(s.state === 'send1' && s.timers.some((t) => t.action === 'advice')),
      phase: tx.phase, battery: Math.round(s.battery), current: tx.id ?? ready()[0] ?? null, readback: rows || null,
      messages: Object.keys(REQUESTS).filter((id) => !['new', 'compose'].includes(s.req[id].status))
        .map((id) => ({ id, title: REQUESTS[id].title, urgent: REQUESTS[id].answer.urgency === 'dringend', status: s.req[id].status === 'ready' ? 'ready' : 'sent' })),
    });
  }

  // ---- modals: one at a time, the rest waits ------------------------------
  const hasNews = (id) => Object.values(DISPATCH_DIALOG).includes(id) && s.contacts.includes('dmr') && !s.beds;
  function dialogData(id) {
    const d = DIALOGS[id];
    let { lines } = d;
    let choices = d.choices ?? [];
    if (d.hub) {
      const { asked } = s.req[d.hub];
      const last = s.modal?.answer && REQUESTS[d.hub].questions.find((q) => q.id === s.modal.answer);
      if (last) lines = last.lines;
      choices = REQUESTS[d.hub].questions.filter((q) => !asked.includes(q.id)).map((q) => ({ id: `ask:${q.id}`, label: q.label }));
      choices.push({ id: 'write', label: asked.length ? 'Danke. Ich schreib die Meldung.' : 'Ich schreib gleich die Meldung.' });
    }
    if (hasNews(id)) choices = [...choices, { id: 'beds', label: 'Verstanden. Und Hochau hat zehn Feldbetten frei.' }];
    if (id === 'intro' && s.knows) lines = lines.slice(0, 1);
    const via = d.role === 'dispatch' ? s.modal?.via ?? heardBy() : null;
    if (via === 'ham') lines = [...lines, ANSWER.bye];
    if (via === 'ham') choices = choices.map((c, i) => (i ? c : { ...c, label: `${c.label} 73, ${CALLS.player}.` }));
    const as = id === 'blankets' && s.linked ? { speaker: 'Jakob, über Mesh', role: 'mesh', silent: true } : via === 'mesh' ? { speaker: `${d.speaker}, über Mesh`, role: 'mesh', silent: true } : via === 'relay' ? { speaker: 'Gerti gibt weiter', role: 'relay', silent: true } : { speaker: via === 'ham' ? `${d.speaker}, ${CALLS.leitstelle}` : d.speaker, role: d.role };
    return { ...as, lines: via === 'relay' ? lines.map((l) => `„${l}“`) : [...lines], choices: choices.map(({ id: c, label }) => ({ id: c, label })) };
  }
  function show() {
    const m = s.modal;
    if (!m) return;
    if (m.kind === 'dialog') { bus.emit('dialog', dialogData(m.id)); return; }
    const r = s.req[m.id];
    bus.emit('form:open', {
      requestId: m.id, title: REQUESTS[m.id].title, facts: [...facts(m.id)], values: { ...r.values },
      fields: FIELDS.map(({ ask, ...f }) => ({ ...f, type: f.type ?? 'choice', ...(REQUESTS[m.id].options[f.id] ? { options: clone(REQUESTS[m.id].options[f.id]) } : {}) })),
      ...(m.ask ? { question: questionText(m.ask, m.problems), problems: [...m.problems] } : {}),
    });
  }
  function open(modal, front = false) {
    if ([s.modal, ...s.queue].some((m) => m && m.kind === modal.kind && m.id === modal.id)) return;
    if (s.modal) { if (front) s.queue.unshift(modal); else s.queue.push(modal); return; }
    s.modal = modal;
    show();
  }
  const say = (id, front) => open({ kind: 'dialog', id, ...(DIALOGS[id].role === 'dispatch' ? { via: heardBy() } : {}) }, front);
  function closeModal() {
    const was = s.modal;
    s.modal = null;
    if (was?.kind === 'dialog') bus.emit('dialog:close', {});
  }
  function pump() { if (!s.modal && s.queue.length) { s.modal = s.queue.shift(); show(); } }

  // ---- states -----------------------------------------------------------
  function enter(state) {
    // A direct path can deliver the insulin early: never fall back behind `dispatch` after that.
    if (s.req.insulin.status === 'done' && STATES.indexOf(state) < STATES.indexOf('dispatch') && !(s.forAll && ['climb', 'place'].includes(state))) state = 'dispatch';
    s.state = state;
    objective();
    if (state === 'climb') { if (isNear('kogel')) enter('place'); }
    if (state === 'place') toast('Du bist oben! Schau zurück: Das helle Licht da unten ist der Leuchtturm.');
    if (state === 'done') {
      const { questions, corrections, noPath } = s.stats;
      bus.emit('end', { summary: { ...clone(SUMMARY), time: clock(), operator: s.operator, stats: { delivered: 3, freed: REQUESTS.lift.answer.count, questions, corrections, missed: s.stats.missed, returned: s.stats.returned, noPath, contacts: s.contacts.length, modes: s.used.map((m) => HANDHELD[m].name) } } });
    }
    radio();
  }
  function compose(id) { s.req[id].status = 'compose'; open({ kind: 'form', id }, true); }

  // Next thing to do once the insulin message has been acknowledged.
  function dispatchNext() {
    if (s.state !== 'dispatch' || s.modal || s.queue.length) return;
    if (s.req.blankets.status === 'new') say('blankets');
    else if (s.req.blankets.status === 'done' && s.req.lift.status === 'new') say('lift');
    else if (Object.values(s.req).every((r) => r.status === 'done')) enter('arrival');
    else objective();
  }

  const DISPATCH_DIALOG = { insulin: 'dispatchInsulin', blankets: 'dispatchBlankets', lift: 'dispatchLift' };
  const actions = {
    close() {},
    introNervous() { say('introNervous', true); },
    introDone() {
      enter('request');
      const lines = [['introTask-0', ['request']], ['intro-exercise', ['request']], ['introTask-1', ['request']], [s.operator === 'ham' ? 'intro-ham' : 'intro-2', ['request', 'climb']]];
      bus.emit('aside:say', { lines: lines.map(([id, states]) => ({ speaker: 'Gerti, über Funk', text: ASIDES[id], states, keep: true })) });
    },
    adviceWhy() { say('adviceWhy', true); },
    goClimb() { enter('climb'); },
    goSend2() { enter('send2'); },
    goReturn() { enter('return'); },
    goDispatch() { enter('dispatch'); },
    writeBlankets() { compose('blankets'); },
    writeLift() { compose('lift'); },
    relayOn() { s.relay = true; s.fails = 0; if (['climb', 'place', 'return'].includes(s.state)) enter('send2'); radio('Gerti hört mit und gibt weiter.'); },
    dispatchNext() {},
    /** Frau Moser knows: from here on the closing scene may begin. */
    told() { s.told = true; if (s.state === 'arrival') objective(); },
    closing() {
      if (s.state !== 'arrival' || !s.told || s.modal || closing || api.busy?.() || !isNear('leuchtturm')) return;
      closing = 0.01;
      bus.emit('closing:start', { time: clock() });
    },

    // timers
    advice() { if (s.state === 'send1' && s.req.insulin.status !== 'done') { enter('advice'); say(s.operator === 'ham' ? 'adviceHam' : 'advice'); } },
    blankets() {
      if (s.req.blankets.status !== 'new' || !['place', 'return', 'send2'].includes(s.state)) return;
      // Jakob writes, so not while the player stands next to him, and not into the view from the top.
      if (s.state === 'place' || s.tx.phase !== 'idle' || s.modal || s.placing || api.busy?.() || isNear('leuchtturm')) after(3, 'blankets'); else say('blankets');
    },
    placeCheck() {
      s.placing = false;
      const p = s.raise ?? api.playerPos?.() ?? place('kogel');
      s.node = { x: p.x, z: p.z, ...(Number.isFinite(p.yaw) ? { yaw: p.yaw } : {}) };
      bus.emit('node:placed', { ...s.node });
      let ok = false;
      try { ok = !!api.route('mesh', ['leuchtturm', 'leitstelle'])?.ok; } catch { /* no path */ }
      if (ok) {
        s.linked = true;
        s.fails = 0;
        after(T.blankets, 'blankets'); // the first text over the new node, on the way back
        log('player', 'mentor', 'node', [], 'linked');
        s.text = 'Bereit.';
        refresh();
        if (s.state === 'place' || s.state === 'climb') after(T.proud, 'placed'); else { toast('Der Node läuft.'); objective(); }
      } else if (++s.placeFails >= FAILS_UNTIL_RELAY) say('relay');
      else say('placeFail');
    },
    placed() { if (['place', 'climb'].includes(s.state)) say(s.forAll ? 'placedAll' : 'placed'); }, // first the lamp and the view, then Gerti
    txCall() {
      if (!check()) return;
      s.tx.phase = 'message';
      radio(goAhead());
    },
    txMessage() {
      if (!check()) return;
      const { tx } = s;
      const bad = missing(tx.id);
      if (bad.length) {
        s.stats.questions += 1;
        tx.phase = 'question';
        if (REQUESTS[tx.id].questions) s.req[tx.id].asked = REQUESTS[tx.id].questions.map((q) => q.id);
        log('leitstelle', 'player', 'missing', [bad], 'question');
        radio(centre(questionText('missing', bad)));
        open({ kind: 'form', id: tx.id, ask: 'missing', problems: bad });
        return;
      }
      if (heardBy() === 'mesh') acknowledge(); else readBack(); // a text arrives letter by letter
    },
    /** The dispatch centre has looked into a message with a wrong value: it comes back, and nobody has come to harm. */
    comeBack() {
      const id = Object.keys(REQUESTS).find((k) => s.req[k].status === 'checking'); if (!id) return;
      if (s.modal || s.queue.length || s.tx.phase !== 'idle' || s.tx.busy || !route().ok) { after(3, 'comeBack'); return; }
      const bad = wrong(id);
      s.req[id].status = 'ready'; s.stats.returned += 1; if (REQUESTS[id].questions) s.req[id].asked = REQUESTS[id].questions.map((q) => q.id);
      s.tx = { id, phase: 'question', busy: true, heard: null, hint: null }; if (heardBy() !== 'mesh') radio(''); s.tx.busy = false; // a call comes in: noise first, then the voice
      toast(`Die Leitstelle hat nachgeschaut: „${labelOf(id, bad[0], s.req[id].values[bad[0]])}“ stimmt nicht.`);
      log('leitstelle', 'player', 'unclear', [bad], 'question'); radio(centre(questionText('unclear', bad))); open({ kind: 'form', id, ask: 'unclear', problems: bad });
      after(T.back, 'comeBack'); // in case there is another one
    },
    txReadback() { if (check()) readBack(); },
    txAck() { if (check()) acknowledge(); },
  };

  // ---- transmission -----------------------------------------------------
  const goAhead = () => ({ relay: centre('Senden Sie Ihre Meldung, kommen.'), voice: '„Hier Leitstelle. Senden Sie Ihre Meldung, kommen.“',
    ham: `„${ANSWER.call} ${ANSWER.report(quality)} Hier Leitstelle. Senden Sie Ihre Meldung, kommen.“` })[heardBy()];
  const telling = () => (heardBy() === 'mesh' ? 'Du gibst den Text ein und sendest ihn …' : 'Du gibst die Meldung durch …');
  const readsBack = () => ({ relay: 'Gerti sagt dir, was die Leitstelle verstanden hat. Stimmt alles?' })[heardBy()] ?? 'Die Leitstelle liest zurück. Stimmt alles?';
  /** The last words on the radio panel after a save was loaded, put together again from the state. */
  function lastWords() {
    const { tx, modal } = s;
    if (tx.phase === 'question') return modal?.ask && modal.ask !== 'own' ? centre(questionText(modal.ask, modal.problems)) : 'Du schaust auf deinen Zettel.';
    return { call: calling, message: tx.busy ? telling : goAhead, readback: readsBack }[tx.phase]?.() ?? (ready().length ? 'Meldung ist bereit.' : 'Bereit.');
  }
  /** Every device has its own battery; `s.battery` is that of the device in the hand. Older saves know only that one. */
  function drain(device, amount) { s.cells[device] = Math.max(20, (s.cells[device] ?? 100) - amount); s.battery = s.cells[HANDHELD[s.mode].device] ?? 100; }
  function transmit(action, text) { s.tx.busy = true; if (!s.used.includes(s.mode)) s.used.push(s.mode); drain(HANDHELD[s.mode].device, s.mode === 'cb' ? 1.4 : 0.7); after(T.transmit, action); radio(text); }
  /** Ends a transmission. Without a path there is only noise, and never an acknowledgement. */
  function check() {
    const { tx } = s;
    tx.busy = false;
    const r = route();
    quality = r.quality;
    if (r.ok) { s.fails = 0; return true; }
    s.fails += 1;
    s.stats.noPath += 1;
    // A readback survives one dropout; after that the message starts over with a new call.
    if (tx.phase !== 'readback' || s.fails > 1) { tx.phase = 'idle'; tx.id = null; tx.heard = null; }
    log('player', 'leitstelle', 'call', [s.mode], 'silence');
    let text = talking() ? 'Nur Rauschen. Keine Antwort.' : 'Nicht zugestellt. Keine Bestätigung.';
    if (s.linked && talking()) text += ' Der Node versteht nur Mesh. Nimm das Mesh-Gerät.';
    radio(text);
    if (s.state === 'send1') after(T.noise, 'advice');
    else if (['send2', 'return', 'dispatch'].includes(s.state) && s.fails >= FAILS_UNTIL_RELAY) say('relay');
    if (s.state === 'dispatch') objective();
    return false;
  }
  /** What the dispatch centre has understood, field by field. */
  function understood() {
    const { id } = s.tx, { slip } = REQUESTS[id], heard = Object.fromEntries(FIELDS.map((f) => [f.id, labelOf(id, f.id, s.req[id].values[f.id])]));
    if (slip && slipOpen()) heard[slip.field] = slip.label;
    return heard;
  }
  function readBack() {
    const { tx } = s;
    tx.heard = understood();
    tx.hint = null;
    tx.phase = 'readback';
    radio(readsBack());
  }
  const slipOpen = () => { const { id } = s.tx; const { slip, answer } = REQUESTS[id]; return !!slip && !s.req[id].slipped && String(s.req[id].values[slip.field]) === String(answer[slip.field]); };
  function acknowledge() {
    const { id } = s.tx;
    const back = wrong(id).length > 0, written = heardBy() === 'mesh';
    s.req[id].status = back ? 'checking' : 'done';
    s.tx = { id: null, phase: 'idle', busy: false, heard: null, hint: null };
    const time = clock();
    log('player', 'leitstelle', 'message', [id, { ...s.req[id].values }], 'confirmed');
    radio(heardBy() === 'ham' ? `Leitstelle: „Meldung angenommen, ${time}.“` : centre(`Meldung angenommen, ${time}.`) + (written ? ' Zugestellt, genau wie geschrieben.' : ''));
    if (back) { after(T.back, 'comeBack'); objective(); return; }
    if (written && !s.exact) { s.exact = true; bus.emit('aside:say', { lines: [{ speaker: 'Gerti, über Funk', text: ASIDES['mesh-exact'], states: ['dispatch', 'arrival'], keep: true }] }); }
    bus.emit('help:dispatched', { requestId: id });
    // Got through without the hill: the node still goes up, for everybody else.
    s.forAll ||= id === 'insulin' && s.state === 'send1' && !s.linked;
    if (id === 'insulin' && s.state !== 'dispatch' && !s.forAll) enter('dispatch');
    say(DISPATCH_DIALOG[id]);
    if (id === 'insulin' && s.forAll) { objective(); say(s.mode === 'vhf' ? 'nodeForAll' : 'nodeForSure'); }
  }
  function send(messageId) {
    const { tx } = s;
    if (s.modal || tx.busy || tx.phase === 'question') return;
    if (tx.phase === 'readback') { toast('Prüf zuerst, was die Leitstelle zurückliest.'); return; }
    const list = ready();
    if (!list.length) { radio('Es ist keine Meldung bereit.'); return; }
    if (s.state === 'send1' && s.timers.some((t) => t.action === 'advice')) return;
    const typed = heardBy() === 'mesh', tell = () => transmit('txMessage', telling());
    if (tx.phase === 'message') { tell(); return; }
    const id = list.includes(messageId) ? messageId : list[0];
    if (REQUESTS[id].priority < REQUESTS[list[0]].priority) { toast('Dringendes geht vor: zuerst ' + REQUESTS[list[0]].title + '.'); return; }
    tx.id = id;
    tx.phase = typed ? 'message' : 'call';
    if (s.state === 'return') enter('send2');
    if (typed) { tell(); return; } // a text needs no call first
    transmit('txCall', calling());
  }
  function answerReadback(ok) {
    const { tx } = s;
    if (tx.phase !== 'readback' || tx.busy || s.modal) return;
    if (ok && slipOpen()) {
      if (s.req[tx.id].missed) tx.hint = REQUESTS[tx.id].slip.field;
      if (!s.req[tx.id].missed) s.stats.missed += 1;
      s.req[tx.id].missed = true;
      radio();
      say('missedSlip');
    } else if (ok) transmit('txAck', heardBy() === 'ham' ? `„Richtig zurückgelesen. ${CALLS.leitstelle} von ${CALLS.player}, kommen.“` : '„Richtig zurückgelesen, kommen.“');
    else if (slipOpen()) {
      s.req[tx.id].slipped = true;
      if (!s.req[tx.id].missed) s.stats.corrections += 1; // only what the player has found
      const f = REQUESTS[tx.id].slip.field;
      transmit('txReadback', `Du berichtigst: „${FIELDS.find((e) => e.id === f).label}: ${labelOf(tx.id, f, s.req[tx.id].values[f])}.“`);
    } else if (wrong(tx.id).length) { // the slip of the pen is the player's own
      s.stats.corrections += 1; tx.phase = 'question'; radio('Du schaust auf deinen Zettel.'); open({ kind: 'form', id: tx.id, ask: 'own', problems: [] });
    } else transmit('txReadback', 'Du bittest um Wiederholung …');
  }

  // ---- world ------------------------------------------------------------
  const placeable = () => !s.linked && !s.relay && !s.placing && ['climb', 'place', 'dispatch', 'send2', 'return'].includes(s.state);
  function placeNode() {
    if (!placeable() || s.tx.busy) return;
    s.placing = true;
    if (s.state === 'climb') enter('place');
    bus.emit('node:raise', { seconds: T.place }); // the world puts it up and says where
    const p = api.playerPos?.(); s.raise = p && Number.isFinite(p.x) ? { x: p.x, z: p.z, yaw: p.yaw } : null;
    after(T.place, 'placeCheck');
  }
  function interact(id) {
    if (s.modal) return;
    if (id === 'kogel') { placeNode(); return; }
    if (id !== 'moser' && id !== 'leuchtturm') return;
    if (s.state === 'request') say(s.req.insulin.asked.length ? 'moserMore' : 'moser');
    else if (id === 'moser' && !['intro', 'done'].includes(s.state) && !(s.state === 'arrival' && s.told)) say(s.req.insulin.status === 'done' ? 'chatMoserSoon' : 'chatMoser');
  }
  /** The closing scene is over or was skipped: everybody has got what they needed. */
  function finish() {
    if (s.state !== 'arrival' || !closing) return;
    closing = 0;
    for (const id of ['insulin', 'blankets', 'lift']) {
      s.req[id].status = 'arrived';
      bus.emit('help:arrived', { requestId: id });
      log('leitstelle', 'player', 'title', [id], 'here');
    }
    enter('done');
  }

  // ---- input events -----------------------------------------------------
  function choose(id) {
    const m = s.modal;
    if (m?.kind !== 'dialog') return;
    const d = DIALOGS[m.id];
    if (d.hub) {
      const r = s.req[d.hub];
      if (id === 'write') { closeModal(); s.state = 'compose'; objective(); compose(d.hub); return; }
      const q = REQUESTS[d.hub].questions.find((e) => `ask:${e.id}` === id);
      if (!q || r.asked.includes(q.id)) return;
      r.asked.push(q.id);
      m.answer = q.id;
      show();
      return;
    }
    if (id === 'beds' && hasNews(m.id)) { s.beds = true; closeModal(); log('player', 'leitstelle', 'beds', [], 'confirmed'); say('beds', true); return; }
    const c = d.choices.find((e) => e.id === id);
    if (!c) return;
    closeModal();
    actions[c.do]();
  }
  function submit(requestId, values) {
    const m = s.modal;
    if (m?.kind !== 'form' || m.id !== requestId) return;
    const r = s.req[requestId];
    r.values = Object.fromEntries(FIELDS.map((f) => [f.id, String(values?.[f.id] ?? '').trim().slice(0, 60)]));
    r.status = 'ready';
    closeModal();
    if (s.tx.phase === 'question' && s.tx.id === requestId) {
      s.tx.phase = 'message';
      radio('Meldung ergänzt. Sende sie noch einmal.');
    } else if (s.state === 'compose') { enter('send1'); radio('Meldung ist bereit.'); say(s.operator === 'ham' ? 'composedHam' : 'composed'); }
    else { toast('Meldung ist notiert.'); objective(); radio(); }
  }

  function handle(event) {
    if (!event || !s.started) return;
    switch (event.type) {
      case 'dialog:choice': choose(event.id); break;
      case 'form:submit': submit(event.requestId, event.values); break;
      case 'radio:mode':
        if (modes().includes(event.mode) && !s.tx.busy && event.mode !== s.mode) {
          s.mode = event.mode; drain(HANDHELD[s.mode].device, 0);
          const cut = ['message', 'readback'].includes(s.tx.phase); if (cut) s.tx = { id: null, phase: 'idle', busy: false, heard: null, hint: null };
          quality = route().quality;
          if (s.state === 'send2') objective();
          radio((cut ? 'Der Kontakt ist zu Ende. ' : '') + HANDHELD[event.mode].about); // another radio, another contact
        }
        break;
      case 'radio:send': send(event.messageId); break;
      case 'radio:readback': answerReadback(!!event.ok); break;
      case 'player:near':
        s.at = event.id;
        if (event.id === 'kogel' && s.state === 'climb' && isNear('kogel')) enter('place');
        if (event.id === 'leuchtturm' && s.state === 'return') enter('send2');
        break;
      case 'player:interact': interact(event.id); break;
      case 'closing:done': finish(); break;
      case 'input:action':
        // Fallback in case the world has no interaction point there.
        if (api.spot || api.hasFocus?.()) break;
        if (['climb', 'place'].includes(s.state) && isNear('kogel')) interact('kogel');
        else if (s.state === 'request' && isNear('leuchtturm', 12)) interact('leuchtturm');
        break;
      default: return;
    }
    settle();
  }
  function settle() { pump(); dispatchNext(); }

  function refresh() {
    const q = route().quality;
    if (Math.abs(q - quality) > 0.03) { quality = q; radio(); }
  }
  function update(dt) {
    if (!s.started || !(dt > 0)) return;
    s.elapsed += dt;
    drain('pmr', dt * 0.02); if (HANDHELD[s.mode].device !== 'pmr') drain(HANDHELD[s.mode].device, dt * 0.02); // PMR always listens
    const c = clock();
    if (c !== lastClock) { lastClock = c; bus.emit('clock', { text: c }); }
    if (s.state === 'done') return;
    if (closing) { if ((closing += dt) > T.closing) finish(); return; } // the scene belongs to the world; never wait for it forever
    for (const t of s.timers) t.t -= dt;
    const due = s.timers.filter((t) => t.t <= 0);
    if (due.length) {
      s.timers = s.timers.filter((t) => t.t > 0);
      for (const t of due) actions[t.action]();
      settle();
    }
    poll -= dt;
    if (poll > 0) return;
    poll = 0.5;
    refresh();
    if (s.state === 'climb' && isNear('kogel')) enter('place');
    if (s.state === 'return' && isNear('leuchtturm')) enter('send2');
    if (s.state === 'arrival') {
      const p = s.told ? null : api.spot?.('moser'), key = s.told ? `told ${isNear('leuchtturm')}` : p ? `${Math.round(p.x)} ${Math.round(p.z)}` : ''; // she comes out to the yard
      if (key !== goal) { goal = key; objective(); }
      if (s.told && !s.modal && isNear('leuchtturm')) after(T.comes, 'closing');
    }
  }

  /** knows: the player has just seen the opening. */
  function start({ knows = false } = {}) {
    s = fresh(); s.knows = knows;
    closing = 0;
    s.operator = operatorOf(api.operator?.());
    s.started = true;
    lastClock = '';
    bus.emit('log:reset', {});
    enter('intro');
    say('intro');
  }
  /** The clock moves on without the player waiting, for example on a shortened walk. */
  function pass(minutes) { s.elapsed += (minutes * 60) / CLOCK_SPEED; }
  /** A contact over the amateur radio station is in the log once. */
  function contact(id) { if (!s.started || s.contacts.includes(id)) return; s.contacts.push(id); bus.emit('contact', { id }); log(id, 'player', 'contact', [id], 'contact'); }
  /** Plain JSON, safe for localStorage: ids and values, no sentences. */
  const snapshot = () => { const c = clone(s); delete c.text; if (c.tx.heard) c.tx.heard = true; return c; };
  /** Replays the visible situation on the bus; events carry restored: true for the world. */
  function restore(data) {
    if (data?.v !== 1 || !STATES.includes(data.state) || !data.req || !data.tx) return false;
    s = { ...fresh(), ...clone(data), started: true };
    s.operator = operatorOf(s.operator); if (!Array.isArray(s.contacts)) s.contacts = [];
    if (!modes().includes(s.mode)) s.mode = 'pmr';
    if (!data.cells) s.cells = Object.fromEntries(Object.keys(KIT).map((id) => [id, s.battery]));
    closing = 0; goal = ''; s.stats = { ...fresh().stats, ...s.stats };
    // Saves from before the closing scene: there the help came one by one, in dialogs that no longer exist.
    if (!Array.isArray(s.used)) s.used = [];
    if (s.state === 'arrival' && s.req.insulin.status === 'arrived') s.told = true;
    if (s.state === 'arrival') for (const q of Object.values(s.req)) if (q.status === 'arrived') q.status = 'done';
    const known = (m) => m && (m.kind !== 'dialog' || Object.hasOwn(DIALOGS, m.id));
    s.queue = s.queue.filter(known); if (!known(s.modal)) s.modal = s.queue.shift() ?? null;
    s.timers = s.timers.filter((t) => Object.hasOwn(actions, t.action));
    for (const m of [s.modal, ...s.queue]) if (m?.question && !m.ask) { m.ask = !m.problems?.length ? 'own' : m.problems.every((f) => missing(m.id).includes(f)) ? 'missing' : 'unclear'; delete m.question; } // once the sentence itself was saved
    lastClock = '';
    bus.emit('log:reset', {});
    for (const e of s.log) { const w = written(e); if (w) bus.emit('log:add', w); }
    if (s.node) bus.emit('node:placed', { ...s.node, restored: true });
    for (const [requestId, r] of Object.entries(s.req)) {
      if (r.status === 'done' || r.status === 'arrived') bus.emit('help:dispatched', { requestId, restored: true });
      if (r.status === 'arrived') bus.emit('help:arrived', { requestId, restored: true });
    }
    bus.emit('dialog:close', {});
    quality = route().quality; s.text = lastWords(); if (s.tx.phase === 'readback' && s.tx.id) s.tx.heard = understood();
    if (s.state === 'done') enter('done'); else { objective(); radio(); }
    if (s.state === 'intro' && !s.modal && !s.queue.length) actions.introDone(); else show();
    return true;
  }

  const offs = HANDLED.map((type) => {
    const fn = (data) => handle({ ...data, type });
    bus.on(type, fn);
    return () => bus.off(type, fn);
  });

  return { get state() { return s.state; }, get operator() { return s.operator; }, get told() { return s.told; }, start, handle, update, pass, contact, snapshot, restore, dispose() { offs.forEach((f) => f()); } };
}
