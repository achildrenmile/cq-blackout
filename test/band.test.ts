import test from 'node:test';
import assert from 'node:assert/strict';
import { BANDS, CELL, CELLS, CLEAR, PASS, createTuning, describe, digits, garble, heardAt, holdHz, knobHz, offset, playing, station, traceOf, wheelHz, type Tuning } from '../src/radio/band.ts';
import { RTTY, js8, morseTimes, rtty, sstv, upTo } from '../src/radio/modes.ts';
import { DESK } from '../src/story/desk-text.ts';
import { CONTACTS } from '../src/story/station.ts';

type Hint = string | Record<string, unknown>;
const run = (t: Tuning, seconds: number, dt = 1 / 60) => { for (let s = 0; s < seconds; s += dt) if (t.update(dt)) return true; return false; };

test('every signal lies where the band plan has its kind', () => {
  const { from, to, stations } = BANDS.shortwave; assert.deepEqual([from, to], [3.5e6, 3.8e6]);
  for (const s of stations) { if (s.kind === 'cw') assert.ok(s.hz > from && s.hz < 3.57e6, s.id); if (['fsk', 'mfsk'].includes(s.kind)) assert.ok(s.hz > 3.57e6 && s.hz < 3.6e6, s.id); if (s.kind === 'voice') assert.ok(s.hz >= 3.603e6 && s.hz <= to, s.id); }
  assert.equal(station(BANDS.shortwave, 'wien')!.hz, 3.643e6); assert.equal(BANDS.shortwave.side, -1);
  for (const s of BANDS.satellite.stations) if (s.kind === 'voice') assert.ok(s.hz >= 10489.65e6 && s.hz + 2700 <= 10489.85e6 && Math.abs(s.hz - 10489.75e6) > 5000, s.id); assert.equal(BANDS.satellite.side, 1);
});

test('voices do not lie on top of each other', () => { for (const b of Object.values(BANDS)) { const v = b.stations.filter((s) => s.kind === 'voice').map((s) => s.hz).sort((x, y) => x - y); v.slice(1).forEach((hz, i) => assert.ok(hz - v[i] > 5000)); } });

test('lower sideband: dial too high sounds too high; upper sideband the other way round', () => {
  assert.equal(offset(BANDS.shortwave, 3643300, 3643000), 300); assert.equal(offset(BANDS.satellite, 10489791800, 10489791500), -300);
  assert.equal(describe(BANDS.shortwave, 3643800), 'high'); assert.equal(describe(BANDS.shortwave, 3642800), 'bitLow'); assert.equal(describe(BANDS.shortwave, 3643050), 'clear'); assert.equal(describe(BANDS.shortwave, 3643000, false), 'gap');
  assert.equal(describe(BANDS.shortwave, BANDS.shortwave.start), 'cw'); assert.equal(describe(BANDS.shortwave, 3.69e6), 'none');
  for (const b of Object.values(BANDS)) for (let f = b.from; f < b.to; f += 500) assert.ok(DESK.heard[describe(b, f)]);
});

test('the frequency reads like on the set', () => { assert.equal(digits(3643000), '3.643.00'); assert.equal(digits(3570540), '3.570.54'); assert.equal(digits(10489791500), '10489.791.50'); });

test('slowly the dial is fine, quickly it crosses the band', () => {
  assert.ok(knobHz(1 / 36, 0.2) < 80, 'ten degrees'); assert.ok(knobHz(1, 2.5) > 15000); assert.ok(knobHz(-1, -2.5) < -15000); assert.ok(wheelHz(1, 0) <= CLEAR); assert.ok(wheelHz(1, 30) > 800);
  assert.equal(holdHz(0.1), 0); let f = 0; for (let s = 0; s < 4.5; s += 0.02) f += holdHz(s) * 0.02; assert.ok(f > 25000 && f < 110000, `${f}`);
});

