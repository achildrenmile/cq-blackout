import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { EARLY, SUNRISE, blend, createDaylight, isDay, skiesOf, skyNow, toneOf, under, type LightName, type Tone } from '../src/world/day2-light.ts';
import { STATES, WEATHER } from '../src/core/climate.ts';
const NAMES: LightName[] = ['night', 'dawn', 'sunrise', 'morning', 'noon', 'afternoon', 'gather', 'dusk'], DAY = NAMES.filter(isDay), SEASONS = ['winter', 'spring', 'summer', 'autumn'] as const, src = (f: string) => fs.readFileSync(new URL(`../src/world/${f}`, import.meta.url), 'utf8');
test('every name is either a step of the early morning or a daylight', () => { assert.deepEqual(NAMES.filter((n) => !isDay(n)), Object.keys(EARLY)); assert.equal(DAY.length, 5); });
test('the day has one brightest hour and ends with lamps on and no sun, in every season', () => {
  for (const s of SEASONS) {
    const t = DAY.map((n) => toneOf(n, s)), light = t.map((o) => o.power * Math.sin(o.sun[1] * Math.PI / 180) + o.soft); assert.equal(light.indexOf(Math.max(...light)), 1, s);
    assert.ok(t[2].front > t[1].front && t[3].front >= t[2].front, `${s}: the weather comes nearer`); assert.equal(t[4].power, 0); assert.equal(t[4].lamps, 1); assert.equal(t[1].torch, 0); assert.ok(t.every((o) => o.sun[1] >= 5), 'long shadows only as far as the shadow map reaches');
    for (const o of t) for (const c of [o.zenith, o.rim, o.lit, o.shade, o.storm, o.haze]) assert.ok(c.every((v) => v > 0 && v < 0.9), 'below the glow of lamps, which begins at 0.9');
  }
});
test('between two lights everything changes evenly', () => { const a = toneOf('noon', 'winter'), b = toneOf('dusk', 'winter'), m = blend(a, b, .5); assert.deepEqual(blend(a, b, 0), a); assert.equal(m.soft, (a.soft + b.soft) / 2); assert.equal(m.haze[2], (a.haze[2] + b.haze[2]) / 2); });
test('the pieces of the shaders of the night that the day exchanges are still there', () => {
  const sky = src('sky.ts'), air = src('look-air.ts'), city = src('city.ts');
  for (const p of ['uniform samplerCube open', 'c = mix(min(c,', 'float d = length(w.xz);', 'haze * 1.']) assert.ok(sky.includes(p), p); assert.equal(sky.split('c += vec3(1.0, 0.93, 0.82) *').length, 4, 'snow, rain, hail'); assert.equal([...sky.matchAll(/\bc = vec3\([\d., ]+\);/g)].length, 3);
  for (const p of ['c = glow;', '* k * 0.20']) assert.ok(air.includes(p), p); for (const p of ['vec3 streetGlow(vec3 r){', '), sky, up); }']) assert.ok(city.includes(p), p);
});

test('by day no wet ground glares: streets, yard and paths are dulled alike', () => {
  for (const f of ['city.ts', 'terrain.ts']) assert.equal(src(f).split('float roughnessFactor = gRough;').length, 2, f);
  const day = createDaylight({ scene: {}, renderer: {}, quality: { name: 'low' } } as never), mat = { onBeforeCompile(s: { fragmentShader: string }) { s.fragmentShader += '\n// own'; } }, shader = { uniforms: {} as Record<string, unknown>, fragmentShader: '#define STANDARD\nvoid main() {\nfloat roughnessFactor = gRough;\n}' };
  day.dull(mat as never, 'ground'); mat.onBeforeCompile(shader); assert.ok('dullK' in shader.uniforms); assert.match(shader.fragmentShader, /max\(gRough, 0\.82\), dullK\)/); assert.match(shader.fragmentShader, /\/\/ own/);
  for (const l of shader.fragmentShader.split('\n')) assert.ok(l.indexOf('#') < 1, `a # has to be the first on its line, or nothing of the ground is drawn: ${l}`);
  assert.match(src('city.ts'), /if \(!climate\.snow\) ctx\.day\?\.dull\(terrain\.mat/); assert.match(src('day2-light.ts'), /this\.dull\(road, 'street by day'\)/);
});

