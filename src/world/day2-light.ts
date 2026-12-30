// Daylight for the second day. A section asks for a light by its name, sky.ask('noon'), and the world changes to it softly; the light follows the story, not the clock.
// It costs no lamp more: the moon of the evening becomes the sun, the same two lights and the same shadow. Only day two may import this; sky.ts, city.ts and look-air.ts hand over what they have made, and this file changes it before the first picture.
import * as THREE from 'three';
import { climate } from '../core/climate.ts';
import { NOISE_GLSL } from './glsl.ts';
import { lampColor } from './look-air.ts';
import type { Context } from '../core/context.ts';
import type { BySeason } from '../core/climate.ts';
import type { Season } from '../core/events.ts';

/** night, dawn and sunrise are steps of the early morning (Sky.dawn 0, 0.4, 1); the others are daylight. gather: the dark cloud is nearly here. dusk: the last light before the storm. */
export type LightName = 'night' | 'dawn' | 'sunrise' | 'morning' | 'noon' | 'afternoon' | 'gather' | 'dusk';
type DayName = Exclude<LightName, 'night' | 'dawn' | 'sunrise'>;
type Rgb = [number, number, number];
/** One daylight. Colours are linear and as bright as they are drawn: white snow in the sun is about 0.5. */
export type Tone = {
  /** Where the sun stands: degrees from north by way of east, and above the horizon. */ sun: [number, number];
  /** How strong it shines, its colour, and how deep the shadows are. */ power: number; colour: Rgb; shadow: number;
  /** Light of the whole sky and of the ground, and how strong. */ above: Rgb; below: Rgb; soft: number;
  /** The sky straight above and at the horizon. */ zenith: Rgb; rim: Rgb;
  /** Clouds: how much of the sky they cover, bright and dark parts. */ cover: number; lit: Rgb; shade: Rgb;
  /** The weather from the south: how far it has come, its colour. */ front: number; storm: Rgb;
  /** What the distance fades into, and how soon (1 as at night). */ haze: Rgb; fog: number;
  /** Lamps and candles 0..1, the head torch 0..1, exposure. */ lamps: number; torch: number; expose: number;
  /** Light in the sky from a sun that is already down. */ glow: number;
};
const WINTER: Record<DayName, Tone> = {
  morning: { sun: [128, 6], power: 2.6, colour: [1, .64, .38], shadow: .8, above: [.62, .71, .90], below: [.52, .52, .58], soft: 1.35, zenith: [.15, .23, .39], rim: [.62, .45, .34], cover: .42, lit: [.74, .50, .38], shade: [.24, .26, .34], front: .5, storm: [.15, .18, .25], haze: [.41, .39, .42], fog: .85, lamps: .5, torch: .15, glow: 0, expose: 1.1 },
  noon: { sun: [178, 19], power: 1.1, colour: [1, .95, .87], shadow: .5, above: [.90, .94, 1], below: [.62, .63, .66], soft: 2.7, zenith: [.42, .47, .55], rim: [.66, .68, .71], cover: .90, lit: [.74, .75, .78], shade: [.46, .49, .54], front: .8, storm: [.20, .23, .29], haze: [.58, .60, .64], fog: 1, lamps: 0, torch: 0, glow: 0, expose: 1.05 },
  afternoon: { sun: [230, 8], power: 2.6, colour: [1, .72, .45], shadow: .8, above: [.66, .73, .88], below: [.50, .49, .51], soft: 1.6, zenith: [.20, .28, .42], rim: [.64, .48, .36], cover: .55, lit: [.70, .52, .40], shade: [.25, .27, .33], front: .95, storm: [.13, .155, .20], haze: [.38, .37, .39], fog: .95, lamps: .25, torch: 0, glow: 0, expose: 1.1 },
  gather: { sun: [234, 6], power: .15, colour: [.9, .85, .8], shadow: .4, above: [.62, .70, .82], below: [.40, .42, .46], soft: 1.3, zenith: [.14, .17, .22], rim: [.30, .31, .34], cover: 1, lit: [.26, .28, .32], shade: [.13, .15, .19], front: 1, storm: [.075, .09, .125], haze: [.23, .25, .29], fog: 1.15, lamps: .6, torch: .3, glow: 0, expose: 1.15 },
  dusk: { sun: [240, 5], power: 0, colour: [.8, .8, .9], shadow: .4, above: [.42, .53, .80], below: [.26, .29, .36], soft: .75, zenith: [.040, .055, .095], rim: [.115, .14, .20], cover: 1, lit: [.115, .135, .18], shade: [.055, .07, .105], front: 1, storm: [.03, .038, .058], haze: [.095, .115, .16], fog: 1.2, lamps: 1, torch: .7, glow: 0, expose: 1.25 },
};
const SUMMER: Record<DayName, Tone> = {
  morning: { sun: [66, 10], power: 3.8, colour: [1, .74, .46], shadow: .85, above: [.66, .76, .94], below: [.34, .33, .26], soft: 2.7, zenith: [.18, .30, .50], rim: [.68, .56, .42], cover: .25, lit: [.80, .62, .46], shade: [.34, .35, .40], front: .2, storm: [.24, .27, .33], haze: [.48, .46, .43], fog: .85, lamps: .3, torch: .1, glow: 0, expose: 1.05 },
  noon: { sun: [168, 62], power: 3.9, colour: [1, .95, .84], shadow: .9, above: [.80, .88, 1], below: [.42, .41, .32], soft: 3.1, zenith: [.25, .39, .60], rim: [.68, .71, .72], cover: .28, lit: [.84, .84, .82], shade: [.52, .55, .59], front: .3, storm: [.36, .40, .46], haze: [.60, .63, .65], fog: 1.25, lamps: 0, torch: 0, glow: 0, expose: 1.28 },
  afternoon: { sun: [262, 32], power: 4.6, colour: [1, .85, .60], shadow: .9, above: [.72, .79, .90], below: [.40, .38, .28], soft: 3, zenith: [.21, .30, .44], rim: [.66, .60, .47], cover: .42, lit: [.78, .70, .56], shade: [.33, .35, .38], front: .95, storm: [.13, .16, .20], haze: [.48, .47, .42], fog: 1.1, lamps: 0, torch: 0, glow: 0, expose: 1.05 },
  gather: { sun: [270, 24], power: .6, colour: [1, .92, .70], shadow: .5, above: [.74, .77, .68], below: [.32, .32, .24], soft: 2.9, zenith: [.14, .165, .18], rim: [.42, .40, .29], cover: 1, lit: [.34, .34, .29], shade: [.14, .16, .17], front: 1, storm: [.07, .085, .10], haze: [.30, .30, .25], fog: 1.1, lamps: .35, torch: .15, glow: 0, expose: 1.1 },
  dusk: { sun: [300, 5], power: 0, colour: [.8, .8, .8], shadow: .4, above: [.46, .55, .74], below: [.20, .21, .20], soft: 1.7, zenith: [.042, .055, .085], rim: [.15, .155, .17], cover: 1, lit: [.13, .14, .16], shade: [.055, .067, .09], front: 1, storm: [.03, .037, .05], haze: [.115, .125, .145], fog: 1.1, lamps: 1, torch: .7, glow: 0, expose: 1.25 },
};
/** What a clear sky changes in the daylight above, which was made for a cloudy one. gather and dusk above are the storm of day two; where no storm comes they are a late afternoon and the time after sunset. */
const OPEN: Record<'winter' | 'summer', Partial<Record<DayName, Partial<Tone>>>> = {
  winter: {
    noon: { power: 3.2, colour: [1, .93, .82], shadow: .85, soft: 2.25, zenith: [.20, .32, .54], rim: [.60, .66, .74], cover: .25, lit: [.84, .84, .85], shade: [.50, .54, .60], haze: [.55, .60, .68], fog: .85 },
    afternoon: { cover: .4 },
    gather: { sun: [236, 5], power: 1.3, colour: [1, .58, .34], shadow: .7, above: [.54, .62, .84], below: [.42, .42, .46], soft: 1.15, zenith: [.11, .17, .30], rim: [.54, .37, .28], cover: .3, lit: [.62, .40, .30], shade: [.18, .20, .27], haze: [.30, .29, .33], fog: .95, lamps: .5, torch: .25 },
    dusk: { glow: .35, colour: [1, .48, .26], zenith: [.030, .055, .12], rim: [.20, .17, .20], cover: .25, lit: [.16, .13, .15], shade: [.05, .065, .10], haze: [.12, .13, .18], fog: 1 },
  },
  summer: {
    gather: { sun: [276, 16], power: 2.6, colour: [1, .74, .46], shadow: .85, above: [.66, .73, .86], below: [.34, .33, .25], soft: 2.3, zenith: [.17, .26, .42], rim: [.66, .52, .38], cover: .3, lit: [.78, .60, .44], shade: [.30, .32, .37], haze: [.42, .40, .37], fog: 1, lamps: .3, torch: .1 },
    dusk: { glow: .4, colour: [1, .50, .28], zenith: [.045, .075, .15], rim: [.26, .20, .20], cover: .25, lit: [.26, .17, .15], shade: [.07, .08, .11], haze: [.15, .15, .18], fog: 1 },
  },
};
/** Where the sun rises in the middle of the month that is played, degrees from north by way of east. */
export const SUNRISE: BySeason<number> = { winter: 122, spring: 76, summer: 58, autumn: 102 }; // day2-stage.ts sends Niko the same way
const lerp = (a: number, b: number, k: number) => a + (b - a) * k, ease = (k: number) => k * k * (3 - 2 * k), step01 = (v: number, a: number, b: number) => ease(Math.min(1, Math.max(0, (v - a) / (b - a))));
const between = <T extends number | number[]>(a: T, b: T, k: number) => (typeof a === 'number' ? lerp(a, b as number, k) : (a as number[]).map((v, i) => lerp(v, (b as number[])[i], k))) as T;
export const blend = (a: Tone, b: Tone, k: number): Tone => Object.fromEntries((Object.keys(a) as (keyof Tone)[]).map((n) => [n, between(a[n] as number, b[n] as number, k)])) as unknown as Tone;
/** The daylight of a season. Spring and autumn lie between the two that the story uses, without the light that snow throws back. */
export function toneOf(name: DayName, season: Season): Tone {
  if (season === 'winter') return WINTER[name]; if (season === 'summer') return SUMMER[name];
  return { ...blend(WINTER[name], SUMMER[name], season === 'spring' ? .6 : .4), below: SUMMER[name].below };
}
/** One daylight under three skies: clear, cloudy as written above, and closed with rain, snow or fog. */
export type Skies = { open: Tone; tone: Tone; shut: Tone };
const grey = (c: Rgb, k: number): Rgb => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return [lerp(c[0], l * .96, .8) * k, lerp(c[1], l, .8) * k, lerp(c[2], l * 1.07, .8) * k]; };
/** storm: the evening of day two brings its storm in every weather. Its dark front stands in the south from the morning on, and gather and dusk belong to it. Without it (day three) the sky shows only the weather. */
export function skiesOf(name: DayName, season: Season, storm: boolean): Skies {
  const clear = (s: 'winter' | 'summer'): Tone => ({ ...(s === 'winter' ? WINTER : SUMMER)[name], ...OPEN[s][name] }), late = name === 'gather' || name === 'dusk', tone = storm ? toneOf(name, season) : { ...toneOf(name, season), front: 0 }; if (storm && late) return { open: tone, tone, shut: tone };
  const open = season === 'winter' || season === 'summer' ? clear(season) : { ...blend(clear('winter'), clear('summer'), season === 'spring' ? .6 : .4), below: SUMMER[name].below };
  // Without snow the ground throws nothing back: there the closed sky gives a little more, or grass and asphalt would be black at noon.
  // No sun, no hard shadow and no warm colour, the lamps earlier. What is dark already is not made darker.
  const k = late ? 1 : .82, shut: Tone = { ...tone, power: 0, above: grey(tone.above, 1), soft: tone.soft * (late ? 1 : season === 'winter' ? .9 : 1.1), zenith: grey(tone.zenith, k), rim: grey(tone.rim, k), cover: 1.2, lit: grey(tone.lit, late ? 1 : .72), shade: grey(tone.shade, k), storm: grey(tone.storm, 1), haze: grey(tone.haze, k), lamps: Math.max(tone.lamps, .3), torch: Math.max(tone.torch, .15) };
  return { open: { ...open, front: tone.front }, tone, shut };
}
/** How clear and how closed the sky is, 0 to 1 each; between them it is cloudy. */
export function skyNow(cloud: number, fall: number, mist: number) { const shut = Math.max(step01(cloud, .72, .9), step01(fall, 0, .4), step01(mist, .1, .6)); return { open: (1 - step01(cloud, .1, .6)) * (1 - shut), shut }; }
/** The daylight under the sky of this moment. */
export const under = (s: Skies, open: number, shut: number): Tone => { const t = open ? blend(s.tone, s.open, open) : s.tone; return shut ? blend(t, s.shut, shut) : t; };
const between3 = (a: Skies, b: Skies, k: number): Skies => ({ open: blend(a.open, b.open, k), tone: blend(a.tone, b.tone, k), shut: blend(a.shut, b.shut, k) });
/** The early lights as steps of Sky.dawn. */
export const EARLY: Partial<Record<LightName, number>> = { night: 0, dawn: .4, sunrise: 1 };
export const isDay = (name: LightName): name is DayName => EARLY[name] === undefined;

