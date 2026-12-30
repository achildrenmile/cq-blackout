// Talking with the dispatch centre: the call, the message, the readback, the questions, the log. What every day of the story needs, without DOM and three.js.
// The day itself (day1.ts) decides when somebody may send and what comes of it; it says so in its Host. Here is only how it is done on the radio.
import { climate } from '../core/climate.ts';
import { LANG } from '../core/lang.ts';
import { HANDHELD, OPERATORS } from '../radio/operators.ts';
import { ANSWER, CALLS } from '../radio/callsigns.ts';
import { CHOICES, FIELDS, NAMES } from './day1-content.ts';
import { hear, openParts, type Said, type Saying, type SayingState } from './saying.ts';
import { CONTACTS } from './station.ts';
import type { Bus } from '../core/bus.ts';
import type { FieldId, FormValues, Heard, OperatorId, RadioState } from '../core/events.ts';
import type { DeviceId } from '../radio/operators.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { Case, Talk } from './types.ts';

/** Who asks for the form again: the dispatch centre, or the player himself. */
export type Ask = 'missing' | 'unclear' | 'own';
/** How the dispatch centre reaches the player. */
export type Via = 'relay' | 'mesh' | 'ham' | 'voice';
/** A window: a dialog (answer: the question that was asked last) or the form. question: once the sentence itself was saved. */
export type Modal = { kind: 'dialog'; id: string; via?: Via; answer?: string; ask?: undefined; problems?: undefined; question?: undefined } | { kind: 'form'; id: string; via?: undefined; answer?: undefined; ask?: Ask; problems?: FieldId[]; question?: string };
/** One answer as it was heard: an option, or other words. */
export type Given = { id?: string | number; label?: string };
/** A transmission. id: which message, null only in the phase 'idle'. heard: what is read back, only `true` in a save. given: what the player has said himself, for the message givenFor; tries, doubt: how often, and what was asked again. */
export type Tx = {
  id: string | null; phase: RadioState['phase']; busy: boolean; heard: Record<FieldId, string> | true | null; hint: FieldId | null; listening?: boolean; waiting?: boolean;
  speaking?: boolean; recording?: boolean; given?: Partial<Record<FieldId, Given>> | null; givenFor?: string | null; tries?: number; doubt?: FieldId[] | null; /** What was said so far of a saying, see saying.ts. */ say?: SayingState | null;
};
/** A case on its way: 'checking' means that the dispatch centre looks into it and will come back. asked: ids of questions; slipped, missed: the mistake in the readback was put right, or not noticed. */
export type CaseState = { status: 'new' | 'compose' | 'ready' | 'checking' | 'done' | 'arrived'; values: FormValues; asked: string[]; slipped: boolean; missed?: boolean };
/** What can stand in the log, and what belongs to it. */
export type Entries = { node: []; missing: [FieldId[]]; unclear: [FieldId[]]; call: [ModeId]; message: [id: string, values: FormValues]; title: [id: string]; beds: []; contact: [id: string] };
/** text: only in old saves, which kept the sentence itself. */
export type LogEntry = { time: string; from: string; to: string; what?: keyof Entries; args?: Entries[keyof Entries]; status: string; text?: string };
/** The texts of a day as the radio needs them. */
export type Texts = { REQUESTS: Record<string, Case>; DIALOGS: Record<string, Talk> };
/** What the radio reads and writes of the saved state of a day. */
export type Shared = {
  operator: OperatorId; contacts: string[]; beds: boolean; elapsed: number; mode: ModeId; text: string; battery: number; cells: Partial<Record<DeviceId, number>>;
  modal: Modal | null; queue: Modal[]; timers: { t: number; action: string }[]; cases: string[]; req: Record<string, CaseState>; tx: Tx;
  linked: boolean; relay: boolean; fails: number; used: ModeId[]; log: LogEntry[]; stats: { questions: number; corrections: number; missed: number; returned: number; noPath: number }; retried?: boolean;
};
/** Timers that this file sets, and what the day has to do then. */
export type RadioAction = 'txCall' | 'txMessage' | 'txReadback' | 'txAck' | 'unheard' | 'hailed';

const CLOCK_SPEED = 6; // game seconds per real second
const T = { transmit: 1.6, listen: 1.9, retry: 3.6, speech: 45, think: 25 };
const SPOKEN_TRIES = 2; // the message and the answer to one question, then the sheet fills in what is missing
const ASK_FIRST: FieldId[] = ['what', 'where', 'count', 'who', 'urgency']; // what the dispatch centre asks for when several are missing

