import { js8, rtty } from '../radio/modes.ts';
import type { Bus } from '../core/bus.ts';
import type { Sound } from './audio.ts';
// Maps story events to sounds, so neither the story nor the UI knows about audio.
export function createRadioSound(bus: Bus, audio: Sound) {
  let busy = false, listening = false, mode = 'pmr', timer: ReturnType<typeof setTimeout> | number = 0, acked = -1e9;
  const hiss = (q: number, ms: number) => { clearTimeout(timer); audio.setNoise(q); timer = setTimeout(() => audio.squelch(), ms); };
  bus.on('radio:ptt', ({ on }) => audio.ptt(on));
  bus.on('speech:on', ({ on }) => audio.mute(on)); bus.on('speech:heard', () => audio.mute(false)); // the player's own microphone is open
  bus.on('radio:state', (r) => {
    mode = r.mode;
    if (r.busy && !busy && mode === 'mesh') audio.beep('send');
    if (!r.busy && busy && mode !== 'mesh' && r.phase !== 'idle') hiss(r.quality, 250);
    if (r.listening && !listening && mode !== 'mesh') audio.setNoise(Math.min(0.5, r.quality)); // the key is up, and everybody holds his breath
    if (!r.listening && listening && mode !== 'mesh') audio.squelch();
    if (!r.busy && busy && mode !== 'mesh' && r.phase === 'idle') hiss(r.ears?.[0]?.quality ?? r.quality, 350); // a call without a message
    busy = r.busy; listening = !!r.listening;
  });
  bus.on('station:signal', ({ signal, morse, screen, image }) => { if (!image) audio.signal(signal, morse, screen ? (signal === 'rtty' ? rtty(screen).tones : signal === 'js8' ? js8(screen).tones : null) : null); });
  bus.on('desk:sound', ({ signal, tones }) => audio.signal(signal, null, tones)); // the screen of the desk makes a picture or a position heard
  bus.on('mesh:retry', () => setTimeout(() => audio.beep('send'), 1900));
  bus.on('aside', (a) => { if (a.text && a.tone) audio.beep(a.tone); });
  for (const type of ['dialog', 'dialog:close', 'log:reset', 'ui:pause'] as const) bus.on(type, () => audio.signal(null));
  bus.on('dialog:line', ({ role }) => { if (role === 'mesh') setTimeout(() => audio.beep('message'), Math.max(0, acked + 700 - performance.now())); }); // a text comes in, after the tone of the acknowledgement
  bus.on('door:knock', () => audio.knock());
  bus.on('log:add', (e) => {
    if (e.status === 'keine Antwort') { if (mode !== 'mesh') hiss(0, 1200); else audio.beep('error'); }
    if (e.status === 'bestätigt' || e.status === 'verbunden') { audio.beep('ack'); acked = performance.now(); }
  });
}
