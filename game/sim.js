// The rules and the driving. Knows nothing about drawing, so a test can play the whole game.
import { checkUrl } from '../lib/url-checks.js';
import { BALLOONS, BAR, BOARDS, BOOSTS, BOXES, BUGS, CARD, DOCK, FELL, GATES, JUMP, KEYCAPS, LEAVES, LEDGE, LIFT, RINGS, ROUNDS, SLOT, boardById, bugAt, ground, inside } from './layout.js';
import { createBlocks } from './blocks.js';
import { route } from './route.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const ease = (dt, k) => 1 - Math.exp(-dt * k);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); const near = (c, p, r) => Math.hypot(c.x - p.x, c.z - p.z) < r;
// The gap and the tower only let you through one way, so the lap falls into two halves.
const half = (id) => ['tracks', 'safespace', 'kuralagam', 'icarus'].includes(id);
export const TASKS = ['start', 'skills', 'work', 'tracks', 'safespace', 'kuralagam', 'icarus', 'crawlix', 'filo'];
const FRESH = { done: [], seen: [], fell: { start: 0, skills: 0, work: 0 }, keys: [null, null, null], gates: [null, null, null], leaves: [], bugs: [], card: 'waiting', gate: null, rings: [], day: true, ended: false, lap: 1 };
export const verdict = (url) => { const c = checkUrl(url); return { safe: c.level === 'safe', why: c.level === 'safe' ? 'Looks fine' : c.checks.find((k) => !k.passed).message }; };

