// Maps story events to sounds, so neither the story nor the UI knows about audio.
export function createRadioSound(bus, audio) {
  let busy = false, mode = 'pmr', timer = 0;
  const hiss = (q, ms) => { clearTimeout(timer); audio.setNoise(q); timer = setTimeout(() => audio.squelch(), ms); };
  bus.on('radio:ptt', ({ on }) => audio.ptt(on));
  bus.on('radio:state', (r) => {
    mode = r.mode;
    if (r.busy && !busy && mode === 'mesh') audio.beep('send');
    if (!r.busy && busy && mode === 'pmr' && r.phase !== 'idle') { hiss(r.quality, 1700); audio.voice(1.5, { pitch: 118 }); }
    busy = r.busy;
  });
  bus.on('log:add', (e) => {
    if (e.status === 'keine Antwort') { if (mode === 'pmr') hiss(0, 2600); else audio.beep('error'); }
    if (e.status === 'bestätigt' || e.status === 'verbunden') audio.beep('ack');
  });
  bus.on('dialog', (d) => { if (d.role === 'mentor' || d.role === 'dispatch' || d.role === 'leitstelle') { hiss(0.9, 1500); audio.voice(1.3, { pitch: d.role === 'mentor' ? 178 : 122 }); } });
}
