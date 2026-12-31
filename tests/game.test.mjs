import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARDS, BOXES, DOCK, FENCE, GATES, RAMPS, ROADS, ROUNDS, ground, inside } from '../game/layout.js';
import { TASKS, createSim, verdict } from '../game/sim.js';
import { STOPS } from '../game/projects.js';
import { driver, play } from './driver.mjs';
import { pockets } from './helpers.mjs';

const land = (s) => { for (let i = 0; i < 90; i++) s.step(1 / 60); return s; };
const at = (id, x, z, a = 0) => { const s = createSim(); s.place(id); land(s); Object.assign(s.car, { x, z, a, v: 0, vx: 0, vz: 0 }); return s; };
const ended = (s) => s.st.ended;

test('following the guide line finishes a lap, a second lap starts fresh, and rewind undoes everything', () => {
  const s = createSim(); const home = s.blocks.list.map((o) => [o.b.x, o.b.z]); const events = []; const drive = driver();
  const t = play(s, drive, 240, ended, { onEvent: (e) => events.push(e.type) });
  assert.ok(t > 40 && t < 160, `lap took ${t}`); assert.deepEqual([...s.st.done].sort(), [...TASKS].sort()); assert.ok(events.includes('knock') && events.includes('boost') && events.includes('jump')); assert.ok(s.lapTime > 40);
  s.resume(); assert.ok(play(s, drive, 60, (q) => q.st.lap === 2) !== null, 'the road does not lead back to the start'); assert.deepEqual(s.st.done, []); assert.equal(s.blocks.count('start'), 0);
  assert.ok(play(s, drive, 240, ended) !== null, 'the second lap cannot be finished');
  assert.ok(s.rewind()); for (let i = 0; i < 60 * 30 && s.mode === 'rewind'; i++) s.step(1 / 60);
  assert.equal(s.mode, 'drive'); assert.equal(s.board.id, 'start'); assert.equal(s.st.done.length, 0);
  s.blocks.list.forEach((o, i) => assert.ok(Math.hypot(o.body.position.x - home[i][0], o.body.position.z - home[i][1]) < .1, `block ${i} did not go back`));
});
test('slow phones, shaky hands and small screens can all finish', () => {
  for (const [o, fps] of [[{ slow: 12, pace: .7 }, 24], [{ wobble: .45 }, 60], [{ pace: .5, side: -1 }, 144]]) assert.ok(play(createSim(), driver(o), 420, ended, { fps }) !== null, JSON.stringify(o));
});
test('the lap only ends when every board is done, and says what is missing', () => {
  const s = at('contact', DOCK.x, DOCK.z); s.step(1 / 60); assert.equal(s.st.ended, false); assert.match(s.task().text, /Still to do: .*Filo/);
});
test('there is nowhere to get wedged', () => { for (const b of BOARDS) assert.deepEqual(pockets(b), [], b.id); });
test('exactly one link is safe, by the real SafeSpace checks', () => { assert.equal(GATES.filter((g) => verdict(g.url).safe).length, 1); });
test('a wrong link throws the car back, and the guide line never crosses a closed gate', () => {
  const wrong = GATES.find((g) => !verdict(g.url).safe); const s = at('safespace', 56, wrong.z, Math.PI);
  for (let i = 0; i < 240; i++) s.step(1 / 60, { dir: { x: -1, z: 0 } }); assert.ok(s.car.x > wrong.x); assert.ok(s.st.gates.includes('no'));
  const g = createSim(); play(g, driver(), 200, (q) => q.st.done.includes('safespace')); const open = GATES[g.st.gates.indexOf('open')];
  for (const z of [-30, -34, -41, -46]) { Object.assign(g.car, { x: 54, z }); const w = g.path(); for (let i = 1; i < w.length; i++) if ((w[i - 1].x - 47) * (w[i].x - 47) < 0) assert.ok(Math.abs(w[i].z - open.z) < 2, `crosses at ${w[i].z}`); }
});
test('a target straight behind the car is reached, not circled', () => {
  const s = at('skills', -50, 0); const t = play(s, (q) => { const d = Math.hypot(-56 - q.car.x, 1.5 - q.car.z) || 1; return { x: (-56 - q.car.x) / d, z: (1.5 - q.car.z) / d }; }, 8, (q) => Math.hypot(-56 - q.car.x, 1.5 - q.car.z) < 1); assert.ok(t !== null);
});
test('a pile of blocks cannot hold the car', () => {
  for (const [id, x, far] of [['start', -101, -76], ['skills', -57, -31], ['filo', -100, -119]]) { const z = id === 'filo' ? -31 : 4.6; const s = at(id, x, z, id === 'filo' ? Math.PI : 0); const dir = { x: Math.sign(far - x), z: 0 }; assert.ok(play(s, () => dir, 9, (q) => (q.car.x - far) * dir.x > 0) !== null, id); }
});
test('missing the jump puts you back before the ramp', () => {
  const s = at('work', 13, 4.6); Object.assign(s.car, { x: 20, y: 4, v: 0, vx: 0, grounded: false }); const seen = []; for (let i = 0; i < 180; i++) seen.push(...s.step(1 / 60).map((e) => e.type)); assert.ok(seen.includes('lost')); assert.equal(s.board.id, 'work'); assert.ok(s.car.grounded);
});
test('rewinding in the middle of the fall works', () => {
  const s = at('icarus', -46, -31, Math.PI); play(s, () => ({ x: -1, z: 0 }), 6, (q) => q.mode === 'fall'); assert.equal(s.mode, 'fall'); s.rewind(); s.step(.3); s.skip(); s.step(.1); assert.equal(s.mode, 'drive'); assert.equal(s.board.id, 'start');
});
test('nothing solid stands on a road, and every road has a floor', () => {
  for (const b of BOARDS) for (const pts of ROADS[b.id]) for (let i = 1; i < pts.length; i++) for (let k = 0; k <= 20; k++) {
    const x = pts[i - 1][0] + ((pts[i][0] - pts[i - 1][0]) * k) / 20; const z = pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * k) / 20; assert.ok(ground(x, z, b.y + 3, 0) !== null, `${b.id} ${x},${z}`);
    for (const o of BOXES) if (Math.abs(o.y - b.y) < 1.4 && !FENCE.includes(o.r)) assert.ok(!inside(o.r, x, z, .85), `${b.id} box at ${x},${z}`);
    for (const o of ROUNDS) if (Math.abs(o.y - b.y) < 1.4) assert.ok(Math.hypot(o.x - x, o.z - z) > o.r + .85, `${b.id} round at ${x},${z}`);
  }
});
test('the boards form a closed lap and each one has its words', () => { assert.deepEqual(STOPS.map((s) => s.id).sort(), BOARDS.map((b) => b.id).sort()); assert.ok(RAMPS.some((r) => Math.abs(r.rect[0] + 115) < .1 && Math.abs(r.rect[2] + 105) < .1), 'contact does not lead back to the start'); });
test('an unfinished level keeps the guide, even from the next board', () => {
  for (const [id, x, z] of [['start', -58, 0], ['skills', -14, 0], ['kuralagam', 44, -29], ['crawlix', -99, -28], ['filo', -122, -6]]) {
    const s = at(id, x, z); const b = BOARDS.find((o) => inside(o.rect, x, z)); s.car.y = b.y; for (let i = 0; i < 30; i++) s.step(1 / 60);
    assert.equal(s.board.id, b.id, id); assert.equal(s.level, id); assert.match(s.task().text, /not finished/); const home = BOARDS.find((o) => o.id === id); const g = s.goal(); assert.ok(inside(home.rect, g.x, g.z, 2), `${id} leads to ${g.x},${g.z}`); assert.ok(s.path().every((p) => Number.isFinite(p.x + p.z)));
    assert.ok(play(s, driver(), 90, (q) => q.st.done.includes(id)) !== null, `${id} cannot be finished after going back`);
  }
});
test('a level is only finished when everything in it is done', () => {
  const s = createSim(); const seen = {}; play(s, driver(), 240, ended, { onEvent: (e) => { if (e.type === 'done') seen[e.id] = { ...s.st, fell: { ...s.st.fell } }; } });
  assert.equal(seen.start.fell.start, 7); assert.equal(seen.skills.fell.skills, 10); assert.equal(seen.work.fell.work, 3);
});
test('every level opens once and is won once in a lap', () => {
  const s = createSim(); const log = []; play(s, driver(), 240, ended, { onEvent: (e) => { if (e.type === 'arrive' || e.type === 'done') log.push(`${e.type} ${e.id}`); } });
  assert.deepEqual(log, [...TASKS.flatMap((t) => [`arrive ${t}`, `done ${t}`]), 'arrive contact']);
});
test('the lift stays down until the couplet is complete', () => {
  const s = at('kuralagam', -18, -32, Math.PI); for (let i = 0; i < 300; i++) s.step(1 / 60, { dir: { x: s.car.x > -23 ? -.4 : 0, z: 0 } }); assert.ok(s.car.y < 12); assert.equal(s.level, 'kuralagam');
});
test('the jump stays shut until the work board is cleared', () => {
  for (const [x, z, v] of [[-14, 1.2, 0], [5, 4.6, 13], [5, 7.2, 13], [13, 4.6, 0], [15.5, 3, 13], [10, 1, 5], [14.5, 8.4, 8]]) {
    const s = at('work', x, z); s.st = { ...s.st, fell: { ...s.st.fell, work: 2 } }; s.blocks.list.filter((o) => o.b.kind === 'slow').forEach((o) => { o.body.position.y = -15.9; o.down = o.b.label !== 'Huge image'; }); s.blocks.list.find((o) => o.b.label === 'Huge image').body.position.set(-14, 7, -6);
    s.st = { ...s.st, done: s.st.done.filter((d) => d !== 'work') }; Object.assign(s.car, { v, vx: v }); const seen = [];
    for (let i = 0; i < 300; i++) { seen.push(...s.step(1 / 60, { dir: { x: 1, z: Math.sin(i / 25) * .4 } }).map((e) => e.type)); if (s.st.done.includes('work')) break; assert.ok(s.car.x < 17.2, `escaped from ${x},${z}`); }
    assert.ok(!seen.includes('boost') && !seen.includes('lost'), `${x},${z}: ${seen}`); assert.equal(s.board.id, 'work');
  }
});
test('a cleared level always makes the jump, fast, slow or from a stop on the ramp', () => {
  for (const x of [-10, 5, 9, 12, 14, 16, 16.8]) for (const z of [2.8, 4.6, 6.4]) for (const v of [0, 13]) for (const fps of [30, 60, 144]) {
    const s = at('work', x, z); s.st = { ...s.st, done: ['start', 'skills', 'work'] }; s.blocks.list.filter((o) => o.b.kind === 'slow').forEach((o) => { o.body.position.set(-14, -15, 0); o.down = true; }); Object.assign(s.car, { v, vx: v }); const seen = [];
    const t = play(s, () => ({ x: 1, z: 0 }), 8, (q) => q.board.id === 'tracks' && q.car.grounded, { fps, onEvent: (e) => seen.push(e.type) }); assert.ok(t !== null && !seen.includes('lost'), `${x},${z} at ${v}, ${fps} fps: ${s.board.id} ${s.car.x.toFixed(1)}`);
  }
});
