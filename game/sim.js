// The rules and the driving. Knows nothing about drawing, so a test can play the whole game.
import { checkUrl } from '../lib/url-checks.js';
import { BALLOONS, BOARDS, BOXES, CARD, DOCK, FAULTS, GATES, KEYCAPS, LEAVES, LEDGE, LIFT, LOOSE, RINGS, ROUNDS, SLOT, SPARKS, SWITCH, boardById, ground, inside } from './layout.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const ease = (dt, k) => 1 - Math.exp(-dt * k);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)); const near = (c, p, r) => Math.hypot(c.x - p.x, c.z - p.z) < r;
export const TASKS = ['tracks', 'safespace', 'kuralagam', 'icarus', 'crawlix', 'filo'];
const FRESH = { done: [], seen: ['start'], keys: [null, null, null], gates: [null, null, null], leaves: [], faults: [], card: 'waiting', gate: null, rings: [], sparks: [], day: true, ended: false };
export const verdict = (url) => { const c = checkUrl(url); return { safe: c.level === 'safe', why: c.level === 'safe' ? 'Looks fine' : c.checks.find((k) => !k.passed).message }; };

export function createSim({ drop = 9 } = {}) {
  const car = { x: 0, z: 0, y: 0, a: 0, v: 0, vx: 0, vz: 0, vy: 0, turn: 0, grounded: false, slope: 0, spin: 0 };
  const lift = { y: LIFT.low, to: LIFT.low, used: false };
  const loose = LOOSE.map(([x, z]) => ({ x0: x, z0: z, x, z, y: BOARDS.find((b) => inside(b.rect, x, z)).y, vx: 0, vz: 0 }));
  const sim = { car, lift, loose, st: FRESH, mode: 'drive', board: BOARDS[0], time: 0, tape: 0 };
  let events = []; let history = []; let clock = 0; let cut = true; let onSwitch = false; let warned = false; let rewind = null;
  const say = (type, data = {}) => events.push({ type, ...data }); const set = (patch) => { sim.st = { ...sim.st, ...patch }; };
  const finish = (id) => { if (!sim.st.done.includes(id)) { set({ done: [...sim.st.done, id] }); say('done', { id }); } };

  function place(id) { const b = boardById[id]; Object.assign(car, { x: b.enter[0], z: b.enter[1], a: b.enter[2], y: b.y + drop, v: 0, vx: 0, vz: 0, vy: 0, turn: 0, grounded: false }); sim.board = b; sim.mode = 'drive'; cut = true; if (b.id === 'icarus') lift.y = lift.to = LIFT.high; else if (b.id === 'kuralagam') lift.y = lift.to = LIFT.low; lift.used = false; }
  function reset() { sim.st = FRESH; history = []; rewind = null; sim.tape = 0; lift.y = lift.to = LIFT.low; loose.forEach((n) => Object.assign(n, { x: n.x0, z: n.z0, vx: 0, vz: 0 })); place('start'); }
  reset();

  /* ---------- Driving on something ---------- */
  function drive(dt, input) {
    const k = input.keys; let gas = k ? k.y : 0; let steer = k ? k.x : 0; const stop = !!input.brake;
    if (input.dir) { const m = Math.hypot(input.dir.x, input.dir.z); if (m > .12) { const e = wrap(Math.atan2(input.dir.z, input.dir.x) - car.a); const back = Math.abs(e) > 2.7 && car.v < 1.5 && m < .6; gas = back ? -.6 : Math.min(1, m) * (Math.abs(e) > 1.1 ? .5 : 1); steer = back ? 0 : clamp(e * 2.6, -1, 1); } }
    const riding = lift.used && Math.abs(lift.y - lift.to) > .05; if (riding) { gas = 0; steer = 0; car.v *= 1 - ease(dt, 8); }
    if (car.grounded) { car.v += gas * (gas * car.v < 0 ? 34 : 17) * dt - car.slope * 9 * dt * (gas || Math.abs(car.v) > .4 ? 1 : 0); car.v *= Math.exp(-dt * (stop ? 6 : gas ? 1.15 : 2.4)); car.v = clamp(car.v, -7, 14); }
    car.turn += (steer - car.turn) * ease(dt, 11); if (car.grounded) car.a += car.turn * dt * clamp(car.v / 3, -1, 1) * (3.5 - Math.abs(car.v) * .08);
    const cx = Math.cos(car.a); const cz = Math.sin(car.a); const grip = car.grounded ? ease(dt, 7) : 0; car.vx += (cx * car.v - car.vx) * grip; car.vz += (cz * car.v - car.vz) * grip;

    // Board edges hold the car, except at the ledge you jump from.
    const holds = (x, z) => { const h = ground(x, z, car.y, lift.y); return (h !== null && h > car.y - (car.grounded ? 1.6 : 12)) || (sim.board.id === 'icarus' && x < LEDGE.x + 1 && z > LEDGE.z0 && z < LEDGE.z1); };
    const r = .75; let hit = 0;
    const nx = car.x + car.vx * dt; if (holds(nx + Math.sign(car.vx) * r, car.z)) car.x = nx; else { hit = Math.abs(car.vx); car.vx *= -.3; }
    const nz = car.z + car.vz * dt; if (holds(car.x, nz + Math.sign(car.vz) * r)) car.z = nz; else { hit = Math.max(hit, Math.abs(car.vz)); car.vz *= -.3; }
    if (hit > 2) car.v *= .8;
    const push = (ox, oz, d, kick) => { const px = car.x + ox * d; const pz = car.z + oz * d; if (holds(px, pz)) { car.x = px; car.z = pz; } const q = car.vx * ox + car.vz * oz; if (kick && q < -1) { car.vx = ox * kick; car.vz = oz * kick; car.v = car.vx * cx + car.vz * cz; say('bounce', { x: car.x, z: car.z }); } else if (q < 0) { car.vx -= ox * q * 1.35; car.vz -= oz * q * 1.35; car.v *= 1 - Math.min(.8, -q * .09); if (q < -4) say('bump'); } };
    const solid = ([x0, z0, x1, z1]) => { const ox = car.x - clamp(car.x, x0, x1); const oz = car.z - clamp(car.z, z0, z1); const d = Math.hypot(ox, oz); if (d >= .85) return; if (d > .001) push(ox / d, oz / d, .85 - d); else { const e = [car.x - x0, x1 - car.x, car.z - z0, z1 - car.z]; const m = e.indexOf(Math.min(...e)); push([-1, 1, 0, 0][m], [0, 0, -1, 1][m], e[m] + .85); } };
    for (const b of BOXES) if (Math.abs(car.y - b.y) < 1.4) solid(b.r);
    for (const o of ROUNDS) if (Math.abs(car.y - o.y) < 1.4) { const ox = car.x - o.x; const oz = car.z - o.z; const d = Math.hypot(ox, oz) || .01; if (d < .85 + o.r) push(ox / d, oz / d, .85 + o.r - d, o.kick); }
    if (sim.board.id === 'safespace') GATES.forEach((g, i) => { if (sim.st.gates[i] !== 'open') solid([g.x - .2, g.z - 2.4, g.x + .2, g.z + 2.4]); });

    // Up and down.
    const h = ground(car.x, car.z, car.y, lift.y); const before = car.y;
    if (car.grounded && h !== null && h >= car.y - .32) { car.y = h; const climb = (h - before) / dt; car.vy = clamp(climb, -14, 9); }
    else { if (car.grounded) { car.grounded = false; car.vy = Math.max(0, car.vy); } car.vy -= 34 * dt; car.y += car.vy * dt; const f = ground(car.x, car.z, before, lift.y); if (f !== null && car.y <= f) { car.y = f; if (car.vy < -9) say('land', { hard: -car.vy }); car.vy = 0; car.grounded = true; } }
    if (sim.board.id === 'icarus' && car.x < LEDGE.x) { sim.mode = 'fall'; car.vx = -7; car.vz *= .3; car.vy = 3; car.grounded = false; say('jump'); return; }
    if (car.y < -14) { place(sim.board.id); say('lost'); return; }
    const a = ground(car.x + cx * .7, car.z + cz * .7, car.y + .6, lift.y) ?? car.y; const b = ground(car.x - cx * .7, car.z - cz * .7, car.y + .6, lift.y) ?? car.y; const want = car.grounded && Math.abs(a - b) < 1.6 ? (a - b) / 1.4 : 0; car.slope += (want - car.slope) * ease(dt, 14); car.gas = gas; car.spin -= (car.v * dt) / .34;
    const on = BOARDS.find((o) => inside(o.rect, car.x, car.z) && Math.abs(car.y - o.y) < 2.4); if (on && on !== sim.board) { sim.board = on; warned = false; } if (on && car.grounded && !sim.st.seen.includes(on.id)) { set({ seen: [...sim.st.seen, on.id] }); say('arrive', { id: on.id }); }
  }

  /* ---------- Falling from the tower ---------- */
  function fall(dt, input) {
    const dx = input.dir ? input.dir.x : input.keys?.x ?? 0; const dz = input.dir ? input.dir.z : -(input.keys?.y ?? 0); const before = car.y;
    car.vx += (dx * 13 - car.vx) * ease(dt, 2.6); car.vz += (dz * 13 - car.vz) * ease(dt, 2.6); if (car.x > -56) car.vx -= 26 * dt; car.vy = Math.max(-6.6, car.vy - 11 * dt);
    car.x = clamp(car.x + car.vx * dt, -83, 0); car.z = clamp(car.z + car.vz * dt, -43, -21); car.y += car.vy * dt; if (Math.hypot(car.vx, car.vz) > 1.5) car.a += wrap(Math.atan2(car.vz, car.vx) - car.a) * ease(dt, 3); car.slope = -.25; car.turn = clamp(dz * .8, -1, 1);
    RINGS.forEach(([x, y, z], i) => { if (before > y && car.y <= y && Math.hypot(car.x - x, car.z - z) < 2.7 && !sim.st.rings.includes(i)) { set({ rings: [...sim.st.rings, i] }); say('ring', { n: sim.st.rings.length }); } });
    BALLOONS.forEach(([x, y, z], i) => { const ox = car.x - x; const oz = car.z - z; const d = Math.hypot(ox, oz) || .01; if (Math.abs(car.y - y) < 1.6 && d < 2.3) { car.vx = (ox / d) * 13; car.vz = (oz / d) * 13; car.vy = 5; say('balloon', { i }); } });
    if (car.y <= 2) { Object.assign(car, { y: 2, vy: 0, v: 0, grounded: true, slope: 0 }); sim.mode = 'drive'; sim.board = boardById.crawlix; set({ seen: [...new Set([...sim.st.seen, 'crawlix'])] }); say('land', { hard: 12 }); finish('icarus'); }
  }

  /* ---------- Things to do ---------- */
  function rules(dt) {
    const s = sim.st; const id = sim.board.id; const low = car.grounded;
    SPARKS.forEach((p, i) => { if (!s.sparks.includes(i) && near(car, p, 1.5) && Math.abs(car.y - (p.y ?? car.y)) < 2.6 && (p.y !== null || inside(sim.board.rect, p.x, p.z))) { set({ sparks: [...sim.st.sparks, i] }); say('spark', { n: sim.st.sparks.length }); } });
    const sw = id === 'start' && near(car, SWITCH, 1.7); if (sw && !onSwitch && low) { set({ day: !sim.st.day }); say('switch'); } onSwitch = sw;
    if (id === 'tracks' && low) for (const k of KEYCAPS) if (Math.abs(car.x - k.x) < 1.7 && Math.abs(car.z - k.z) < 1.7 && sim.st.keys[k.row] !== k.word) { const keys = [...sim.st.keys]; keys[k.row] = k.word; set({ keys }); say('key', { row: k.row, word: k.word }); if (keys.every(Boolean)) finish('tracks'); }
    if (id === 'safespace') GATES.forEach((g, i) => { if (sim.st.gates[i] || Math.abs(car.z - g.z) > 2.4 || Math.abs(car.x - g.x) > 2.6) return; const v = verdict(g.url); const gates = [...sim.st.gates]; gates[i] = v.safe ? 'open' : 'no'; set({ gates, gate: i }); say(v.safe ? 'open' : 'no', { i, why: v.why }); if (v.safe) finish('safespace'); });
    if (id === 'kuralagam' && low) LEAVES.forEach((l, i) => { if (!sim.st.leaves.includes(i) && Math.abs(car.x - l.x) < 1.9 && Math.abs(car.z - l.z) < 1.7) { set({ leaves: [...sim.st.leaves, i] }); say('leaf', { i }); if (sim.st.leaves.length === LEAVES.length) finish('kuralagam'); } });
    if (id === 'crawlix' && low) FAULTS.forEach((f, i) => { if (!sim.st.faults.includes(i) && near(car, f, 1.7)) { set({ faults: [...sim.st.faults, i] }); say('fix', { i }); if (sim.st.faults.length === FAULTS.length) finish('crawlix'); } });
    if (id === 'filo' && low) { if (sim.st.card === 'waiting' && near(car, CARD, 1.7)) { set({ card: 'carried' }); say('card'); } if (sim.st.card === 'carried' && near(car, SLOT, 1.8)) { set({ card: 'done' }); finish('filo'); } }
    if (id === 'contact' && !sim.st.ended) { if (near(car, DOCK, 1.6) && low) { const missing = TASKS.filter((t) => !sim.st.done.includes(t)); if (!missing.length) { set({ ended: true }); sim.mode = 'end'; Object.assign(car, { v: 0, vx: 0, vz: 0 }); say('end'); } else if (!warned) { warned = true; say('missing', { missing }); } } }

    // The lift goes to the other floor each time you drive onto it, and waits for you when you leave.
    const [x0, z0, x1, z1] = LIFT.rect; const isIn = low && Math.abs(car.y - lift.y) < .5 && car.x > x0 + 1.1 && car.x < x1 - 1.1 && car.z > z0 + .8 && car.z < z1 - .8; const still = Math.abs(lift.y - lift.to) < .02;
    if (isIn && !lift.used && still) { lift.to = lift.y < 20 ? LIFT.high : LIFT.low; lift.used = true; say('lift'); } else if (!inside(LIFT.rect, car.x, car.z, .6)) { lift.used = false; if (sim.mode !== 'fall') lift.to = car.y > 30 ? LIFT.high : LIFT.low; }
    const gap = lift.to - lift.y; lift.y += clamp(gap, -11 * dt, 11 * dt) * clamp(Math.abs(gap) * .5 + .15, .15, 1);
    if (Math.abs(lift.to - lift.y) < .02) lift.y = lift.to; if (isIn || (lift.used && inside(LIFT.rect, car.x, car.z))) { if (car.grounded) car.y = lift.y; }

    for (const n of loose) {
      const ox = n.x - car.x; const oz = n.z - car.z; const d = Math.hypot(ox, oz) || .01; if (d < 1.25 && Math.abs(car.y - n.y) < 1) { const f = Math.max(2, Math.hypot(car.vx, car.vz) * 1.15); n.vx = (ox / d) * f; n.vz = (oz / d) * f; }
      if (Math.abs(n.vx) + Math.abs(n.vz) < .03) continue; const f = Math.exp(-dt * 1.6); n.vx *= f; n.vz *= f; const free = (x, z) => { const b = BOARDS.find((o) => o.y === n.y && inside(o.rect, x, z, -.6)); return b && !BOXES.some((o) => o.y === n.y && inside(o.r, x, z, .4)); };
      if (free(n.x + n.vx * dt, n.z)) n.x += n.vx * dt; else n.vx *= -.6; if (free(n.x, n.z + n.vz * dt)) n.z += n.vz * dt; else n.vz *= -.6;
    }
  }

  /* ---------- The tape: remembers the drive so it can run backwards ---------- */
  function record(dt) {
    clock += dt; const last = history.at(-1); if (clock < .07) return; clock = 0;
    if (last && !cut && last.st === sim.st && Math.abs(last.x - car.x) + Math.abs(last.y - car.y) + Math.abs(last.z - car.z) < .12) return;
    history.push({ x: car.x, y: car.y, z: car.z, a: car.a, slope: car.slope, l: lift.y, st: sim.st, board: sim.board, fall: sim.mode === 'fall', cut }); cut = false;
    if (history.length > 9000) history = history.filter((h, i) => i % 2 === 0 || h.cut);
  }
  function play(dt) {
    rewind.t += dt / rewind.len; const p = clamp(rewind.t, 0, 1); const q = p < .12 ? (p * p) / .2112 : p > .88 ? 1 - ((1 - p) ** 2) / .2112 : (p - .06) / .88; const at = (1 - clamp(q, 0, 1)) * (history.length - 1); const i = Math.floor(at); const A = history[i]; const B = history[Math.min(history.length - 1, i + 1)]; const k = B.cut ? 0 : at - i;
    const old = car.x; const mix = (n) => A[n] + (B[n] - A[n]) * k; Object.assign(car, { x: mix('x'), y: mix('y'), z: mix('z'), a: A.a + wrap(B.a - A.a) * k, slope: mix('slope'), v: 0, vx: 0, vz: 0, vy: 0, turn: 0 }); car.spin += Math.abs(car.x - old) * 2; lift.y = lift.to = mix('l'); if (A.st !== sim.st) { if (A.st.done.length < sim.st.done.length) say('undo'); sim.st = { ...A.st, ended: false }; A.st = sim.st; } sim.board = A.board; sim.falling = A.fall; sim.tape = Math.min(1, dt ? sim.tape + dt * 3 : 1);
    if (p >= 1) { reset(); car.y = 0; car.grounded = true; sim.falling = false; say('rewound'); }
  }

  Object.assign(sim, {
    place(id) { if (sim.mode === 'rewind') return; place(id); }, reset, resume() { if (sim.mode === 'end') sim.mode = 'drive'; },
    rewind() { if (history.length < 3 || sim.mode === 'rewind') { reset(); return false; } rewind = { t: 0, len: clamp(history.length / 75, 5, 20) }; sim.mode = 'rewind'; say('rewind'); return true; },
    skip() { if (rewind) rewind.t = 1; },
    step(dt, input = {}) {
      events = []; sim.time += dt; const n = Math.max(1, Math.ceil(dt / .0125));
      for (let i = 0; i < n; i++) { const d = dt / n; if (sim.mode === 'rewind') { play(d); if (sim.mode !== 'rewind') break; continue; } if (sim.mode === 'drive') { drive(d, input); rules(d); } else if (sim.mode === 'fall') fall(d, input); record(d); }
      return events;
    },
    /** Where to go next. */
    goal() {
      const s = sim.st; const id = sim.board.id; const did = s.done.includes(id); if (sim.mode !== 'drive') return null;
      if (id === 'start') return { x: 24, z: 4.6 };
      if (id === 'tracks') { if (!did) return KEYCAPS[Math.max(0, s.keys.indexOf(null)) * 2]; return car.x < 54 ? { x: 56, z: Math.max(car.z, -5) } : { x: 56, z: -28 }; }
      if (id === 'safespace') return did ? (car.x > 45 ? { x: 43, z: car.z } : car.z < -34 ? { x: 42.5, z: -32 } : { x: 14, z: -32 }) : car.x < 50 ? { x: 56, z: GATES[Math.max(0, s.gates.lastIndexOf(null))].z } : { x: 48, z: GATES[Math.max(0, s.gates.lastIndexOf(null))].z };
      if (id === 'kuralagam' && car.y > 20) return { x: -34, z: -31 };
      if (id === 'kuralagam') return did ? { x: -23, z: -32 } : LEAVES.find((_, i) => !s.leaves.includes(i));
      if (id === 'icarus') return { x: -52, z: -31 };
      if (id === 'crawlix') return did ? { x: -78, z: car.z > -40 ? -42 : -62 } : FAULTS.filter((_, i) => !s.faults.includes(i)).sort((a, b) => Math.hypot(a.x - car.x, a.z - car.z) - Math.hypot(b.x - car.x, b.z - car.z))[0];
      if (id === 'filo') return did ? { x: car.z > -70 && car.x > -65 ? -58 : -35, z: -72 } : s.card === 'waiting' ? CARD : SLOT;
      return s.ended ? null : DOCK;
    },
    total: SPARKS.length,
  });
  return sim;
}