test('at night no puddle looks like snow: smooth wet ground mirrors the sky that is drawn, not the light of the hemisphere', async () => {
  const { MIRROR, mirrorSky } = await import('../src/world/wet-mirror.ts'), { ShaderChunk, ShaderLib } = await import('three'), whole = ShaderLib.physical.fragmentShader, begin = '#include <lights_fragment_begin>';
  assert.equal(whole.split(begin).length, 2); assert.match(ShaderChunk.lights_fragment_begin, /vec3 radiance = getIndirectLightRadiance\(/, 'three.js still puts the hemisphere into the mirror under this name');
  assert.ok(whole.indexOf(begin) < whole.indexOf('#include <lights_fragment_maps>'), 'the picture of the sky is added after it, and stays');
  const wet = mirrorSky(whole, false); assert.ok(wet.includes(MIRROR)); assert.equal(mirrorSky(whole, true), whole, 'with snow on the ground not one letter changes');
  assert.match(MIRROR, /smoothWet = gWet \*/, 'dry ground: nothing'); assert.match(MIRROR, /USE_ENVMAP\s+radiance = mix\(radiance, gSky, smoothWet\);\s+#else\s+radiance = mix\(radiance, gSky \* 2\.0, smoothWet\);/, 'not fogColor: on low that is a colour of the screen'); assert.match(src('look-ground.ts'), /uniform float gWet; uniform vec3 gSky;/); assert.match(src('sky.ts'), /skyTone\.value = fog\.color/); assert.ok(!/direct|irradiance/.test(MIRROR.replace(begin, '')), 'lamps, moon and torch glint as before');
  for (const l of MIRROR.split('\n')) assert.ok(!l.includes('#') || l.trim().startsWith('#'), l);
  for (const f of ['city.ts', 'terrain.ts']) assert.equal(src(f).split('s.fragmentShader = mirrorSky(s.fragmentShader);').length, 2, f);
});

const see = (name: LightName, season: typeof SEASONS[number], id: keyof typeof STATES, storm: boolean) => { const w = STATES[id], k = skyNow(w.cloud, w.fall, w.fog); return under(skiesOf(name as 'noon', season, storm), k.open, k.shut); };
const bright = (c: number[]) => c[0] * .3 + c[1] * .59 + c[2] * .11, warm = (c: number[]) => c[0] / c[2], heaven = (t: Tone) => bright(t.lit) + bright(t.shade) + bright(t.rim);
test('the day follows the weather: open when it is clear, as written when it is cloudy, no sun and no red in rain, snow and fog', () => {
  for (const s of SEASONS) for (const storm of [true, false]) for (const n of DAY) {
    const mine = Object.keys(WEATHER[s]) as (keyof typeof STATES)[], late = storm && (n === 'gather' || n === 'dusk'); for (const id of mine) { const t = see(n, s, id, storm); for (const c of [t.zenith, t.rim, t.lit, t.shade, t.storm, t.haze]) assert.ok(c.every((v) => v > 0 && v < .9), `${s} ${n} ${id}`); }
    if (late) { for (const id of mine) assert.deepEqual(see(n, s, id, true), toneOf(n, s), `${s} ${n} ${id}: the storm of the evening is there in every weather`); continue; }
    assert.deepEqual(see(n, s, 'cloudy', true), toneOf(n, s)); assert.ok(see(n, s, 'clear', storm).cover <= .5, `${s} ${n}: open`);
    for (const id of mine.filter((i) => ['wet', 'storm', 'heavy', 'fog'].includes(i))) { const t = see(n, s, id, storm); assert.equal(t.power, 0, `${s} ${n} ${id}`); assert.ok(t.cover >= 1); assert.ok(warm(t.rim) < 1.15 && warm(t.lit) < 1.15, `${s} ${n} ${id}: grey`); assert.ok(t.lamps >= .3); if (n !== 'dusk') assert.ok(t.soft > 1, 'bright enough to work'); }
  }
});
test('day two: its front stands in the south in every weather, and the storm of the evening darkens every sky', () => {
  for (const s of SEASONS) for (const id of Object.keys(WEATHER[s]) as (keyof typeof STATES)[]) { const t = DAY.map((n) => see(n, s, id, true)); assert.deepEqual(t.map((o) => o.front), DAY.map((n) => toneOf(n, s).front)); assert.ok(heaven(t[3]) < heaven(t[2]) && heaven(t[4]) < heaven(t[3]), `${s} ${id}`); }
});
test('day three: no front, and a clear dusk is open with the last light in the sky', () => {
  for (const s of SEASONS) { for (const n of DAY) for (const id of Object.keys(WEATHER[s]) as (keyof typeof STATES)[]) assert.equal(see(n, s, id, false).front, 0); const d = see('dusk', s, 'clear', false), g = see('gather', s, 'clear', false); assert.ok(d.cover < .4 && d.glow > .2 && d.power === 0); assert.ok(g.power > 1 && g.cover < .4); assert.equal(see('dusk', s, 'cloudy', false).glow, 0); }
});
test('the sky opens and closes evenly', () => { let o = 1, c = 0; for (let k = 0; k <= 1.001; k += .05) { const n = skyNow(k, 0, 0); assert.ok(n.open <= o && n.shut >= c && n.open * n.shut === 0); o = n.open; c = n.shut; } assert.deepEqual([o, c], [0, 1]); assert.equal(skyNow(.1, 1, 0).open, 0); });
test('the sun rises where it does in that month', () => { assert.ok(SUNRISE.summer < SUNRISE.spring && SUNRISE.spring < 90 && 90 < SUNRISE.autumn && SUNRISE.autumn < SUNRISE.winter); });
