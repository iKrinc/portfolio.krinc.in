// Finds the way along the gold roads, so the guide line follows the road and never cuts across a board.
import { JUMP, LIFT, RAMPS, ROADS, boardById } from './layout.js';

const nodes = []; const near = [];
const mid = (r) => (r.axis === 'x' ? [[r.rect[0] - .5, (r.rect[1] + r.rect[3]) / 2], [r.rect[2] + .5, (r.rect[1] + r.rect[3]) / 2]] : [[(r.rect[0] + r.rect[2]) / 2, r.rect[1] - .5], [(r.rect[0] + r.rect[2]) / 2, r.rect[3] + .5]]);
const [jx0, jz0, jx1, jz1] = JUMP.rect; const [lx0, lz0, lx1, lz1] = LIFT.rect;
const LINES = [...Object.entries(ROADS).flatMap(([id, l]) => l.map((pts) => [boardById[id].y > 20 ? 1 : 0, pts])), ...RAMPS.filter((r) => !r.wedge).map((r) => [0, mid(r)]), [0, [[jx0 - 4, (jz0 + jz1) / 2], [jx1 + 4, (jz0 + jz1) / 2]]], [0, [[lx1 + .5, (lz0 + lz1) / 2], [(lx0 + lx1) / 2, (lz0 + lz1) / 2]]]];
for (const [high, pts] of LINES) for (let i = 0, last = -1; i < pts.length; i++) {
  const [ax, az] = pts[Math.max(0, i - 1)]; const [bx, bz] = pts[i]; const n = i ? Math.max(1, Math.round(Math.hypot(bx - ax, bz - az))) : 1;
  for (let k = 1; k <= n; k++) { nodes.push({ x: ax + ((bx - ax) * k) / n, z: az + ((bz - az) * k) / n, high }); near.push([]); const me = nodes.length - 1; if (last >= 0) { near[last].push(me); near[me].push(last); } last = me; }
}
nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && a.high === b.high && Math.hypot(a.x - b.x, a.z - b.z) < .85 && !near[i].includes(j)) { near[i].push(j); near[j].push(i); } }));
const closest = (p, high) => { let best = -1; let d = 1e9; nodes.forEach((n, i) => { if (n.high !== high) return; const q = (n.x - p.x) ** 2 + (n.z - p.z) ** 2; if (q < d) { d = q; best = i; } }); return [best, Math.sqrt(d)]; };

/** Points from `from` to `to`, along the roads where that makes sense. */
export function route(from, to, high = false) {
  const direct = Math.hypot(to.x - from.x, to.z - from.z); if (direct < 3.5) return [from, to];
  const h = high ? 1 : 0; const [a] = closest(from, h); const [b, off] = closest(to, h); const cost = new Map([[a, 0]]); const via = new Map(); const open = [a];
  while (open.length) {
    let k = 0; for (let i = 1; i < open.length; i++) if (cost.get(open[i]) < cost.get(open[k])) k = i; const n = open.splice(k, 1)[0]; if (n === b) break;
    for (const m of near[n]) { const c = cost.get(n) + Math.hypot(nodes[n].x - nodes[m].x, nodes[n].z - nodes[m].z); if (c < (cost.get(m) ?? 1e9)) { if (!cost.has(m) || !open.includes(m)) open.push(m); cost.set(m, c); via.set(m, n); } }
  }
  if (!cost.has(b)) return [from, to];
  const out = []; for (let n = b; n !== undefined; n = via.get(n)) out.push({ x: nodes[n].x, z: nodes[n].z }); out.reverse(); if (off > .6) out.push(to);
  // Join the road ahead of the car, not behind it.
  while (out.length > 1 && (out[1].x - out[0].x) * (from.x - out[0].x) + (out[1].z - out[0].z) * (from.z - out[0].z) > 0 && Math.hypot(out[0].x - from.x, out[0].z - from.z) < 2.5) out.shift();
  return [from, ...out];
}
