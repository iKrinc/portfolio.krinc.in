// The things you knock over. Real rigid bodies, so a test can check that they fall.
import { Body, Box, Material, Plane, Vec3, World, ContactMaterial } from 'cannon-es';
import { BLOCKS, BOARDS, BOXES, ROUNDS, inside } from './layout.js';

const ORDER = BOARDS.map((b) => b.id);
export function createBlocks(onHit) {
  const world = new World({ gravity: new Vec3(0, -30, 0), allowSleep: true }); world.solver.iterations = 8;
  const wood = new Material('wood'); const hull = new Material('hull'); world.addContactMaterial(new ContactMaterial(wood, wood, { friction: .35, restitution: .15 })); world.addContactMaterial(new ContactMaterial(wood, hull, { friction: .05, restitution: .35 }));
  const still = (x0, y0, z0, x1, y1, z1) => { const b = new Body({ type: Body.STATIC, material: wood, shape: new Box(new Vec3((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2)) }); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); world.addBody(b); };
  for (const { rect: [x0, z0, x1, z1], y } of BOARDS) still(x0, y - 1.6, z0, x1, y, z1);
  for (const { r, y } of BOXES) still(r[0], y, r[1], r[2], y + 1.6, r[3]);
  for (const o of ROUNDS) still(o.x - o.r * .8, o.y, o.z - o.r * .8, o.x + o.r * .8, o.y + 1.6, o.z + o.r * .8);
  const desk = new Body({ type: Body.STATIC, material: wood, shape: new Plane() }); desk.quaternion.setFromEuler(-Math.PI / 2, 0, 0); desk.position.y = -16; world.addBody(desk);
  const car = new Body({ type: Body.KINEMATIC, mass: 0, material: hull, allowSleep: false, shape: new Box(new Vec3(1.3, .62, .74)) }); world.addBody(car);
  const list = BLOCKS.map((b, i) => { const body = new Body({ mass: b.w * b.h * b.d * .12, material: wood, shape: new Box(new Vec3(b.w / 2, b.h / 2, b.d / 2)), linearDamping: .12, angularDamping: .16, allowSleep: true, sleepSpeedLimit: .3, sleepTimeLimit: .35 }); return { b, i, body, inWorld: false, down: false, was: null }; });
  const byBody = new Map(list.map((q) => [q.body, q]));
  car.addEventListener('collide', (e) => { const q = byBody.get(e.body); if (q) onHit(q, Math.abs(e.contact.getImpactVelocityAlongNormal())); });
  const read = ({ body: { position: p, quaternion: q } }) => [p.x, p.y, p.z, q.x, q.y, q.z, q.w];
  const write = (o, s) => { o.body.position.set(s[0], s[1], s[2]); o.body.quaternion.set(s[3], s[4], s[5], s[6]); o.body.velocity.setZero(); o.body.angularVelocity.setZero(); };
  const homeOf = ({ b }) => [b.x, b.y + b.h / 2, b.z, 0, 0, 0, 1];
  const home = (id) => { for (const o of list) if (!id || o.b.board === id) { write(o, homeOf(o)); o.down = false; o.body.sleep(); } };
  home(); for (const o of list) o.was = read(o);
  let around = null;
  return {
    list, home,
    /** Only the board you are on and its neighbours take part, which keeps slow phones fast. */
    near(id) { if (around === id) return; around = id; const n = ORDER.indexOf(id); const set = [n, (n + 1) % ORDER.length, (n + ORDER.length - 1) % ORDER.length].map((k) => ORDER[k]); for (const o of list) { const want = set.includes(o.b.board) || o.body.sleepState !== Body.SLEEPING; if (want && !o.inWorld) { const s = o.body.sleepState; world.addBody(o.body); o.body.sleepState = s; } else if (!want && o.inWorld) world.removeBody(o.body); o.inWorld = want; } },
    step(dt, c) {
      car.position.set(c.x, c.y + .72, c.z); car.quaternion.setFromEuler(0, -c.a, 0); car.velocity.set(c.vx, c.vy > 0 || c.grounded ? 0 : c.vy, c.vz);
      world.step(dt); let fell = null;
      for (const o of list) if (o.inWorld && !o.down && o.body.sleepState !== Body.SLEEPING) { const p = o.body.position; const q = o.body.quaternion; const up = 1 - 2 * (q.x * q.x + q.z * q.z); if (up < .6 || Math.hypot(p.x - o.b.x, p.z - o.b.z) > (o.b.kind === 'slow' ? 2.4 : 1.1) || p.y < o.b.y - 1) { o.down = true; (fell ??= []).push(o); } }
      return fell;
    },
    /** A thump: throws everything close to (x, z) outwards. */
    thump(x, y, z, r, power) { for (const o of list) { const p = o.body.position; const dx = p.x - x; const dz = p.z - z; const d = Math.hypot(dx, dz); if (!o.inWorld || d > r || Math.abs(p.y - y) > 4) continue; o.body.wakeUp(); const k = power * (1 - d / r); o.body.velocity.x += (dx / (d || 1)) * k; o.body.velocity.z += (dz / (d || 1)) * k; o.body.velocity.y += k * .8; o.body.angularVelocity.set(dz * k * .4, 0, -dx * k * .4); } },
    /** What moved since the last call, with where it was before: the tape uses this to run backwards. */
    moved() { let out = null; for (const o of list) { const p = o.body.position; if (Math.abs(p.x - o.was[0]) + Math.abs(p.y - o.was[1]) + Math.abs(p.z - o.was[2]) < .02 && Math.abs(o.body.quaternion.w - o.was[6]) + Math.abs(o.body.quaternion.x - o.was[3]) < .01) continue; (out ??= []).push([o.i, o.was, o.down]); o.was = read(o); } return out; },
    put(i, s) { const o = list[i]; write(o, s); o.was = s; o.body.sleep(); },
    count: (id) => list.reduce((n, o) => n + (o.b.board === id && o.b.kind !== 'crate' && o.down ? 1 : 0), 0),
    on: (id, x, z) => list.some((o) => o.b.board === id && !o.down && inside([o.b.x - 1, o.b.z - 1, o.b.x + 1, o.b.z + 1], x, z)),
  };
}