test('the voice has to stay clear for a moment, sweeping across it is not enough', () => {
  const t = createTuning(BANDS.shortwave); assert.equal(run(t, 3), false); t.turn(3643060 - t.dial); assert.equal(run(t, 0.5), false); assert.equal(run(t, 1), true); run(t, 2); assert.ok(Math.abs(t.off) < 1, 'it clicks into place');
  const p = createTuning(BANDS.shortwave, { dial: 3643000 }); for (let i = 0; i < 200; i++) assert.equal(p.update(1 / 60, false), null, 'nobody speaks'); assert.equal(run(p, 1), true);
  const q = createTuning(BANDS.shortwave, { dial: 3640000 }); let hit = false; for (let i = 0; i < 400; i++) { q.turn(15); hit ||= !!q.update(1 / 60); } assert.equal(hit, false);
});

test('help gets plainer, and in the end somebody turns the dial for you', () => {
  for (const [name, b] of Object.entries(BANDS)) {
    const t = createTuning(b), seen: (string | undefined)[] = []; let offered = 0; for (let s = 0; s < 60; s += 0.1) { t.update(0.1); const k = t.hint?.join(); if (k !== seen.at(-1)) seen.push(k); if (t.offer && !offered) offered = s; }
    assert.ok(seen.length >= 3, `${name}: ${seen}`); assert.ok(offered > 20 && offered < 40); assert.ok(t.marked); const hints: Record<string, Hint> = DESK.hints, own = hints[name] as Record<string, Hint>; for (const k of seen) { const [a, v] = k!.split(','); const h = own[a] ?? hints[a]; assert.equal(typeof (typeof h === 'string' ? h : (h as Record<string, string>)[v]), 'string', k); }
    t.assist(); assert.equal(run(t, 8), true);
  }
  const t = createTuning(BANDS.shortwave, { dial: 3643700 }); run(t, 8); assert.deepEqual(t.hint, ['high', -1]); assert.match(DESK.hints.high[-1], /links/);
  const u = createTuning(BANDS.satellite, { dial: station(BANDS.satellite, 'hamburg')!.hz - 700 }); run(u, 8); assert.deepEqual(u.hint, ['high', 1]);
});

test('a tap brings a trace into the bracket, but not onto the right frequency by itself', () => { for (const b of Object.values(BANDS)) { const t = createTuning(b), v = station(b, b.target)!.hz; t.jump(v + b.side * 1200); assert.ok(Math.abs(t.off) < 800 && Math.abs(t.off) > CLEAR); t.jump(v + b.side * 1500); assert.equal(Math.abs(t.off), 250); assert.equal(heardAt(b, t.dial)!.id, b.target); } });

test('words beside the frequency lose letters', () => { const s = 'Bei uns ist es auch finster.', n = (o: number) => [...garble(s, o)].filter((c) => c === '·').length; assert.equal(garble(s, 40), s); assert.ok(n(200) > 0 && n(200) < n(400)); assert.equal(n(600), 22); });

test('trace of a recording: a tone lands in its cell', () => { const rate = 24000, d = Float32Array.from({ length: rate }, (_, i) => Math.sin(2 * Math.PI * 1237 * i / rate)), r = traceOf(d, rate), l = 5 * CELLS; assert.ok(r[l + Math.floor(1237 / CELL)] > 250); assert.ok(r[l + 4] < 60); });

test('timetable of a station', () => { const tr = { id: 'x', hop: 0, at: 1000, loop: true, seconds: 10, parts: [{ at: 1, seconds: 3 }] }; assert.equal(playing(tr, 1500), null); assert.ok(playing(tr, 3000)); assert.ok(playing(tr, 13000)); assert.equal(playing({ ...tr, until: 12000 }, 13000), null); });

test('what a tuned contact says to somebody else is not what the player hears later, and gives the callsign', () => { for (const c of Object.values(CONTACTS)) if (c.tune) { assert.ok(BANDS[c.tune.band]); const later = c.turns.flatMap((t) => t.lines.map((l) => l.text)); assert.ok(c.tune.loop.some((t) => /OE0[A-Z]{3}/.test(t))); for (const t of c.tune.loop) assert.ok(!later.includes(t), t); } });

