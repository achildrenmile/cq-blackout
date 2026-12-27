// What a story is made of: cases, dialogs, contacts at the radio desk. Only types. The texts are in day1-content.js, cases-content.js and station.js; what each field of a case does stands above REQUESTS in day1-content.js.
import type { BandId } from '../radio/band.ts';
import type { AsideLine, FieldId, Season, Signal, Vehicle } from '../core/events.ts';

// ---- a case: somebody needs help, and it becomes a message ----
/** A choice of the form. why: what is wrong with it. */
export type Option = { id: string; label: string; why?: string };
/** Without `fact` it is only a kind word. */
export type Question = { id: string; label: string; fact?: string; lines: string[] };
/** How somebody looks, for people.spawn(). look: see people/looks.js. */
export type Figure = { role: string; model: string; look: Record<string, number> };
export type Urgency = 'normal' | 'dringend';
/** The right message. The ids are those of `options`. */
export type Answer = { who: string; what: string; where: string; count: number; urgency: Urgency };
type Every = {
  title: string; each: string; priority: number; write: [before: string, after: string]; vehicle: Vehicle; picture?: string;
  arrive: string; result: string; helped: number; learned?: string;
  answer: Answer; options: Record<Exclude<FieldId, 'count'>, Option[]> & { count?: undefined }; slip?: { field: FieldId; label: string };
  facts?: string[]; questions: Question[]; prefilled?: boolean; heardOnly?: boolean; seasons?: Season[];
};
/** Only the one in front of the Leuchtturm, the first of the evening. */
type InFront = {
  goal: { who: string; talk: string; tell: string; comes: string; prompts: [talk: string, tell: string] };
  hail: { talk: string; tell: string }; news: string; slow: string; meet?: string; yard?: { way: string; end: string }; later?: string;
};
/** One of the others: they may have to wait for each other. */
type InTurn = { order: string; hold: string; patience: string };
/** A stranger on the radio, first in pieces. */
export type Call = { stranger: string; she?: boolean; cry: string[]; cut: string; pleas: string[]; window: string };
type Without<T> = { [K in keyof T]?: undefined };

/** The values of dialogs are keys of DIALOGS. */
export type PersonCase = Every & InFront & Without<InTurn & { call: Call }> & { arrives: { how: 'person'; person: string; figure?: Figure; brings?: Figure; from?: undefined }; dialogs: { ask: string; again: string; wait: string; soon: string; sent: string; first?: undefined } };
export type TextCase = Every & InTurn & Without<InFront & { call: Call }> & { arrives: { how: 'text'; from?: undefined; brings?: undefined; figure?: undefined }; dialogs: { ask: string; sent: string; first?: undefined } };
export type CallCase = Every & InTurn & Without<InFront> & { call: Call; arrives: { how: 'call'; from: string; brings?: undefined; figure?: undefined }; dialogs: { first: string; ask: string; sent: string } };
export type Case = PersonCase | TextCase | CallCase;
/** How a case comes in, in this order in every evening. */
export type Slot = Case['arrives']['how'];

// ---- dialogs ----
export type Role = 'mentor' | 'resident' | 'helper' | 'dispatch' | 'radio-call';
/** do: the name of an action of the story that plays it. */
export type DialogChoice<Do extends string = string> = { id: string; label: string; do: Do };
export type Spoken = { speaker: string; role: Role; lines: string[]; voice?: string /* who speaks, for the recording, when the name does not say it */ };
/**
 * air: a call over the radio, and from where. again: the only lines on a later evening, later: lines that are told on the way instead (numbers of lines).
 * What the player can say: choices, hub (the questions of this case) or pick (which message goes first). None of them: it is only spoken, without a window.
 */
export type Talk<Do extends string = string> = Spoken & { air?: string; again?: number[]; later?: number[]; hub?: string; pick?: boolean; choices?: DialogChoice<Do>[] };
/** Another version of a case: whole texts and what stands there instead. except: seasons in which it stays as it is. */
export type Variant = { swap: Record<string, string>; count?: number; helped?: number; except?: Season[] };
/** A sentence of somebody else on the air. high: only heard on the hill. */
export type Snatch = { speaker: string; text: string; voice?: string; high?: boolean };
/** Said without a window, see asides.js. */
export type Say = AsideLine;

// ---- the amateur radio station, station.js ----
export type ContactLine = { text: string; voice?: string; signal?: Signal; morse?: string; screen?: string; image?: string; veiled?: boolean };
export type ContactOption = { id: 'yes' | 'no'; label: string; wrong?: string };
export type ContactTurn = { lines: ContactLine[]; options?: ContactOption[]; quiet?: boolean; forecast?: string };
export type Contact = { label: string; speaker: string; turns: ContactTurn[]; note: string; tune?: { band: BandId; loop: string[]; text: string } };