/** morning(): the first light. The sun is still under the horizon, below it a red strip, over it the edge of the coming clouds. strip: how red, nothing of it is left under closed clouds. sunup: where it will rise. south: the storm of day two. daySky(): everything later. */
const SKY_GLSL = `uniform float dawn, strip, south, dayK, cover, front; uniform vec3 sunup, sunAt, sunCol, zenith, rim, lit, shade, storm; uniform samplerCube heap;
vec3 morning(vec3 c, vec3 d) { vec3 n = normalize(d); float h = max(n.y, 0.0), s = max(dot(normalize(vec3(n.x, 0.0, n.z) + 1e-5), sunup), 0.0), near = s * s;
  vec3 day = mix(vec3(0.17, 0.19, 0.22), vec3(0.07, 0.09, 0.13), smoothstep(0.0, 0.7, h)); float edge = 0.115 + 0.018 * sin(n.x * 23.0) + 0.012 * sin(n.z * 41.0 + 1.0) + 0.006 * sin(n.x * 57.0 + n.z * 31.0);
  day = mix(day, mix(vec3(0.95, 0.20, 0.06), vec3(0.62, 0.24, 0.13), smoothstep(0.02, 0.11, h)), near * (1.0 - smoothstep(edge - 0.03, edge + 0.02, h)) * strip); day *= 1.0 - 0.45 * near * smoothstep(edge - 0.02, edge + 0.03, h) * (1.0 - smoothstep(0.35, 0.7, h));
  day *= 1.0 - 0.72 * south * smoothstep(0.35, 0.95, dot(normalize(vec3(n.x, 0.0, n.z) + 1e-5), vec3(-0.35, 0.0, 0.94))) * (1.0 - smoothstep(0.12, 0.6, h)); // the snow that comes from the south
  return mix(c, day, dawn) + c * dawn * 0.8; }
vec3 daySky(vec3 d, vec3 haze) { vec3 n = normalize(d); float h = max(n.y, 0.0), s = max(dot(n, sunAt), 0.0), side = smoothstep(-0.35, 0.9, normalize(n.xz + 1e-5).y);
  vec4 t = textureCube(heap, d); float f = front * side * (1.0 - 0.75 * smoothstep(0.20 + 0.5 * front, 1.0, h)), full = clamp(cover + 0.75 * f, 0.0, 1.2);
  vec3 c = mix(rim, zenith, pow(h, 0.55)) + sunCol * (0.10 * pow(s, 5.0) + 0.22 * pow(s, 60.0)); c = max(c, sunCol * 3.2 * smoothstep(0.99988, 0.99994, s));
  float k = smoothstep(1.0 - full, 1.28 - full, t.r); vec3 cloud = mix(shade, lit, clamp(t.g + 0.25 * (1.0 - k), 0.0, 1.0)) + sunCol * pow(s, 9.0) * (0.10 + 0.5 * k * (1.0 - k));
  cloud = mix(cloud, storm * (0.75 + 0.7 * t.g), smoothstep(0.15, 0.85, f)); c = mix(c, cloud, k * 0.97);
  return mix(c, haze, 0.97 * smoothstep(0.21, 0.03, n.y)); }`; // under the dark clouds the distance stays light
