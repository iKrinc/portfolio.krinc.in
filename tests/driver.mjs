// A player for the tests: follows the guide line on the road, like a person would.
export function driver({ pace = .8, ahead = 4, wobble = 0, side = 1, slow = 0 } = {}) {
  let n = 0; let stuck = 0; let from = null; let mark = null; let dodge = 0; let dir = null; let tried = 0;
  return (s, dt) => {
    n += 1; const t = n * dt; if (s.mode === 'fall') return { x: Math.sin(t * 1.5), z: Math.cos(t * 1.1) }; if (s.mode !== 'drive') return null;
    if (slow && n % slow) return dir; // a slow phone, or slow hands
    const c = s.car; const gates = [-32, -38.5, -45]; let way;
    if (s.board.id === 'safespace' && s.level === 'safespace' && !s.st.done.includes('safespace')) { if (s.st.gates.filter(Boolean).length !== tried) tried = s.st.gates.filter(Boolean).length; const z = gates[tried] ?? -45; way = Math.abs(c.z - z) > 1.2 && c.x > 48 ? [c, { x: 56, z }, { x: 47, z }] : [c, { x: 44, z }]; if (c.x < 55 && Math.abs(c.z - z) > 1.2) way = [c, { x: 56, z: c.z }]; } else way = s.path();
    if (!way) return null; let left = ahead; let p = way.at(-1);
    for (let i = 1; i < way.length; i++) { const d = Math.hypot(way[i].x - way[i - 1].x, way[i].z - way[i - 1].z); if (d >= left) { p = way[i]; break; } left -= d; }
    const dx = p.x - c.x; const dz = p.z - c.z; const d = Math.hypot(dx, dz) || 1;
    from ??= [c.x, c.z, t]; if (t - from[2] > .5) { stuck = Math.hypot(c.x - from[0], c.z - from[1]) < .35 && Math.abs(s.lift.y - s.lift.to) < .1 ? stuck + 1 : 0; from = [c.x, c.z, t]; }
    mark ??= [c.x, c.z, t]; if (t - mark[2] > 3) { if (Math.hypot(c.x - mark[0], c.z - mark[1]) < 3 && Math.abs(s.lift.y - s.lift.to) < .1) dodge = t + 1.1; mark = [c.x, c.z, t]; }
    if (t < dodge) return { x: Math.cos(Math.atan2(dz, dx) + 1.7 * (Math.floor(dodge) % 2 ? 1 : -1)), z: Math.sin(Math.atan2(dz, dx) + 1.7 * (Math.floor(dodge) % 2 ? 1 : -1)) }; // go round it
    const a = Math.atan2(dz, dx) + Math.sin(t * 2.3) * wobble + (stuck > 1 ? side * (1.2 + stuck * .5) : 0); dir = { x: Math.cos(a) * pace, z: Math.sin(a) * pace }; return dir;
  };
}
/** Plays until `until` is true. Returns seconds, or null. */
export function play(sim, drive, seconds, until, { fps = 60, onEvent } = {}) {
  const dt = 1 / fps; for (let i = 0; i < seconds * fps; i++) { for (const e of sim.step(dt, { dir: drive(sim, dt) })) onEvent?.(e, i * dt); if (until(sim)) return i * dt; } return null;
}
