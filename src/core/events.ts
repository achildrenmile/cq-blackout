// Everything that goes over the bus between game and interface: the name of the event and what it carries. Only types, nothing of this is left in the built game.
// Written down from what the code sends and reads. Whoever adds an event or a field puts it here first. What the events are for: docs/architecture.md.
import type { Case } from '../story/types.ts';
import type { BandId } from '../radio/band.ts';
import type { ModeId } from '../radio/propagation.ts';
import type { SoundName } from '../audio/day2-sounds.ts';
import type { Sound3 } from '../audio/day3-sounds.ts';
import type { Day3State } from '../story/day3-states.ts';
import type { Part3 } from '../story/day3-memory.ts';

/** An event that only says that something has happened. It is sent with {}. */
type Nothing = Record<string, never>;
export type Point = { x: number; z: number };
/** A place and where somebody looks there. */
export type Stand = Point & { yaw?: number };
type On = { on: boolean };
/** Sent again from a save: the world shows it at once, without the scene. */
type Restored = { restored?: boolean };
export type Choice = { id: string; label: string };

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type WeatherId = 'clear' | 'cloudy' | 'wet' | 'storm' | 'heavy' | 'fog';
export type OperatorId = 'free' | 'ham';
/** The first evening. */
export type Day1State = 'intro' | 'request' | 'compose' | 'send1' | 'advice' | 'climb' | 'place' | 'return' | 'send2' | 'dispatch' | 'arrival' | 'done';
/** The morning of the second day. */
export type Day2State = 'wake' | 'lesson' | 'desk' | 'pick' | 'report' | 'way' | 'light' | 'repair' | 'live' | 'sunrise' | 'pause';
/** Midday of the second day. */
export type MiddayState = 'down' | 'unplug' | 'question' | 'truth' | 'air' | 'eyes' | 'cut' | 'cb' | 'drive' | 'milk' | 'hose' | 'noon' | 'over';
/** Its afternoon. */
export type AfternoonState = 'crew' | 'chart' | 'carry' | 'mount' | 'cover' | 'net' | 'hat' | 'thump' | 'dusk';
/** Its evening. */
export type EveningState = 'storm' | 'order' | 'list' | 'door' | 'count' | 'quiet' | 'late' | 'finish';
export type StoryState = Day1State | Day2State | MiddayState | AfternoonState | EveningState | Day3State;
/** The five answers of the form. */
export type FieldId = 'who' | 'what' | 'where' | 'count' | 'urgency';
/** Steps of putting up the node by hand, WORK in story/suspense.ts. */
export type BuildStep = 'stand' | 'mast' | 'on' | 'link' | 'gust' | 'hush';
export type Vehicle = 'ambulance' | 'car' | 'fire' | 'tank';
/** One full battery while the light is out: for the radio desk or for the lamp. */
export type BatteryUse = 'radio' | 'lamp';
/** What a contact at the radio desk sends, played by audio.signal(). */
export type Signal = 'voice' | 'data' | 'cw' | 'js8' | 'rtty' | 'aprs' | 'sstv';
/** [Hz, seconds] */
export type Tone = [number, number];

export type Settings = {
  quality: string; season: Season; weather: string /* a WeatherId or 'live' */; operator: OperatorId;
  volume: number; musicVolume: number /* percent */; minimap: boolean; hints: boolean; speak: boolean;
  /** 1: the first evening, also when it is missing as in saves up to 0.5.1. 3: only in a test build. */ day?: 1 | 2 | 3; /** Season and weather of the first evening while the second day is chosen, which has two seasons and its own weather. */ firstSeason?: Season; firstWeather?: string;
};

/** Sounds that day three asks for, section 3. They are still to be made; until then nothing is heard (isSound in audio/day2-cues.ts). */
/** A sentence without a window, story/asides.ts says what each field does. */
export type AsideLine = {
  text: string; speaker?: string; states?: StoryState[]; when?: () => boolean;
  keep?: boolean; now?: boolean; quiet?: boolean; calm?: boolean;
  wait?: number /* seconds until it is too late to say it */;
  voice?: string /* who speaks, for the recording */;
  signal?: boolean | string /* true: Gerti, or the id of a caller */; noise?: number;
  full?: string; q?: number; cut?: boolean; tone?: 'message';
};

