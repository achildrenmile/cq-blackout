// Touch, mouse, keyboard and gamepad -> input events on the bus.
// While `blocked()` is true nothing moves, and typing in a field never reaches the game.
import type { Bus } from '../core/bus.ts';
import { LANG } from '../core/lang.ts';
type Plain = 'action' | 'release' | 'skip' | 'yes' | 'no' | 'radio' | 'log' | 'map' | 'mode1' | 'mode2' | 'mode3' | 'mode4' | 'mode5' | 'unknown' | 'pointer' | 'steer' | 'touchView' | 'lockLost' | 'escape' | 'focusClick';
/** What a key asks the interface to do, see command() in ui.ts. ptt: pressed or let go; modeStep, focusMove, focusSide: one step on (1) or back (-1). */
export type Command = [name: Plain, down?: boolean] | [name: 'ptt', down: boolean] | [name: 'modeStep' | 'focusMove' | 'focusSide', step: number] | [name: 'modalKey', e: KeyboardEvent];
type Options = {
  bus: Bus; layer: HTMLElement; map?: HTMLElement | null; stick: HTMLElement; knob: HTMLElement; blocked(): boolean; command(...what: Command): boolean; onDevice(kind: 'keys' | 'touch'): void;
  /** May the mouse be taken? middle(): left of it a finger walks. */
  wanted?(): boolean; middle?(): number;
};
/** A finger or the mouse that is down. */
type Finger = { id: number; x: number; y: number; finger: boolean; at: number; speed: number };
type Listen = {
  <K extends keyof WindowEventMap>(el: Window, type: K, fn: (e: WindowEventMap[K]) => void): void;
  <K extends keyof DocumentEventMap>(el: Document, type: K, fn: (e: DocumentEventMap[K]) => void): void;
  <K extends keyof HTMLElementEventMap>(el: HTMLElement, type: K, fn: (e: HTMLElementEventMap[K]) => void): void;
  (el: Document, type: 'gesturestart' /* only Safari has it */, fn: (e: Event) => void): void;
};
const KEYS: Partial<Record<string, [number, number]>> = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const STICK = 52, YES = 'y'; // J for ja; in the other languages the key with the Y on it, wherever it is
/** How much a finger turns the view, compared with the mouse. Slow: always the same, for looking closely. Fast: one swipe of a thumb is half a turn, also on a small screen. speed: px per ms */
export function fingerGain(speed: number, width: number) {
  const k = Math.min(1, Math.max(0, (speed - 0.1) / 0.5));
  return 2.2 + (6 * Math.min(1.5, Math.max(0.8, 844 / width)) - 2.2) * k * k * (3 - 2 * k);
}
const isField = (el: EventTarget | null) => !!(el as Partial<Element> | null)?.closest?.('input, textarea, select, [contenteditable]');

