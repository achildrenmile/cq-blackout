import { js8, rtty } from '../radio/modes.js';
// Maps story events to sounds, so neither the story nor the UI knows about audio.
export function createRadioSound(bus, audio) {
  let busy = false, mode = 'pmr', timer = 0, acked = -1e9;
  const hiss = (q, ms) => { clearTimeout(timer); audio.setNoise(q); timer = setTimeout(() => audio.squelch(), ms); };
  bus.on('radio:ptt', ({ on }) => audio.ptt(on));
  bus.on('radio:state', (r) => {
    mode = r.mode;
    if (r.busy && !busy && mode === 'mesh') audio.beep('send');
    if (!r.busy && busy && mode !== 'mesh' && r.phase !== 'idle') hiss(r.quality, 250);
    busy = r.busy;
  });
  bus.on('station:signal', ({ signal, morse, screen, image }) => { if (!image) audio.signal(signal, morse, screen && (signal === 'rtty' ? rtty(screen).tones : signal === 'js8' ? js8(screen).tones : null)); });
  bus.on('desk:sound', ({ signal, tones }) => audio.signal(signal, null, tones)); // the screen of the desk makes a picture or a position heard
  for (const type of ['dialog', 'dialog:close', 'log:reset', 'ui:pause']) bus.on(type, () => audio.signal(null));
  bus.on('dialog:line', ({ role }) => { if (role === 'mesh') setTimeout(() => audio.beep('message'), Math.max(0, acked + 700 - performance.now())); }); // a text comes in, after the tone of the acknowledgement
  bus.on('door:knock', () => audio.knock());
  bus.on('log:add', (e) => {
    if (e.status === 'keine Antwort') { if (mode !== 'mesh') hiss(0, 1200); else audio.beep('error'); }
    if (e.status === 'bestätigt' || e.status === 'verbunden') { audio.beep('ack'); acked = performance.now(); }
  });
}