/** A drawn map with houses and places for nodes. edge: it lies outside, in this direction. n: the number of the choice that takes this place, null: it cannot be taken now. chosen: a node stands or will stand there. */
export type CoverView = {
  size: [w: number, h: number]; streets: { name: string; line: [x: number, z: number][] }[]; houses: { id: number; street: string; x: number; z: number }[]; trees: [x: number, z: number][];
  places: { id: string; name: string; who: 'you' | 'niko'; x: number; z: number; edge?: 'right' | 'top'; n: number | null; chosen: boolean }[];
  /** Ids of the houses that are reached, null: nobody knows yet. */ reached: number[] | null; /** They light up one after the other. */ fill: boolean; home: number | null; /** Houses whose boxes pass on what is written in `home`, when no node reaches it. */ via: number[]; counts: string[];
};
/** What lies on the desk in the evening of day two: the list of the street, or the page at the end of the day. open: it can be written on. at: the column of a house, labels: for a screen reader, one for each column. */
export type SheetView = { kind: 'page'; lines: string[] } | {
  kind: 'list'; open: boolean; title: string; all: string; note: string; columns: { id: string; name: string; sum: number }[];
  rows: { id: string; name: string; who: string; note: string; n: number; at: string; pointed: boolean; labels: string[] }[];
};
export type Dialog = { speaker: string; role?: string; silent?: boolean; lines: string[]; choices: Choice[]; /** The player may say his choice himself: the id of the saying, see story/saying.ts. */ say?: string };
/** Speaking in a window with choices. ready: the key opens the microphone. picked: the choice that was understood, it is taken in a moment. */
export type SayWindow = { id: string; ready: boolean; live: 'no' | 'talks' | 'thinks'; text: string; picked: string | null };

/** What stands on the sheet: the id of an option, or a number, as text from the form and as a number from the story. A field that was never filled in is missing. */
export type FormValues = Partial<Record<FieldId, string | number>>;
export type FormField = { id: FieldId; label: string; hint?: string; type: 'choice' | 'number' | 'text'; min?: number; max?: number; options?: (Choice & { why?: string })[] };
export type Form = { requestId: string; title: string; facts: string[]; empty?: string; values: FormValues; fields: FormField[]; question?: string; problems?: FieldId[] };

/** What was understood of one answer: an answer of the form, or something else in words. vague: only the family name. */
export type Heard = { id?: string | number | null; label?: string; vague?: boolean };

export type RadioState = {
  mode: ModeId; modes: ModeId[];
  phase: 'idle' | 'call' | 'message' | 'readback' | 'question';
  busy: boolean; listening: boolean; speaking: boolean; relay: boolean;
  quality: number; battery: number; text: string;
  /** Who is heard on the device in the hand. */
  ears: { name: string; quality: number }[];
  /** reply: Gerti waits for an answer. callable: the key calls without a message. callFirst: a message is ready. needed: the panel is of use now. */
  reply: boolean; /** Who answers the key, if not Gerti. */ helper?: string; /** Day three, section 4: somebody has called and waits, the key names nobody. */ answer?: boolean; /** Day three: the key is the next step and calls nobody by name: an announcement, a “now”, a text. */ step?: boolean; callable: boolean; callFirst: boolean; needed: boolean;
  current: string | null;
  readback: { id: FieldId; label: string; sent: string; heard: string; hint: boolean }[] | null;
  messages: { id: string; title: string; urgent: boolean; status: 'ready' | 'sent' }[];
  /** The player may say it himself. free: any words will do. crib: the sheet to read from. */
  speak?: boolean; free?: boolean; /** Of a free call: nothing on the screen explains keys and microphones. */ still?: boolean;
  /** Days two and three: what he says has parts of its own, see story/saying.ts. */ say?: string;
  crib?: { id: string; label: string; text: string; open: boolean; got: boolean }[];
};

export type RadioContact = {
  time?: string; place?: string; name: string; mode: ModeId;
  /** id: the message, only for the dispatch centre. who: the dialog somebody spoke in. was: his name in the log so far. */
  id?: string; relay?: boolean; who?: string | null; was?: string;
};

