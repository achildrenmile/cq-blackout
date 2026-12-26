import { CONTACTS, GROUPS, forecast } from '../story/station.js';
import { CALLS } from '../radio/callsigns.js';
import { WEATHER, climate } from '../core/climate.js';
// The amateur radio station at the radio desk: a tree of dialogs. Only for players with a licence, and never in a thunderstorm.
const BACK = { id: 'back', label: 'Zurück' }, END = { id: 'end', label: 'Funkgerät weglegen' }, LEAVE = { id: 'leave', label: 'Abbrechen' }, WHO = 'Amateurfunkstation';
export function createStation({ bus, story, weather, air }) {
  const done = new Set(); let ask = null;
  const storm = () => air.thunder > 0.3, tick = (id, label) => ({ id, label: done.has(id) ? `${label} ✓` : label });
  for (const t of ['log:reset', 'ui:restart']) bus.on(t, () => done.clear());
  function unplugged() { ask(WHO, 'notice', ['Draußen blitzt es. Die Antennen sind abgesteckt und geerdet, so wie es sich gehört.', 'Sobald das Gewitter durch ist, geht es weiter.'], [END], () => {}); }
  function menu() {
    if (storm()) return unplugged();
    ask(WHO, 'notice', [`Kein Handynetz, kein Internet, aber Antennen am Dach. Hier meldest du dich mit dem Rufzeichen vom Leuchtturm, ${CALLS.mitte}. Wie willst du funken?`], [...GROUPS.map((g) => ({ id: g.id, label: g.label })), END], (id) => { const g = GROUPS.find((e) => e.id === id); if (g) group(g); });
  }
  function group(g) {
    if (g.contacts.length === 1) return call(g.contacts[0], menu);
    ask(WHO, 'notice', [`${g.label}: Wen rufst du?`], [...g.contacts.map((id) => tick(id, CONTACTS[id].label)), BACK], (id) => (CONTACTS[id] ? call(id, () => group(g)) : menu()));
  }
  // One exchange, turn by turn. Lines may bring their own signal; the ones after the first start when they are shown.
  const receive = (l) => { if (l?.signal) bus.emit('station:signal', { signal: l.signal, morse: l.morse }); }; let turn = null;
  bus.on('dialog:line', ({ text }) => { const i = turn?.lines.findIndex((l) => l.text === text) ?? -1; if (i > 0) receive(turn.lines[i]); });
  bus.on('dialog:close', () => { turn = null; });
  function call(id, after, k = 0) {
    if (storm()) return unplugged();
    const c = CONTACTS[id], t = c.turns[k], last = k === c.turns.length - 1, heard = k && !t.quiet, lines = t.lines.map((l) => l.text);
    if (t.forecast) lines.push(forecast({ label: weather.label, temperature: weather.temperature, next: Object.keys(WEATHER[climate.season][weather.state].next).map((n) => WEATHER[climate.season][n].label) }));
    if (last) { done.add(id); story.contact(id, c.speaker, c.note); }
    const choices = last ? [{ id: 'next', label: 'Weiter' }] : [...t.options.map(({ id: o, label }) => ({ id: o, label })), LEAVE];
    const show = (text) => ask(heard ? c.speaker : c.label, heard ? 'radio' : 'notice', text, choices, (pick) => {
      const o = last ? null : t.options.find((e) => e.id === pick);
      if (last || !o) after(); else if (o.wrong) { show([o.wrong]); receive(t.lines.find((l) => l.morse)); } else call(id, after, k + 1);
    });
    turn = t; show(lines); turn = t; receive(t.lines[0]); // after the dialog: a new one stops the old signal
  }
  return { label: () => (story.operator === 'ham' ? 'Amateurfunkstation benutzen' : null), open(f) { ask = f; menu(); }, restore(ids) { ids.forEach((id) => done.add(id)); } };
}
