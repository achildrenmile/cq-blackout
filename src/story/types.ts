// What a story is made of: cases, dialogs, contacts at the radio desk. Only types. The texts are in day1-content.js, cases-content.js and station.js, what each field does stands above REQUESTS there.
import type { Signal } from '../core/events.ts';

// ---- the amateur radio station, station.js ----
export type ContactLine = { text: string; voice?: string; signal?: Signal; morse?: string; screen?: string; image?: string; veiled?: boolean };
export type ContactOption = { id: 'yes' | 'no'; label: string; wrong?: string };
export type ContactTurn = { lines: ContactLine[]; options?: ContactOption[]; quiet?: boolean; forecast?: string };
export type Contact = { label: string; speaker: string; turns: ContactTurn[]; note: string; tune?: { band: 'shortwave' | 'satellite'; loop: string[]; text: string } };
