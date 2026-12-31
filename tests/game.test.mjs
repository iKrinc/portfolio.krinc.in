import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARDS, BOXES, FENCE, GATES, ROADS, ROUNDS, SPARKS, boardById, ground, inside, toRoad } from '../game/layout.js';
import { TASKS, createSim, verdict } from '../game/sim.js';

/** A driver that only follows the arrow the player sees. */
function follow(sim, seconds, until, seen = []) {
  let stuck = 0; let last = [0, 0];
  for (let i = 0; i < seconds * 60; i++) {
    const g = sim.goal(); let dir = null;
    if (g) { const dx = g.x - sim.car.x; const dz = g.z - sim.car.z; const d = Math.hypot(dx, dz) || 1; dir = { x: (dx / d) * .7, z: (dz / d) * .7 }; if (stuck > 40) { dir = { x: -dz / d, z: dx / d }; if (stuck > 90) stuck = 0; } }
    if (sim.mode === 'fall') dir = { x: Math.sin(i / 40), z: Math.cos(i / 55) };
    seen.push(...sim.step(1 / 60, { dir }).map((e) => e.type));
    assert.ok([sim.car.x, sim.car.y, sim.car.z, sim.car.v].every(Number.isFinite), 'the car has a real position');
    if (i % 6 === 0) { const moved = Math.hypot(sim.car.x - last[0], sim.car.z - last[1]); stuck = moved < .05 && sim.mode === 'drive' && Math.abs(sim.lift.y - sim.lift.to) < .1 ? stuck + 6 : stuck > 40 ? stuck + 6 : 0; last = [sim.car.x, sim.car.z]; }
    if (until(sim)) return i / 60;
  }
  return null;
}

test('following the arrow finishes the whole game, then it rewinds to the start', () => {
  const sim = createSim(); const seen = [];
  const time = follow(sim, 400, (s) => s.mode === 'end', seen);
  assert.ok(time, `stopped on ${sim.board.id} at ${sim.car.x.toFixed(1)}, ${sim.car.y.toFixed(1)}, ${sim.car.z.toFixed(1)}; done: ${sim.st.done}`);
  console.log(`arrow-following driver finished in ${Math.round(time)} s`);
  assert.deepEqual([...sim.st.done].sort(), [...TASKS].sort());
  assert.ok(seen.includes('lift') && seen.includes('jump') && !seen.includes('lost'));
  assert.equal(sim.rewind(), true);
  let least = 6; const steps = [];
  for (let i = 0; i < 60 * 25 && sim.mode === 'rewind'; i++) { sim.step(1 / 60); assert.ok(sim.st.done.length <= least); least = sim.st.done.length; steps.push(sim.car.y); }
  assert.equal(sim.mode, 'drive'); assert.equal(sim.st.done.length, 0); assert.ok(Math.max(...steps) > 40, 'the tape goes back up the tower');
  assert.ok(Math.hypot(sim.car.x + 4.6, sim.car.z - 4.6) < .1);
  assert.ok(follow(sim, 400, (s) => s.mode === 'end'), `second time: stopped on ${sim.board.id} at ${sim.car.x}, ${sim.car.y}, ${sim.car.z}; ${sim.mode} ${sim.st.done} lift ${sim.lift.y}`);
});

test('random driving never escapes the boards or gets stuck in a wall', () => {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const b of BOARDS) {
    const sim = createSim(); sim.place(b.id); let lost = 0; let keys = { x: 0, y: 1 };
    for (let i = 0; i < 60 * 60; i++) { if (i % 25 === 0) keys = { x: Math.round(rnd() * 2 - 1), y: rnd() < .75 ? 1 : -1 }; for (const e of sim.step(1 / 60, { keys })) if (e.type === 'lost') lost += 1; if (sim.mode === 'end') sim.resume(); }
    assert.equal(lost, 0, `fell off ${b.id}`);
  }
});

test('the end waits until every project is running', () => {
  const sim = createSim(); sim.place('contact'); const seen = [];
  follow(sim, 20, () => false, seen); assert.ok(seen.includes('missing')); assert.equal(sim.st.ended, false);
});

test('exactly one gate is safe, using the real SafeSpace checks', () => { assert.equal(GATES.filter((g) => verdict(g.url).safe).length, 1); });
test('nothing solid stands on a road', () => {
  for (const b of BOARDS) {
    for (const o of ROUNDS) if (inside(b.rect, o.x, o.z)) assert.ok(toRoad(b.id, o.x, o.z) > o.r + 1.1, `round at ${o.x}, ${o.z}`);
    for (const { r } of BOXES) if (!FENCE.includes(r) && inside(b.rect, r[0], r[1])) for (let x = r[0]; x <= r[2]; x += .3) for (let z = r[1]; z <= r[3]; z += .3) assert.ok(toRoad(b.id, x, z) > 1.1, `box at ${r}`);
  }
});
test('roads and sparks have something under them', () => {
  for (const [id, roads] of Object.entries(ROADS)) for (const p of roads.flat()) assert.ok(inside(boardById[id].rect, p[0], p[1], .1), `${id} ${p}`);
  for (const s of SPARKS) assert.notEqual(ground(s.x, s.z, 99, 9), null, `${s.x}, ${s.z}`);
});
