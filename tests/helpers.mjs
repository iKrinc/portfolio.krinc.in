import { BOARDS, BOXES, JUMP, LIFT, ROUNDS, ground, inside, toRoad } from '../game/layout.js';
import { createSim } from '../game/sim.js';
import { driver, play } from './driver.mjs';

const where = ({ car: c, board }) => `${board.id} ${[c.x, c.y, c.z].map((v) => v.toFixed(1))}`;

/** Every spot on a board that the car fits in but can never drive out of. */
export function pockets(b) {
  const s = .1; const [x0, z0, x1, z1] = b.rect; const W = Math.round((x1 - x0) / s); const H = Math.round((z1 - z0) / s); const free = []; const seen = new Set(); const todo = [];
  const level = (o) => Math.abs(o.y - b.y) < 1.4;
  const fits = (x, z) => x >= x0 + .75 && x <= x1 - .75 && z >= z0 + .75 && z <= z1 - .75
    && !BOXES.some((o) => level(o) && Math.hypot(Math.max(o.r[0] - x, 0, x - o.r[2]), Math.max(o.r[1] - z, 0, z - o.r[3])) < .85)
    && !ROUNDS.some((o) => level(o) && Math.hypot(o.x - x, o.z - z) < .85 + o.r);
  for (let i = 0; i < W * H; i++) { const x = x0 + (i % W) * s; const z = z0 + Math.floor(i / W) * s; free[i] = fits(x, z); if (free[i] && toRoad(b.id, x, z) < .3) { seen.add(i); todo.push(i); } }
  while (todo.length) { const i = todo.pop(); for (const d of [1, -1, W, -W]) if (free[i + d] && !seen.has(i + d)) { seen.add(i + d); todo.push(i + d); } }
  return free.flatMap((f, i) => (f && !seen.has(i) ? [[+(x0 + (i % W) * s).toFixed(1), +(z0 + Math.floor(i / W) * s).toFixed(1)]] : []));
}

/** Someone who does everything except what they are told. Returns what went wrong. The same seed always drives the same way. */
export function reckless(kind, seed, seconds = 40) {
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const pick = (a) => a[Math.floor(R() * a.length)];
  const s = createSim(); const good = driver({ pace: .9 }); const bad = new Set(); let dt = pick([1 / 144, 1 / 60, 1 / 30, 1 / 20]); let until = 0; let hold = {}; let air = 0;
  if (!['walls', 'keys'].includes(kind)) s.place(pick(BOARDS).id);
  for (let t = 0; t < seconds; t += dt) {
    if (t > until) {
      until = t + R() * ({ keys: .5, mash: .12, walls: 3, back: 2 }[kind] ?? 1); const a = R() * 7; const prev = BOARDS[(BOARDS.indexOf(s.board) + 9) % 10].enter; const to = Math.atan2(prev[1] - s.car.z, prev[0] - s.car.x) + (R() < .3 ? 1.6 : 0);
      hold = kind === 'walls' ? { dir: { x: Math.cos(a), z: Math.sin(a) } } : kind === 'back' ? { dir: { x: Math.cos(to), z: Math.sin(to) } } : { keys: { x: pick([-1, 0, 1]), y: pick([-1, 1, 1]) }, brake: kind === 'brake' && R() < .5 };
    }
    if (kind === 'jumpy' && R() < dt * .8) s.place(pick(BOARDS).id);
    if (kind === 'rewinder' && R() < dt * .2) { s.rewind(); if (R() < .5) s.skip(); }
    if (kind === 'mix') { const q = R() / dt; if (q < .1) s.place(pick(BOARDS).id); else if (q < .15) s.rewind(); else if (q < .2) s.skip(); else if (q < .25) s.reset(); else if (q < .3) s.resume(); if (R() < .01) dt = pick([1 / 240, 1 / 60, 1 / 30, 1 / 20]); }
    const mode = s.mode; s.step(dt, kind === 'mix' && Math.sin(t * .3) > 0 ? { dir: good(s, dt) } : hold); const c = s.car;
    if (![c.x, c.y, c.z, c.a, c.v, c.vx, c.vz, s.lift.y].every(Number.isFinite)) { bad.add(`not a number at ${s.board.id}`); break; }
    if (/undefined|NaN/.test(s.task().text)) bad.add(`bad goal line: ${s.task().text}`);
    if (s.mode !== 'drive' || mode !== 'drive') { air = 0; continue; }
    if (c.grounded && ground(c.x, c.z, c.y + .5, s.lift.y) === null) bad.add(`drives on nothing at ${where(s)}`);
    if (!inside(JUMP.rect, c.x, c.z, 1) && !inside(LIFT.rect, c.x, c.z, 1) && ground(c.x, c.z, 99, s.lift.y) === null && !BOARDS.some((b) => inside(b.rect, c.x, c.z, .1))) bad.add(`left the map at ${where(s)}`);
    if (!(s.path() ?? []).every((p) => Number.isFinite(p.x + p.z))) bad.add(`broken guide line at ${where(s)}`);
    air = c.grounded ? 0 : air + dt; if (air > 4) bad.add(`floats at ${where(s)}`);
  }
  // Whatever state they leave it in, a normal player must be able to finish from there.
  if (s.mode === 'rewind') { s.skip(); s.step(.1); } if (s.mode === 'end') s.resume();
  if (!s.st.ended && play(s, driver({ pace: .8 }), 330, (q) => q.st.ended) === null) bad.add(`cannot finish from ${where(s)}: ${s.task().text}`);
  return [...bad];
}