export function createInput({ bus, layer, map, stick, knob, blocked, command, onDevice, wanted = () => true, middle = () => layer.getBoundingClientRect().width / 2 }: Options) {
  const down = new Set<string>();
  const off: (() => void)[] = [];
  const listen: Listen = (el: EventTarget, type: string, fn: (e: never) => void, opt?: AddEventListenerOptions) => { el.addEventListener(type, fn as EventListener, opt); off.push(() => el.removeEventListener(type, fn as EventListener, opt)); };
  const vec: Record<'stick' | 'pad', number[]> = { stick: [0, 0], pad: [0, 0] };
  let sent = '0,0';
  let run = false;
  let runTouch = false;
  let runPad = false;
  let stickPointer: Finger | null = null;
  let lookPointer: Finger | null = null;
  let releasing = false;

  function flush() {
    let x = vec.stick[0] + vec.pad[0];
    let y = vec.stick[1] + vec.pad[1];
    for (const code of down) if (KEYS[code]) { x += KEYS[code][0]; y += KEYS[code][1]; }
    if (blocked()) x = y = 0;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    const key = `${x.toFixed(3)},${y.toFixed(3)}`;
    if (key !== sent) { sent = key; bus.emit('input:move', { x: x || 0, y: y || 0 }); }
    const on = !blocked() && (down.has('ShiftLeft') || down.has('ShiftRight') || runTouch || runPad);
    if (on !== run) { run = on; bus.emit('input:run', { on }); }
  }
  function resetStick() {
    stickPointer = null;
    vec.stick = [0, 0];
    runTouch = false;
    stick.style.removeProperty('left');
    stick.style.removeProperty('top');
    stick.classList.remove('active');
    knob.style.transform = '';
  }
  function reset() { down.clear(); resetStick(); lookPointer = null; vec.pad = [0, 0]; runPad = false; command('ptt', false); command('release'); flush(); }

  // ---- keyboard ----
  listen(window, 'keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Escape') { if (!e.repeat) command('escape'); return; }
    if (isField(e.target)) return;
    if (blocked()) { if (command('modalKey', e)) e.preventDefault(); return; }
    if (KEYS[e.code] || e.code.startsWith('Shift')) { onDevice('keys'); down.add(e.code); e.preventDefault(); flush(); if (!e.repeat && KEYS[e.code]) steer(); return; }
    if ((e.code === 'Space' || e.code === 'Enter') && (e.target as Element).closest?.('button')) return; // the focused button handles it
    const cmd = ({ KeyE: 'action', KeyF: 'action', KeyG: 'skip', KeyJ: 'yes', [YES]: 'yes', KeyN: 'no', KeyR: 'radio', KeyL: 'log', KeyM: 'map', KeyT: 'ptt', Space: 'ptt', Digit1: 'mode1', Digit2: 'mode2', Digit3: 'mode3', Digit4: 'mode4', Digit5: 'mode5' } as Partial<Record<string, Plain | 'ptt'>>)[e.key === 'y' && LANG !== 'de' ? YES : e.code];
    if (!cmd) { if (e.key.length === 1 && !e.repeat) command('unknown'); return; }
    e.preventDefault();
    if (!e.repeat) command(cmd, true);
  });
  listen(window, 'keyup', (e) => {
    if (e.code === 'KeyT' || e.code === 'Space') command('ptt', false);
    if (e.code === 'KeyE' || e.code === 'KeyF') command('release');
    if (down.delete(e.code)) flush();
  });
  listen(window, 'blur', reset);
  listen(document, 'gesturestart', (e) => e.preventDefault()); // iOS: two thumbs are not a pinch

  // ---- mouse and touch ----
  const locked = () => document.pointerLockElement === layer;
  let again: ReturnType<typeof setTimeout> | undefined;
  function lock(retried = false) {
    if (locked() || !layer.requestPointerLock || matchMedia('(pointer: coarse)').matches) return;
    clearTimeout(again);
    // Browsers refuse a new lock for about a second after Esc: try once more, dragging works meanwhile.
    const retry = () => { if (!retried) again = setTimeout(() => { if (!blocked() && wanted()) lock(true); }, 1400); };
    try { layer.requestPointerLock()?.catch?.(retry); } catch { /* dragging still works */ }
  }
  /** Back to walking: from here on the mouse looks around again. */
  function steer() { if (locked() || lookPointer) return; command('steer'); lock(); }
  function unlock() { clearTimeout(again); if (locked()) { releasing = true; document.exitPointerLock(); } }
  listen(document, 'pointerlockchange', () => {
    if (locked()) { if (blocked()) unlock(); else command('steer'); return; }
    if (!releasing) command('lockLost');
    releasing = false;
  });
  listen(document, 'mousemove', (e) => { if (locked() && !blocked()) bus.emit('input:look', { dx: e.movementX, dy: e.movementY }); });

  listen(layer, 'pointerdown', (e) => {
    if (blocked()) return;
    if (e.pointerType === 'mouse') { onDevice('keys'); if (locked()) { if (!e.button) command('pointer'); return; } steer(); } else { onDevice('touch'); command('touchView'); }
    e.preventDefault();
    try { layer.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    const point = { id: e.pointerId, x: e.clientX, y: e.clientY, finger: e.pointerType !== 'mouse', at: e.timeStamp, speed: 0 };
    if (point.finger && e.clientX < middle()) {
      if (stickPointer) return;
      stickPointer = point;
      stick.style.left = `${e.clientX}px`;
      stick.style.top = `${e.clientY}px`;
      stick.classList.add('active');
    } else if (!lookPointer || point.finger) lookPointer = point; // the newest finger counts: one whose end got lost must not block the view
  });
  // A swipe may begin on the small map as well, a tap there still opens it.
  if (map) listen(map, 'pointerdown', (e) => { if (!blocked() && e.pointerType !== 'mouse') lookPointer = { id: e.pointerId, x: e.clientX, y: e.clientY, finger: true, at: e.timeStamp, speed: 0 }; });
  const drag = (e: PointerEvent) => {
    if (stickPointer?.id === e.pointerId) {
      let x = (e.clientX - stickPointer.x) / STICK;
      let y = (e.clientY - stickPointer.y) / STICK;
      const len = Math.hypot(x, y);
      runTouch = len > 1.35; // pushing past the rim runs
      if (len > 1) { x /= len; y /= len; }
      vec.stick = len < 0.12 ? [0, 0] : [x, -y];
      knob.style.transform = `translate(${x * STICK}px, ${y * STICK}px)`;
      flush();
    } else if (lookPointer?.id === e.pointerId && !locked() && !blocked()) {
      const p = lookPointer, dx = e.clientX - p.x, dy = e.clientY - p.y, ms = Math.max(4, e.timeStamp - p.at);
      p.speed += (Math.abs(dx) / ms - p.speed) * (1 - Math.exp(-ms / 40)); p.at = e.timeStamp;
      bus.emit('input:look', p.finger ? { dx: dx * fingerGain(p.speed, innerWidth), dy: dy * 2.2 } : { dx, dy });
      lookPointer.x = e.clientX;
      lookPointer.y = e.clientY;
    }
  };
  const release = (e: PointerEvent) => {
    if (stickPointer?.id === e.pointerId) { resetStick(); flush(); }
    if (lookPointer?.id === e.pointerId) lookPointer = null;
  };
  for (const el of map ? [layer, map] : [layer]) { listen(el, 'pointermove', drag); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) listen(el, t, release); }
  listen(layer, 'contextmenu', (e) => e.preventDefault());

  // ---- gamepad (standard mapping), polled only while one is connected ----
  let before: boolean[] = [];
  let raf = 0;
  let last = 0;
  const PAD: Partial<Record<number, Plain>> = { 2: 'radio', 3: 'map', 8: 'log', 9: 'escape' };
  function poll(t: number) {
    raf = 0;
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected);
    if (!pad) { vec.pad = [0, 0]; flush(); return; }
    raf = requestAnimationFrame(poll);
    const dt = Math.min(0.05, (t - last) / 1000 || 0.016);
    last = t;
    const axis = (i: number) => (Math.abs(pad.axes[i] ?? 0) > 0.15 ? pad.axes[i] : 0);
    vec.pad = [axis(0), -axis(1)];
    const now = pad.buttons.map((b) => b.pressed);
    runPad = !!now[10] || !!now[4];
    flush();
    if (!blocked() && (axis(2) || axis(3))) bus.emit('input:look', { dx: axis(2) * 900 * dt, dy: axis(3) * 650 * dt });
    now.forEach((on, i) => {
      if (on === !!before[i]) return;
      if (i === 7) { command('ptt', on); return; }
      if (i === 0 && !on) command('release');
      if (!on) return;
      if (blocked()) {
        if (i === 9 || i === 1) command('escape');
        else if (i === 0) command('focusClick');
        else if (i >= 14) command('focusSide', i === 14 ? -1 : 1); // on a slider: quieter, louder
        else if (i >= 12) command('focusMove', i === 12 ? -1 : 1);
      } else if (i === 0) command('action', true);
      else if (i === 14) command('modeStep', -1);
      else if (i === 15) command('modeStep', 1);
      else if (PAD[i]) command(PAD[i], true);
    });
    before = now;
  }
  const wake = () => { if (!raf) raf = requestAnimationFrame(poll); };
  listen(window, 'gamepadconnected', wake);
  if ([...(navigator.getGamepads?.() ?? [])].some(Boolean)) wake();

  return { get moving() { return sent !== '0,0' && sent !== '0.000,0.000'; }, get backwards() { return +sent.split(',')[1] < -0.3; }, get running() { return run; }, get locked() { return locked(); }, reset, lock: () => lock(), unlock, flush, dispose() { cancelAnimationFrame(raf); unlock(); off.forEach((f) => f()); } };
}
