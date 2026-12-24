// Maps story events to sounds, so neither the story nor the UI knows about audio.
export function createRadioSound(bus, audio) {
  let busy = false, mode = 'pmr', timer = 0;
  const hiss = (q, ms) => { clearTimeout(timer); audio.setNoise(q); timer = setTimeout(() => audio.squelch(), ms); };
  bus.on('radio:ptt', ({ on }) => audio.ptt(on));
  bus.on('radio:state', (r) => {
    mode = r.mode;
    if (r.busy && !busy && mode === 'mesh') audio.beep('send');
    if (!r.busy && busy && mode === 'pmr' && r.phase !== 'idle') hiss(r.quality, 250);
    busy = r.busy;
  });
  bus.on('log:add', (e) => {
    if (e.status === 'keine Antwort') { if (mode === 'pmr') hiss(0, 1200); else audio.beep('error'); }
    if (e.status === 'bestätigt' || e.status === 'verbunden') audio.beep('ack');
  });
  // Somebody calls on the radio: the squelch opens briefly. The words are on screen.
  bus.on('dialog', (d) => { if (['mentor', 'dispatch', 'leitstelle'].includes(d.role)) hiss(0.9, 150); });
}