/** The bars while the player looks for a place or a voice. */
export type Seek = { title: string; quality: number; text: string } & ({ kind: 'node' } | { kind: 'voice'; from: string; said: string });
/** Progress at the action key. */
export type Work = { text: string; k: number; held: boolean; urgent: boolean };

export type Summary = {
  title: string; closing: string; learned: string[]; decisions: string[]; lines: string[];
  cases: string[]; vary: Record<string, number>; time: string; operator: OperatorId;
  stats: { delivered: number; helped: number; freed: number; questions: number; corrections: number; missed: number; returned: number; noPath: number; contacts: number; modes: string[] };
};

/** What the radio desk shows. says: every sentence of the station, loop: what it says until it is found. */
export type Desk = { kind: 'receiver'; band: BandId; says: string[]; loop: string[] } | { kind: 'screen'; mode: string } | { kind: null; mode?: null };

/** What a station sends from `at` on, for the waterfall. Times in ms of performance.now(), seconds inside a part. */
export type Trace = {
  id: string; hop: number; at: number; loop: boolean; seconds: number; until?: number;
  parts: { at: number; seconds: number; text?: string; rows?: Uint8Array; foreign?: boolean }[];
};

/** A row of the radio log, see radio/logbook.ts. */
export type LogbookRow = {
  time: string; kind: 'call' | 'talk' | 'desk'; mode: string | null; name: string | null; id: string | null; m: number | null; q: number | null; via: string | null;
  line: [number, number][] | null; who?: string | null; report?: string | null;
};

