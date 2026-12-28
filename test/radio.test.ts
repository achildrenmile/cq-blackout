import test from 'node:test';
import assert from 'node:assert/strict';
import { link, MODES, freeSpaceLoss, knifeEdgeLoss, loraSensitivity } from '../src/radio/propagation.ts';
import { createNetwork } from '../src/radio/network.ts';

const flat = { groundAt: () => 0, clutterAt: () => 0 };
// North-south ridge at x = 1000, triangular, 100 m high, 150 m half width.
const ridge = { groundAt: (x: number) => Math.max(0, 100 * (1 - Math.abs(x - 1000) / 150)), clutterAt: () => 0 };
const near = (actual: number, expected: number, tolerance: number) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not within ${tolerance} of ${expected}`);
const at = (x: number, h = 1.5, z = 0) => ({ x, z, h });

test('formulas match textbook values', () => {
  near(freeSpaceLoss(1000, 446), 32.45 + 20 * Math.log10(446), 0.02);
  near(freeSpaceLoss(10000, 869.618), 32.45 + 20 + 20 * Math.log10(869.618), 0.02);
  near(knifeEdgeLoss(0), 6.03, 0.02);
  near(knifeEdgeLoss(1), 13.9, 0.1);
  near(knifeEdgeLoss(2.4), 20.5, 0.2);
  assert.equal(knifeEdgeLoss(-1), 0);
  near(loraSensitivity(125000, 7, 6), -124.5, 0.1);
  near(MODES.mesh.sensitivity, -130.04, 0.05);
});

test('high antennas over flat ground see free space only', () => {
  for (const mode of ['pmr', 'mesh'] as const) {
    const m = MODES[mode];
    const r = link(at(0, 40), at(2000, 40), flat, { mode });
    near(r.rssi, m.eirp + m.rxGain - (32.45 + 20 * Math.log10(2) + 20 * Math.log10(m.freqMHz)), 0.05);
    assert.equal(r.los, true);
    assert.equal(r.fresnel, 1);
    assert.equal(r.ok, true);
  }
});

test('low antennas over flat ground follow plane-earth loss', () => {
  const r = link(at(0), at(3000), flat, { mode: 'pmr' });
  const loss = 40 * Math.log10(3000) - 20 * Math.log10(1.5 * 1.5);
  near(r.rssi, MODES.pmr.eirp + MODES.pmr.rxGain - loss, 0.1);
  assert.equal(r.los, true);
  assert.ok(r.fresnel < 0.6);
});

test('earth curvature blocks a long path over flat ground', () => {
  assert.equal(link(at(0), at(8000), flat).los, true);
  assert.equal(link(at(0), at(20000), flat).los, false);
});

test('a sharp ridge costs exactly the knife-edge loss', () => {
  const wall = { groundAt: (x: number) => (Math.abs(x - 1000) < 5 ? 80 : 0) };
  const r = link(at(0, 40), at(2000, 40), wall, { step: 10 });
  const lambda = 299.792458 / 446;
  const bulge = 1e6 / (2 * (4 / 3) * 6371000);
  const v = (40 + bulge) * Math.sqrt((2 * 2000) / (lambda * 1000 * 1000));
  near(r.excessLoss, knifeEdgeLoss(v), 0.01);
});

test('ridge blocks and reports where', () => {
  // 20 m masts: with handhelds, plane-earth loss on open ground already costs almost as much.
  const open = link(at(0, 20), at(2000, 20), flat, { mode: 'mesh' });
  const r = link(at(0, 20), at(2000, 20), ridge, { mode: 'mesh' });
  assert.equal(r.los, false);
  assert.equal(r.fresnel, 0);
  assert.equal(r.blockedBy, 'terrain');
  assert.ok(r.margin < open.margin - 10);
  near(r.worst!.x, 1000, 15);
  near(r.worst!.excess, 80, 10);
});

test('links are symmetric', () => {
  const env = {
    groundAt: (x: number, z: number) => 30 * Math.sin(x / 170) + 20 * Math.cos(z / 210 + x / 500),
    clutterAt: (x: number, z: number) => (Math.sin(x / 13) * Math.sin(z / 17) > 0.3 ? 14 : 0),
  };
  for (let i = 0; i < 50; i++) {
    const a = { x: i * 37, z: i * 11, h: 1.5 + (i % 4) };
    const b = { x: 2500 - i * 61, z: 900 - i * 53, h: 1.5 };
    assert.deepEqual(link(a, b, env, { mode: 'mesh' }), link(b, a, env, { mode: 'mesh' }));
  }
});

test('margin falls with distance and with ridge height, rises with antenna height', () => {
  for (const mode of ['pmr', 'mesh'] as const) {
    let last = Infinity;
    for (let d = 50; d < 15000; d += 50) {
      const { margin, quality } = link(at(0), at(d), flat, { mode });
      assert.ok(margin <= last + 1e-9, `${mode} margin rises at ${d} m`);
      assert.ok(quality >= 0 && quality <= 1);
      last = margin;
    }
    last = Infinity;
    for (let top = 0; top <= 300; top += 5) {
      const env = { groundAt: (x: number) => Math.max(0, top * (1 - Math.abs(x - 1000) / 150)) };
      const { margin } = link(at(0, 10), at(2000, 10), env, { mode });
      assert.ok(margin <= last + 1e-9, `${mode} margin rises at ridge ${top} m`);
      last = margin;
    }
    last = -Infinity;
    for (let h = 1; h <= 60; h++) {
      const { margin } = link(at(0, h), at(3000, h), flat, { mode });
      assert.ok(margin >= last - 1e-9, `${mode} margin falls at antenna ${h} m`);
      last = margin;
    }
  }
});

test('buildings cost signal, near the ends, mid path and around the antenna', () => {
  const block = (from: number, to: number, height: number) => ({ groundAt: () => 0, clutterAt: (x: number) => (x >= from && x <= to ? height : 0) });
  const a = at(0, 1.5);
  const b = at(1500, 1.5);
  const open = link(a, b, flat);
  for (const env of [block(20, 40, 15), block(1460, 1480, 15), block(700, 760, 25), block(-10, 10, 15)]) {
    const r = link(a, b, env);
    assert.ok(r.margin < open.margin - 1, 'building has no effect');
    assert.equal(r.los, false);
    assert.equal(r.blockedBy, 'building');
  }
  const low = link(a, b, block(20, 40, 5)).margin;
  const high = link(a, b, block(20, 40, 15)).margin;
  assert.ok(high <= low);
  // Antennas well above the roofs do not notice them.
  const roofs = block(0, 1500, 15);
  near(link(at(0, 60), at(1500, 60), roofs).margin, link(at(0, 60), at(1500, 60), flat).margin, 0.01);
  // Dense city: PMR works along a street or two, not across town.
  const city = { groundAt: () => 0, clutterAt: (x: number) => (((x % 60) + 60) % 60 > 15 ? 15 : 0) };
  assert.equal(link(at(5), at(300), city).ok, true);
  assert.equal(link(at(5), at(3000), city).ok, false);
});

test('same place and very short links are finite', () => {
  for (const d of [0, 0.5, 1, 3, 12]) {
    const r = link(at(0), at(d), { groundAt: () => 0, clutterAt: () => 15 });
    assert.ok(Number.isFinite(r.rssi) && r.ok);
  }
});

test('a relay on the ridge fixes the mesh, not PMR', () => {
  // A higher, city-bound version of the ridge that mesh cannot diffract over.
  const env = {
    groundAt: (x: number) => Math.max(0, 180 * (1 - Math.abs(x - 1000) / 400)),
    clutterAt: (x: number) => (Math.abs(x - 30) < 12 || Math.abs(x - 1970) < 12 ? 15 : 0),
  };
  const net = createNetwork(env);
  net.addNode({ id: 'leuchtturm', ...at(0) });
  net.addNode({ id: 'leitstelle', ...at(2000) });
  const blocked = net.route('leuchtturm', 'leitstelle', 'mesh');
  assert.equal(blocked.ok, false);
  assert.deepEqual(blocked.path, []);
  assert.equal(blocked.weakest!.los, false);

  net.addNode({ id: 'kogel', ...at(1000, 4) });
  const relayed = net.route('leuchtturm', 'leitstelle', 'mesh');
  assert.equal(relayed.ok, true);
  assert.deepEqual(relayed.path, ['leuchtturm', 'kogel', 'leitstelle']);
  assert.ok(relayed.weakest!.margin > 0);
  assert.equal(net.route('leuchtturm', 'leitstelle', 'pmr').ok, false);

  net.removeNode('kogel');
  assert.equal(net.route('leuchtturm', 'leitstelle', 'mesh').ok, false);
});

test('hop limit, relay flag and modes are respected', () => {
  // Walls every 1000 m, nodes between them only reach their neighbours via the tops.
  const env = { groundAt: (x: number) => (Math.abs((((x % 3000) + 3000) % 3000) - 1500) < 40 ? 400 : 0) };
  const net = createNetwork(env);
  for (const [id, x, h] of [['a', 0, 1.5], ['r1', 1500, 5], ['r2', 4500, 5], ['b', 6000, 1.5]] as [string, number, number][]) {
    net.addNode({ id, x, z: 0, h });
  }
  assert.deepEqual(net.route('a', 'b', 'mesh').path, ['a', 'r1', 'r2', 'b']);
  assert.ok(net.route('a', 'b', 'mesh', { maxHops: 2 }).attempt.length <= 3);
  assert.equal(net.route('a', 'b', 'pmr').attempt.length, 2);
  net.updateNode('r1', { relay: false });
  assert.ok(!net.route('a', 'b', 'mesh').attempt.includes('r1'));
  net.updateNode('b', { modes: ['pmr'] });
  assert.equal(net.route('a', 'b', 'mesh').weakest, null);
  assert.equal(net.route('a', 'nobody', 'mesh').ok, false);
});

test('links are cached until a node changes', () => {
  let calls = 0;
  const net = createNetwork({ groundAt: () => (calls++, 0) });
  net.addNode({ id: 'a', ...at(0) });
  net.addNode({ id: 'b', ...at(500) });
  const first = net.route('a', 'b', 'pmr').weakest!.margin;
  const after = calls;
  net.route('b', 'a', 'pmr');
  net.updateNode('a', { x: 0 });
  net.route('a', 'b', 'pmr');
  assert.equal(calls, after);
  net.updateNode('a', { x: -500 });
  assert.ok(net.route('a', 'b', 'pmr').weakest!.margin < first);
  assert.ok(calls > after);
});

test('a 5 km link is fast', () => {
  const env = {
    groundAt: (x: number, z: number) => 40 * Math.sin(x / 300) + 25 * Math.cos(z / 260),
    clutterAt: (x: number, z: number) => (Math.sin(x / 13) * Math.sin(z / 17) > 0.3 ? 14 : 0),
  };
  // Processor time, not the clock on the wall, and the best of a few runs: other programs on the machine must not decide this.
  const run = (n: number) => {
    const t = process.cpuUsage();
    for (let i = 0; i < n; i++) link(at(i), at(5000, 1.5, i), env, { mode: 'mesh' });
    const { user, system } = process.cpuUsage(t);
    return (user + system) / 1000 / n;
  };
  run(200);
  const ms = Math.min(...Array.from({ length: 5 }, () => run(200)));
  console.log(`5 km link: ${ms.toFixed(4)} ms`);
  assert.ok(ms < 2);
});