/** The clouds of the day, painted once: how thick they are, and how bright from below. */
const HEAP = `varying vec3 d; ${NOISE_GLSL} void main(){ vec3 n = normalize(d); vec2 p = n.xz / (max(n.y, 0.0) + 0.20); float a = fbm(p * 0.50 + vec2(5.1, 2.3)) * 0.60 + fbm(p * 1.7 + 4.0) * 0.28 + fbm(p * 5.3 + 1.0) * 0.12, b = fbm(p * 0.62 + vec2(5.6, 2.9)) * 0.5 + fbm(p * 2.1 + 4.7) * 0.32 + fbm(p * 7.0) * 0.18;
  gl_FragColor = vec4(smoothstep(0.22, 0.78, a), smoothstep(0.70, 0.28, b + 0.35 * (a - 0.5)), 0.0, 1.0); }`;

/** Exchanges one piece of a shader made elsewhere. Says so if that has been rewritten, instead of a night that never ends (test/day2-light.test.ts looks for them too). */
function swap(code: string, from: string, to: string) { if (!code.includes(from)) console.warn('daylight: a shader has changed, not found:', from); return code.replaceAll(from, to); }

/** What sky.ts has made: moon with its direction and the axes of its shadow, light of the sky, backdrop, distance. */
type Made = { moon: THREE.DirectionalLight; hemi: THREE.HemisphereLight; back: THREE.Scene; fog: THREE.FogExp2; haze: THREE.Color; murk: { value: number }; veil: { value: number }; dir: THREE.Vector3; side: THREE.Vector3; upward: THREE.Vector3 };
/** What this needs of town and yard. */
type Place = { city: { setCandles(k: number): void }; site: { readonly live: number; group: THREE.Object3D; interior: { root: THREE.Object3D } }; torch: THREE.Light };
export type DayLight = {
  readonly name: LightName; /** The daylight that is there or on its way. */ readonly tone: Tone; /** 0 night, 1 day. */ readonly day: number;
  /** The early morning, 0 night to 1 just before sunrise. Setting it ends any daylight at once. */ dawn: number;
  /** Changes to this light within so many seconds, 0 at once. Asking again for the same one does nothing, so a section may ask in every frame. */ ask(wish: LightName, seconds?: number): void;
  /** From sky.ts, before anything is compiled. old: the sky as it is without daylight. */ begin(made: Made, old: THREE.ShaderMaterial): void;
  /** Snow, rain and hail. */ falling(all: ({ material: THREE.ShaderMaterial } | null)[]): void;
  /** The mountains around the basin. */ peaks(m: THREE.ShaderMaterial): void;
  /** Walls of the town: what their panes mirror. And the streets: under a closed cloud nothing shines on wet asphalt but the sky. */ panes(wall: THREE.MeshStandardMaterial, road: THREE.MeshStandardMaterial): void;
  /** Under a closed cloud nothing glares on this wet ground: puddles in the yard and on the paths would look like snow by day. name: of its shader, one for each kind of ground. */ dull(ground: THREE.MeshStandardMaterial, name: string): void;
  /** Halos, beam and breath, from look-air.ts. */ air(a: { halo: THREE.ShaderMaterial; cone: THREE.ShaderMaterial; breath: THREE.MeshBasicMaterial }): void;
  /** The town, the yard and the player are there. Before the first picture. */ join(world: Place): void;
  /** From Sky.live(), after it has set the light of the night for this weather. fall: rain or snow, mist, cloud: 0..1. */ paint(fall: number, mist: number, cloud: number): void;
  /** Every frame, after sky, yard and look. */ update(dt: number): void;
};
export function createDaylight(ctx: Context): DayLight {
  const { scene, renderer, quality } = ctx, high = quality.name === 'high', season = climate.season, hue = new THREE.Color(), rgb = () => ({ value: new THREE.Color() }), put = (u: { value: THREE.Color }, c: Rgb, k = 1) => u.value.setRGB(c[0] * k, c[1] * k, c[2] * k);
  const DAWN = new THREE.Color(0x66717d), sunAt = { value: new THREE.Vector3(0, 1, 0) }, dayK = { value: 0 }, east = SUNRISE[season] * Math.PI / 180, sunup = { value: new THREE.Vector3(Math.sin(east), 0, -Math.cos(east)) }, storm = !ctx.power; // with the power of day three the storm of day two is over
  const dome = { dawn: { value: 0 }, strip: { value: 0 }, south: { value: 0 }, dayK, sunup, sunAt, cover: { value: 0 }, front: { value: 0 }, sunCol: rgb(), zenith: rgb(), rim: rgb(), lit: rgb(), shade: rgb(), storm: rgb(), heap: { value: null as THREE.CubeTexture | null } };
  const peak = { dayK, sunAt, peakLit: rgb(), peakSun: rgb() }, pane = { dayK, paneSky: rgb(), paneLow: rgb() }, fallen = { fallLit: rgb(), torchK: { value: 1 } }, lampK = { value: 1 }, dullK = { value: 0 }; fallen.fallLit.value.setRGB(1, 1, 1);

  // Where the light is now, where it came from and where it goes. day: how much of it is daylight, 0 the night and the early morning.
  type State = { dawn: number; day: number; skies: Skies }; let now: State = { dawn: 0, day: 0, skies: skiesOf('morning', season, storm) }, from = now, to = now, u = 1, span = 1, name: LightName = 'night', step = 0, shown = -1, was = false;
  // The daylight as the weather leaves it, made anew only when something has changed.
  let sight = { open: 0, shut: 0 }, seen = now.skies.tone, made: State | null = null;
  const UP = new THREE.Vector3(0, 1, 0), SUN = new THREE.Vector3(), place = ([a, h]: [number, number], o = new THREE.Vector3()) => o.setFromSphericalCoords(1, (90 - h) * Math.PI / 180, (180 - a) * Math.PI / 180); // +x east, +z south
  let sky: Made, night: { dir: THREE.Vector3; colour: THREE.Color; above: THREE.Color; below: THREE.Color; room: THREE.Texture | null }, pm: THREE.PMREMGenerator | null = null, room: THREE.WebGLRenderTarget | null = null, wander = 1;
  const aim = (d: THREE.Vector3) => { sky.dir.copy(d); sky.side.crossVectors(UP, d).normalize(); sky.upward.crossVectors(d, sky.side); };
  /** On high the sky also lights and mirrors. Its picture goes into the same texture every time: a new one would make three.js look at every material again. */
  function reflect() { if (!pm || !room || !night.room) return; const old = renderer.getRenderTarget(), next = now.day ? pm.fromScene(sky.back, 0, 50, 90000) : null; renderer.setRenderTarget(old); renderer.copyTextureToTexture(next?.texture ?? night.room, room.texture); next?.dispose(); }

  /** Lamps of the yard with their full strength; glass: what shines by itself; paper: signs without a light of their own. */
  let site: Place['site'] | null = null, city: Place['city'] | null = null, torch: THREE.Light | null = null, breath: THREE.MeshBasicMaterial | null = null, far: THREE.Sprite | null = null, fire: THREE.Light | null = null; const lamps: [THREE.Light, number][] = [], glass: [THREE.MeshBasicMaterial, THREE.Color][] = [], paper: [THREE.MeshBasicMaterial, THREE.Color][] = [], yard = [0, 1, 2, 3].map(() => new THREE.Color());
  return {
    get name() { return name; }, get tone() { return to.skies.tone; }, get day() { return now.day; },
    get dawn() { return now.dawn; }, set dawn(k) { now = from = to = { dawn: k, day: 0, skies: now.skies }; u = 1; name = k < .2 ? 'night' : k < .9 ? 'dawn' : 'sunrise'; },
    ask(wish, seconds = 45) {
      if (wish === name && (seconds || u === 1)) return; name = wish; const day = isDay(wish), skies = day ? skiesOf(wish, season, storm) : now.skies; from = day && !now.day ? { ...now, skies } : now;
      to = { dawn: day ? now.dawn : EARLY[wish]!, day: +day, skies }; step = 0; if (seconds) { u = 0; span = seconds; } else { u = 1; now = to; shown = -1; }
    },
    begin(made, old) {
      sky = made; night = { dir: made.dir.clone(), colour: made.moon.color.clone(), above: made.hemi.color.clone(), below: made.hemi.groundColor.clone(), room: scene.environment }; const map = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
      const cube = new THREE.WebGLCubeRenderTarget(high ? 1024 : quality.name === 'low' ? 256 : 512, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), own = new THREE.Scene(), ball = new THREE.Mesh(new THREE.SphereGeometry(80000, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: old.vertexShader, fragmentShader: HEAP })); own.add(ball);
      new THREE.CubeCamera(50, 90000, cube).update(renderer, own); ball.geometry.dispose(); ball.material.dispose(); dome.heap.value = cube.texture;
      Object.assign(old.uniforms, dome); old.fragmentShader = swap(swap(old.fragmentShader, 'uniform samplerCube open', `${SKY_GLSL} uniform samplerCube open`), 'c = mix(min(c,', 'if (dayK < 0.999) c = morning(c, d); if (dayK > 0.0) c = mix(c, daySky(d, haze), dayK); c = mix(min(c,');
      if (high && night.room) { pm = new THREE.PMREMGenerator(renderer); room = pm.fromScene(sky.back, 0, 50, 90000); scene.environment = room.texture; reflect(); } renderer.toneMapping = map;
    },
    falling(all) { for (const f of all) if (f) { const m = f.material; Object.assign(m.uniforms, fallen); m.vertexShader = 'uniform float torchK; uniform vec3 fallLit; ' + swap(m.vertexShader, 'c += vec3(1.0, 0.93, 0.82) *', 'c += torchK * vec3(1.0, 0.93, 0.82) *').replace(/(\bc = vec3\([\d., ]+\));/, '$1 * fallLit;'); } },
    peaks(m) { Object.assign(m.uniforms, peak, { moon: { value: night.dir } }); m.fragmentShader = 'uniform float dayK; uniform vec3 sunAt, peakLit, peakSun; ' + swap(swap(m.fragmentShader, 'haze * 1.', 'air * 1.'), 'float d = length(w.xz);', 'vec3 air = haze * (1.0 - 0.17 * dayK); if (dayK > 0.0) c = mix(c, mix(vec3(0.10, 0.125, 0.12), vec3(0.78, 0.82, 0.88), snow) * (peakLit + peakSun * max(dot(N, sunAt), 0.0)), dayK); float d = length(w.xz);'); },
    panes(wall, road) {
      this.dull(road, 'street by day');
      const before = wall.onBeforeCompile; wall.customProgramCacheKey = () => 'wall by day';
      wall.onBeforeCompile = (s, r) => { before.call(wall, s, r); Object.assign(s.uniforms, pane); s.fragmentShader = swap(swap(s.fragmentShader, 'vec3 streetGlow(vec3 r){', 'uniform float dayK; uniform vec3 paneSky, paneLow; vec3 streetGlow(vec3 r){'), '), sky, up); }', '), mix(sky, paneSky, dayK), up) * (1.0 - dayK * (1.0 - up)) + paneLow * dayK * (1.0 - up); }'); };
    },
    dull(ground, name) { // on a line of its own: three.js begins with #define, and nothing may stand before that
      const flat = ground.onBeforeCompile; ground.customProgramCacheKey = () => name; ground.onBeforeCompile = (s, r) => { flat.call(ground, s, r); s.uniforms.dullK = dullK; s.fragmentShader = 'uniform float dullK;\n' + swap(s.fragmentShader, 'float roughnessFactor = gRough;', 'float roughnessFactor = mix(gRough, max(gRough, 0.82), dullK);'); };
    },
    air(a) {
      breath = a.breath; yard.forEach((c, i) => c.copy(lampColor.value[i])); for (const m of [a.halo, a.cone]) m.uniforms.lampK = lampK;
      a.halo.vertexShader = 'uniform float lampK; ' + swap(a.halo.vertexShader, 'c = glow;', 'c = glow * lampK;'); a.cone.fragmentShader = 'uniform float lampK; ' + swap(a.cone.fragmentShader, '* k * 0.20', '* k * 0.20 * lampK');
    },
    join(world) {
      ({ city, site, torch } = world); const inside = site.interior.root; let n = 0;
      for (const o of site.group.children) { const l = o as THREE.Light; if ((o as THREE.PointLight).isPointLight && n++ === 1) fire = l; else if (l.isLight) lamps.push([l, l.intensity]); else if ((o as THREE.Sprite).isSprite) far = o as THREE.Sprite; } // door, fire, tent
      const look = (o: THREE.Object3D) => { if (o === inside) return; const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m?.isMeshBasicMaterial) { if (Math.max(m.color.r, m.color.g) > 1.5) glass.push([m, m.color.clone()]); else if (m.map && !m.transparent) paper.push([m, m.color.clone()]); } o.children.forEach(look); }; look(site.group);
    },
    paint(fall, mist, cloud) {
      const { open, shut } = skyNow(cloud, fall, mist); if (made !== now || open !== sight.open || shut !== sight.shut) { made = now; sight = { open, shut }; seen = under(now.skies, open, shut); }
      const { moon, hemi, fog, haze } = sky, { dawn, day: k } = now, t = seen;
      if (dawn) { haze.lerp(DAWN, dawn * .85); hemi.intensity *= 1 + 3.4 * dawn; moon.intensity *= 1 - .85 * dawn; } scene.environmentIntensity = 1.1 + 2 * dawn;
      dome.dawn.value = dawn; dome.strip.value = dawn * (1 - shut); dome.south.value = storm ? dawn : 0; dayK.value = k; aim(night.dir); moon.color.copy(night.colour); hemi.color.copy(night.above); hemi.groundColor.copy(night.below); if (quality.shadows) moon.shadow.intensity = 1; if (!k) { fog.color.copy(haze); return; }
      // The sun does not wander over the sky within a minute: it goes behind the clouds and comes again elsewhere. Heavy rain or snow takes it too, and brings the distance near.
      const old = u < 1 ? under(from.skies, open, shut).sun : t.sun, next = u < 1 ? under(to.skies, open, shut).sun : t.sun; wander = u < 1 && from.day && to.day && place(old).dot(place(next)) < .995 ? Math.abs(2 * ease(u) - 1) : 1; const thick = Math.max(fall, mist), sun = t.power * (1 - .8 * thick) * wander, dim = 1 - .25 * fall;
      place(wander === 1 ? t.sun : u < .5 ? old : next, SUN); sunAt.value.copy(SUN); if (t.glow) { sunAt.value.y -= .5 * t.glow; sunAt.value.normalize(); }
      if (k > .5) { aim(SUN); moon.color.setRGB(...t.colour); if (quality.shadows) moon.shadow.intensity = t.shadow; moon.intensity = sun * (2 * k - 1); } else moon.intensity *= 1 - 2 * k;
      hemi.color.lerp(hue.setRGB(...t.above), k); hemi.groundColor.lerp(hue.setRGB(...t.below), k); hemi.intensity = lerp(hemi.intensity, t.soft * dim * (climate.snow ? 1 : 1 + .4 * mist) * (high ? .55 : 1), k); scene.environmentIntensity = lerp(scene.environmentIntensity, .3 + .3 * t.soft, k);
      put({ value: hue }, t.haze, dim); haze.lerp(hue, k); fog.color.copy(haze); fog.density *= lerp(1, t.fog * (1 + .9 * fall), k); sky.murk.value = lerp(sky.murk.value, 26000 / (t.fog * (1 + 3 * thick)), k); sky.veil.value = lerp(sky.veil.value, 1, Math.min(1, k * 3));
      put(dome.sunCol, t.colour, Math.min(1.4, t.power * .5 + t.glow) * (1 - .9 * thick) * wander); for (const n of ['zenith', 'rim', 'lit', 'shade', 'storm'] as const) put(dome[n], t[n], dim); dome.cover.value = Math.max(t.cover, thick); dome.front.value = t.front;
      put(peak.peakLit, t.above, t.soft / Math.PI * .9 * dim); put(peak.peakSun, t.colour, sun / Math.PI);
    },
    update(dt) {
      if (u < 1) { u = Math.min(1, u + dt / span); const e = ease(u); now = u === 1 ? to : { dawn: lerp(from.dawn, to.dawn, e), day: lerp(from.day, to.day, e), skies: from.skies === to.skies ? to.skies : between3(from.skies, to.skies, e) }; step = Math.floor(u * 6); }
      const { day: k } = now, t = seen, mark = step + 10 * Math.round(sight.open * 3) + 100 * Math.round(sight.shut * 3); if (!k && !was) return; if (mark !== shown || (!k && was)) { shown = mark; reflect(); } was = k > 0;
      const live = site?.live ?? 1, on = lerp(1, t.lamps, k), white = lerp(1, Math.min(2, .5 + .6 * t.soft), k); lampK.value = on; fallen.torchK.value = lerp(1, t.torch, k); fallen.fallLit.value.setScalar(lerp(1, .55 + .7 * t.soft, k));
      dullK.value = k * Math.min(1, t.cover * 1.1); put(pane.paneSky, t.cover > .8 ? t.lit : t.rim, .9); put(pane.paneLow, t.haze, .55); city?.setCandles(-3 * k * (1 - t.lamps));
      for (const [l, full] of lamps) l.intensity = full * live * on; if (fire) fire.intensity *= lerp(1, .35 + .65 * t.lamps, k); for (const [m, c] of glass) m.color.copy(c).multiplyScalar((.015 + .985 * live) * lerp(1, .12 + .88 * t.lamps, k)); for (const [m, c] of paper) m.color.copy(c).multiplyScalar(white);
      yard.forEach((c, i) => lampColor.value[i].copy(c).multiplyScalar(on * (i === 2 ? 1 : live))); if (far) far.material.opacity *= on; breath?.color.set(0x8d949c).multiplyScalar(white); if (torch) torch.intensity = 11 * lerp(1, t.torch, k); renderer.toneMappingExposure = lerp(renderer.toneMappingExposure, t.expose, k);
    },
  };
}