export type Events = {
  // Interface -> game
  'ui:awake': Nothing;
  'ui:start': { continue: boolean; day?: 1 | 2 };
  'ui:restart': Nothing;
  'ui:pause': On;
  'ui:skip': Nothing;
  'settings': Settings;
  'input:move': { x: number; y: number };
  'input:look': { dx: number; dy: number };
  'input:turn': { time: number };
  'input:run': On;
  'input:action': void;
  'input:release': void;
  'travel:skip': Nothing;
  'dialog:choice': { id: string };
  'dialog:line': { text: string; next?: string[]; silent?: boolean; role?: string };
  'form:submit': { requestId: string; values: FormValues };
  'radio:mode': { mode: ModeId };
  'radio:send': { messageId?: string | null };
  'radio:call': Nothing;
  'radio:ptt': On;
  'radio:readback': { ok: boolean };
  'radio:denied': Nothing;

  // Story -> interface and world
  'objective': { text: string; target?: Stand & { id?: string; label: string } };
  'dialog': Dialog;
  'dialog:close': Nothing;
  'dialog:heard': { text: string };
  'form:open': Form;
  'radio:state': RadioState;
  'radio:contact': RadioContact;
  'log:add': { time: string; from: string; to: string; text: string; status: string };
  'log:reset': Nothing;
  'logbook': { rows: LogbookRow[] };
  'contact': { id: string };
  'clock': { text: string };
  'toast': { text: string; wait?: boolean; when?: () => boolean };
  'aside:say': { lines: AsideLine[] };
  'aside': { text: null; /** It was hidden or interrupted before there was time to hear it. */ cut?: true } | { text: string; speaker?: string; signal: boolean; tone?: 'message' };
  'aside:signal': { quality: number };
  'seek': Seek | null;
  'work': Work | null;
  'story:cast': { cases: string[]; vary: Record<string, number>; first: Case; restored: boolean };
  'mesh:retry': Nothing;
  'help:dispatched': { requestId: string; vehicle?: Vehicle } & Restored;
  'help:arrived': { requestId: string } & Restored;
  'siren': Nothing;
  'closing:start': { time: string; cases: string[]; vary: Record<string, number>; power?: BatteryUse | null };
  'closing:done': Nothing;
  'end': { summary: Summary };

  // The node, the light, the weather
  'node:taken': Nothing;
  'node:packed': Nothing;
  'node:raise': { at: Stand | null } & Restored;
  'node:build': { step: BuildStep; k: number; held: boolean };
  'node:step': { step: BuildStep };
  'node:placed': Stand & Restored;
  /** Day two. The node stands on the hill: faults that can be seen, and whether it works. */
  'node:morning': { antenna: boolean; snow: boolean; on: boolean; works: boolean };
  /** Day two: who is where. niko: at the node, or gone. */
  'morning:cast': { gerti: boolean; niko: boolean; vera: boolean };
  /** Day two, afternoon: the drawn map in the window of a dialog, null: put away. */
  'cover': CoverView | null;
  /** A house lights up on it. */ 'cover:click': Nothing;
  /** Day two: a sound from audio/day2-sounds.ts. at: where in the world, if not at its usual place; level 0..1. A loop goes on until sound:stop, a cut to another scene or the end. */
  'sound:play': { name: SoundName | Sound3; at?: Point; level?: number };
  /** Without a name: all of them. */
  'sound:stop': { name?: SoundName | Sound3 };
  /** The next scene is somewhere else: black picture, the player is moved, then the world answers with scene:there. */
  'scene:go': { to: 'desk' | 'yard'; text: string };
  'scene:there': Nothing;
  /** Day two, evening: the sheet in the window of a dialog, null: put away. */
  'sheet': SheetView | null;
  /** The second day is over. onward: straight on to the third, in a test build that has it. */
  'evening:end': { onward?: true };
  /** A section of the third day is over; with its evening the day is. */
  'day3:end': { part: Part3 };
  /** Day three, section 4: the last page lies over everything. asks: its question is open, or was answered; before that it only comes up. */ 'day3:page': { asks: boolean };
  /** Day three, section 4: the last page is left, for the menu. What was chosen there stands in it. */ 'day3:leave': { day?: 1; season?: Season; operator?: OperatorId }; /** The sources, as on the page of day one, into this sheet. */ 'day3:credits': { into: HTMLElement };
  /** The afternoon is over. */
  'afternoon:end': Nothing;
  /** The player moves a house to another column. */
  'sheet:put': { house: string; column: string };
  /** The morning is over, midday begins. */
  'morning:end': Nothing;
  /** Midday: who is where. kofler: she stands with the player instead of at the drive. */
  'midday:cast': { jakob: 'yard' | 'tent' | 'desk'; vera: boolean; niko: 'gone' | 'door' | 'yard'; gerti: boolean; rudi: boolean; kofler: boolean };
  /** The generator stops, or runs again. */
  'midday:light': On & Restored;
  /** Black, and some hours later. */
  'midday:cut': { text: string };
  /** The truck in front of the house, through the radio and the window at once. */
  'midday:horn': Nothing;
  /** Vera's map with the bars of the driver, null while he drives. glow: the place to look at, 'bars' for how well he is heard. */
  'guide': { map: 'first' | 'fixed'; bars: number | null; glow: string | null; text: string } | null;
  /** Day two is over for now. */
  'midday:end': Nothing;
  'light:out': { restored: boolean };
  'light:on': Nothing;
  'light:battery': { what: BatteryUse; restored: boolean };
  'wind': { rising: boolean };
  'weather': { from: WeatherId; to: WeatherId; label: string };
  'weather:thunder': { delay: number };
  'temperature': { text: string; label: string };
  'incident': { id: string };

  // World -> story and interface
  'player:step': Nothing;
  'player:near': { id: string | null };
  'player:interact': { id: string };
  'prompt': { text: string | null; id: string | null };
  'door:knock': Point & { says?: string };

  // The radio desk
  'desk': Desk;
  'desk:sent': { text: string };
  'desk:sound': { signal: Signal; tones?: Tone[] };
  'station:signal': { signal: Signal; morse?: string; screen?: string; image?: string; veiled?: boolean };
  'receiver:dial': { hz: number };
  'receiver:clear': Nothing;
  'receiver:tx': On;
  'receiver:trace': Trace;

  // Speaking oneself
  'speech:want': { what: 'on' | 'load' | 'off' | 'delete' };
  'speech:key': On & { short?: boolean };
  'speech:on': On;
  'speech:live': Nothing;
  'speech:heard': { heard: Record<FieldId, Heard | null> | null; short?: boolean; /** Of a saying of days two and three: the option of each part. */ said?: { id: string; parts: Record<string, string | null> } };
  'say:state': SayWindow | null;
  'speech:state': { state: 'off' | 'asked' | 'loading' | 'ready' | 'failed'; text: string; keep?: boolean; quiet?: boolean };
  'speech:files': { have: boolean };
};
export type EventName = keyof Events;