test('among the voices nobody says that this is where Morse is', () => { const t = createTuning(BANDS.shortwave, { dial: 3637000 }); t.update(0.1); assert.deepEqual(t.hint, ['look']); });

// ---- modes ----
test('RTTY can be read back from its tones', () => {
  for (const text of ['CQ CQ DE OE0XWB OE0XWB = WETTERBERICHT', 'AUENBRUCK: SCHNEEFALL, -3 GRAD. SPAETER NEBEL MOEGLICH.', ...CONTACTS.rtty.turns.flatMap((t) => t.lines.map((l) => l.screen).filter((s) => !!s) as string[])]) {
    const { tones, items, seconds } = rtty(text); assert.equal(items.map((i) => i.char).join(''), text);
    const bit = 1 / 45.45, at = (t: number) => { let s = 0; for (const [f, d] of tones) { s += d; if (t < s) return f === RTTY.mark ? 1 : 0; } return 1; }; let out = '', fig = false;
    const L: Record<number, string> = { 1: 'E', 3: 'A', 4: ' ', 5: 'S', 6: 'I', 7: 'U', 9: 'D', 10: 'R', 11: 'J', 12: 'N', 13: 'F', 14: 'C', 15: 'K', 16: 'T', 17: 'Z', 18: 'L', 19: 'W', 20: 'H', 21: 'Y', 22: 'P', 23: 'Q', 24: 'O', 25: 'B', 26: 'G', 28: 'M', 29: 'X', 30: 'V' }, F: Record<number, string> = { 1: '3', 3: '-', 4: ' ', 7: '7', 6: '8', 10: '4', 12: ',', 14: ':', 16: '5', 17: '+', 19: '2', 21: '6', 22: '0', 23: '1', 24: '9', 28: '.', 29: '/', 30: '=' };
    for (let t = 0; t < seconds - bit; t += 7.5 * bit) { assert.equal(at(t + bit / 2), 0, 'start bit'); let c = 0; for (let b = 0; b < 5; b++) c |= at(t + (1.5 + b) * bit) << b; if (c === 27) fig = true; else if (c === 31) fig = false; else out += (fig ? F : L)[c]; } assert.equal(out, text);
  }
});
test('Morse: a letter is there when it has been heard', () => { const { items, seconds } = morseTimes('CQ K', 0.1); assert.deepEqual(items.map((i) => i.char).join(''), 'CQ K'); assert.equal(items[0].code, '−·−·'); assert.ok(Math.abs(items[0].to - 1.1) < 1e-9); assert.ok(Math.abs(items[3].to - (1.1 + 0.3 + 1.3 + 0.7 + 0.9)) < 1e-9); assert.equal(upTo(items, 1.2), 1); assert.ok(seconds > items[3].to); });
test('JS8 and SSTV tones', () => { const j = js8('OE0GZN: HEARTBEAT JN77'); assert.ok(j.tones.every(([f]) => f >= 1500 && f < 1550)); assert.ok(j.seconds < 6); const p = sstv((x) => x / 9); assert.equal(p.tones[1][0], 1500); assert.equal(Math.round(p.tones[10][0]), 2300); assert.ok(Math.abs(p.tones.reduce((s, [, d]) => s + d, 0) - p.seconds) < 1e-6); });
test('no word of the desk is written into the code of the panels', async () => { const { readFileSync } = await import('node:fs'); for (const f of ['receiver', 'desk', 'desk-pictures']) assert.doesNotMatch(readFileSync(new URL(`../src/ui/${f}.ts`, import.meta.url), 'utf8').replace(/\/\/.*$/gm, ''), /[äöüÄÖÜß]/, f); assert.ok(PASS[0] < PASS[1]); });
