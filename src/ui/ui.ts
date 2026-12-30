// All DOM of the game. Talks to the rest only through the bus.
import type { Bus, Listener } from '../core/bus.ts';
import * as key from './talk-key.ts';
import { DAY2, DAY3, SHELF, TRIAL } from '../core/flags.ts';
import { DAY_NAME as THIRD } from '../story/day3-content.ts';
import { MORNING } from '../story/day2-content.ts';
import type { SayWindow, AsideLine, Dialog, EventName, Events, Form, FormField, LogbookRow, OperatorId, Point, RadioState, Season, Settings, Summary, Work } from '../core/events.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { DeviceId, GroupId } from '../radio/operators.ts';
import type { Progress } from '../story/progress.ts';
import { GROUPS, HANDHELD, KIT, OPERATORS, OWN_CALL } from '../radio/operators.ts';
import { LIVE, SEASONS, weatherChoices } from '../core/climate.ts';
import './ui.css';
import { h, icon, formatDistance, type Kids } from './dom.ts';
import { HELP, ISSUES } from './help.ts';
import { endPage } from './end-page.ts';
import { collectionList, contactList, createKeepsake } from './keepsake.ts';
import { TEXT } from './keepsake-texts.ts';
import { createInput, type Command } from './input.ts';
import { compass, wayWords } from './compass.ts';
import { createMap } from './map.ts';
import { createHints, hintText, nowLine, pieces, type Situation } from './hints.ts';
import { createMinimap } from './minimap.ts';
import { languageButtons } from './language.ts';
import { STEP } from '../audio/volume.ts';
import { createDesk, type DeskData } from './desk.ts';
import { createCover } from './day2-cover.ts';

type Page = 'home' | 'sure' | 'setup' | 'options';
/** Version and day, written into the page by vite.config. */
declare const __BUILD__: string;
const QUALITY = [['low', 'Niedrig'], ['medium', 'Mittel'], ['high', 'Hoch']];
const HOLD_MS = 450;
const ROLES: Record<string, string> = { mentor: 'Funk', dispatch: 'Funk', mesh: 'Textnachricht', relay: 'Funk', helper: 'Leuchtturm', radio: 'Amateurfunk', resident: '' };

/** The way on foot: the next step, metres to the target. out: the door, if it begins indoors; skip: it is long enough to be shortened. */
export type Way = Point & { length: number; out?: Point | null; skip?: boolean };
type Goal = Point & { label: string; through?: boolean };
type Keep = Parameters<typeof createKeepsake>[0];
type Learned = NonNullable<Parameters<typeof createHints>[0]>;
/** What main.ts knows and the interface asks for. evening, name: for the card at the end; next: what to play then; speech: this version can listen. */
type Options = Partial<Settings> & {
  root?: HTMLElement; canContinue?: boolean; /** This day has a save. */ waits?(day: 1 | 2 | 3): boolean; speech?: boolean; learned?: Learned['learned']; saveLearned?: Learned['save'];
  path?(): Point[] | null; linked?(): boolean; logbook?(): LogbookRow[]; collection?: Progress['collection']; evening?(summary: Summary): Keep['evening']; name?: Keep['name']; next?(): Parameters<typeof endPage>[1];
};
/** What is on the screen. story: what the story has opened, open: what the player has opened. free: the mouse belongs to the player, not to the view. */
type State = {
  player: Point & { heading?: number } | null; way: Way | null; needed: boolean; target: Goal | null; node: Point | null; radio: RadioState | null; started: boolean; open: 'log' | 'map' | null; story: 'dialog' | 'form' | null;
  pause: boolean; title: boolean; end: boolean; radioOpen: boolean; free: boolean; /** The last page of day three: 1 it comes up, 2 it asks or has been answered. */ last: 0 | 1 | 2; devTouch: boolean; cinema?: boolean; work?: Work | null;
};
/** The talk key while it is down. speak: the player says it himself. */
type Held = { speak: true; at: number; timer?: undefined; sent?: undefined } | { speak?: undefined; sent: boolean; timer: ReturnType<typeof setTimeout> };
/** A message that waits for a quiet moment. */
type Later = { text: string; when?: () => boolean; until: number; left: number };
export type UI = ReturnType<typeof createUI>;
/**
 * createUI(bus, { root, quality, volume, musicVolume, canContinue })
 * Beyond the documented events it listens to `clock {text}`, `prompt {text|null}`, `log:reset`,
 * and it emits `ui:start {continue}`, `ui:restart`, `radio:ptt {on}`.
 */
