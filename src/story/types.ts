// What a story is made of: cases, dialogs, contacts at the radio desk. Only types. The texts are in day1-content.ts, cases-content.ts and station.ts; what each field of a case does stands above REQUESTS in day1-content.ts.
import type { PerspectiveCamera, Scene, Vector4, WebGLRenderer } from 'three';
import type { Music } from '../audio/music.ts';
import type { Voice } from '../audio/voice.ts';
import type { Bus } from '../core/bus.ts';
import type { Quality } from '../core/quality.ts';
import type { BandId } from '../radio/band.ts';
import type { AsideLine, BatteryUse, FieldId, FormField, Point, Season, Signal, Vehicle } from '../core/events.ts';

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

/** A question of the form, FIELDS in day1-content.ts. ask: the dispatch centre asks for it with these words. */
export type Field = Omit<FormField, 'type' | 'options'> & { ask: string; type?: FormField['type'] };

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
/** Which of two messages went first: the urgent one, the other one, or neither was. */
export type PickKind = 'urgent' | 'later' | 'equal';
/** Decisions of the player and what comes of them. text: what an unknown writes over mesh. closing: a line in the last picture. */
export type Choices = { pick: Record<PickKind, { say: string; end: string }>; power: Record<BatteryUse, { text?: string; say: string; end: string; closing: string }>; wait: string; free: string; first: string };
/** A sentence of somebody else on the air. high: only heard on the hill. */
export type Snatch = { speaker: string; text: string; voice?: string; high?: boolean };
/** Said without a window, see asides.ts. */
export type Say = AsideLine;

// ---- the amateur radio station, station.ts ----
export type ContactLine = { text: string; voice?: string; signal?: Signal; morse?: string; screen?: string; image?: string; veiled?: boolean };
export type ContactOption = { id: 'yes' | 'no'; label: string; wrong?: string };
export type ContactTurn = { lines: ContactLine[]; options?: ContactOption[]; quiet?: boolean; forecast?: string };
export type Contact = { label: string; speaker: string; turns: ContactTurn[]; note: string; tune?: { band: BandId; loop: string[]; text: string } };

// ---- what the opening and the closing scene move in the world ----
// Written by hand, only what the two use, as long as src/world, src/people and src/ui are JavaScript. After that their own types belong here.
/** id etc.: see people.spawn(). */
export type Person = { id: string; role?: string; model?: string | null; look?: Record<string, number> | null; load?: string; x: number; z: number; facing?: number };
export type Car = { id: string; kind: string; x: number; z: number; heading?: number; speed?: number };
export type SceneContext = { scene: Scene; camera: PerspectiveCamera; renderer: WebGLRenderer; bus: Bus; quality: Quality };
/** x and z, of a yard or of the world. */
export type Spot = [x: number, z: number];
/** What both scenes get. */
export type SceneWorld = { site: Site; city: City; terrain: Terrain; sky: SkyDim; music: Music; voice: Pick<Voice, 'line' | 'stop'>; ui: Cinema };
/** The yard of the Leuchtturm. world(): metres of the yard to metres of the world. */
export type Site = { world(x: number, z: number): Point; front: Point; base: number; yaw: number };
export type City = {
  props: { lampList(): { x: number; y: number; z: number; a: number }[] }; grid: Vector4;
  setPower(on: boolean, x?: number, z?: number, dark?: number): void; setCandles(k: number): void; setRoads(on: boolean): void; buildingHeightAt(x: number, z: number): number;
};
export type Terrain = { heightAt(x: number, z: number): number };
export type SkyDim = { dim: { hemi: number; moon: number; fog: number; clear: number } };
export type Scenery = {
  people: {
    spawn(p: Person): void; remove(id: string): void; prepare(models: string[]): void; setHidden(id: string, on: boolean): void; setAction(id: string, action: string): void; setPose(id: string, pose: string): void;
    walkTo(id: string, x: number, z: number, onDone?: () => void): void; face(id: string, angle: number): void; lookAt(id: string, on?: boolean): void;
  } | null;
  cars: { spawn(c: Car): void; remove(id: string): void; lights(id: string, on: boolean): void; headlights(id: string, on: boolean): void; drive(id: string, way: Point[]): void } | null;
  /** The people of the evening. figure: the one in front of the Leuchtturm. */
  life: { figure: Omit<Person, 'id' | 'x' | 'z'>; wait(): void; gone(): void };
  /** Where people are drawn while the camera is somewhere else. */
  stage: { on: boolean; at: Point | null };
};
export type Cinema = { cinema: { begin(kind?: 'opening' | 'closing'): void; black(on: boolean): void; caption(text?: string, small?: string | null, cls?: string): void; title(on: boolean): void; end(): void } };
/** How loud generator and wind are, 0..1. */
export type Hum = { generator: number; wind: number; inside: number };
