import type { Bus } from '../core/bus.ts';
import type { Point } from '../core/events.ts';
import type { People } from '../people/people.ts';
import type { Offer } from './interior-life.ts';
// The people in the yard turn round when they are spoken to and say one short sentence, by what is going on. Only read, never spoken.
// sex and figure: who stands there (scene.ts, tools/models.mjs), so that name and picture fit; the test compares them. Texts: first = before the first message is out, way = while help is being organised, dark = the light is out, end = help is coming.
type Phase = 'first' | 'way' | 'dark' | 'end';
export const YARD: Record<string, { name: string; sex: 'm' | 'f'; figure: string } & Record<Phase, string>> = {
  helper1: { name: 'Helfer beim Tee', sex: 'm', figure: 'helper', first: 'Magst was Warmes? Der Kessel steht auf Gas, der geht auch ohne Strom.', way: 'Der Jakob sagt, du bringst den Node auf den Berg. Pass auf dich auf!', dark: 'Alle bleiben, wo sie sind, bitte! Schaust du zum Aggregat?', end: 'Ich hab schon gehört: Es kommt wer. Gut gemacht!' },
  police1: { name: 'Polizistin', sex: 'f', figure: 'police', first: 'Die Ampeln sind aus. Ein Kollege regelt vorn die Kreuzung.', way: 'Die Zufahrt halt ich frei. Wenn wer kommt, soll er gleich herein können.', dark: 'Ruhig bleiben. Ich leucht den Leuten den Weg.', end: 'Zufahrt ist frei. Die Rettung kann kommen.' },
  f1: { name: 'Nachbar', sex: 'm', figure: 'man3', first: 'Ich bin zu Fuß gekommen. Daheim ist es stockfinster.', way: 'Hört man schon was von drüben, über dem Berg?', dark: 'Uh. Jetzt ist es wirklich finster.', end: 'Und das alles ohne Telefon. Respekt.' },
  f2: { name: 'Nachbarin', sex: 'f', figure: 'woman2', first: 'Bei uns im Haus haben alle die Türen offen. So viel geredet haben wir schon lang nicht.', way: 'Die Frau Moser hat vorhin geweint. Jetzt wartet sie auf dich.', dark: 'Nehmt euch bei der Hand, bis das Licht wieder geht.', end: 'Schau, wie die Frau Moser aufatmet.' },
  f3: { name: 'Mann am Feuer', sex: 'm', figure: 'man4', first: 'Ich hab ein Radio mit Batterien. Sie sagen, es kann länger dauern.', way: 'Mein Opa hat gefunkt. Die Höhe macht es, hat er immer gesagt.', dark: 'Das hört man gleich: Der Motor steht.', end: 'So ein kleiner Kasten am Berg, und die ganze Stadt redet wieder.' },
  q1: { name: 'Mann mit Häferl', sex: 'm', figure: 'man1', first: 'Stell dich ruhig an, es ist genug da.', way: 'Mein Bub hat dich losgehen gesehen. Er will jetzt auch ein Funkgerät.', dark: 'Halt mir wer das Häferl, ich hab eine Taschenlampe.', end: 'Darauf trink ich einen Tee.' },
  q2: { name: 'Frau in der Schlange', sex: 'f', figure: 'woman1', first: 'Weißt du, wann der Strom wiederkommt? Weiß keiner, gell?', way: 'Meine Schwester wohnt hinter dem Berg. Kommt da jetzt eine Nachricht hin?', dark: 'Wo ist die Kleine? Ah, da. Komm her zu mir.', end: 'Danke, dass du das machst.' },
  q3: { name: 'Mann in der Schlange', sex: 'm', figure: 'man2', first: 'Kein Netz, kein Internet. Und dann kommt ihr mit den Funkgeräten.', way: 'Wie, das geht ganz ohne Internet?', dark: 'Hat wer Diesel?', end: 'Zeigst mir einmal, wie das geht?' },
  w1: { name: 'Nachbar am Zaun', sex: 'm', figure: 'man2', first: 'Der Lift bei uns steht auch. Zum Glück war keiner drin.', way: 'Vom Berg hat man früher bis zum See gesehen. Da kommt Funk sicher weit.', dark: 'Das Licht! Eben war es noch da.', end: 'Da vorn, hörst du es auch?' },
  w2: { name: 'Nachbarin am Zaun', sex: 'f', figure: 'woman2', first: 'Ich schau nachher zu den alten Leuten auf der Vierer-Stiege.', way: 'Ich hab überall geklopft. Alle da, alle versorgt.', dark: 'Keine Angst, das Aggregat hat schon einmal gestottert.', end: 'Morgen koch ich für alle.' },
};
const REACH = 2.3, HOLD = 7; // metres, seconds until they turn back

export function phaseOf(state: string, dark: boolean): Phase { return dark ? 'dark' : state === 'arrival' ? 'end' : ['intro', 'request', 'compose', 'send1', 'advice'].includes(state) ? 'first' : 'way'; }

/** crowd: { id: facing at rest }, people from people.ts */
export function createYardTalk({ bus, people, crowd }: { bus: Bus; people: Pick<People, 'position' | 'face'>; crowd: Record<string, number> }) {
  const turned = new Map<string, number>(), said = new Set<string>(); let own: Partial<Record<Phase, string>> = {}; bus.on('story:cast', ({ first }) => { own = first.yard ?? {}; }); // f2 talks about whoever waits today
  let dark = false, state = 'intro', me: Point | null = null;
  bus.on('light:out', () => { dark = true; }); for (const t of ['light:on', 'log:reset', 'ui:restart', 'closing:start'] as const) bus.on(t, () => { dark = false; if (t !== 'light:on') said.clear(); });
  const key = (id: string) => `${id} ${phaseOf(state, dark)}`;
  bus.on('player:interact', ({ id }) => {
    const who = id?.startsWith('yard:') && YARD[id.slice(5)]; if (!who) return; const n = id.slice(5), p = people.position(n); said.add(key(n));
    if (p && me) { people.face(n, Math.atan2(me.x - p.x, me.z - p.z)); turned.set(n, HOLD); }
    bus.emit('aside:say', { lines: [{ speaker: who.name, text: (n === 'f2' && own[phaseOf(state, dark)]) || who[phaseOf(state, dark)], quiet: true, now: true }] });
  });
  return {
    /** The nearest one in view who has something to say that has not been heard yet. */
    focus(pos: Point, yaw: number): Offer {
      let best: string | null = null, near = REACH;
      for (const id in crowd) { if (!YARD[id] || said.has(key(id))) continue; const p = people.position(id); if (!p) continue; const dx = p.x - pos.x, dz = p.z - pos.z, d = Math.hypot(dx, dz); if (d < near && (-Math.sin(yaw) * dx - Math.cos(yaw) * dz) / (d || 1) > 0.8) { near = d; best = id; } }
      return best ? [`yard:${best}`, 'Ansprechen'] : null;
    },
    update(dt: number, pos: Point, s: string) { me = pos; state = s; for (const [id, left] of turned) { if (left > dt) turned.set(id, left - dt); else { turned.delete(id); people.face(id, crowd[id]); } } },
  };
}