export type Host = {
  bus: Bus; toast(text: string): void; open(modal: Modal, front?: boolean): void; say(id: string): void;
  api: { now?(): string | number; speaks?(id: string | null): boolean; route(mode: ModeId, between: [from: string, to: string]): { ok?: boolean; weakest?: number | { quality?: number } | null } | null | undefined };
  /** Whoever passes the words on, when the player does not get through himself: how the radio panel puts it. listens: somebody hears the player's own words. */
  words: { passes(text: string): string; readsBack: string; listens: string };
  /** Somebody calls the player, and any answer will do. invites: how the panel tells him. */
  intro(): boolean; invites(): string;
  /** Days two and three: the next step is a call with something to say in it, see saying.ts. */
  saying?(): Saying | null;
  /** Days two and three: the next step is a call in any words, on the device in the hand (not mesh). Default: whoever answers an `intro` on PMR. */ free?(): boolean;
  /** Then the panel says nothing about keys and microphones: whatever the player does is an answer. */ still?(): boolean;
  /** Who hears the player's own words now, if not the one in `words.listens`. */ listens?(): string | undefined;
  /** The message that matters most: before its answer there is silence. */
  slow(id: string | null): boolean;
  /** Somebody else is about to speak, the key waits. */
  locked(): boolean;
  /** Which messages can go out on the device in the hand; default: all. */
  fits?(id: string): boolean;
  /** Who answers the key without a message; default: Gerti. */ helper?: string; /** Day three, section 4: somebody waits for an answer, and the key does not say who. */ answers?(): boolean; /** Day three: the key is the next step, and it is no call for the helper. */ steps?(): boolean;
  occupied(): 'check' | 'call' | 'hold' | null; order(): string; callable(): boolean; needed(): boolean; ears(): RadioState['ears'];
  /** The player begins to send. */
  sending(): void;
  /** Nobody has heard it; s.fails says how often by now. */
  silence(): void;
  /** The dispatch centre has the message. back: something in it is wrong, it will ask again. written: as text. */
  delivered(id: string, back: boolean, written: boolean): void;
};

