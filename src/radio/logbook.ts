// The radio log: every contact of the evening, in both directions, as it really happened. Failed calls are not contacts. No DOM; the words are in ui/keepsake-texts.js.
// Rows are plain JSON and go into the save. { time, kind, mode, to, name, id, m, q, via, line }
//   kind: 'call' a message to the dispatch centre, 'talk' somebody else on the handheld, 'desk' the amateur radio station
//   mode: of HANDHELD, or the id in CONTACTS at the desk; null if nobody has written it down (saves from before)
//   id: of the request or of the contact; m: metres, null if the place is not known; q: 0..1 as on the meter; via: who passed it on; line: [[x, z], ...] on the town map
import { CALLS } from './callsigns.ts';
import { HANDHELD } from './operators.ts';
import { CONTACTS } from '../story/station.js';
import { FIELDS, REQUESTS } from '../story/day1-content.js';
import { ORIGIN, toLatLon } from '../core/geo.ts';
import type { Bus } from '../core/bus.ts';
import type { LogbookRow } from '../core/events.ts';
import type { Contact } from '../story/types.ts';
import type { ModeId } from './propagation.ts';

type Earth = { lat: number; lon: number };
type Town = Earth & { name: string };
const HAM: (string | null)[] = ['vhf', 'uhf'];
const TOWNS: Record<string, Town> = { wien: { name: 'Wien', lat: 48.21, lon: 16.37 }, hamburg: { name: 'Hamburg', lat: 53.55, lon: 10 }, lienz: { name: 'Lienz', lat: 46.83, lon: 12.77 }, graz: { name: 'Graz', lat: 47.07, lon: 15.44 } };
/** What the exchanges in story/station.js do not say as data. A contact that is not here still gets its row. `at`: only real towns, the others are nowhere on a map. */
const DESK: Record<string, { way: string | null; band: string | null; at?: string }> = {
  relais: { way: 'relay', band: 'vhfuhf' }, dmr: { way: 'dmr', band: 'vhfuhf' }, ssb: { way: 'hf', band: 'm80', at: 'wien' }, qo100: { way: 'sat', band: 'sat', at: 'hamburg' }, cw: { way: 'cw', band: 'm80', at: 'lienz' },
  js8: { way: 'js8', band: 'hf', at: 'graz' }, winlink: { way: 'winlink', band: 'hf' }, aprs: { way: 'aprs', band: 'vhf' }, rtty: { way: 'rtty', band: 'hf' }, sstv: { way: 'sstv', band: null },
};
const FIGURES: Record<string, number> = { null: 0, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 }, word = `(${Object.keys(FIGURES).join('|')})`;
const SPOKEN = new RegExp(`(?:mit|with|are|re)(?: only)? ${word} ${word}`, 'i'), WRITTEN = /(?:RS[TV]|SNR) ([-+]?\d+)/;
/** The report in a sentence: "Du kommst mit fünf neun" -> 59, "UR RST 579" -> 579, "SNR -14" -> -14. null: none in it. */
export function reportIn(text: string) { const w = WRITTEN.exec(text), s = SPOKEN.exec(text); return w ? w[1] : s ? `${FIGURES[s[1].toLowerCase()]}${FIGURES[s[2].toLowerCase()]}` : null; }
const callIn = (text: string) => /(?:DL\/)?OE0[A-Z]{3}(?:-\d)?/.exec(text)?.[0] ?? null;
/** Both reports of a contact at the desk, read out of what was said: got from them, given to them. */
export function deskReports(contact: Contact) {
  let got: string | null = null, gave: string | null = null;
  for (const t of contact.turns) { for (const l of t.lines) got ??= reportIn(`${l.morse ?? ""} ${l.screen ?? ""} ${l.text}`); gave ??= reportIn(t.options?.find((o) => !o.wrong)?.label ?? ''); }
  return { got, gave };
}
/** Great circle in metres. */
export function between(a: Earth, b: Earth) { const r = Math.PI / 180, s = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return 2 * 6371000 * Math.asin(Math.sqrt(s)); }

/** A row with everything that follows from it: { ...row, way, band, call, own, got, gave, town }. way and band are keys for the words. */
export type Explained = LogbookRow & { way: string | null; band: string | null; call: string | null; own: string | null; got: string | null; gave: string | null; town?: Town | null };
export function explain(row: LogbookRow): Explained {
  if (row.kind === 'desk') {
    const id = row.mode ?? '', c = (CONTACTS as Record<string, Contact>)[id], d = Object.hasOwn(DESK, id) ? DESK[id] : { way: null, band: null }; if (!c) return { ...row, ...d, call: null, own: null, got: null, gave: null };
    return { ...row, ...d, call: callIn(c.speaker), own: CALLS.mitte, ...deskReports(c), town: TOWNS[d.at ?? ''] ?? null };
  }
  const ham = HAM.includes(row.mode) && !row.via; // the callsign belongs to amateur radio only
  return { ...row, way: row.mode, band: row.mode, call: ham && row.kind === 'call' ? CALLS.leitstelle : null, own: ham ? CALLS.player : null, got: ham ? row.report ?? null : null, gave: null, town: null };
}
/** The farthest contact with a known distance, or null. */
export const farthest = (rows: LogbookRow[]) => rows.reduce<LogbookRow | null>((best, r) => ((r.m ?? 0) > (best?.m ?? 0) ? r : best), null);
/** Kinds of radio, each once, in the order of the evening. */
export const waysOf = (rows: LogbookRow[]) => [...new Set(rows.map((r) => explain(r).way ?? (r.kind === 'desk' ? r.mode : null)).filter(Boolean))] as string[];