export function createUI(bus: Bus, options: Options = {}) {
  const parent = options.root ?? document.body;
  const settings: Settings = { quality: options.quality ?? 'medium', volume: options.volume ?? 100, musicVolume: options.musicVolume ?? 100, hints: options.hints !== false, season: options.season ?? 'winter', weather: options.weather ?? LIVE, operator: options.operator ?? 'free', minimap: options.minimap !== false, speak: !!options.speak, ...(DAY2 ? { day: options.day ?? 1, firstSeason: options.firstSeason, firstWeather: options.firstWeather } : {}) };
  const offs: (() => void)[] = [];
  const on = <K extends EventName>(type: K, fn: Listener<K>) => { bus.on(type, fn); offs.push(() => bus.off(type, fn)); };
  const st: State = { player: null, way: null, needed: false, target: null, node: null, radio: null, started: false, open: null, story: null, pause: false, title: true, end: false, radioOpen: false, free: false, last: 0, devTouch: matchMedia('(pointer: coarse)').matches };

  // ---- HUD --------------------------------------------------------------
  const objText = h('p', { class: 'obj-text' });
  const arrow = icon('arrow');
  const objDist = h('span');
  const objWay = h('p', { class: 'obj-way', hidden: true }, arrow, objDist);
  const skipBtn = h('button', { type: 'button', class: 'skip', hidden: true, onclick: (e) => { e.currentTarget.blur(); command('skip'); } }, 'Weg abkürzen', h('kbd', {}, 'G'));
  const marker = h('i', { class: 'marker', hidden: true, 'aria-hidden': 'true' });
  const objective = h('section', { class: 'plate objective', 'aria-label': 'Auftrag', hidden: true }, h('div', { 'aria-live': 'polite' }, objText), objWay, skipBtn);
  const clock = h('time', { class: 'clock' }, '--:--');
  const temp = h('span', { class: 'temp' });
  const batteryFill = h('i');
  const batteryText = h('span');
  const batteryOf = h('span', { class: 'of', 'aria-hidden': 'true' }), battery = h('span', { class: 'battery', role: 'img' }, batteryOf, h('span', { class: 'cell' }, batteryFill), batteryText);
  const tool = (name: string, label: string, key: string, fn: () => void) => h('button', { class: `tool tool-${name}`, type: 'button', 'aria-label': label, title: `${label} (${key})`, onclick: (e) => { e.currentTarget.blur(); fn(); } }, icon(name), h('kbd', {}, key));
  const radioTool = tool('radio', 'Funkgerät', 'R', () => { command('radio'); if (st.radioOpen && !input.locked) { st.free = true; showNow(); } }); // opened with the pointer, so the pointer may stay
  const tools = h('nav', { class: 'tools', 'aria-label': 'Werkzeuge' }, radioTool,
    tool('log', 'Funktagebuch', 'L', () => toggle('log')), tool('map', 'Karte', 'M', () => toggle('map')), tool('menu', 'Menü', 'Esc', () => setPause(true)));
  const promptText = h('span');
  const promptHold = h('small', { hidden: true }, 'halten'), prompt = h('p', { class: 'prompt', hidden: true }, h('i', { class: 'fill', 'aria-hidden': 'true' }), h('kbd', {}, 'E'), promptText, promptHold);
  // Looking for a good place, or for somebody in the noise: ten bars that grow while the player moves.
  const seekName = h('b'), seekText = h('p'), seekBars = Array.from({ length: 10 }, () => h('i')), seek = h('div', { class: 'seek', hidden: true }, h('header', {}, seekName, h('span', { class: 'bars', 'aria-hidden': 'true' }, seekBars)), seekText);
  const strain = h('i', { class: 'strain', hidden: true, 'aria-hidden': 'true' });
  // What somebody says while the player walks on; stays as long as the voice speaks. Bars: how well Gerti is heard.
  const asideName = h('span'), asideText = h('span'), heard = h('i', { class: 'heard', 'aria-hidden': 'true' }, ...Array.from({ length: 5 }, () => h('i'))), aside = h('p', { class: 'toast aside', hidden: true }, h('small', {}, asideName, heard), asideText);
  const toasts = h('div', { class: 'toasts', role: 'status' }, aside);
  const knob = h('i');
  const stick = h('div', { class: 'stick', 'aria-hidden': 'true' }, knob);
  const actionBtn = h('button', { class: 'action', type: 'button', 'aria-label': 'Aktion' }, h('span', {}, 'Aktion'));
  let acting = false; const act = (down: boolean) => { if (down) { acting = true; bus.emit('input:action'); } else if (acting) { acting = false; bus.emit('input:release'); } }; // some actions want to be held
  actionBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); try { actionBtn.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } act(true); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) actionBtn.addEventListener(t, () => act(false));
  actionBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  actionBtn.addEventListener('click', (e) => { if (e.detail === 0) bus.emit('input:action'); });
  // Half a turn at once, for fingers only. Like the action button it answers to the press: a second finger makes no click.
  const turnBtn = h('button', { class: 'turn', type: 'button', 'aria-label': 'Umdrehen' }, icon('back'), h('span', {}, 'Umdrehen')), turnRound = () => bus.emit('input:turn', { time: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.35 });
  turnBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!e.button) turnRound(); });
  turnBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  turnBtn.addEventListener('click', (e) => { if (e.detail === 0) turnRound(); });
  // Shown until it is done once: left the thumb walks, right it looks around.
  const mark = (id: string, word: string, a: string, b: string) => h('div', { class: `mark mark-${id}`, role: 'status', hidden: true }, h('span', { class: 'sr' }, hintText(id, { touch: true })), h('b', { 'aria-hidden': 'true' }, word), h('div', { 'aria-hidden': 'true' }, icon(a), h('i', {}, icon('finger')), icon(b)));
  const marks = { walk: mark('walk', 'Gehen', 'up', 'down'), look: mark('look', 'Umschauen', 'left', 'right') };
  const layer = h('div', { class: 'look-layer' });
  const minimap = createMinimap({ open: () => toggle('map'), path: options.path });

  // ---- radio ------------------------------------------------------------
  const modeBtn = (mode: ModeId, label: string, sub: string) => h('button', { type: 'button', 'data-mode': mode, onclick: (e) => { e.currentTarget.blur(); bus.emit('radio:mode', { mode }); } }, h('span', {}, label), h('small', {}, sub));
  // Two worlds: radio for everybody, and amateur radio. Without the exam the second one is there to see, but greyed out, and says why.
  const locked = h('button', { type: 'button', class: 'locked', hidden: true, 'aria-label': GROUPS.ham.why, onclick: (e) => { e.currentTarget.blur(); needExam(); } }, h('span', {}, icon('lock'), GROUPS.ham.modes.map((m) => HANDHELD[m].label).join(', ')), h('small', {}, 'für dich gesperrt'));
  const needExam = () => { bus.emit('radio:denied', {}); if (!hints.enabled) toast(GROUPS.ham.why!); }; // the hint says it, without hints a toast does
  const groups = (Object.entries(GROUPS) as [GroupId, typeof GROUPS['free']][]).map(([id, k]) => h('div', { class: 'group', role: 'group', 'aria-label': `${k.label}, ${k.sub}`, 'data-group': id }, h('p', {}, h('b', {}, k.label), h('span', {}, k.short)), id === 'ham' && h('i', { class: 'own' }, icon('ham')), h('div', { class: 'keys-of' }, k.modes.map((m) => modeBtn(m, HANDHELD[m].label, HANDHELD[m].sub)), id === 'ham' && locked)));
  const modes = h('div', { class: 'modes', role: 'group', 'aria-label': 'Gerät wählen' }, groups), modeBtns = groups.flatMap((k) => [...k.querySelectorAll<HTMLButtonElement>('[data-mode]')]);
  const devIcon = h('span', { class: 'dev-icon' }), devName = h('b'), devNote = h('small'), devLine = h('p', { class: 'dev-line', 'aria-hidden': 'true' });
  const bars = Array.from({ length: 10 }, () => h('i'));
  const meterText = h('span', { class: 'meter-text' });
  const meter = h('div', { class: 'meter' }, h('span', { class: 'bars', 'aria-hidden': 'true' }, bars), meterText);
  const radioText = h('p', { class: 'radio-text', 'aria-live': 'polite' }), earsBox = h('div', { class: 'ears', hidden: true });
  const messages = h('div', { class: 'messages', role: 'radiogroup', 'aria-label': 'Meldung wählen' });
  const readback = h('div', { class: 'readback' }), crib = h('div', { class: 'readback crib', hidden: true }); // crib: the sheet, while the player says the message himself
  /** Days two and three: a call in any words. Beside it the key goes out in one tap, or whoever is not heard by the microphone would be stuck. */
  const byKey = h('button', { type: 'button', class: 'by-key', hidden: true, onclick: () => send() }, 'Lieber mit der Taste rufen');
  const pttLabel = h('span');
  const ptt = h('button', { type: 'button', class: 'ptt' }, icon('send'), pttLabel, h('kbd', {}, 'T'));
  const now = h('p', { class: 'now' });
  const radio = h('section', { class: 'radio', 'aria-label': 'Funkgerät', hidden: true },
    h('i', { class: 'antenna', 'aria-hidden': 'true' }),
    h('header', {}, devIcon, h('div', { class: 'dev' }, devName, devNote), h('button', { type: 'button', class: 'onward', title: 'Funkgerät einstecken und weitergehen', onclick: (e) => { e.currentTarget.blur(); toggleRadio(false); } }, 'Weitergehen', h('kbd', {}, 'R'))),
    h('div', { class: 'radio-body' }, h('div', { class: 'display' }, devLine, meter, earsBox, radioText), modes, messages, readback, crib), byKey, ptt, now);
  const hint = h('p', { class: 'hint', role: 'status', hidden: true });
  const hud = h('div', { class: 'hud' }, layer, marker, h('i', { class: 'dot', 'aria-hidden': 'true' }), objective,
    h('div', { class: 'status' }, h('div', { class: 'plate gauges' }, clock, temp, battery), tools), minimap.el, stick, marks.walk, marks.look, turnBtn, actionBtn, prompt, seek, radio, hint);

  let chosen: string | null = null;
  let held: Held | null = null; // running press of the talk key
  const canSend = () => key.canSend(st.radio), canCall = () => key.canCall(st.radio);
  const send = () => (key.talkKey(st.radio) === 'call' ? bus.emit('radio:call', {}) : sendMessage());
  const sendMessage = () => bus.emit('radio:send', { messageId: chosen ?? st.radio?.current ?? null });
  function press(down: boolean) {
    if (!down) {
      if (!held) return;
      const h0 = held;
      held = null;
      clearTimeout(h0.timer);
      ptt.classList.remove('down'); sayBtn.classList.remove('down');
      bus.emit('radio:ptt', { on: false });
      if (h0.speak) { bus.emit('speech:key', { on: false, short: performance.now() - h0.at < HOLD_MS }); return; }
      if (!h0.sent) toast('Taste gedrückt halten, solange du sprichst.');
      return;
    }
    if (held) return;
    if (st.story === 'dialog' && !st.pause && say?.ready) { sayBtn.classList.add('down'); held = { speak: true, at: performance.now() }; bus.emit('radio:ptt', { on: true }); bus.emit('speech:key', { on: true }); return; }
    if (!st.radioOpen || blocked()) return;
    if (!canSend() && !canCall()) { if (!st.radio?.busy) fumbled(); return; }
    if (st.radio!.mode === 'mesh') { send(); return; }
    ptt.classList.add('down');
    if (st.radio!.speak) { held = { speak: true, at: performance.now() }; bus.emit('radio:ptt', { on: true }); bus.emit('speech:key', { on: true }); return; }
    held = { sent: false, timer: setTimeout(() => { if (held) { held.sent = true; send(); } }, HOLD_MS) };
    bus.emit('radio:ptt', { on: true });
  }
  ptt.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.button) return; press(true); });
  ptt.addEventListener('contextmenu', (e) => e.preventDefault());
  ptt.addEventListener('click', (e) => { if (e.detail === 0 && (canSend() || canCall())) send(); }); // keyboard and screen reader
  const lift = () => press(false);
  window.addEventListener('pointerup', lift);
  window.addEventListener('pointercancel', lift);
  offs.push(() => { window.removeEventListener('pointerup', lift); window.removeEventListener('pointercancel', lift); });

  let device: DeviceId | null = null;
  /** Name and picture of the device in the hand. The PMR set stays switched on at the belt, that is how Gerti is heard. */
  function showDevice(r: RadioState) {
    const id = HANDHELD[r.mode]?.device ?? 'pmr'; if (id === device) return; device = id;
    radio.dataset.device = id; devIcon.replaceChildren(icon(id)); batteryOf.replaceChildren(icon(id)); devName.textContent = KIT[id].short; const ear = id === 'pmr' ? '' : DAY2 && st.radio?.helper ? `${st.radio.helper} am PMR` : 'Gerti am PMR';
    const call = id === 'ham' && h('span', { class: 'call' }, OWN_CALL.text); // amateur radio: never without the own callsign
    devNote.replaceChildren(...[call, ear || 'Funkbrücke 7'].filter(Boolean) as (string | Node)[]); devLine.replaceChildren(...([call ? GROUPS.ham.label : KIT[id].short, call && call.cloneNode(true), ear].filter(Boolean) as (string | Node)[]).flatMap((e, i) => (i ? [' · ', e] : [e])));
  }
  function renderRadio() {
    const r = st.radio;
    if (!r) return;
    showDevice(r);
    for (const b of modeBtns) { b.setAttribute('aria-pressed', String(b.dataset.mode === r.mode)); b.disabled = !!r.busy; b.hidden = !(r.modes ?? ['pmr', 'mesh']).includes(b.dataset.mode as ModeId); }
    locked.hidden = !GROUPS.ham.modes.every((m) => !(r.modes ?? []).includes(m));
    const q = Math.max(0, Math.min(1, r.quality ?? 0));
    const lit = Math.round(q * 10);
    bars.forEach((b, i) => b.classList.toggle('on', i < lit));
    meterText.textContent = q < 0.2 ? 'kein Weg zur Leitstelle' : `Leitstelle: ${q < 0.45 ? 'schwach' : q < 0.7 ? 'brauchbar' : 'gut'}`;
    radioText.textContent = r.text || 'Bereit.'; radioText.dataset.from = r.mode !== 'mesh' || !r.text ? '' : r.text.startsWith('Leitstelle:') || r.text.includes('schreibt: „') ? 'them' : r.text.startsWith('Du ') || r.text.startsWith('An Leitstelle') ? 'me' : '';
    radio.classList.toggle('busy', !!r.busy); radio.classList.toggle('contact', !!r.busy || (r.phase ?? 'idle') !== 'idle' || (r.ears?.length ?? 0) > 1);

    const open = (r.messages ?? []).filter((m) => m.status === 'ready');
    if (!open.some((m) => m.id === chosen)) chosen = null;
    const mid = r.phase && r.phase !== 'idle' ? r.current : chosen ?? r.current;
    messages.replaceChildren(...open.map((m) => h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(m.id === mid), disabled: !!r.phase && r.phase !== 'idle',
      onclick: () => { chosen = m.id; renderRadio(); },
    }, h('span', {}, m.title), m.urgent && h('em', {}, 'dringend'))));

    const reading = r.phase === 'readback' && r.readback;
    radio.classList.toggle('reading', !!reading);
    readback.hidden = !reading;
    ptt.hidden = !!reading;
    messages.hidden = !!reading || !open.length;
    if (reading) {
      readback.replaceChildren(
        h('table', {}, h('thead', {}, h('tr', {}, h('th', {}), h('th', { scope: 'col' }, 'Dein Zettel'), h('th', { scope: 'col' }, 'Leitstelle liest'))),
          h('tbody', {}, r.readback!.map((row) => h('tr', { class: row.hint ? 'differs' : undefined }, h('th', { scope: 'row' }, row.label), h('td', {}, row.sent), h('td', {}, row.heard))))),
        h('div', { class: 'answer' },
          h('button', { type: 'button', disabled: !!r.busy, onclick: () => bus.emit('radio:readback', { ok: false }) }, 'Nein, berichtigen ', h('kbd', {}, 'N')),
          h('button', { type: 'button', disabled: !!r.busy, onclick: () => bus.emit('radio:readback', { ok: true }) }, 'Stimmt alles ', h('kbd', {}, 'J'))));
    }
    crib.hidden = !r.crib; crib.classList.toggle('later', DAY2 && (settings.day ?? 1) > 1); if (r.crib) crib.replaceChildren(h('p', {}, 'Sag es mit deinen Worten:'), h('table', {}, h('tbody', {}, r.crib.map((c) => h('tr', { class: c.open ? 'asked' : undefined }, h('th', { scope: 'row' }, c.label), h('td', {}, c.text, c.got ? h('b', { class: 'got', role: 'img', 'aria-label': 'verstanden' }, ' ✓') : null))))), btn('Lieber mit der Taste senden', () => (r.say ? bus.emit('radio:call', {}) : sendMessage())));
    byKey.hidden = !(DAY2 && (settings.day ?? 1) > 1 && r.speak && r.free && !r.still && !r.busy);
    const mesh = r.mode === 'mesh';
    const ok = canSend(), call = canCall();
    earsBox.hidden = !r.ears?.length; earsBox.replaceChildren(...(r.ears ?? []).map((e) => h('span', { class: e.quality < 0.1 ? 'gone' : undefined }, e.name, h('i', { class: 'heard', 'aria-hidden': 'true' }, Array.from({ length: 5 }, (_, i) => h('i', { class: i < Math.round(e.quality * 5) ? 'on' : undefined }))), h('em', {}, e.quality < 0.1 ? 'nicht zu hören' : e.quality < 0.45 ? 'schwach' : 'gut'))));
    ptt.setAttribute('aria-disabled', String(!ok && !call));
    pttLabel.textContent = r.speaking ? (live ? 'Sprich jetzt …' : 'Moment, das Mikrofon geht auf …') : r.speak && !r.busy ? (r.free && !r.reply && !r.callable ? 'Halten: Leitstelle selbst rufen' : 'Halten und selbst sprechen') : r.busy ? (r.listening ? (mesh ? 'Warten …' : 'Horchen …') : mesh ? 'Wird gesendet …' : 'Auf Sendung …') : DAY3 && r.step && call && ['pmr', 'mesh'].includes(r.mode) ? (mesh ? 'Nachricht senden' : 'Halten: sprechen') : call && (r.callFirst || !ok) ? ({ pmr: DAY2 && r.helper ? (r.answer ? 'Halten: antworten' : r.reply ? `Halten: ${r.helper} antworten` : `Halten: ${r.helper} rufen`) : r.reply ? 'Halten: Gerti antworten' : 'Halten: Gerti rufen', cb: 'Halten: in den Kanal rufen', mesh: 'An alle: Ist da wer?' } as Partial<Record<ModeId, string>>)[r.mode] ?? 'Halten: Leitstelle rufen' : !ok ? 'Keine Meldung bereit'
      : r.phase === 'message' ? (mesh ? 'Meldung senden' : 'Halten: Meldung durchgeben') : mesh ? 'Text an die Leitstelle' : 'Halten: Leitstelle rufen';
    showNow();
    radioTool.classList.toggle('badge', open.length > 0 && !st.radioOpen);
    if (Number.isFinite(r.battery)) setBattery(r.battery);
  }
  /** The radio in the hand never stops walking and looking: the mouse stays with the view until the player clicks for a pointer. */
  function toggleRadio(force?: boolean) {
    const was = st.radioOpen;
    st.radioOpen = force ?? !was;
    st.free = false;
    walked = 0;
    if (!st.radioOpen) press(false);
    radio.hidden = !st.radioOpen;
    root.classList.toggle('radio-open', st.radioOpen);
    renderRadio();
    if (was && !st.radioOpen && !st.devTouch && !blocked()) input.lock();
  }
  /** The radio comes out when there is something to send and goes away when that is over. */
  function followRadio() {
    const needed = !!st.radio?.needed;
    if (blocked() || needed === st.needed) return;
    st.needed = needed;
    if (needed !== st.radioOpen) toggleRadio(needed);
  }

  // ---- overlays ---------------------------------------------------------
  const overlay = (cls: string, label: string, ...children: Kids) => h('div', { class: `overlay ${cls}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': label, hidden: true }, ...children);
  const btn = (label: Kids[number], fn: (e: MouseEvent & { currentTarget: HTMLElement }) => void, cls?: string) => h('button', { type: 'button', class: cls, onclick: fn }, label);
  /** Everything and the music. 0 % is off, so there are no switches beside them. */
  const volumeSliders = () => h('div', { class: 'pair' }, [['volume', 'Lautstärke'], ['musicVolume', 'Musik']].map(([name, label]) => h('label', { class: 'slider' }, h('span', {}, label), h('b', { 'aria-hidden': 'true' }), h('input', { type: 'range', name, min: 0, max: 100, step: STEP, oninput: (e: Event) => setSettings({ [name]: +(e.currentTarget as HTMLInputElement).value }) }))));
  const segmentQuality = () => h('div', { class: 'segment', role: 'group', 'aria-label': 'Grafik' }, QUALITY.map(([id, label]) => btn(label, () => setSettings({ quality: id }))));
  const link = (href: string, text: string) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
  const legal = () => [link('https://oeradio.at/impressum/', 'Impressum'), ' · ', link('https://oeradio.at/datenschutz/', 'Datenschutz'), ' · ', link('https://github.com/achildrenmile/cq-blackout', 'Quellcode auf GitHub')];
  const credits = () => h('div', { class: 'credits' },
    h('h3', {}, 'Wichtig'),
    h('p', {}, 'Auenbruck gibt es nicht. Namen, Personen und Teams sind erfunden, Gelände und Straßen beruhen auf echten Kartendaten.'),
    h('p', {}, 'In einem echten Notfall: Notruf wählen (112, Feuerwehr 122, Polizei 133, Rettung 144) und den offiziellen Informationen folgen. Geht kein Telefon: zur Anlaufstelle deiner Gemeinde, zur Feuerwehr oder zur Polizei.'),
    h('p', {}, 'Bei echten Einsätzen und Übungen machen das ausgebildete Freiwillige. Diese Geschichte ist erfunden und gehört zu keinem Verein. Auch alle Rufzeichen mit OE0 sind erfunden.'),
    h('h3', {}, 'Künstliche Intelligenz'),
    h('p', {}, 'Alle Stimmen in diesem Spiel sind mit KI erzeugt. Kein Mensch hat dafür gesprochen, und die Figuren sind erfunden. Die Tondateien sind auch maschinenlesbar als KI-Inhalt gekennzeichnet.', ' ', 'Das gilt auch für die neuen Stimmen am zweiten Tag: Niko, Frau Kofler, Brandstätter und Rudi.', ' ', 'Und für die am dritten Tag: Frau Stromberger und Frau Resch.'),
    h('p', {}, 'Was die Figuren sagen, steht vorher fest. Du sprichst mit keiner KI.', ...(options.speech ? [' ', 'Bei „Selbst sprechen“ wandelt eine KI auf deinem Gerät deine Stimme in Text um. Nichts davon wird gespeichert oder verschickt.'] : [])),
    h('p', {}, 'Auch beim Programmieren hat eine KI geholfen (Claude von Anthropic).'),
    h('h3', {}, 'Daten'),
    h('p', {}, 'Geländedaten: Copernicus DEM GLO-30, © DLR e.V. 2010–2014 und © Airbus Defence and Space GmbH 2014–2018, bereitgestellt im Rahmen von COPERNICUS durch die Europäische Union und die ESA'),
    h('p', {}, 'Kartendaten: © OpenStreetMap-Mitwirkende (ODbL)'),
    h('p', {}, 'Figuren: Microsoft Rocketbox Avatar Library, © Microsoft Corporation, MIT-Lizenz, für das Spiel verändert.'),
    h('p', {}, 'Oberflächen: ambientCG (Lennart Demes), CC0. Tannenzweige: Poly Haven (Rob Tuytel, Rico Cilliers), CC0. Schrift: Barlow Condensed (The Barlow Project Authors), SIL Open Font License 1.1.'),
    h('p', {}, 'Stimmen: künstlich erzeugt mit Qwen3-TTS (Apache 2.0) und Pocket TTS von Kyutai (CC BY 4.0), Stimmvorlagen für Pocket TTS aus dem VCTK Corpus, University of Edinburgh (CC BY 4.0), und Voice-Zero/LibriVox (CC0); geschnitten und in der Lautstärke angepasst.'),
    h('p', {}, 'Musik und Geräusche: für dieses Spiel per Programm erzeugt, MIT-Lizenz.'),
    h('h3', {}, 'Software'),
    h('p', {}, 'CQ Blackout und three.js stehen unter der MIT-Lizenz.'),
    options.speech ? h('p', {}, 'Spracherkennung für „Selbst sprechen“: Vosk (Alpha Cephei Inc) mit vosk-browser (© 2020–2022 Ciaran O’Reilly) und dem Modell vosk-model-small-de-0.15 (© 2020 Alpha Cephei Inc), Apache-Lizenz 2.0. Darin stecken Kaldi, OpenFst, CLAPACK, zlib, libarchive, Emscripten und musl. ', link('speech-licenses.txt', 'Alle Lizenzen im Wortlaut'), '.') : null,
    h('h3', {}, 'Anbieter'),
    h('p', {}, ...legal()));

  const helpText = () => h('div', { class: 'credits help' }, ...HELP.filter(([name]) => name !== (st.devTouch ? 'Steuerung am PC' : 'Steuerung am Handy')).flatMap(([name, texts, keys, more]) => [h('h3', {}, name), ...(texts ?? []).map((t) => h('p', {}, t)), ...(keys ? [h('dl', {}, ...keys.flatMap(([k, t]) => [h('dt', {}, k), h('dd', {}, t)]))] : []), ...(more ?? []).map((t) => h('p', {}, t))]),
    h('h3', {}, 'Beta: Sag uns, was nicht passt'), h('p', {}, 'Dieses Spiel ist noch nicht fertig. ', 'Den ersten Abend, den zweiten und den dritten Tag kannst du schon spielen.', ' Schreib uns, welches Gerät und welchen Browser du hast und was passiert ist: ', link(ISSUES, 'Fehler melden auf GitHub'), '.'));

  // The name: CQ is keyed in Morse code, the lamps of BLACKOUT flicker.
  const wordmark = (tag: 'h1' | 'b', cls = '') => h(tag, { class: `wordmark ${cls}`, 'aria-label': 'CQ Blackout' }, ...['CQ', 'BLACKOUT'].map((w, k) => h('span', { class: k ? 'dark' : 'lit', 'aria-hidden': 'true' }, [...w].map((c, n) => h('i', { style: `--n:${n}` }, c)))));
  const morse = h('div', { class: 'morse', 'aria-hidden': 'true' }, ...['-.-.', '--.-'].map((l, k) => { let at = k * 14; return h('span', {}, [...l].map((c) => { const i = h('i', { class: c === '-' ? 'dah' : 'dit', style: `--at:${at}` }); at += c === '-' ? 4 : 2; return i; })); }));
  // While the world is still being built a start is only noted down: the button says so, a second press takes it back.
  let loading = { on: false, done: 0 }, early: boolean | null = null;
  const startBtn = btn('Spiel starten', () => start(false), 'primary');
  const continueBtn = btn('Fortsetzen', () => start(true), 'primary'), newBtn = btn('Neues Spiel', () => showPage(continueBtn.hidden ? 'setup' : 'sure'), 'primary');
  const loadText = h('p', { class: 'load', role: 'status', hidden: true });
  // Season and weather rebuild the world, so they can only be chosen here.
  const seasonGroup = h('div', { class: 'segment', role: 'group', 'aria-label': 'Jahreszeit' }, (Object.entries(SEASONS) as [Season, typeof SEASONS[Season]][]).map(([id, s]) => btn(s.label, () => rebuild({ season: id, weather: weatherChoices(id).some(([w]) => w === settings.weather) ? settings.weather : LIVE }))));
  const weatherGroup = h('div', { class: 'segment', role: 'group', 'aria-label': 'Wetter' }, weatherChoices(settings.season).map(([id, label]) => btn(label, () => rebuild({ weather: id }))));
  const rebuild = (change: Partial<Settings>) => { if (Object.entries(change).every(([k, v]) => settings[k as keyof Settings] === v)) return; ui.setLoading(0); setSettings(change); };
  /** Each day has its own save. If the chosen one has one, the menu begins where it can be continued, and asks before it begins anew. */
  const toDay = (day: 1 | 2 | 3) => { if (day === (settings.day ?? 1)) return; showPage(options.waits?.(day) ? 'home' : 'setup', false); rebuild(day > 1 && (settings.day ?? 1) > 1 ? { day } : day > 1 ? { day, firstSeason: settings.season, firstWeather: settings.weather } : { day, season: settings.firstSeason ?? settings.season, weather: settings.firstWeather ?? settings.weather }); };
  // Who you are changes the story from the next start on, not the world.
  const operatorGroup = h('div', { class: 'segment', role: 'group', 'aria-label': 'Wer funkt' }, (Object.entries(OPERATORS) as [OperatorId, typeof OPERATORS['free']][]).map(([id, o]) => btn(h('span', {}, o.label.replace(/funk(?=pr)/, '$&\u00AD') /* may break there on a narrow phone */, h('small', {}, o.sub)), () => setSettings({ operator: id }))));
  // The second and third day play in winter or summer, and their weather belongs to the story.
  const dayGroup = DAY2 ? h('div', { class: 'segment', role: 'group', 'aria-label': 'Tag' }, btn('Erster Abend', () => toDay(1)), btn('Zweiter Tag', () => toDay(2)), ...(DAY3 ? [btn(THIRD, () => toDay(3))] : [])) : null, morning = DAY2 && (settings.day ?? 1) > 1;
  if (DAY2 && morning) [...seasonGroup.children].forEach((b, i) => { (b as HTMLElement).hidden = !MORNING[Object.keys(SEASONS)[i] as Season]; });
  const setup = h('div', { class: 'setup' }, ...(DAY2 ? [h('span', {}, 'Tag'), dayGroup] : []), h('span', {}, 'Du funkst'), operatorGroup, h('span', {}, 'Jahreszeit'), seasonGroup, ...(DAY2 && morning ? [] : [h('span', {}, 'Wetter'), weatherGroup]));
  const titleQuality = segmentQuality(), titleSound = volumeSliders(), titleMap = btn('', () => setSettings({ minimap: !settings.minimap }));
  const hintButtons = () => [btn('', () => setSettings({ hints: !settings.hints })), btn('Tipps von vorn', (e) => { hints.reset(); setSettings({ hints: true }); e.currentTarget.textContent = 'Kommen wieder'; })], titleHints = hintButtons(), pauseHints = hintButtons();
  // The player says the message himself. Off by default; before anything is loaded it says how much, see src/speech/switch.ts.
  let speech: Events['speech:state'] = { state: 'off', text: '' }, kept = false, live = false; const speakSwitch = () => (options.speech ? h('div', { class: 'speak' }) : null), titleSpeak = speakSwitch(), pauseSpeak = speakSwitch(), speakRow = (box: HTMLElement | null) => (box ? [h('span', {}, 'Selbst sprechen (Test)'), box] : []);
  function renderSpeech() {
    for (const box of [titleSpeak, pauseSpeak]) { if (!box) continue; const focus = box.contains(document.activeElement), { state } = speech, set = (what: Events['speech:want']['what']) => () => bus.emit('speech:want', { what });
      box.replaceChildren(h('div', { class: 'segment' }, ...(state === 'asked' ? [btn('Jetzt laden', set('load')), btn('Doch nicht', set('off'))] : [btn('Aus', set('off')), btn('Ein', set('on'))])), h('p', { role: 'status' }, speech.text || 'Du sprichst deine Meldungen selbst ins Mikrofon, statt nur die Taste zu halten.', ...(state === 'asked' ? [' ', link('https://oeradio.at/datenschutz/', 'Datenschutz')] : [])), ...(kept && state !== 'loading' ? [btn('Sprachdateien löschen', set('delete'))] : []));
      if (state !== 'asked') [...box.firstElementChild!.children].forEach((b, i) => b.setAttribute('aria-pressed', String((state === 'loading' || state === 'ready') === !!i))); if (focus) box.querySelector('button')!.focus({ preventScroll: true }); }
  }
  on('speech:state', (e) => { const say = e.state === 'failed' && !e.quiet && !st.radio?.still; speech = e; renderSpeech(); if (settings.speak !== e.keep && e.keep !== undefined) setSettings({ speak: e.keep }); if (say && !blocked()) toast(e.text); });
  on('speech:on', () => { live = false; }); on('speech:live', () => { live = true; renderRadio(); renderSay(); });
  on('speech:files', (e) => { kept = e.have; renderSpeech(); });
  const titleCredits = h('div', { class: 'sheet', hidden: true });
  const back = () => btn('Zurück', () => { early = null; showLoading(); showPage('home'); }, 'back');
  const pages: Record<Page, HTMLElement> = {
    sure: h('nav', { class: 'menu sure', 'aria-label': 'Neues Spiel' }, h('p', {}, 'Von vorn beginnen? Dein Stand geht verloren.'), btn('Nein, zurück', () => showPage('home'), 'primary'), btn('Ja, neu beginnen', () => showPage('setup')), ...(DAY2 ? [morning ? btn('Zum ersten Abend', () => toDay(1)) : btn('Zum zweiten Tag', () => toDay(2))] : [])),
    home: h('nav', { class: 'menu', 'aria-label': 'Menü' }, continueBtn, newBtn, btn('Einstellungen', () => showPage('options')), btn('Hilfe', () => showHelp(titleCredits)), btn('Quellen und Hinweise', () => showCredits(titleCredits))),
    setup: h('div', { class: 'page', hidden: true }, setup, h('div', { class: 'go' }, startBtn, back())),
    options: h('div', { class: 'page', hidden: true }, h('div', { class: 'setup' }, h('span', { class: 'both' }, 'Sprache · Language'), languageButtons(), h('span', {}, 'Grafik'), titleQuality, h('span', {}, 'Ton'), titleSound, h('span', {}, 'Karte und Tipps im Bild'), h('div', { class: 'segment' }, titleMap, titleHints), ...speakRow(titleSpeak)), h('div', { class: 'go' }, back())),
  };
  const title = overlay('title', 'CQ Blackout', h('div', { class: 'title-inner' }, morse, wordmark('h1'), h('p', { class: 'tagline' }, 'Funk, bis die Lichter wieder angehen', h('span', { class: 'beta' }, 'Beta'), ...(TRIAL ? [h('span', { class: 'beta test' }, 'Testversion')] : [])), loadText,
    h('p', { class: 'ai' }, h('b', {}, 'KI'), ' ', 'Alle Stimmen in diesem Spiel sind mit KI erzeugt.'), // EU AI Act, Article 50: before the first voice, to be seen without a click
    pages.home, pages.sure, pages.setup, pages.options, h('p', { class: 'legal' }, ...legal()), h('p', { class: 'build', translate: 'no' }, __BUILD__)), languageButtons('corner'), titleCredits);
  const soundHint = h('p', { class: 'sound-hint', hidden: true }, icon('sound'), h('span')), putSoundHint = () => { const top = visibleOverlay(); soundHint.lastElementChild!.textContent = st.devTouch ? 'Tippen für Ton' : 'Klick für Ton'; if (top === title) title.append(soundHint); else if (top?.querySelector('header')) top.querySelector('header')!.firstElementChild!.after(soundHint); else toasts.prepend(soundHint); }; // where nothing else stands
  let page: Page = 'home';
  function showPage(name: Page, focus = true) { page = name; for (const [k, p] of Object.entries(pages)) p.hidden = k !== name; title.dataset.page = name; try { sessionStorage.setItem(`${SHELF}page`, name); } catch { /* only for coming back after a change of season */ } if (focus) focusFirst(pages[name]); }

  const dlgName = h('b');
  const dlgRole = h('span');
  const dlgLine = h('p', { class: 'line', 'aria-live': 'polite' });
  const dlgChoices = h('div', { class: 'choices' });
  // One of the choices may be said instead of tapped (story/say-window.ts). The choices stay where they are, they are the way back.
  let say: SayWindow | null = null; const sayText = h('span'), sayBtn = h('button', { type: 'button', class: 'say-key', tabindex: '-1' }, icon('send'), sayText, h('kbd', {}, 'T')), sayNote = h('p', { role: 'status' }), sayBox = h('div', { class: 'say-row', hidden: true }, sayBtn, sayNote);
  sayBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!e.button) press(true); }); sayBtn.addEventListener('contextmenu', (e) => e.preventDefault());
  function renderSay() {
    sayBox.hidden = !say || !talk || talk.i < talk.lines.length - 1; if (!say) return;
    sayBtn.hidden = !say.ready && say.live === 'no'; sayText.textContent = say.live === 'talks' ? (live ? 'Sprich jetzt …' : 'Moment, das Mikrofon geht auf …') : say.live === 'thinks' ? 'Einen Moment …' : 'Halten und selbst sprechen'; sayBtn.setAttribute('aria-disabled', String(!say.ready)); sayNote.textContent = say.text; sayNote.hidden = !say.text;
    [...dlgChoices.children].forEach((b, i) => b.classList.toggle('picked', !!say!.picked && talk!.choices[i]?.id === say!.picked));
  }
  on('say:state', (w) => { say = w; renderSay(); });
  const desk = createDesk(bus); // receiver and screens of the radio desk, part of the dialog so that keys, focus and pause are the same
  const cover = DAY2 ? createCover(bus) : null; cover?.watch(dlgChoices); // the map of the afternoon of day two
  const dialog = overlay('dialog', 'Gespräch', h('div', { class: 'box' }, h('header', {}, dlgName, dlgRole), desk.el, ...(cover ? [cover.el] : []), dlgLine, sayBox, dlgChoices)); dialog.addEventListener('wheel', desk.wheel, { passive: false });

  const form = overlay('form', 'Meldung schreiben');
  const logList = h('ol', { class: 'log' });
  const logEmpty = h('p', { class: 'empty' }, 'Noch keine Einträge. Jeder Funkspruch wird hier festgehalten.');
  // Two pages: everything that was said, and the contacts as a radio log.
  const contacts = h('div', { class: 'scroll', hidden: true }), said = h('div', { class: 'scroll' }, logEmpty, logList), logTabs = h('div', { class: 'segment tabs', role: 'group', 'aria-label': 'Funktagebuch' }, ([[TEXT.saidTab, false], [TEXT.contactsTab, true]] as [string, boolean][]).map(([text, on]) => btn(text, () => showContacts(on))));
  function showContacts(on: boolean) { contacts.hidden = !on; said.hidden = on; [...logTabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(!!i === on))); if (on) contacts.replaceChildren(contactList(options.logbook?.() ?? [])); }
  const logPanel = overlay('panel', 'Funktagebuch', h('div', { class: 'box' }, head('Funktagebuch', () => toggle('log')), logTabs, said, contacts)); showContacts(false);
  const canvas = h('canvas', { role: 'img', 'aria-label': 'Karte mit Standort und Ziel' });
  const mapInfo = h('span', { role: 'status' });
  const mapPanel = overlay('panel map', 'Karte', h('div', { class: 'box' }, h('header', {}, h('h2', {}, 'Karte'), mapInfo, h('button', { type: 'button', class: 'shut', onclick: () => toggle('map') }, 'Schließen ', h('kbd', {}, 'M'))), canvas));
  mapPanel.addEventListener('click', (e) => { if (e.target === mapPanel) toggle('map'); });
  const map = createMap(canvas); let mapData: DeskData = {};
  const panels = { log: logPanel, map: mapPanel };

  const qualityGroup = segmentQuality();
  const pauseSound = volumeSliders();
  const mapBtn = btn('', () => setSettings({ minimap: !settings.minimap }));
  const pauseMenu = h('div', { class: 'stack' });
  const pauseCredits = h('div', { class: 'sheet', hidden: true });
  const pause = overlay('panel pause', 'Pause', h('div', { class: 'box' }, h('header', {}, h('h2', {}, 'Pause')), pauseMenu), pauseCredits);
  const help = () => h('p', { class: 'keys' }, st.devTouch ? 'Links gehen, rechts umsehen. Weiter drücken heißt laufen.' : 'WASD gehen · Maus umsehen · Umschalt laufen · E Aktion · R Funkgerät nehmen und einstecken · T sprechen · J/N Rücklesen · G Weg abkürzen · L Tagebuch · M Karte');
  function fillPause(confirming = false) {
    pauseMenu.replaceChildren(...(confirming
      ? [h('p', {}, 'Von vorn beginnen? Dein Stand geht verloren.'), btn('Ja, neu beginnen', restart), btn('Nein, zurück', () => { fillPause(); focusFirst(pause); }, 'primary')]
      : [btn('Weiterspielen', () => setPause(false), 'primary'), h('div', { class: 'row' }, h('span', {}, 'Grafik'), qualityGroup), pauseSound, mapBtn, h('div', { class: 'segment' }, pauseHints), ...speakRow(pauseSpeak), btn('Neu beginnen', () => { fillPause(true); focusFirst(pause); }), btn('Hilfe', () => showHelp(pauseCredits)), btn('Quellen und Hinweise', () => showCredits(pauseCredits)), help()]));
  }
  const endBox = h('div', { class: 'box' });
  const endCredits = h('div', { class: 'sheet', hidden: true });
  const end = overlay('end', 'Tag 1 geschafft', endBox, endCredits);

  // The opening: black bars, captions, the title. Any of the usual keys skips it.
  const capText = h('p'), capSmall = h('small'), caption = h('div', { class: 'caption', role: 'status' }, capSmall, capText);
  const bigTitle = h('div', { class: 'big-title' }, wordmark('b', 'huge'), h('span', {}, 'Funk, bis die Lichter wieder angehen'));
  const holdText = h('p', { class: 'hold', hidden: true }, 'Tipp ins Bild, dann geht es weiter.');
  const cinema = h('div', { class: 'cinema', hidden: true }, h('i', { class: 'blackness' }), caption, bigTitle, holdText, btn([ 'Überspringen ', h('kbd', {}, 'Leertaste') ], () => bus.emit('ui:skip', {}), 'skip-cinema'));
  const showCinema = (on: boolean) => { st.cinema = on; cinema.hidden = !on; sync(); };
  const veil = h('div', { class: 'veil', role: 'status' });
  const root = h('div', { class: 'cq-ui' }, strain, veil, cinema, hud, dialog, form, logPanel, mapPanel, end, pause, title, toasts);
  parent.append(root);

  function head(text: string, close: () => void) { return h('header', {}, h('h2', {}, text), h('button', { type: 'button', class: 'close', 'aria-label': 'Schließen', onclick: close }, '×')); }
  const showCredits = (sheet: HTMLElement) => showSheet(sheet, 'Quellen und Hinweise', credits), showHelp = (sheet: HTMLElement) => showSheet(sheet, 'Hilfe', helpText);
  function showSheet(sheet: HTMLElement, name: string, content: () => HTMLElement) {
    if (early !== null) { early = null; showLoading(); } // reading comes first
    const back = document.activeElement as HTMLElement | null;
    sheet.replaceChildren(h('div', { class: 'box' }, head(name, () => { sheet.hidden = true; back?.focus?.(); }), content()));
    sheet.hidden = false;
    focusFirst(sheet);
  }
  const visibleOverlay = () => (st.last ? root.querySelector<HTMLElement>('.three-days') : null) ?? [title, pause, end, form, dialog, logPanel, mapPanel].find((o) => !o.hidden);
  const blocked = () => st.title || st.cinema || st.pause || st.end || !!st.story || !!st.open || st.last > 1;
  const focusables = (el: Element) => [...el.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input')].filter((e) => !e.disabled && e.offsetParent !== null);
  const focusFirst = (el: HTMLElement) => { (focusables(el).find((e) => e.classList.contains('primary')) ?? focusables(el)[0])?.focus({ preventScroll: true }); };
  // The opening is 50 seconds without a touch and many phones go dark after 30: keep the screen on while somebody plays, at most five minutes after the last touch.
  let screenLock: WakeLockSentinel | null = null, asking = false, wantScreen = false, tired: ReturnType<typeof setTimeout> | undefined;
  function stayAwake(on: boolean) {
    if (!navigator.wakeLock || !st.devTouch) return;
    clearTimeout(tired); if (on) tired = setTimeout(() => stayAwake(false), 300e3);
    wantScreen = on;
    if (!on) { screenLock?.release().catch(() => {}); screenLock = null; return; }
    if (asking || (screenLock && !screenLock.released)) return;
    asking = true;
    navigator.wakeLock.request('screen').then((l) => { if (wantScreen) screenLock = l; else l.release(); }).catch(() => {}).finally(() => { asking = false; }); // refused with a low battery, for example
  }
  let wasBlocked: boolean | null = null;
  function sync() {
    title.hidden = !st.title;
    pause.hidden = !st.pause;
    end.hidden = !st.end || st.title;
    form.hidden = st.story !== 'form';
    dialog.hidden = st.story !== 'dialog' || !!st.last; // the last page asks for it
    for (const [k, p] of Object.entries(panels)) p.hidden = st.open !== k;
    const b = blocked();
    hud.inert = b;
    const top = visibleOverlay();
    for (const o of [title, pause, end, form, dialog, logPanel, mapPanel]) o.inert = o !== top;
    putSoundHint();
    root.classList.toggle('blocked', b);
    root.classList.toggle('on-title', st.title || !!st.cinema || st.end);
    stayAwake(st.started && !st.title && !st.pause && !st.end);
    if (b !== wasBlocked) { wasBlocked = b; if (b) { input.reset(); input.unlock(); } else input.flush(); }
  }
  function toggle(name: 'log' | 'map') {
    if (st.story || st.pause || st.title || st.cinema || st.end) return;
    st.open = st.open === name ? null : name;
    sync();
    if (st.open) focusFirst(panels[st.open]);
    else if (!st.devTouch) { (document.activeElement as HTMLElement | null)?.blur?.(); input.lock(); }
    if (st.open === 'map') { hints.did('map'); drawMap(); }
    if (st.open === 'log') showContacts(!contacts.hidden);
    if (st.open === 'log') (contacts.hidden ? logList : contacts.querySelector('.log'))?.lastElementChild?.scrollIntoView({ block: 'end' });
  }
  function setPause(value: boolean) {
    if (value === st.pause || st.title || st.cinema || (value && (st.end || st.last))) return;
    st.pause = value;
    pauseCredits.hidden = true;
    if (value) { pauseHints[1].textContent = 'Tipps von vorn'; fillPause(); renderSettings(); }
    sync();
    if (value) focusFirst(pause);
    else if (st.story === 'form') { if (!st.devTouch) focusables(form)[0]?.focus({ preventScroll: true }); }
    else if (!blocked() && !st.devTouch) input.lock();
    bus.emit('ui:pause', { on: value });
  }
  function renderSettings() {
    for (const g of [qualityGroup, titleQuality]) [...g.children].forEach((b, i) => b.setAttribute('aria-pressed', String(QUALITY[i][0] === settings.quality)));
    if (DAY2) [...dayGroup!.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === (settings.day ?? 1))));
    [...operatorGroup.children].forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(OPERATORS)[i] === settings.operator)));
    [...seasonGroup.children].forEach((b, i) => b.setAttribute('aria-pressed', String(Object.keys(SEASONS)[i] === settings.season)));
    [...weatherGroup.children].forEach((b, i) => b.setAttribute('aria-pressed', String(weatherChoices(settings.season)[i]?.[0] === settings.weather)));
    for (const s of [titleSound, pauseSound]) for (const input of s.querySelectorAll('input')) { const v = settings[input.name as 'volume' | 'musicVolume']; input.value = String(v); input.style.setProperty('--at', `${v}%`); input.previousElementSibling!.textContent = `${v} %`; input.setAttribute('aria-valuetext', `${v} %`); }
    for (const g of [titleHints, pauseHints]) g[0].textContent = settings.hints ? 'Tipps aus' : 'Tipps ein';
    for (const b of [mapBtn, titleMap]) b.textContent = settings.minimap ? 'Kleine Karte ausblenden' : 'Kleine Karte einblenden';
    renderSpeech();
  }
  function setSettings(change: Partial<Settings>) { Object.assign(settings, change); hints.enabled = settings.hints; renderSettings(); bus.emit('settings', { ...settings }); }
  function clearGame() {
    if (st.cinema) showCinema(false);
    Object.assign(st, { story: null, open: null, end: false, pause: false, last: 0, target: null, way: null, node: null, needed: false, radio: null });
    later = []; toasts.replaceChildren(soundHint, aside); aside.hidden = seek.hidden = true; root.classList.remove('seeking');
    logList.replaceChildren();
    logEmpty.hidden = false;
    objective.hidden = true;
    toggleRadio(false);
  }
  // A phone game wants the whole screen, held sideways. Only a touch may ask for it, so at the press and not when the world is ready. A refusal changes nothing.
  async function fullScreen() {
    if (!st.devTouch || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) return;
    try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); await (screen.orientation as ScreenOrientation & { lock(to: string): Promise<void> }).lock('landscape'); } catch { /* iPhone, or a page inside a page */ }
  }
  function start(resume: boolean) { if (early === null) fullScreen(); if (!loading.on) begin(resume); else { early = early === null ? resume : null; showLoading(); } }
  function showLoading(text?: string) {
    const { on, done } = loading, wait = on && early !== null, of = `${Math.round(done * 100)} %`; title.classList.toggle('loading', on); title.classList.toggle('waiting', wait); title.style.setProperty('--done', String(done));
    startBtn.textContent = wait && !early ? `Startet gleich, ${of}` : 'Spiel starten'; continueBtn.textContent = wait && early ? `Geht gleich weiter, ${of}` : 'Fortsetzen';
    loadText.hidden = !on && !text; loadText.textContent = text ?? (wait ? `Es geht von selbst los, sobald die Stadt steht: ${of}` : `Die Stadt wird aufgebaut, ${of}`);
  }
  function begin(resume: boolean) {
    clearGame();
    st.title = false;
    showPage('home', false); // for the next visit
    st.started = true;
    sync();
    bus.emit('ui:start', { continue: resume });
    if (!st.devTouch && resume && !blocked()) input.lock(); // a restored dialog needs the mouse
  }
  function restart() {
    const paused = st.pause;
    clearGame();
    sync();
    if (paused) bus.emit('ui:pause', { on: false });
    bus.emit('ui:restart', {});
  }

  // ---- dialog -----------------------------------------------------------
  let talk: { silent: boolean; role?: string; lines: string[]; choices: Dialog['choices']; i: number } | null = null;
  let shownAt = 0;
  let guard = 150;
  function showDialog(d: Partial<Dialog>) {
    talk = { silent: !!d.silent, role: d.role, lines: d.lines?.length ? d.lines : [''], choices: d.choices?.length ? d.choices : [{ id: 'close', label: 'Weiter' }], i: 0 };
    if (!blocked()) guard = 450;
    st.story = 'dialog';
    st.open = null;
    dlgName.textContent = d.speaker ?? '';
    dlgRole.textContent = ROLES[d.role!] ?? '';
    dialog.dataset.role = d.role ?? '';
    renderLine();
    sync();
  }
  function renderLine() {
    shownAt = performance.now();
    dlgLine.textContent = talk!.lines[talk!.i];
    bus.emit('dialog:line', { text: talk!.lines[talk!.i], next: talk!.lines.slice(talk!.i + 1), silent: talk!.silent, role: talk!.role });
    const last = talk!.i >= talk!.lines.length - 1;
    dlgChoices.replaceChildren(...(last
      ? talk!.choices.map((c, i) => h('button', { type: 'button', onclick: () => choose(c.id) }, h('kbd', {}, i + 1), h('span', {}, c.label)))
      : [h('button', { type: 'button', class: 'next', onclick: advance }, h('span', {}, 'Weiter'))]));
    renderSay();
    if (!st.pause) requestAnimationFrame(() => { if (talk && !dialog.hidden && !dialog.inert) (desk.handle ?? dlgChoices.firstElementChild as HTMLElement | null)?.focus({ preventScroll: true }); });
  }
  on('dialog:heard', ({ text }) => { const at = shownAt; if (talk && talk.lines[talk.i] === text) setTimeout(() => { if (talk && at === shownAt && st.story === 'dialog' && !st.pause && !st.open && talk.i < talk.lines.length - 1) { guard = 150; talk.i += 1; renderLine(); } }, 420); }); // whoever listens need not press anything
  const quick = () => performance.now() - shownAt < guard; // a key meant for walking must not answer
  function advance() { if (quick()) return; guard = 150; if (talk!.i < talk!.lines.length - 1) { talk!.i += 1; renderLine(); } }
  function choose(id: string) { if (!quick()) { guard = 150; bus.emit('dialog:choice', { id }); } }
  function endStory() {
    st.story = null;
    sync();
    if (!blocked()) {
      (document.activeElement as HTMLElement | null)?.blur?.();
      followRadio();
      if (!st.devTouch) input.lock();
    }
  }

  // ---- message form -----------------------------------------------------
  function showForm(f: Form) {
    st.open = null;
    st.story = 'form';
    const values = { ...(f.values ?? {}) };
    const wrong = new Set(f.problems ?? []);
    const field = (d: FormField) => {
      let body;
      if (d.type === 'number' || d.type === 'text') {
        const numeric = d.type === 'number';
        // Plain text plus our own digit filter: no browser bubbles, no "1e" in the field.
        const inp = h('input', { type: 'text', class: numeric ? 'digits' : undefined, name: d.id, autocomplete: 'off', maxlength: numeric ? '3' : '60', inputmode: numeric ? 'numeric' : undefined });
        inp.value = String(values[d.id] ?? '');
        inp.addEventListener('input', () => { if (numeric) inp.value = inp.value.replace(/\D/g, ''); values[d.id] = inp.value; });
        const bump = (n: number) => btn(n < 0 ? '−' : '+', () => { inp.value = String(Math.max(d.min ?? 0, Math.min(d.max ?? 999, (Number(inp.value) || 0) + n))); values[d.id] = inp.value; });
        // Held down it counts on: twenty blankets are not twenty taps. The click at the end of a hold does not count.
        const hold = (b: HTMLElement) => {
          let t: ReturnType<typeof setTimeout> | undefined, counted = false;
          const again = () => { if (!b.isConnected || form.inert) return; counted = true; b.click(); t = setTimeout(again, 90); }, stop = () => clearTimeout(t);
          b.addEventListener('pointerdown', () => { stop(); counted = false; t = setTimeout(again, 450); });
          for (const e of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(e, stop);
          b.addEventListener('click', (e) => { if (counted && e.detail) { counted = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
          return b;
        };
        const minus = hold(bump(-1)); minus.setAttribute('aria-label', 'Eins weniger');
        const plus = hold(bump(1)); plus.setAttribute('aria-label', 'Eins mehr');
        body = numeric ? h('div', { class: 'number' }, minus, inp, plus) : inp;
        inp.setAttribute('aria-label', d.label);
      } else {
        body = h('div', { class: 'chips' }, (d.options ?? []).map((o) => {
          const inp = h('input', { type: 'radio', name: d.id, value: o.id });
          inp.checked = values[d.id] === o.id;
          inp.addEventListener('change', () => { values[d.id] = o.id; });
          return h('label', {}, inp, h('span', {}, o.label));
        }));
      }
      return h('fieldset', { class: wrong.has(d.id) ? 'wrong' : undefined }, h('legend', {}, d.label, h('small', {}, d.hint ?? '')), body);
    };
    const el = h('form', { class: 'box', novalidate: true, onsubmit: (e: SubmitEvent) => { e.preventDefault(); bus.emit('form:submit', { requestId: f.requestId, values: { ...values } }); } },
      h('header', {}, h('h2', {}, 'Meldung'), h('span', {}, f.title ?? '')),
      h('div', { class: 'scroll' },
        f.question && h('p', { class: 'question', role: 'alert' }, h('b', {}, 'Leitstelle fragt nach: '), f.question),
        h('div', { class: 'cols' },
          h('aside', {}, h('h3', {}, 'Deine Notizen'), f.facts?.length ? h('ul', {}, f.facts.map((t) => h('li', {}, t))) : h('p', {}, f.empty ?? 'Du hast noch nichts notiert.')),
          h('div', { class: 'fields' }, f.fields.map(field)))),
      h('footer', {}, h('p', {}, 'Dein Zettel für den Funk. Was fehlt, fragt die Leitstelle nach.'), h('button', { type: 'submit', class: 'primary' }, 'Meldung fertig')));
    form.replaceChildren(el);
    sync();
    if (!st.pause && !st.devTouch) (el.querySelector<HTMLInputElement>('.wrong input') ?? el.querySelector('input'))?.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
    if (f.question) el.querySelector('.wrong')?.scrollIntoView({ block: 'nearest' });
  }

  // ---- toasts, objective, status ------------------------------------------
  // One message at a time. What answers a key comes at once and takes the place of the one before; what can wait (weather, a greeting) comes when nobody speaks and nothing is looked for.
  let later: Later[] = []; const waits = new WeakMap<Element, Later>();
  const note = () => aside.nextElementSibling, quietNow = () => st.radio?.phase !== 'readback' && aside.hidden && seek.hidden && !note() && !blocked() && !(st.devTouch && !prompt.hidden);
  const twice = () => aside.classList.toggle('twice', !seek.hidden && asideName.textContent === seekName.textContent); // the panel already shows what he says
  /** Something more important begins: what can wait comes back later. */
  function putOff() { const t = note(), e = waits.get(t!); if (e) { if (e.left-- > 0) later.unshift(e); t!.remove(); } }
  /** wait: it can wait, for 14 s at most and once more after an interruption. when: only while this is true. e: an entry of `later`. */
  function toast(text: string, wait?: boolean, when?: () => boolean, e: Later | false | undefined = wait && { text, when, until: performance.now() + 14000, left: 1 }) {
    if (e && !quietNow()) { later.push(e); return; }
    while (note()) note()!.remove();
    const t = h('p', { class: 'toast' }, text); if (e) waits.set(t, e);
    toasts.append(t);
    setTimeout(() => t.remove(), 4200);
  }
  function nextToast() { later = later.filter((l) => l.until > performance.now() && (l.when?.() ?? true)); if (later.length && quietNow()) { const e = later.shift()!; toast(e.text, true, e.when, e); } }
  function setBattery(v: number) {
    batteryText.textContent = `${Math.round(v)} %`; battery.title = `Akku ${KIT[device ?? 'pmr'].short}`; battery.setAttribute('aria-label', `${battery.title}: ${Math.round(v)} %`);
    batteryFill.style.width = `${Math.max(0, Math.min(100, v))}%`;
    battery.classList.toggle('low', v < 25);
  }
  let wayKey = '';
  function renderWay() {
    const { player: p, target: t } = st;
    objWay.hidden = !t || !p;
    skipBtn.hidden = !st.way?.skip;
    if (!t || !p) return;
    const { turn, text } = wayWords(p, t, st.way, !prompt.hidden && !t.through), deg = Math.round(((turn - (p.heading ?? 0)) * 180) / Math.PI); // the arrow follows the walkable way, the words name the target
    const key = `${text}${deg}`;
    if (key === wayKey) return;
    wayKey = key;
    objDist.textContent = text;
    arrow.style.transform = `rotate(${deg}deg)`;
  }
  const drawMap = () => {
    const { player: p, target: t } = st, linked = !!options.linked?.();
    const text = p && `Du schaust nach ${compass(p.heading ?? 0)}en.${t ? ` ${wayWords(p, t, st.way).goal}` : ''} ${linked ? 'Mit Mesh kommst du über deinen Node zur Leitstelle.' : 'Zur Leitstelle ist der Berg im Weg.'}`;
    if (text && mapInfo.textContent !== text) mapInfo.textContent = text;
    map.draw({ player: p, target: t, node: st.node, path: t ? options.path?.() : null, distance: st.way?.length, linked });
  };

  // ---- commands from keyboard and gamepad -----------------------------------
  function command(...[name, arg]: Command) {
    switch (name) {
      case 'action': act(true); break;
      case 'release': act(false); break;
      case 'radio': if (!st.radioOpen) hints.did('radio'); toggleRadio(); break;
      case 'log': case 'map': toggle(name); break;
      case 'ptt': { if (arg && !st.devTouch && !st.free && !blocked()) input.lock(); // after the opening nobody has clicked into the picture yet
        const closed = arg && !st.radioOpen && !blocked(); if (closed) toggleRadio(true); if (!closed || ((canSend() || canCall()) && st.radio!.mode !== 'mesh')) press(arg); break; } // held on, the first press already talks; a text is read first
      case 'yes': case 'no': if (st.radioOpen && st.radio?.phase === 'readback' && !st.radio.busy) bus.emit('radio:readback', { ok: name === 'yes' }); else fumbled(); break;
      case 'skip': if (!blocked() && st.way?.skip) bus.emit('travel:skip', {}); else fumbled(); break;
      case 'modeStep': { const m = st.radio?.modes ?? [], mode = m[m.indexOf(st.radio?.mode!) + arg]; if (st.radioOpen && mode) bus.emit('radio:mode', { mode }); break; }
      case 'mode1': case 'mode2': case 'mode3': case 'mode4': case 'mode5': { const mode = st.radio?.modes?.[+name.at(-1)! - 1]; if (st.radioOpen && mode) bus.emit('radio:mode', { mode }); else if (st.radioOpen && !licensed()) needExam(); else fumbled(); break; }
      case 'unknown': fumbled(); break;
      case 'pointer': if (st.radioOpen && !blocked()) { st.free = true; input.unlock(); showNow(); } break; // a click with the radio in the hand: show me the mouse
      case 'steer': if (st.free) { st.free = false; showNow(); } break;
      case 'touchView': if (st.radioOpen && getComputedStyle(stick).display === 'none' && !st.radio?.busy && (st.radio?.phase ?? 'idle') === 'idle') toggleRadio(false); break; // held upright the radio covers the stick
      case 'lockLost': { // Esc, or another window. A moment later it is clear which one.
        if (performance.now() - escAt < 400) break;
        lostAt = performance.now();
        setTimeout(() => { if (blocked()) return; if (st.radioOpen && document.hasFocus()) toggleRadio(false); else setPause(true); }, 60);
        break;
      }
      case 'escape': {
        if (performance.now() - lostAt < 400) break; // some browsers report the same press twice
        escAt = performance.now();
        const sheet = [titleCredits, pauseCredits, endCredits].find((s) => !s.hidden && s.offsetParent !== null);
        if (sheet) sheet.querySelector<HTMLElement>('.close')!.click();
        else if (st.cinema) bus.emit('ui:skip', {});
        else if (st.title) { if (page !== 'home') { early = null; showLoading(); showPage('home'); } break; }
        else if (st.end) break;
        else if (st.pause) setPause(false);
        else if (st.open) toggle(st.open);
        else if (st.radioOpen && !st.story) toggleRadio(false);
        else setPause(true);
        break;
      }
      case 'focusClick': document.activeElement?.closest?.('.overlay, .three-days')?.contains(document.activeElement) ? (document.activeElement as HTMLElement).click() : st.cinema ? bus.emit('ui:skip', {}) : focusFirst(visibleOverlay()!); break;
      case 'focusMove': moveFocus(arg); break;
      case 'focusSide': { const e = document.activeElement as HTMLInputElement | null; if (e?.type !== 'range') { moveFocus(arg); break; } if (arg > 0) e.stepUp(); else e.stepDown(); e.dispatchEvent(new Event('input')); break; }
      case 'modalKey': return modalKey(arg);
      default:
    }
    return true;
  }
  function moveFocus(step: number) {
    const o = visibleOverlay();
    if (!o) return;
    const list = focusables([...o.querySelectorAll<HTMLElement>('.sheet')].find((s) => !s.hidden) ?? o);
    const i = list.indexOf(document.activeElement as HTMLInputElement);
    list[(i + step + list.length) % list.length]?.focus();
  }
  function modalKey(e: KeyboardEvent) {
    if (st.cinema) { if (!e.repeat && ['Space', 'Enter', 'KeyE'].includes(e.code)) bus.emit('ui:skip', {}); return true; }
    if (st.pause || st.title || st.end || st.last) return false;
    if (st.open && ((st.open === 'log' && e.code === 'KeyL') || (st.open === 'map' && e.code === 'KeyM'))) { if (!e.repeat) toggle(st.open); return true; }
    if (st.story !== 'dialog') return false;
    if (desk.key(e)) return true;
    if (e.code === 'KeyT' && say) { if (!e.repeat) press(true); return true; }
    if (e.repeat) return ['KeyE', 'Space', 'Enter'].includes(e.code);
    if (e.code === 'ArrowDown' || e.code === 'ArrowUp') { moveFocus(e.code === 'ArrowDown' ? 1 : -1); return true; }
    const t = talk!, last = t.i >= t.lines.length - 1;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    if (last && n && t.choices[+n - 1]) { choose(t.choices[+n - 1].id); return true; }
    if (['KeyE', 'Space', 'Enter'].includes(e.code)) {
      if (!last) advance();
      else if (document.activeElement?.closest?.('.choices')) (document.activeElement as HTMLElement).click();
      else if (t.choices.length === 1) choose(t.choices[0].id);
      return true;
    }
    return false;
  }

  // ---- hints ------------------------------------------------------------
  const hints = createHints({ learned: options.learned, save: options.saveLearned });
  hints.enabled = settings.hints;
  let looked = 0, was: Point | null = null, idle = 0, walked = 0, fumbles: number[] = [], hintAt = performance.now(), hintKey = '', escAt = -1e9, lostAt = -1e9;
  const coarse = matchMedia('(pointer: coarse)');
  const licensed = () => (st.radio?.modes ?? []).some((m) => m === 'vhf' || m === 'uhf');
  const fumbled = () => { fumbles.push(performance.now()); };
  const situation = (): Situation => {
    const r = st.radio;
    return { touch: st.devTouch, quiet: blocked() || !st.started || veil.classList.contains('on'), moving: input.moving, running: input.running, looked, idle, fumble: fumbles.length,
      locked: input.locked, free: st.free, pointer: !coarse.matches, prompt: !prompt.hidden && prompt.offsetParent !== null, hold: !!st.work, canCall: canCall(), target: !!st.target, way: st.target ? st.way?.length ?? 0 : 0, skip: !!st.way?.skip,
      radio: st.radioOpen, needed: !!r?.needed, canSend: canSend(), reply: !!r?.reply && canCall(), busy: !!r?.busy, phase: r?.phase ?? 'idle', mode: r?.mode, modes: r?.modes?.length ?? 0, quality: r?.quality ?? 0, licensed: licensed(), minimap: minimap.el.classList.contains('on'), covered: hint.classList.contains('covered') };
  };
  const withKeys = (text: string) => pieces(text).map((t, i) => (i % 2 ? h('kbd', {}, t) : t)).filter((t) => t !== '');
  function showNow() { now.replaceChildren(...nowLine(situation()).map((t) => h('span', {}, ...withKeys(t)))); }
  /** A hint gives way to everything else on the screen. */
  const covered = () => (st.devTouch && (note() || !aside.hidden || !seek.hidden)) || under(hint); // a phone has room for one message
  function under(el: Element) {
    const a = el.getBoundingClientRect();
    return ([...hud.children, ...toasts.children, radio.querySelector('.onward')] as HTMLElement[]).some((e) => {
      if (e === el || e === layer || e === marker || (el !== hint && (e === stick || e === hint)) || e.hidden || getComputedStyle(e).visibility === 'hidden') return false;
      const b = e.getBoundingClientRect();
      return b.width > 8 && b.height > 8 && b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top;
    });
  }
  function renderHints() {
    const t = performance.now(), dt = (t - hintAt) / 1000;
    if (dt < 0.2) return;
    hintAt = t; nextToast();
    fumbles = fumbles.filter((f) => t - f < 5000);
    idle = input.moving || looked ? 0 : idle + Math.min(dt, 1);
    const c = situation(), p = st.player;
    c.back = input.backwards; c.stuck = !!p && !!was && Math.hypot(p.x - was.x, p.z - was.z) < 0.5 * Math.min(dt, 1); was = p && { x: p.x, z: p.z };
    looked = 0;
    // Nothing to send and off you go: the radio puts itself away.
    walked = st.radioOpen && c.moving && !c.quiet && !c.canSend && !c.busy && c.phase === 'idle' ? walked + Math.min(dt, 1) : 0;
    const id = hints.update(Math.min(dt, 1), c), text = id ? hintText(id, c) : '';
    for (const [k, on] of Object.entries(hints.marks(Math.min(dt, 1), c)) as ['walk' | 'look', boolean][]) { marks[k].hidden = !on; if (on) marks[k].classList.toggle('covered', under(marks[k])); }
    if (walked > 4) toggleRadio(false);
    if (text !== hintKey) { hintKey = text; hint.hidden = !text; hint.dataset.id = id ?? ''; if (text) hint.replaceChildren(...withKeys(text)); }
    if (text) hint.classList.toggle('covered', !!covered());
  }
  for (const t of ['ui:start', 'ui:restart'] as const) on(t, () => hints.begin());
  on('input:look', ({ dx, dy }) => { looked += Math.abs(dx) + Math.abs(dy); });
  on('input:action', () => { if (!prompt.hidden) hints.did('act'); else fumbled(); });
  on('radio:mode', () => hints.did('device'));
  on('radio:send', () => { hints.did('talk'); if (st.radio?.phase === 'message') hints.did('message'); });
  on('radio:readback', () => hints.did('readback'));
  on('radio:call', () => hints.did('talk'));
  on('travel:skip', () => hints.did('skip'));
  on('radio:denied', () => hints.call('licence')); // somebody without a licence reaches for an amateur set

  const input = createInput({
    bus, layer, map: minimap.el, stick, knob, blocked, command, wanted: () => !st.free,
    middle() { const r = st.radioOpen ? radio.getBoundingClientRect().left : 0; return (r > 0 ? r : innerWidth) / 2; }, // beside the radio both thumbs still find their half
    onDevice(kind) { st.devTouch = kind === 'touch'; root.classList.toggle('touch', st.devTouch); },
  });
  root.classList.toggle('touch', st.devTouch);
  const hide = () => { if (document.hidden && st.started && !st.pause && !st.end) setPause(true); };
  const resize = () => { if (st.open === 'map') drawMap(); };
  root.addEventListener('pointerdown', () => { if (st.started && !st.title && !st.pause && !st.end) stayAwake(true); }, true);
  document.addEventListener('visibilitychange', hide);
  window.addEventListener('resize', resize);
  offs.push(() => { document.removeEventListener('visibilitychange', hide); window.removeEventListener('resize', resize); });

  // ---- bus --------------------------------------------------------------
  on('objective', (o) => { objText.textContent = o.text; st.target = o.target ?? null; objective.hidden = false; wayKey = ''; renderWay(); });
  on('dialog', showDialog); if (DAY3) on('day3:page', ({ asks }) => { st.last = asks || st.last > 1 ? 2 : 1; if (st.open) st.open = null; sync(); });
  on('dialog:close', () => { if (st.story === 'dialog') endStory(); });
  on('form:open', showForm);
  on('form:submit', () => { if (st.story === 'form') endStory(); });
  on('radio:state', (r) => {
    st.radio = r;
    renderRadio();
    if (!blocked()) followRadio();
  });
  on('log:reset', () => { logList.replaceChildren(); logEmpty.hidden = false; st.end = false; sync(); });
  on('log:add', (e) => {
    logEmpty.hidden = true;
    logList.append(h('li', {}, h('time', {}, e.time), h('div', {}, h('b', {}, `${e.from} an ${e.to}`), h('p', {}, e.text)), h('span', { class: 'state' }, e.status)));
  });
  on('toast', (t) => toast(t.text, t.wait, t.when));
  on('aside', (a) => { aside.hidden = !a.text; if (!a.text) return; asideName.textContent = a.speaker ?? ''; asideText.textContent = a.text; aside.classList.toggle('told', !a.speaker); heard.hidden = !a.signal; twice(); putOff(); });
  on('aside:signal', ({ quality }) => { [...heard.children].forEach((b, i) => b.classList.toggle('on', i < Math.max(1, Math.round(quality * 5)))); });
  on('seek', (d) => {
    if (d && seek.hidden && d.kind === 'voice' && st.radioOpen && !canSend() && !st.radio?.busy) toggleRadio(false); // hands free and off you go
    if (seek.hidden !== !d) seek.hidden = !d; if (!d) return; seek.dataset.kind = d.kind; root.classList.toggle('seeking', true);
    if (seekName.textContent !== d.title) seekName.textContent = d.title; if (seekText.textContent !== d.text) seekText.textContent = d.text; seekBars.forEach((b, i) => b.classList.toggle('on', i < Math.round(d.quality * 10))); twice(); putOff(); seek.classList.toggle('good', d.quality >= 0.7);
  });
  on('seek', (d) => { if (!d) { root.classList.remove('seeking'); twice(); } });
  on('work', (d) => {
    if (!d && !st.work) return; if (!!d !== !!st.work) { prompt.classList.toggle('work', !!d); promptHold.hidden = !d; actionBtn.firstElementChild!.textContent = d ? 'Halten' : 'Aktion'; if (!d) prompt.classList.remove('urgent', 'held'); } st.work = d;
    if (d) { root.style.setProperty('--work', d.k.toFixed(3)); prompt.classList.toggle('urgent', d.urgent); prompt.classList.toggle('held', d.held); }
  });
  on('clock', (c) => { clock.textContent = c.text; });
  if (DAY3) on('day3:credits', ({ into }) => showCredits(into));
  on('temperature', (t) => { temp.textContent = t.text; temp.title = t.label; temp.setAttribute('aria-label', `${t.label}, ${t.text}`); });
  on('prompt', (p) => { if (p?.text && st.devTouch) putOff(); if (p?.id === 'kogel' && st.devTouch && st.radioOpen) toggleRadio(false); // the button lies under the radio
    prompt.hidden = !p?.text; promptText.textContent = p?.text ?? ''; actionBtn.classList.toggle('ready', !!p?.text); });
  on('node:placed', (n) => { st.node = { x: n.x, z: n.z }; });
  on('end', ({ summary: s }) => {
    const evening = options.evening?.(s), keepsake = evening && createKeepsake({ evening, map: mapData, name: options.name! }); // what the player may keep
    Object.assign(st, { end: true, story: null, open: null });
    endBox.replaceChildren(...endPage(s, options.next?.() ?? { season: 'summer', untried: [] }, {
      season(id) { showPage('setup', false); setSettings({ season: id, weather: weatherChoices(id).some(([w]) => w === settings.weather) ? settings.weather : LIVE }); }, // loads the city anew and comes back on the page to start from
      operator(id) { setSettings({ operator: id }); restart(); },
      ...(DAY2 ? { second: () => toDay(2) } : {}), again: restart, credits: () => showCredits(endCredits),
      ways: keepsake?.ways, teaser: keepsake && keepsake.teaser(() => showSheet(endCredits, TEXT.heading, keepsake.sheet)), collection: options.collection && (() => showSheet(endCredits, TEXT.collection, () => collectionList(options.collection!()))),
    }));
    sync();
    focusFirst(end);
  });

  const ui = {
    root,
    /** Call once per frame (or less): player = {x, z, heading}; heading in radians, 0 = north, clockwise. */
    update({ player, way, marker: m, clock: c, battery: b, indoors }: { player?: State['player']; way?: Way | null; marker?: { x: number; y: number } | null; clock?: string; battery?: number; indoors?: boolean } = {}) {
      if (way !== undefined) st.way = way;
      if (m !== undefined) { marker.hidden = !m || blocked(); if (m) marker.style.transform = `translate(${m.x.toFixed(1)}px, ${m.y.toFixed(1)}px)`; }
      if (player) { st.player = player; renderWay(); if (st.open === 'map') drawMap(); minimap.update({ player, target: st.target, node: st.node, ready: st.started && !st.title && !st.cinema, show: settings.minimap && !blocked() && !indoors }); }
      if (c !== undefined) clock.textContent = c;
      if (b !== undefined) setBattery(b);
      renderHints();
    },
    /** Ground, streets and houses, see sheet.ts; all optional */
    setMapData(d: DeskData) { mapData = d; map.setData(d); minimap.setData(d); desk.setData(d); },
    desk,
    get target() { return st.target; },
    cinema: {
      /** kind: 'opening' or 'closing', for the style. */
      begin(kind = 'opening') { toggleRadio(false); cinema.className = `cinema dark ${kind}`; caption.className = 'caption'; bigTitle.classList.remove('on'); showCinema(true); },
      black(on?: boolean) { cinema.classList.toggle('dark', on); },
      caption(text?: string | null, small?: string | null, cls = '') { if (text) { capText.textContent = text; capSmall.textContent = small ?? ''; } if (text) caption.className = `caption on ${cls}`; else caption.classList.remove('on'); },
      title(on?: boolean) { bigTitle.classList.toggle('on', on); },
      hold(on: boolean) { if (holdText.hidden === on) holdText.hidden = !on; },
      end() { showCinema(false); },
    },
    /** 0..1: the edge of the picture gets dark when it is tight. */
    tense(v: number) { const k = Math.max(0, v - 0.5) * 2; if (strain.hidden !== k < 0.02) strain.hidden = k < 0.02; if (k >= 0.02) strain.style.opacity = (k * 0.85).toFixed(2); },
    beat() { strain.animate?.([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); },
    /** Black screen with a line of text while the player is moved; `change` runs in the dark. */
    fade(text: string | null, change: () => void) {
      veil.textContent = text; veil.classList.add('on'); input.reset();
      setTimeout(() => { change(); setTimeout(() => veil.classList.remove('on'), 900); }, 450);
    },
    /** progress 0..1: before 1 a start waits for the world. With text the loading has failed, the text says why. */
    setLoading(progress: number, text?: string) {
      loading = { on: progress < 1, done: progress }; startBtn.disabled = continueBtn.disabled = !!text; if (text) early = null;
      showLoading(text); if (!loading.on && early !== null && st.title) { const resume = early; early = null; begin(resume); }
    },
    /** Begins by itself as soon as the world stands: day three after day two. Nobody has touched this page yet, so the first touch asks for the whole screen and for the sound. A finger counts when it is lifted. */
    ...(DAY3 ? { startSoon() { early = false; showLoading(); root.addEventListener('pointerup', () => { fullScreen(); bus.emit('ui:awake', {}); }, { once: true, capture: true }); } } : {}),
    /** The sound is asleep until the next touch: say so. */
    soundWaits(on: boolean) { putSoundHint(); soundHint.hidden = !on; },
    setCanContinue(v: boolean) { continueBtn.hidden = !v; newBtn.classList.toggle('primary', !v); },
    showTitle() { clearGame(); st.title = true; st.started = false; sync(); showPage('home'); },
    get titlePage() { return page; },
    get blocked() { return blocked(); },
    /** Nothing moves that anybody looks at: five pictures a second are enough. */
    get still() { return st.pause || st.open === 'map'; },
    dispose() { stayAwake(false); input.dispose(); minimap.dispose(); desk.dispose(); cover?.dispose(); press(false); offs.forEach((f) => f()); root.remove(); },
  };
  ui.setCanContinue(!!options.canContinue);
  { let was = 'home'; try { was = sessionStorage.getItem(`${SHELF}page`) ?? 'home'; } catch { /* private window */ } showPage(pages[was as Page] ? was as Page : 'home', false); }
  for (const type of ['pointerdown', 'keydown'] as const) title.addEventListener(type, () => bus.emit('ui:awake', {}), { once: true });
  setBattery(100);
  renderSettings();
  sync();
  focusFirst(title);
  return ui;
}