export type Exchange = ReturnType<typeof createExchange>;
export function createExchange(host: Host) {
  const { bus, api, toast, open, say, occupied, callable } = host;
  let s: Shared, script: Texts, quality = 0, ears: RadioState['ears'] = [];

  // ---- helpers ----------------------------------------------------------
  const after = (t: number, action: RadioAction) => { if (!s.timers.some((e) => e.action === action)) s.timers.push({ t, action }); };
  const clock = () => {
    const n = api.now?.();
    if (typeof n === 'string') return n;
    const min = Number.isFinite(n) ? n! : climate.start + (s.elapsed * CLOCK_SPEED) / 60;
    const m = ((Math.floor(min) % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  };
  const modes = () => OPERATORS[s.operator].modes;
  const talking = () => s.mode !== 'mesh'; // voice radio, not text
  /** How the dispatch centre reaches the player: over mesh it writes, when somebody has to pass it on it is not heard itself, and in amateur radio both sides give their callsigns. */
  const heardBy = () => (s.relay && (talking() || !s.linked) ? 'relay' : !talking() ? 'mesh' : ['vhf', 'uhf'].includes(s.mode) ? 'ham' : 'voice');
  const centre = (text: string) => ({ relay: host.words.passes(text), ham: `Leitstelle: „${ANSWER.call} ${text}“` } as Partial<Record<Via, string>>)[heardBy()] ?? `Leitstelle: „${text}“`;
  /** What the player says to call the centre, as it is usual on each kind of radio. */
  const calling = () => (['vhf', 'uhf'].includes(s.mode) ? `„${CALLS.leitstelle} von ${CALLS.player}, Funkbrücke 7, kommen.“` : `„Leitstelle von Funkbrücke 7${({ pmr: ' auf Kanal 8', cb: ' auf Kanal 9' } as Partial<Record<ModeId, string>>)[s.mode] ?? ''}, kommen.“`);
  // The log keeps ids and no texts, so that a save goes on in another language. from, to: keys of NAMES; what: key of ENTRY; status: key of STATUS.
  const ENTRY: { [W in keyof Entries]: (...args: Entries[W]) => string } = {
    node: () => 'Node am Föhrenkogel läuft', missing: (bad) => questionText('missing', bad), unclear: (bad) => questionText('unclear', bad), call: (mode) => `Ruf über ${HANDHELD[mode].name}`,
    message: (id, values) => messageText(id, values), title: (id) => script.REQUESTS[id].title, beds: () => 'Hochau hat zehn Feldbetten frei', contact: (id) => CONTACTS[id].note,
  };
  const STATUS = { linked: 'verbunden', question: 'Rückfrage', silence: 'keine Antwort', confirmed: 'bestätigt', here: 'Hilfe ist da', contact: 'Funkkontakt' };
  type LogStatus = keyof typeof STATUS;
  function written({ time, from, to, what, args, status, text }: LogEntry) {
    if (!what) return LANG === 'de' && text ? { time, from, to, text, status } : null; // a save from before: its texts are German
    return ENTRY[what] ? { time, from: (NAMES as Record<string, string | undefined>)[from] ?? CONTACTS[from]?.speaker ?? '', to: (NAMES as Record<string, string | undefined>)[to] ?? (CALLS as Record<string, string>)[to], text: (ENTRY[what] as (...args: unknown[]) => string)(...args!), status: STATUS[status as LogStatus] } : null;
  }
  function log<W extends keyof Entries>(from: string, to: string, what: W, args: Entries[W], status: LogStatus) {
    const entry = { time: clock(), from, to, what, args, status };
    s.log.push(entry);
    bus.emit('log:add', written(entry)!); // only an old save has entries without `what`
  }
  function route(mode = s.mode) {
    if (s.relay) return { ok: true, relay: true, quality: 0.6 };
    let r = null;
    try { r = api.route(mode, ['player', 'leitstelle']); } catch { /* unknown node: no path */ }
    const w = typeof r?.weakest === 'number' ? r.weakest : r?.weakest?.quality;
    const q = Number.isFinite(w) ? Math.max(0, Math.min(1, w!)) : r?.ok ? 0.7 : 0.05;
    return { ok: !!r?.ok, quality: r?.ok ? Math.max(q, 0.2) : Math.min(q, 0.15) };
  }

  // ---- messages ---------------------------------------------------------
  /** In the order they go out: the person in front of you first, then as the player has decided. */
  const ready = () => s.cases.filter((id) => s.req[id].status === 'ready' && (host.fits?.(id) ?? true));
  const labelOf = (id: string, field: FieldId, value?: string | number | null) => {
    if (value === undefined || value === null || value === '') return 'fehlt';
    return script.REQUESTS[id].options[field]?.find((o) => o.id === value)?.label ?? String(value);
  };
  const missing = (id: string) => FIELDS.map((f) => f.id).filter((f) => ['', null, undefined].includes(s.req[id].values[f] as string | undefined));
  /** Fields that differ from what the people have said. The dispatch centre cannot know that at once, it only finds out later. */
  const wrong = (id: string) => FIELDS.map((f) => f.id).filter((f) => String(s.req[id].values[f] ?? '') !== String(script.REQUESTS[id].answer[f]));
  const askFor = (fields: FieldId[]) => fields.map((f) => FIELDS.find((e) => e.id === f)!.ask).join(' ');
  const messageText = (id: string, values: FormValues) => FIELDS.filter((f) => f.id !== 'count' || script.REQUESTS[id].each /* nothing is counted in a warning */).map((f) => `${f.label}: ${labelOf(id, f.id, values[f.id])}`).join('. ');
  /** What the form asks for: 'missing', 'unclear' (both from the dispatch centre) or 'own'. */
  const reported = (id: string, bad: FieldId[]) => `Sie haben gemeldet: ${bad.map((f) => (f === 'count' ? `Anzahl ${labelOf(id, f, s.req[id].values[f])}` : labelOf(id, f, s.req[id].values[f]))).join(', ')}.`;
  const questionText = (ask: Ask, bad: FieldId[], id?: string) => (({ missing: `Da fehlt uns noch etwas. ${askFor(bad)}`, unclear: id ? `Das ist uns noch nicht klar, bitte prüfen Sie es. ${reported(id, bad)} ${askFor(bad)}` : `Das ist uns noch nicht klar, bitte prüfen Sie es. ${askFor(bad)}` }) as Partial<Record<Ask, string>>)[ask] ?? 'Was soll anders heißen? Schau in deine Notizen.';
  const facts = (id: string) => {
    const { facts: base = [], questions = [] } = script.REQUESTS[id];
    return [...base, ...questions.filter((e) => e.fact && s.req[id].asked.includes(e.id)).map((e) => e.fact!)];
  };

  function radio(text?: string) {
    if (text !== undefined) s.text = text;
    const { tx } = s;
    const rows = tx.phase === 'readback' && tx.heard && FIELDS.map((f) => ({
      id: f.id, label: f.label, sent: labelOf(tx.id!, f.id, s.req[tx.id!].values[f.id]), heard: (tx.heard as Record<FieldId, string>)[f.id], hint: tx.hint === f.id,
    }));
    ears = host.ears();
    bus.emit('radio:state', {
      ears, listening: !!(tx.listening || tx.waiting), reply: host.intro(), ...(host.helper ? { helper: host.helper } : {}), ...(host.answers?.() ? { answer: true } : {}), ...(host.steps?.() ? { step: true } : {}), callable: callable(), callFirst: !!ready().length,
      mode: s.mode, relay: heardBy() === 'relay', modes: modes(), quality, busy: tx.busy, text: s.text === 'Meldung ist bereit.' && hailing() && !tx.busy ? `Ruf die Leitstelle, zum Beispiel: ${calling()}` : s.text,
      needed: host.needed(),
      speaking: !!tx.speaking && !!tx.recording, ...(saying() ? { speak: true, say: saying()!.id, crib: sheet(saying()!) } : greeting() || hailing() ? { speak: true, free: true, ...(host.still?.() ? { still: true } : {}) } : speakable() ? { speak: true, crib: FIELDS.map((f) => ({ id: f.id, label: f.label, text: labelOf(tx.id!, f.id, (tx.doubt?.includes(f.id) ? script.REQUESTS[tx.id!].answer : s.req[tx.id!].values)[f.id]) /* asked again: what the people said, not the slip */, open: !!tx.given && !tx.given[f.id], got: !!tx.given?.[f.id] })) } : {}),
      phase: tx.phase, battery: Math.round(s.battery), current: tx.id ?? ready()[0] ?? null, readback: rows || null,
      messages: s.cases.filter((id) => !['new', 'compose'].includes(s.req[id].status) && (s.req[id].status !== 'ready' || (host.fits?.(id) ?? true)))
        .map((id) => ({ id, title: script.REQUESTS[id].title, urgent: s.req[id].values.urgency === 'dringend', status: s.req[id].status === 'ready' ? 'ready' : 'sent' })),
    });
  }

  // ---- transmission -----------------------------------------------------
  const goAhead = () => (({ relay: centre('Senden Sie Ihre Meldung, kommen.'), voice: '„Hier Leitstelle. Senden Sie Ihre Meldung, kommen.“',
    ham: `„${ANSWER.call} ${ANSWER.report(quality)} Hier Leitstelle. Senden Sie Ihre Meldung, kommen.“` }) as Partial<Record<Via, string>>)[heardBy()];
  const telling = () => (heardBy() === 'mesh' ? 'Du gibst den Text ein und sendest ihn …' : 'Du gibst die Meldung durch …');
  const readsBack = () => ({ relay: host.words.readsBack } as Partial<Record<Via, string>>)[heardBy()] ?? 'Die Leitstelle liest zurück. Stimmt alles?';
  /** The last words on the radio panel after a save was loaded, put together again from the state. */
  function lastWords() {
    const { tx, modal } = s;
    if (host.intro()) return host.invites();
    if (tx.phase === 'question') return modal?.ask && modal.ask !== 'own' ? centre(questionText(modal.ask, modal.problems!)) : 'Du schaust auf deinen Zettel.';
    return ({ call: calling, message: tx.busy ? telling : goAhead, readback: readsBack } as Partial<Record<Tx['phase'], () => string | undefined>>)[tx.phase]?.() ?? (ready().length ? 'Meldung ist bereit.' : 'Bereit.');
  }
  /** Every device has its own battery; `s.battery` is that of the device in the hand. Older saves know only that one. */
  function drain(device: DeviceId, amount: number) { s.cells[device] = Math.max(20, (s.cells[device] ?? 100) - amount); s.battery = s.cells[HANDHELD[s.mode].device] ?? 100; }
  function transmit(action: RadioAction, text: string) { s.tx.busy = true; if (s.tx.say) s.tx.say = null; if (!s.used.includes(s.mode)) s.used.push(s.mode); drain(HANDHELD[s.mode].device, s.mode === 'cb' ? 1.4 : 0.7); after(T.transmit, action); radio(text); }
  /** Silence before the answer. The first message matters most: after the call the player listens, and a text has to be sent a second time, as mesh devices do by themselves. */
  function hush(action: RadioAction) {
    const { tx } = s;
    if (tx.listening || tx.waiting) { tx.listening = tx.waiting = false; return false; }
    if (action === 'txCall' && host.slow(tx.id)) { tx.listening = true; after(T.listen, action); radio('Du lässt die Taste los und horchst …'); return true; }
    if (action === 'txMessage' && heardBy() === 'mesh' && host.slow(tx.id) && !s.retried && !missing(tx.id!).length && route().ok) {
      s.retried = true; tx.waiting = true; after(T.retry, action); radio('Noch keine Bestätigung. Das Gerät versucht es ein zweites Mal …'); bus.emit('mesh:retry', {}); return true;
    }
    return false;
  }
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
    host.silence();
    return false;
  }
  /** What the dispatch centre has understood, field by field. */
  function understood() {
    const id = s.tx.id!, { slip } = script.REQUESTS[id], heard = Object.fromEntries(FIELDS.map((f) => [f.id, labelOf(id, f.id, s.req[id].values[f.id])])) as Record<FieldId, string>;
    if (slip && slipOpen()) heard[slip.field] = slip.label;
    if (s.tx.given) for (const f of FIELDS) heard[f.id] = givenLabel(f.id); // spoken: only what was really heard, no slip of the script on top
    return heard;
  }
  // ---- the player says the message himself (src/speech) ----
  /** The answer to somebody who calls may be said too, in any words: nobody checks them, and the player learns whether his microphone works. */
  const greeting = () => (host.free ? host.free() && talking() && callable() && !occupied() && !host.locked() : host.intro() && s.mode === 'pmr') && s.tx.phase === 'idle' && !!api.speaks?.('gerti');
  const called = () => host.intro() || !!host.free?.(), listens = () => host.listens?.() ?? host.words.listens;
  /** So may the call before a message: the dispatch centre answers it whatever the words. Not where the key would call a helper. */
  const hailing = () => !host.intro() && s.tx.phase === 'idle' && talking() && ready().length > 0 && !occupied() && !callable() && !host.locked() && !!api.speaks?.('gerti');
  /** What has to be said now, if the player may say it himself. The key does the same without it. */
  const saying = () => { const w = s.tx.phase === 'idle' && talking() && callable() && !occupied() && !host.locked() ? host.saying?.() : null; return w && api.speaks?.(w.id) ? w : null; };
  const sheet = (w: Saying) => { const asked = s.tx.say?.id === w.id ? s.tx.say : null, open = asked ? openParts(w, asked.got) : []; return w.parts.map((p) => ({ id: p.id, label: p.label, text: p.text, open: open.includes(p), got: !!asked && !open.includes(p) })); };
  const speakable = () => !!saying() || greeting() || hailing() || s.tx.phase === 'message' && talking() && (s.tx.tries ?? 0) < SPOKEN_TRIES && !!api.speaks?.(s.tx.id);
  const givenLabel = (f: FieldId) => { const g = s.tx.given![f]; return g?.label ?? labelOf(s.tx.id!, f, g?.id); };
  /** What the dispatch centre has heard differently from the sheet. */
  const misheard = () => (s.tx.given ? FIELDS.map((f) => f.id).filter((f) => givenLabel(f) !== labelOf(s.tx.id!, f, s.req[s.tx.id!].values[f])) : []);
  function speaking(on: boolean) {
    const { tx } = s; if (on ? !speakable() || tx.busy || s.modal : !tx.speaking) return;
    tx.recording = on; if (on) { tx.busy = tx.speaking = true; if (!s.used.includes(s.mode)) s.used.push(s.mode); drain(HANDHELD[s.mode].device, 0.7); }
    s.timers = s.timers.filter((t) => t.action !== 'unheard'); after(on ? T.speech : T.think, 'unheard'); radio(on ? 'Du sprichst. Lass die Taste los, wenn du fertig bist.' : called() || saying() ? listens() : tx.phase === 'idle' ? 'Du lässt die Taste los und horchst …' : 'Die Leitstelle hört dir zu …');
  }
  /** heard: the five answers of understand(), null for those that were not said; nothing at all when the recogniser has failed. */
  function spoken(heard: Record<FieldId, Heard | null> | null, short?: boolean, said?: { id: string; parts: Said }) {
    const { tx } = s; if (!tx.speaking) return;
    tx.speaking = false; s.timers = s.timers.filter((t) => t.action !== 'unheard'); if (short) { tx.busy = tx.recording = false; radio(speakable() ? 'Halt die Taste gedrückt, solange du sprichst.' : host.saying?.() ? host.invites() : tx.phase === 'idle' ? lastWords() : goAhead()); return; }
    const w = saying(); if (w) {
      const { state, ask } = hear(w, tx.say, said?.id === w.id ? said.parts : null); tx.recording = false; if (ask) { tx.say = state; tx.busy = false; radio(ask); return; }
      tx.say = null; w.then?.(state.got); after(0.6, 'hailed'); radio(listens()); return;
    }
    if (called()) { tx.recording = false; after(0.6, 'hailed'); radio(listens()); return; }
    if (tx.phase === 'idle') { tx.recording = tx.busy = false; if (!hailing()) { radio(lastWords()); return; } tx.id = ready()[0]; sameMessage(); tx.phase = 'call'; tx.busy = true; host.sending(); after(0.6, 'txCall'); radio('Du lässt die Taste los und horchst …'); return; }
    if (!check()) return;
    const { values } = s.req[tx.id!], given: Partial<Record<FieldId, Given>> = { ...tx.given }; tx.givenFor = tx.id;
    for (const { id: f } of FIELDS) { let g: Heard | null | undefined = heard?.[f]; if (g?.vague) g = values[f] ? { id: values[f] } : null; if (!g) continue; given[f] = g.label ? { label: g.label } : { id: String(g.id) }; if (!g.label && (!values[f] || String(g.id) === String(script.REQUESTS[tx.id!].answer[f]))) values[f] = String(g.id); } // said right, written down wrong: the sheet is put right, or the message would come back for ever
    const left = () => FIELDS.map((f) => f.id).filter((f) => !given[f]), got = FIELDS.filter((f) => given[f.id]); tx.given = given; // whatever was understood stays, however little it was
    lookedUp(); tx.tries = (tx.tries ?? 0) + 1; if (tx.tries >= SPOKEN_TRIES) for (const f of left()) if (values[f]) given[f] = { id: values[f] }; // one question is enough, the rest comes from the sheet
    if (!left().length) { tx.tries = 0; readBack(); return; }
    s.stats.questions += 1;
    if (!speakable()) { tx.given = null; radio(`${centre(questionText('missing', left()))} Halt die Taste, dann geht die Meldung so durch, wie sie auf dem Zettel steht.`); return; } // left empty on the sheet too
    const ask = askFor([ASK_FIRST.find((f) => !given[f])!]); radio(centre(got.length ? `Verstanden: ${got.map((f) => (f.id === 'count' ? `Anzahl ${givenLabel(f.id)}` : givenLabel(f.id))).join(', ')}. ${ask}` : `Das haben wir nicht verstanden. ${ask}`));
  }
  /** What was understood belongs to one message: another one starts empty. */
  function sameMessage() { const { tx } = s; if (tx.given && tx.givenFor !== tx.id) { tx.given = null; tx.tries = 0; tx.doubt = null; } }
  /** Who speaks himself is asked at once about what cannot be right, and answers with his voice. Only once: then the dispatch centre has looked it up, and it goes on whatever he said. */
  function doubted() {
    const { tx } = s, bad = tx.given && talking() && api.speaks?.(tx.id) ? wrong(tx.id!) : []; if (!bad.length) return false;
    const first = ASK_FIRST.find((f) => bad.includes(f))!; s.stats.returned += 1; log('leitstelle', 'player', 'unclear', [bad], 'question');
    tx.phase = 'message'; tx.heard = tx.hint = null; tx.tries = 0; tx.doubt = bad; for (const f of bad) delete tx.given![f];
    radio(centre(`Das ist uns noch nicht klar, bitte prüfen Sie es. ${reported(tx.id!, [first])} ${askFor([first])}`)); return true;
  }
  function lookedUp() { const { tx } = s; for (const f of tx.doubt ?? []) { const v = String(script.REQUESTS[tx.id!].answer[f]); s.req[tx.id!].values[f] = v; if (tx.given) tx.given[f] = { id: v }; } tx.doubt = null; }
  function readBack() {
    const { tx } = s;
    tx.heard = understood();
    tx.hint = null;
    tx.phase = 'readback';
    radio(readsBack());
  }
  const slipOpen = () => { const id = s.tx.id!; if (s.tx.given) return false; const { slip, answer } = script.REQUESTS[id]; return !!slip && !s.req[id].slipped && String(s.req[id].values[slip.field]) === String(answer[slip.field]); };
  function acknowledge() {
    const id = s.tx.id!;
    const back = wrong(id).length > 0, written = heardBy() === 'mesh';
    s.req[id].status = back ? 'checking' : 'done';
    s.tx = { id: null, phase: 'idle', busy: false, heard: null, hint: null };
    const time = clock();
    log('player', 'leitstelle', 'message', [id, { ...s.req[id].values }], 'confirmed');
    bus.emit('radio:contact', { time, place: 'leitstelle', name: NAMES.leitstelle, mode: s.mode, id, relay: heardBy() === 'relay' }); // for the radio log
    radio(heardBy() === 'ham' ? `Leitstelle: „Meldung angenommen, ${time}.“` : centre(`Meldung angenommen, ${time}.`) + (written ? ' Zugestellt, genau wie geschrieben.' : ''));
    host.delivered(id, back, written);
  }
  function send(messageId?: string | null) {
    const { tx } = s;
    if (s.modal || tx.busy || tx.phase === 'question') return;
    if (tx.phase === 'readback') { toast('Prüf zuerst, was die Leitstelle zurückliest.'); return; }
    const list = ready();
    if (!list.length) { radio('Es ist keine Meldung bereit.'); return; }
    if (host.locked()) return;
    const typed = heardBy() === 'mesh', tell = () => transmit('txMessage', telling());
    if (tx.phase === 'message') { lookedUp(); tx.given = null; tell(); return; }
    const id = list.includes(messageId!) ? messageId! : list[0];
    const taken = occupied(); if (taken) { toast({ hold: CHOICES.wait, check: 'Bleib am Funk. Die Leitstelle schaut noch etwas nach.', call: 'Wenn du jetzt sendest, hörst du den Ruf nicht. Horch zuerst.' }[taken]); return; }
    if (id !== list[0]) { toast(`${host.order()}: zuerst ${script.REQUESTS[list[0]].title}.`); return; }
    tx.id = id; sameMessage();
    tx.phase = typed ? 'message' : 'call';
    host.sending();
    if (typed) { tell(); return; } // a text needs no call first
    transmit('txCall', calling());
  }
  function answerReadback(ok: boolean) {
    const { tx } = s;
    if (tx.phase !== 'readback' || tx.busy || s.modal) return;
    const other = misheard();
    if (ok && (slipOpen() || other.length)) {
      if (s.req[tx.id!].missed) tx.hint = other[0] ?? script.REQUESTS[tx.id!].slip!.field;
      if (!s.req[tx.id!].missed) s.stats.missed += 1;
      s.req[tx.id!].missed = true;
      radio();
      say('missedSlip');
    } else if (ok) transmit('txAck', heardBy() === 'ham' ? `„Richtig zurückgelesen. ${CALLS.leitstelle} von ${CALLS.player}, kommen.“` : '„Richtig zurückgelesen, kommen.“');
    else if (other.length) {
      if (!s.req[tx.id!].missed) s.stats.corrections += 1;
      for (const f of other) tx.given![f] = { id: s.req[tx.id!].values[f] };
      transmit('txReadback', `Du berichtigst: „${other.map((f) => `${FIELDS.find((e) => e.id === f)!.label}: ${givenLabel(f)}`).join('. ')}.“`);
    } else if (slipOpen()) {
      s.req[tx.id!].slipped = true;
      if (!s.req[tx.id!].missed) s.stats.corrections += 1; // only what the player has found
      const f = script.REQUESTS[tx.id!].slip!.field;
      transmit('txReadback', `Du berichtigst: „${FIELDS.find((e) => e.id === f)!.label}: ${labelOf(tx.id!, f, s.req[tx.id!].values[f])}.“`);
    } else if (wrong(tx.id!).length) { // the slip of the pen is the player's own
      s.stats.corrections += 1; tx.phase = 'question'; radio('Du schaust auf deinen Zettel.'); open({ kind: 'form', id: tx.id!, ask: 'own', problems: [] });
    } else transmit('txReadback', 'Du bittest um Wiederholung …');
  }
  /** The dispatch centre calls: it has looked into this message, and something in it is not right. */
  function returned(id: string) {
    const bad = wrong(id);
    s.req[id].status = 'ready'; s.stats.returned += 1; if (script.REQUESTS[id].questions) s.req[id].asked = script.REQUESTS[id].questions.map((q) => q.id);
    s.tx = { id, phase: 'question', busy: true, heard: null, hint: null }; if (heardBy() !== 'mesh') radio(''); s.tx.busy = false; // a call comes in: noise first, then the voice
    toast(`Die Leitstelle hat nachgeschaut: „${labelOf(id, bad[0], s.req[id].values[bad[0]])}“ stimmt nicht.`);
    log('leitstelle', 'player', 'unclear', [bad], 'question'); radio(centre(questionText('unclear', bad, id))); open({ kind: 'form', id, ask: 'unclear', problems: bad });
  }
  /** Another radio in the hand. -> true: a contact was cut off by it, null: nothing has changed */
  function tune(mode: ModeId) {
    if (!modes().includes(mode) || s.tx.busy || mode === s.mode) return null;
    s.mode = mode; drain(HANDHELD[s.mode].device, 0);
    const cut = ['message', 'readback'].includes(s.tx.phase); if (cut) s.tx = { ...(s.tx.phase === 'message' && s.tx.given ? { given: s.tx.given, givenFor: s.tx.givenFor, tries: s.tx.tries, doubt: s.tx.doubt } : {}), id: null, phase: 'idle', busy: false, heard: null, hint: null }; // what was understood stays, however he calls again
    quality = route().quality; return cut;
  }
  /** The form has come back. -> true: it was a question of the dispatch centre, and this answers it */
  function amended(requestId: string) {
    if (s.tx.phase !== 'question' || s.tx.id !== requestId) return false; const r = s.req[requestId];
    s.tx.phase = 'message'; s.tx.given = null; s.tx.tries = 0;
    if (talking() && api.speaks?.(requestId) && !missing(requestId).length) { s.tx.given = Object.fromEntries(FIELDS.map((f) => [f.id, { id: r.values[f.id] }])); s.tx.givenFor = requestId; transmit('txReadback', 'Du gibst die Berichtigung durch …'); return true; } // who speaks himself does not have to say it all again
    radio('Meldung ergänzt. Sende sie noch einmal.'); return true;
  }
  /** A message waits on the channel: the end of a call, silence, or an answer. */
  const actions: Record<Exclude<RadioAction, 'hailed'>, () => void> = {
    txCall() {
      if (hush('txCall')) return;
      if (!check()) return;
      s.tx.phase = 'message';
      radio(goAhead());
    },
    txMessage() {
      const { tx } = s;
      if (hush('txMessage')) return;
      if (!check()) return;
      const bad = missing(tx.id!);
      if (bad.length) {
        s.stats.questions += 1;
        tx.phase = 'question';
        if (script.REQUESTS[tx.id!].questions) s.req[tx.id!].asked = script.REQUESTS[tx.id!].questions.map((q) => q.id);
        log('leitstelle', 'player', 'missing', [bad], 'question');
        radio(centre(questionText('missing', bad)));
        open({ kind: 'form', id: tx.id!, ask: 'missing', problems: bad });
        return;
      }
      if (heardBy() === 'mesh') acknowledge(); else readBack(); // a text arrives letter by letter
    },
    /** The recogniser has not answered, or the game was loaded again in the middle of it. */
    unheard() { spoken(null); },
    txReadback() { if (check()) readBack(); },
    txAck() { if (check() && !doubted()) acknowledge(); },
  };
  function refresh() {
    const q = route().quality, now = host.ears();
    if (Math.abs(q - quality) > 0.03 || now.some((e, i) => Math.abs(e.quality - (ears[i]?.quality ?? -1)) > 0.05)) { quality = q; radio(); }
  }

  return {
    /** The state and the texts of a new or a saved game. */
    use(state: Shared, texts: Texts) { s = state; script = texts; },
    /** The last words before the save come back, and what was read back then. */
    replay() { quality = route().quality; s.text = lastWords(); if (s.tx.phase === 'readback' && s.tx.id) s.tx.heard = understood(); },
    /** How well the dispatch centre hears the player. */ get quality() { return quality; }, set quality(q) { quality = q; },
    actions, clock, modes, talking, heardBy, centre, calling, written, log, route, ready, labelOf, missing, wrong, reported, questionText, facts, radio, lastWords, drain, transmit, /** Entries of a save as they are shown. */ rows: (log: LogEntry[]) => log.map(written).filter((r) => !!r), greeting, hailing, speaking, spoken, send, answerReadback, tune, amended, returned, refresh,
  };
}