/** path(place, mode) -> { m, q, line } from the player to a place, all optional. */
export type Way = { m?: number; q?: number; line?: LogbookRow['line'] };
export function createLogbook({ bus, path = () => null }: { bus: Bus; path?: (place: string, mode: ModeId) => Way | null }) {
  let rows: LogbookRow[] = [], time = '', heard: string | null = null; // heard: the report the dispatch centre has just given
  const add = (row: Partial<LogbookRow>) => { rows.push({ time, kind: 'talk', mode: null, name: null, id: null, m: null, q: null, via: null, line: null, ...row }); bus.emit('logbook', { rows }); };
  const desk = (id: string) => { const at = TOWNS[DESK[id]?.at ?? '']; return { kind: 'desk' as const, mode: id, id, m: at ? Math.round(between(ORIGIN, at) / 1e4) * 1e4 : null }; };
  bus.on('clock', (c) => { time = c.text; });
  bus.on('log:reset', () => { rows = []; heard = null; });
  bus.on('radio:state', (r) => { if (HAM.includes(r.mode)) heard = reportIn(r.text ?? '') ?? heard; });
  bus.on('contact', ({ id }) => { if (!rows.some((r) => r.kind === 'desk' && r.id === id)) add(desk(id)); });
  // from day1.js. place: where the other side is, if the world knows it; id: the message; relay: somebody passes it on; was: the name in the log so far
  bus.on('radio:contact', ({ time: at, place, name, who = null, mode, id, relay, was }) => {
    if (!Object.hasOwn(HANDHELD, mode)) return; const kind = id ? 'call' : 'talk';
    const before = was ? rows.findIndex((r) => r.kind === 'talk' && r.name === was && r.mode === mode) : -1; if (before >= 0) { rows[before] = { ...rows[before], name, who }; bus.emit('logbook', { rows }); return; } // the stranger has said who he is
    if (kind === 'talk' && rows.some((r) => r.name === name && r.mode === mode)) return; // one long talk, not a new contact with each sentence
    const way = (place && path(place, mode)) || {} as Way, q = relay ? null : way.q ?? null;
    add({ time: at ?? time, kind, mode, name, who, id: id ?? null, m: Number.isFinite(way.m) ? Math.round(way.m!) : null, q, via: relay ? 'relay' : null, line: way.line ?? null, ...(HAM.includes(mode) && !relay && kind === 'call' ? { report: heard } : {}) }); heard = null;
  });
  return {
    get rows() { return rows; },
    snapshot: () => rows.map((r) => ({ ...r })),
    /** saved: from snapshot(). Saves from before the log had none: then the story tells what is certain, and the rest stays open. */
    restore(saved: unknown, story?: unknown, rename?: (who: string | null | undefined) => string) { // rename(who): the names in the language of today
      const known = (r: LogbookRow | null) => r && typeof r.time === 'string' && (r.kind === 'desk' ? Object.hasOwn(CONTACTS, r.mode ?? '') : ['call', 'talk'].includes(r.kind) && (r.mode === null || Object.hasOwn(HANDHELD, r.mode)));
      rows = Array.isArray(saved) ? (saved as LogbookRow[]).filter(known).map((r) => ({ ...r, ...('who' in r && r.name && rename ? { name: rename(r.who) } : {}) })) : fromStory(story as Old | null | undefined, desk);
    },
  };
}
/** What a save from before the log had. Nothing in it is certain. */
type Old = { used?: unknown; contacts?: unknown; log?: unknown };
type OldEntry = { time: string; to: string; status?: string; text?: string };
function fromStory(story: Old | null | undefined, desk: (id: string) => Pick<LogbookRow, 'kind' | 'mode' | 'id' | 'm'>): LogbookRow[] {
  const used: string[] = Array.isArray(story?.used) ? story.used : [], contacts: string[] = [...(Array.isArray(story?.contacts) ? story.contacts : [])], out: LogbookRow[] = [], empty = { name: null, id: null, m: null, q: null, via: null, line: null };
  for (const e of (Array.isArray(story?.log) ? story.log : []) as OldEntry[]) {
    if (e.status === 'Funkkontakt' || e.status === 'contact') { const id = contacts.shift() ?? ''; if (Object.hasOwn(CONTACTS, id)) out.push({ time: e.time, ...empty, ...desk(id) }); }
    if (e.status !== 'bestätigt' || !e.text?.startsWith(`${FIELDS[0].label}: `)) continue; // a whole message, not a remark in a talk
    const id = Object.entries(REQUESTS).find(([, r]) => r.options.what.some((o: { id: string; label: string }) => o.id === r.answer.what && e.text!.includes(o.label)))?.[0] ?? null;
    out.push({ time: e.time, ...empty, kind: 'call', mode: used.length === 1 && Object.hasOwn(HANDHELD, used[0]) ? used[0] : null, name: e.to, id });
  }
  return out;
}
/** Direction from the town to a far one, in radians clockwise from north. */
export function bearing(to: Earth, from: Earth = toLatLon(0, 0)) { const r = Math.PI / 180, d = (to.lon - from.lon) * r; return Math.atan2(Math.sin(d) * Math.cos(to.lat * r), Math.cos(from.lat * r) * Math.sin(to.lat * r) - Math.sin(from.lat * r) * Math.cos(to.lat * r) * Math.cos(d)); }