export function createSim({ drop = 9 } = {}) {
  const car = { x: 0, z: 0, y: 0, a: 0, v: 0, vx: 0, vz: 0, vy: 0, turn: 0, grounded: false, slope: 0, spin: 0 };
  const lift = { y: LIFT.low, to: LIFT.low, used: false };
  const sim = { car, lift, st: FRESH, mode: 'drive', board: BOARDS[0], level: 'start', time: 0, tape: 0, lapTime: 0, moved: false };
  let events = []; let history = []; let clock = 0; let cut = true; let warned = false; let boosted = null; let rewind = null;
  const say = (type, data = {}) => events.push({ type, ...data }); const set = (patch) => { sim.st = { ...sim.st, ...patch }; };
  const blocks = createBlocks((q, hard) => { if (hard < 1.2 || sim.time - (q.hit ?? -9) < .4) return; q.hit = sim.time; car.v *= .985; // each block slows you once, so a pile can never hold the car
    say('knock', { hard, x: q.body.position.x, z: q.body.position.z }); }); sim.blocks = blocks;
  const finish = (id) => { if (!sim.st.done.includes(id)) { set({ done: [...sim.st.done, id] }); say('done', { id }); } };

  /** You stay in a level until it is finished, even if you roll onto the next board. */
  const cleared = (id) => (id === 'contact' ? sim.st.ended || TASKS.some((t) => !sim.st.done.includes(t)) : sim.st.done.includes(id));

  function place(id) { sim.level = id; const b = boardById[id]; Object.assign(car, { x: b.enter[0], z: b.enter[1], a: b.enter[2], y: b.y + drop, v: 0, vx: 0, vz: 0, vy: 0, turn: 0, grounded: false }); sim.board = b; blocks.near(b.id); sim.mode = 'drive'; cut = true; if (b.id === 'icarus') lift.y = lift.to = LIFT.high; else if (b.id === 'kuralagam') lift.y = lift.to = LIFT.low; lift.used = false; }
  function reset() { sim.st = FRESH; history = []; rewind = null; sim.tape = 0; sim.lapTime = 0; sim.moved = false; lift.y = lift.to = LIFT.low; blocks.home(); blocks.moved(); place('start'); }
  reset();

  /* ---------- Driving on something ---------- */
  function drive(dt, input) {
    const k = input.keys; let gas = k ? k.y : 0; let steer = k ? k.x : 0; const stop = !!input.brake;
    if (input.dir) { const m = Math.hypot(input.dir.x, input.dir.z); if (m > .12) { const e = wrap(Math.atan2(input.dir.z, input.dir.x) - car.a); const back = Math.abs(e) > 2.7 && car.v < 1.5 && m < .6; gas = back ? -.6 : Math.abs(e) > .9 && car.v > 3.4 ? -.45 : Math.min(1, m) * (Math.abs(e) > 1.1 ? .5 : 1); /* brake into a tight turn instead of circling */ steer = back ? 0 : clamp(e * 2.6, -1, 1); } }
    const riding = lift.used && Math.abs(lift.y - lift.to) > .05; if (riding) { gas = 0; steer = 0; car.v *= 1 - ease(dt, 8); }
    const strip = car.grounded && BOOSTS.find((b) => (!b.after || sim.st.done.includes(b.after)) && inside(b.rect, car.x, car.z) && Math.abs(car.y - b.y) < 2.2 && Math.cos(wrap(b.a - car.a)) > .1);
    if (strip) { car.v = Math.max(car.v, Math.min(strip.v, car.v + 70 * dt)); car.a += wrap(strip.a - car.a) * ease(dt, 7); steer *= .3; if (boosted !== strip) say('boost'); } boosted = strip;
    if (car.grounded) { car.v += gas * (gas * car.v < 0 ? 34 : 17) * dt - car.slope * 9 * dt * (gas || Math.abs(car.v) > .4 ? 1 : 0); car.v *= Math.exp(-dt * (stop ? 6 : gas ? 1.15 : 2.4)); car.v = clamp(car.v, -7, strip ? 17 : Math.max(13, Math.min(17, car.v - 9 * dt))); }
    car.turn += (steer - car.turn) * ease(dt, 11); if (car.grounded) car.a += car.turn * dt * clamp(car.v / 3, -1, 1) * (3.5 - Math.abs(car.v) * .08);
    const cx = Math.cos(car.a); const cz = Math.sin(car.a); const grip = car.grounded ? ease(dt, 7) : 0; car.vx += (cx * car.v - car.vx) * grip; car.vz += (cz * car.v - car.vz) * grip;

    // Board edges hold the car, except at the ledge you jump from.
    const open = sim.st.done.includes('work');
    const holds = (x, z) => { if ((open || car.x > JUMP.rect[0]) && inside(JUMP.rect, x, z, .01) && z > JUMP.rect[1] + .75 && z < JUMP.rect[3] - .75) return true; const h = ground(x, z, car.y, lift.y); return (h !== null && h > car.y - (car.grounded ? 1.6 : 12)) || (sim.board.id === 'icarus' && x < LEDGE.x + 1 && z > LEDGE.z0 && z < LEDGE.z1); };
    const r = .75; let hit = 0;
    const nx = car.x + car.vx * dt; if (holds(nx + Math.sign(car.vx) * r, car.z)) car.x = nx; else { hit = Math.abs(car.vx); car.vx *= -.3; }
    const nz = car.z + car.vz * dt; if (holds(car.x, nz + Math.sign(car.vz) * r)) car.z = nz; else { hit = Math.max(hit, Math.abs(car.vz)); car.vz *= -.3; }
    if (hit > 2) car.v *= .8;
    const push = (ox, oz, d, kick) => { const px = car.x + ox * d; const pz = car.z + oz * d; if (holds(px, pz)) { car.x = px; car.z = pz; } const q = car.vx * ox + car.vz * oz; if (kick && q < -1) { car.vx = ox * kick; car.vz = oz * kick; car.v = car.vx * cx + car.vz * cz; say('bounce', { x: car.x, z: car.z }); } else if (q < 0) { car.vx -= ox * q * 1.35; car.vz -= oz * q * 1.35; car.v *= 1 - Math.min(.8, -q * .09); if (q < -4) say('bump'); } };
    const solid = ([x0, z0, x1, z1]) => { const ox = car.x - clamp(car.x, x0, x1); const oz = car.z - clamp(car.z, z0, z1); const d = Math.hypot(ox, oz); if (d >= .85) return; if (d > .001) push(ox / d, oz / d, .85 - d); else { const e = [car.x - x0, x1 - car.x, car.z - z0, z1 - car.z]; const m = e.indexOf(Math.min(...e)); push([-1, 1, 0, 0][m], [0, 0, -1, 1][m], e[m] + .85); } };
    for (const b of BOXES) if (Math.abs(car.y - b.y) < 1.4) solid(b.r);
    for (const o of ROUNDS) if (Math.abs(car.y - o.y) < 1.4) { const ox = car.x - o.x; const oz = car.z - o.z; const d = Math.hypot(ox, oz) || .01; if (d < .85 + o.r) push(ox / d, oz / d, .85 + o.r - d, o.kick); }
    if (sim.board.id === 'work' && !open) solid([BAR.x - .2, BAR.z0, BAR.x + .2, BAR.z1]);
    if (sim.board.id === 'safespace') GATES.forEach((g, i) => { if (sim.st.gates[i] !== 'open') solid([g.x - .2, g.z - 2.4, g.x + .2, g.z + 2.4]); });

    // Up and down.
    const h = ground(car.x, car.z, car.y, lift.y); const before = car.y;
    if (car.grounded && h !== null && h >= car.y - .32) { car.y = h; const climb = (h - before) / dt; car.vy = clamp(climb, -14, 9); }
    else { if (car.grounded) { car.grounded = false; car.vy = Math.max(0, car.vy); if (car.vx > .5 && inside(JUMP.rect, car.x, car.z, .6) && car.x < JUMP.rect[0] + 1.5) { car.vx = Math.max(car.vx, 16); car.v = Math.max(car.v, 16); car.vy = Math.max(car.vy, 6); car.vz *= .4; } /* a cleared level always gets you across, even from a standstill on the ramp */ } car.vy -= 34 * dt; car.y += car.vy * dt; const f = ground(car.x, car.z, before, lift.y); if (f !== null && car.y <= f) { car.y = f; if (car.vy < -9) say('land', { hard: -car.vy }); car.vy = 0; car.grounded = true; } }
    if (sim.board.id === 'icarus' && car.x < LEDGE.x) { sim.mode = 'fall'; car.vx = -7; car.vz *= .3; car.vy = 3; car.grounded = false; say('jump'); return; }
    if (car.y < -14 || (car.y < -1.2 && inside(JUMP.rect, car.x, car.z, 2))) { place('work'); [car.x, car.z, car.a] = JUMP.retry; say('lost'); return; }
    const a = ground(car.x + cx * .7, car.z + cz * .7, car.y + .6, lift.y) ?? car.y; const b = ground(car.x - cx * .7, car.z - cz * .7, car.y + .6, lift.y) ?? car.y; const want = car.grounded && Math.abs(a - b) < 1.6 ? (a - b) / 1.4 : 0; car.slope += (want - car.slope) * ease(dt, 14); car.gas = gas; car.spin -= (car.v * dt) / .34;
    const on = BOARDS.find((o) => inside(o.rect, car.x, car.z) && Math.abs(car.y - o.y) < 2.4); if (on && on !== sim.board) { sim.board = on; warned = false; blocks.near(on.id); if (on.id === 'start' && sim.st.ended) { sim.level = 'start'; lap(); } }
    if (on && on.id !== sim.level && (cleared(sim.level) || half(on.id) !== half(sim.level))) sim.level = on.id;
    if (on && on.id === sim.level && car.grounded && !sim.st.seen.includes(on.id)) { set({ seen: [...sim.st.seen, on.id] }); say('arrive', { id: on.id }); }
  }

  /** Coming round again after finishing: everything is set up for another go. */
  function lap() { sim.st = { ...FRESH, day: sim.st.day, lap: sim.st.lap + 1 }; sim.lapTime = 0; blocks.home(); say('lap', { n: sim.st.lap }); }

  /* ---------- Falling from the tower ---------- */
  function fall(dt, input) {
    const dx = input.dir ? input.dir.x : input.keys?.x ?? 0; const dz = input.dir ? input.dir.z : -(input.keys?.y ?? 0); const before = car.y;
    car.vx += (dx * 13 - car.vx) * ease(dt, 2.6); car.vz += (dz * 13 - car.vz) * ease(dt, 2.6); if (car.x > -56) car.vx -= 26 * dt; car.vy = Math.max(-6.6, car.vy - 11 * dt);
    car.x = clamp(car.x + car.vx * dt, -83, 0); car.z = clamp(car.z + car.vz * dt, -43, -21); car.y += car.vy * dt; if (Math.hypot(car.vx, car.vz) > 1.5) car.a += wrap(Math.atan2(car.vz, car.vx) - car.a) * ease(dt, 3); car.slope = -.25; car.turn = clamp(dz * .8, -1, 1);
    RINGS.forEach(([x, y, z], i) => { if (before > y && car.y <= y && Math.hypot(car.x - x, car.z - z) < 2.7 && !sim.st.rings.includes(i)) { set({ rings: [...sim.st.rings, i] }); say('ring', { n: sim.st.rings.length }); } });
    BALLOONS.forEach(([x, y, z], i) => { const ox = car.x - x; const oz = car.z - z; const d = Math.hypot(ox, oz) || .01; if (Math.abs(car.y - y) < 1.6 && d < 2.3) { car.vx = (ox / d) * 13; car.vz = (oz / d) * 13; car.vy = 5; say('balloon', { i }); } });
    if (car.y <= 2) { Object.assign(car, { y: 2, vy: 0, v: 0, grounded: true, slope: 0 }); sim.mode = 'drive'; sim.board = boardById.crawlix; sim.level = 'crawlix'; say('land', { hard: 12 }); blocks.thump(car.x, car.y, car.z, 7, 13); blocks.near('crawlix'); finish('icarus'); }
  }

  /* ---------- Things to do ---------- */
  function rules(dt) {
    const s = sim.st; const id = sim.board.id; const low = car.grounded;
    if (id === 'tracks' && low) for (const k of KEYCAPS) if (Math.abs(car.x - k.x) < 1.7 && Math.abs(car.z - k.z) < 1.7 && sim.st.keys[k.row] !== k.word) { const keys = [...sim.st.keys]; keys[k.row] = k.word; set({ keys }); say('key', { row: k.row, word: k.word }); if (keys.every(Boolean)) finish('tracks'); }
    if (id === 'safespace') GATES.forEach((g, i) => { if (sim.st.gates[i] || Math.abs(car.z - g.z) > 2.4 || Math.abs(car.x - g.x) > 2.6) return; const v = verdict(g.url); const gates = [...sim.st.gates]; gates[i] = v.safe ? 'open' : 'no'; set({ gates, gate: i }); say(v.safe ? 'open' : 'no', { i, why: v.why }); if (v.safe) finish('safespace'); else { car.vx = Math.sign(car.x - g.x) * 13; car.v = -Math.abs(car.v) * .6 - 5; } });
    if (id === 'kuralagam' && low) LEAVES.forEach((l, i) => { if (!sim.st.leaves.includes(i) && Math.abs(car.x - l.x) < 1.9 && Math.abs(car.z - l.z) < 1.7) { set({ leaves: [...sim.st.leaves, i] }); say('leaf', { i }); if (sim.st.leaves.length === LEAVES.length) finish('kuralagam'); } });
    if (id === 'crawlix') BUGS.forEach((_, i) => { if (!sim.st.bugs.includes(i) && near(car, bugAt(i, sim.time), 1.75) && Math.abs(car.y - 2) < 2) { set({ bugs: [...sim.st.bugs, i] }); say('fix', { i }); if (sim.st.bugs.length === BUGS.length) finish('crawlix'); } });
    if (id === 'filo' && low) { if (sim.st.card === 'waiting' && near(car, CARD, 1.7)) { set({ card: 'carried' }); say('card'); } if (sim.st.card === 'carried' && near(car, SLOT, 1.8)) { set({ card: 'done' }); finish('filo'); blocks.thump(SLOT.x, 6, SLOT.z, 12, 7); } }
    if (id === 'contact' && !sim.st.ended) { if (near(car, DOCK, 1.6) && low) { const missing = TASKS.filter((t) => !sim.st.done.includes(t)); if (!missing.length) { set({ ended: true }); sim.mode = 'end'; Object.assign(car, { v: 0, vx: 0, vz: 0 }); say('end'); } else if (!warned) { warned = true; say('missing', { missing }); } } }

    // The lift goes to the other floor each time you drive onto it, and waits for you when you leave.
    const [x0, z0, x1, z1] = LIFT.rect; const isIn = low && Math.abs(car.y - lift.y) < .5 && car.x > x0 + 1.1 && car.x < x1 - 1.1 && car.z > z0 + .8 && car.z < z1 - .8; const still = Math.abs(lift.y - lift.to) < .02;
    if (isIn && !lift.used && still && (lift.y > 20 || sim.level === 'icarus' || (sim.level === 'kuralagam' && cleared('kuralagam')))) { lift.to = lift.y < 20 ? LIFT.high : LIFT.low; lift.used = true; say('lift'); } else if (!inside(LIFT.rect, car.x, car.z, .6)) { lift.used = false; if (sim.mode !== 'fall') lift.to = car.y > 30 ? LIFT.high : LIFT.low; }
    const gap = lift.to - lift.y; lift.y += clamp(gap, -11 * dt, 11 * dt) * clamp(Math.abs(gap) * .5 + .15, .15, 1);
    if (Math.abs(lift.to - lift.y) < .02) lift.y = lift.to; if (isIn || (lift.used && inside(LIFT.rect, car.x, car.z))) { if (car.grounded) car.y = lift.y; }
  }

  let owed = 0;
  function tumble(dt) {
    owed = Math.min(owed + dt, .05); while (owed >= 1 / 60) { owed -= 1 / 60; const fell = blocks.step(1 / 60, car); if (!fell) continue;
      say('fell', { n: fell.length }); for (const id in FELL) { const n = blocks.count(id); if (n > sim.st.fell[id]) { set({ fell: { ...sim.st.fell, [id]: n } }); if (n >= FELL[id]) finish(id); } } }
  }

  /* ---------- The tape: remembers the drive so it can run backwards ---------- */
  function record(dt) {
    clock += dt; if (clock < .07) return; const last = history.at(-1); clock = 0; const moved = blocks.moved();
    if (last && !cut && !moved && last.st === sim.st && Math.abs(last.x - car.x) + Math.abs(last.y - car.y) + Math.abs(last.z - car.z) < .12) return;
    history.push({ x: car.x, y: car.y, z: car.z, a: car.a, slope: car.slope, l: lift.y, st: sim.st, board: sim.board, fall: sim.mode === 'fall', cut, moved }); cut = false;
    if (history.length > 9000) history = history.filter((h, i) => i % 2 === 0 || h.cut || h.moved);
  }
  function play(dt) {
    rewind.t += dt / rewind.len; const p = clamp(rewind.t, 0, 1); const q = p < .12 ? (p * p) / .2112 : p > .88 ? 1 - ((1 - p) ** 2) / .2112 : (p - .06) / .88; const at = (1 - clamp(q, 0, 1)) * (history.length - 1); const i = Math.floor(at); const A = history[i]; const B = history[Math.min(history.length - 1, i + 1)]; const k = B.cut ? 0 : at - i;
    while (rewind.at > i) { for (const [n, s] of history[rewind.at].moved ?? []) blocks.put(n, s); rewind.at -= 1; } const old = car.x; const mix = (n) => A[n] + (B[n] - A[n]) * k; Object.assign(car, { x: mix('x'), y: mix('y'), z: mix('z'), a: A.a + wrap(B.a - A.a) * k, slope: mix('slope'), v: 0, vx: 0, vz: 0, vy: 0, turn: 0 }); car.spin += Math.abs(car.x - old) * 2; lift.y = lift.to = mix('l'); if (A.st !== sim.st) { if (A.st.done.length < sim.st.done.length) say('undo'); sim.st = { ...A.st, ended: false }; A.st = sim.st; } sim.board = A.board; sim.level = A.board.id; sim.falling = A.fall; sim.tape = Math.min(1, dt ? sim.tape + dt * 3 : 1);
    if (p >= 1) { reset(); car.y = 0; car.grounded = true; sim.falling = false; say('rewound'); }
  }

  Object.assign(sim, {
    place(id) { if (sim.mode === 'rewind') return; place(id); }, reset, resume() { if (sim.mode === 'end') sim.mode = 'drive'; },
    rewind() { if (history.length < 3 || sim.mode === 'rewind') { reset(); return false; } rewind = { t: 0, at: history.length - 1, len: clamp(history.length / 75, 5, 20) }; sim.mode = 'rewind'; say('rewind'); return true; },
    skip() { if (rewind) rewind.t = 1; },
    step(dt, input = {}) {
      events = []; sim.time += dt; const n = Math.max(1, Math.ceil(dt / .0125));
      for (let i = 0; i < n; i++) { const d = dt / n; if (sim.mode === 'rewind') { play(d); if (sim.mode !== 'rewind') break; continue; } if (sim.mode === 'drive') { drive(d, input); if (sim.mode === 'drive') rules(d); if (input.dir || input.keys) sim.moved = true; }  else if (sim.mode === 'fall') fall(d, input); tumble(d); if (sim.moved && !sim.st.ended && sim.mode !== 'end') sim.lapTime += d; record(d); }
      return events;
    },
    /** Where to go next, or null when the choice is the player's. */
    goal() {
      const standing = (kind) => { let best = { x: 0, z: 0 }; let d = 1e9; for (const o of blocks.list) if (o.b.kind === kind && !o.down) { const at = o.body.position; const q = Math.hypot(at.x - car.x, at.z - car.z); if (q < d) { d = q; best = { x: at.x, z: at.z }; } } return best; };
      const s = sim.st; const id = sim.level; const did = s.done.includes(id); if (sim.mode !== 'drive') return null; const toLift = { x: -23, z: -32 }; const next = (n) => { const b = boardById[n]; return { x: b.enter[0], z: b.enter[1] }; };
      if (id === 'start') return did ? next('skills') : standing('letter');
      if (id === 'skills') return did ? next('work') : standing('pin');
      if (id === 'work') { const b = blocks.list.find((o) => o.b.kind === 'slow' && !o.down); return did || !b ? { x: 16, z: 4.6 } : { x: b.body.position.x, z: b.body.position.z }; }
      if (id === 'tracks') return did ? { x: 56, z: -29 } : KEYCAPS[Math.max(0, s.keys.indexOf(null)) * 2];
      if (id === 'safespace') return did ? next('kuralagam') : sim.board.id === id ? null : car.z > -26 ? next(id) : { x: 42, z: -32 };
      if (car.y > 20 && id !== 'icarus') return did && id === 'kuralagam' ? { x: -30, z: -31 } : toLift;
      if (id === 'kuralagam') return did ? toLift : LEAVES.find((_, i) => !s.leaves.includes(i));
      if (id === 'icarus') return car.y > 20 ? { x: -52, z: -31 } : toLift;
      if (id === 'crawlix') return did ? next('filo') : BUGS.map((_, i) => ({ i, ...bugAt(i, sim.time) })).filter((b) => !s.bugs.includes(b.i)).sort((a, b) => Math.hypot(a.x - car.x, a.z - car.z) - Math.hypot(b.x - car.x, b.z - car.z))[0];
      if (id === 'filo') return did ? next('contact') : s.card === 'waiting' ? CARD : SLOT;
      return s.ended || (TASKS.some((t) => !s.done.includes(t)) && warned) ? { x: -101, z: 4.6 } : DOCK;
    },
    /** The way there, along the road. */
    path() {
      const g = sim.goal(); if (!g) return null;
      const right = car.x > 46.4; const wants = g.z > -26 || g.x > 46.4; // which side of the gates the car and the target are on
      if (sim.board.id === 'safespace' && right !== wants) { const { z } = GATES[sim.st.gates.indexOf('open')] ?? GATES[1]; const [near, past] = right ? [51, 43] : [43, 51]; const through = { x: past, z }; return [car, ...(Math.abs(car.z - z) > 1.3 ? [{ x: right ? Math.max(car.x, near) : Math.min(car.x, near), z: car.z }, { x: near, z }] : []), ...route(through, g)]; } // only the open gate
      return route(car, g, car.y > 38);
    },
    /** One plain line about what to do now, and how far along it is. */
    task() {
      const s = sim.st; const id = sim.level; const next = BOARDS[(BOARDS.indexOf(boardById[id]) + 1) % BOARDS.length].name; const on = (t) => ({ text: t });
      if (sim.mode === 'rewind') return on('Rewinding'); if (sim.mode === 'fall') return { text: 'Steer through the rings', n: s.rings.length, of: RINGS.length };
      if (id === 'icarus' && car.y < 20) return on('Take the lift up');
      if (id === 'icarus' || car.y > 20) return on('Drive off the edge. Really.');
      if (id === 'contact') { if (s.ended) return on(`Lap ${s.lap} took ${clockText(sim.lapTime)}. Drive on for another`); const left = TASKS.filter((t) => !s.done.includes(t)); return on(left.length && warned ? `Still to do: ${left.map((t) => boardById[t].name).join(', ')}` : 'Park on the ring to finish the lap'); }
      if (s.done.includes(id)) return on(id === 'kuralagam' ? 'Done. Take the lift up' : id === 'work' ? 'Done. Now jump the gap' : id === 'filo' ? 'Done. Last stop: contact' : `Done. Next: ${next}`);
      if (sim.board.id !== id) return on(`${boardById[id].name} is not finished. Follow the dots back`);
      if (id === 'start') return { text: 'I take things apart. Start with my name.', n: s.fell.start, of: 7 };
      if (id === 'skills') return { text: 'Bowl down the tools I use', n: s.fell.skills, of: 10 };
      if (id === 'work') return { text: 'Knock the slow things off the road', n: s.fell.work, of: 3 };
      if (id === 'tracks') return { text: 'Log a spend: drive over one key in each pair', n: s.keys.filter(Boolean).length, of: 3 };
      if (id === 'safespace') return on(s.gates.includes('no') ? 'Not that one. Try another link' : 'Only one link is safe. Drive through it');
      if (id === 'kuralagam') return { text: 'Collect the couplet, word by word', n: s.leaves.length, of: LEAVES.length };
      if (id === 'crawlix') return { text: 'Catch the bugs on this page', n: s.bugs.length, of: BUGS.length };
      return on(s.card === 'waiting' ? 'Pick up the note' : 'Smash through “Later” and take the note to the clock');
    },
  });
  return sim;
}
export const clockText = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
