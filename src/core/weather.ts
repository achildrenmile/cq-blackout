import { LIVE, STATES, WEATHER, climate } from './climate.ts';
import type { Sky, WeatherKind } from './climate.ts';
import type { Events, WeatherId } from './events.ts';
// The weather of one evening. In 'live' it wanders from one state to the next, otherwise it stays as chosen.
// `air` holds the values of this moment; sky, ground, sound and radio read them every frame.
type Range = [number, number];
const CHANGE = 60, WARMTH = 400, LEAD = 40, FIRST: Range = [70, 120], HOLD: Range = [110, 200], STORM: Range = [90, 150], LULL: Range = [80, 120]; // seconds
const KEYS = ['cloud', 'fall', 'fog', 'wind', 'thunder', 'hail'] as const, SUDDEN = 14; // seconds until a storm from an incident is there; WARMTH: how slowly the temperature follows; LEAD: only the wind rises before a thunderstorm
export type Air = Sky & { hail: number; wet: number; temp: number; state: WeatherId };
export const air: Air = { cloud: 0, fall: 0, fog: 0, wind: 0, thunder: 0, hail: 0, wet: 0, temp: 0, state: 'clear' };
export const wetness = { value: 0 }; // shader uniform: how wet streets and roofs are

/** What an incident does to the weather. over: seconds until it is fully there. */
export type Burst = { label?: string; air: Partial<Sky & { hail: number }>; temp?: number; over?: number };
export type Weather = ReturnType<typeof createWeather>;

export function createWeather({ random = Math.random, onChange = () => {} }: { random?: () => number; onChange?: (e: Events['weather']) => void } = {}) {
  const table = WEATHER[climate.season] as Record<WeatherId, WeatherKind> /* `next` and the menu only name what the season has */, live = climate.weather === LIVE, between = ([a, b]: Range) => a + (b - a) * random();
  let state: WeatherId, left = 0, lull = false, spell: Burst & { left: number } | null = null, lead: { left: number; goal: Sky } | null = null;
  const share = () => { wetness.value = climate.snow ? 0 : air.wet; };
  const pick = (options: Partial<Record<WeatherId, number>>) => { let k = random() * Object.values(options).reduce((a, b) => a + b, 0); for (const [id, w] of Object.entries(options)) if ((k -= w) < 0) return id as WeatherId; return Object.keys(options)[0] as WeatherId; };
  function settle(id: WeatherId) { // at once, without a transition
    state = id; lull = false; spell = lead = null; Object.assign(air, { hail: 0 }, STATES[id], { state: id, temp: table[id].temp, wet: STATES[id].fall ? 1 : 0 }); left = between(FIRST); share();
  }
  function change(id: WeatherId) { if (id === state) return; const from = state; state = id; air.state = id; left = between(id === 'storm' || id === 'heavy' ? STORM : HOLD); lead = id === 'storm' ? { left: LEAD, goal: { ...STATES[from], cloud: 1, wind: 0.8 } } : null; onChange({ from, to: id, label: table[id].label }); }
  settle(live ? pick({ clear: 1, cloudy: 2 }) : climate.weather as WeatherId);
  return {
    get state() { return state; }, get label() { return spell?.label ?? table[state].label; }, get temperature() { return Math.round(air.temp); },
    settle(id: WeatherId) { if (table[id]) settle(id); }, change(id: WeatherId) { if (table[id]) change(id); },
    /** An incident: { label, air, temp, over } takes over for some seconds; null ends it. over: seconds until it is fully there. */
    burst(what: Burst | null, seconds = Infinity) { spell = what && { ...what, left: seconds }; },
    /** running: false while the opening or a menu is open; the air still moves on, the next change waits. */
    update(dt: number, running = true) {
      if (spell && running && (spell.left -= dt) < 0) spell = null;
      if (lead && running && (lead.left -= dt) < 0) lead = null;
      if (live && !spell && running && (left -= dt) < 0) change(pick(table[state].next));
      // A chosen storm stays, but the lightning takes a break now and then: time for the antennas.
      if (!live && state === 'storm' && running && (left -= dt) < 0) { lull = !lull; left = between(lull ? LULL : STORM); }
      const base = lead?.goal ?? STATES[state], goal: Partial<Record<typeof KEYS[number], number>> = spell ? { ...base, ...spell.air } : lead ? base : lull ? { ...STATES[state], thunder: 0, fall: STATES.wet.fall } : STATES[state], step = dt / (spell ? spell.over ?? SUDDEN : lead ? LEAD : CHANGE);
      for (const k of KEYS) { const s = k === 'hail' ? dt / 5 : step; air[k] += Math.min(s, Math.max(-s, (goal[k] ?? 0) - air[k])); }
      air.wet = Math.min(1, Math.max(0, air.wet + dt * (air.fall > 0.1 ? air.fall / 35 : -1 / 240)));
      air.temp += ((spell ? Math.min(table[state].temp, spell.temp ?? 99) : table[state].temp) - air.temp) * (1 - Math.exp(-dt / WARMTH)); share();
    },
  };
}
