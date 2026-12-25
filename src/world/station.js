import { CONTACTS, GROUPS, forecast } from '../story/station.js';
import { WEATHER, climate } from '../core/climate.js';
// The amateur radio station at the radio desk: a tree of dialogs. Only for players with a licence, and never in a thunderstorm.
const BACK = { id: 'back', label: 'Zurück' }, END = { id: 'end', label: 'Funkgerät weglegen' }, WHO = 'Amateurfunkstation';
export function createStation({ bus, story, weather, air }) {
  const done = new Set(); let ask = null;
  const storm = () => air.thunder > 0.3, tick = (id, label) => ({ id, label: done.has(id) ? `${label} ✓` : label });
  for (const t of ['log:reset', 'ui:restart']) bus.on(t, () => done.clear());
  function unplugged() { ask(WHO, 'notice', ['Draußen blitzt es. Die Antennen sind abgesteckt und geerdet, so wie es sich gehört.', 'Sobald das Gewitter durch ist, geht es weiter.'], [END], () => {}); }
  function menu() {
    if (storm()) return unplugged();
    ask(WHO, 'notice', ['Kein Handynetz, kein Internet, aber eine Antenne am Dach. Wie willst du funken?'], [...GROUPS.map((g) => ({ id: g.id, label: g.label })), END], (id) => { const g = GROUPS.find((e) => e.id === id); if (g) group(g); });
  }
  function group(g) {
    if (g.contacts.length === 1) return call(g.contacts[0], menu);
    ask(WHO, 'notice', [`${g.label}: Wen rufst du?`], [...g.contacts.map((id) => tick(id, CONTACTS[id].label)), BACK], (id) => (CONTACTS[id] ? call(id, () => group(g)) : menu()));
  }
  function call(id, after) {
    if (storm()) return unplugged();
    const c = CONTACTS[id], lines = c.lines.map((l) => l.text), finish = () => { done.add(id); story.contact(id, c.speaker, c.note); };
    if (c.forecast) lines.push(forecast({ label: weather.label, temperature: weather.temperature, next: Object.keys(WEATHER[climate.season][weather.state].next).map((n) => WEATHER[climate.season][n].label) }));
    const receive = () => bus.emit('station:signal', { signal: c.signal, morse: c.morse }); // after the dialog: a new one stops the old signal
    if (!c.quiz) { ask(c.speaker, 'radio', lines, [{ id: 'next', label: 'Danke, verstanden.' }], () => { finish(); after(); }); receive(); return; }
    const quiz = (text) => ask(c.speaker, 'radio', text, c.quiz.options, (pick) => {
      if (pick !== c.quiz.right) { quiz([c.quiz.wrong]); receive(); return; }
      finish(); ask(c.speaker, 'radio', [c.quiz.done], [{ id: 'next', label: 'Weiter' }], after);
    });
    quiz([...lines, c.quiz.ask]); receive();
  }
  return { label: () => (story.operator === 'ham' ? 'Amateurfunkstation benutzen' : null), open(f) { ask = f; menu(); }, restore(ids) { ids.forEach((id) => done.add(id)); } };
}
