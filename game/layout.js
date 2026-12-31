// The map: eight boards at different heights, and what joins them. No drawing code here, so tests can use it.
// x runs right, z runs towards the viewer, y is up. Rectangles are [x0, z0, x1, z1].
export const BOARDS = [
  { id: 'start', name: 'Start', rect: [-17, -10, 17, 10], y: 0, enter: [-4.6, 4.6, 0], mask: 0x06505c },
  { id: 'tracks', name: 'Tracks', rect: [27, -12, 61, 10], y: 0, enter: [30, 4.6, 0], part: [36, -7.6], mask: 0x0b3f86 },
  { id: 'safespace', name: 'SafeSpace', rect: [30, -50, 62, -27], y: 5, enter: [56, -29.5, -Math.PI / 2], part: [37, -45.4], mask: 0x0d5a34 },
  { id: 'kuralagam', name: 'Kuralagam', rect: [-20, -52, 16, -27], y: 9, enter: [14, -32, Math.PI], part: [-2, -47], mask: 0x7a1826 },
  { id: 'icarus', name: 'Icarus', rect: [-48, -46, -26, -27], y: 42, enter: [-29, -31, Math.PI], part: [-37, -41], mask: 0x4b2a86 },
  { id: 'crawlix', name: 'Crawlix', rect: [-86, -46, -52, -18], y: 2, enter: [-69, -30, Math.PI], part: [-62, -41], mask: 0x15181c },
  { id: 'filo', name: 'Filo', rect: [-90, -84, -56, -61], y: 8, enter: [-78, -64, -Math.PI / 2], part: [-73, -79.4], mask: 0x7d5128, perf: true },
  { id: 'contact', name: 'Contact', rect: [-40, -90, -6, -62], y: 15, enter: [-37, -72, 0], part: [-23, -84.6], mask: 0x06505c },
];
export const boardById = Object.fromEntries(BOARDS.map((b) => [b.id, b]));

const smooth = (t) => t * t * (3 - 2 * t);
/** Slopes. `h(t)` is the height along the slope; `wedge` slopes sit on a board and end in the air. */
export const RAMPS = [
  { rect: [17, 1.6, 27, 7.6], axis: 'x', h: (t) => Math.sin(t * Math.PI) * 1.7 },
  { rect: [53, -27, 59, -12], axis: 'z', h: (t) => 5 * smooth(1 - t) },
  { rect: [16, -35, 30, -29], axis: 'x', h: (t) => 5 + 4 * smooth(1 - t) + Math.sin(t * Math.PI) * 1.2 },
  { rect: [-81, -61, -75, -46], axis: 'z', h: (t) => 2 + 6 * smooth(1 - t) },
  { rect: [-56, -75, -40, -69], axis: 'x', h: (t) => 8 + 7 * smooth(t), jumper: true },
  { rect: [-71.5, -27.5, -67.5, -24.5], axis: 'x', h: (t) => 2 + 1.3 * t, wedge: true },
  { rect: [4, -8.4, 8, -5.4], axis: 'x', h: (t) => 1.3 * t, wedge: true },
];
export const LIFT = { rect: [-26, -35, -20, -29], low: 9, high: 42 };
export const LEDGE = { x: -48, z0: -34, z1: -28 }; // where you jump off

const inside = (r, x, z, m = 0) => x >= r[0] - m && x <= r[2] + m && z >= r[1] - m && z <= r[3] + m;
export { inside };

/** Height of whatever is under (x, z) and can hold a car at height y, or null. */
export function ground(x, z, y, liftY) {
  let best = null; const take = (h) => { if (h <= y + .6 && (best === null || h > best)) best = h; };
  for (const b of BOARDS) if (inside(b.rect, x, z, .02)) take(b.y);
  for (const r of RAMPS) if (inside(r.rect, x, z, .02)) { const [x0, z0, x1, z1] = r.rect; take(r.h(Math.max(0, Math.min(1, r.axis === 'x' ? (x - x0) / (x1 - x0) : (z - z0) / (z1 - z0))))); }
  if (inside(LIFT.rect, x, z, .02)) take(liftY);
  return best;
}

/* ---------- What there is to do on each board ---------- */
export const KEYCAPS = [[42.4, 'chai', 'auto'], [47.2, '20', '80'], [52, 'gpay', 'cash']].flatMap(([x, a, b], row) => [{ row, x, z: 2.5, word: a }, { row, x, z: 6.8, word: b }]);
export const GATES = [{ z: -45, url: 'paypal-login.tk' }, { z: -38.5, url: 'amazon.win-500.top' }, { z: -32, url: 'github.com' }].map((g, i, a) => ({ ...a[[0, 2, 1][i]], z: g.z, x: 47 }));
export const LEAVES = ['கற்க', 'கசடறக்', 'கற்பவை', 'கற்றபின்', 'நிற்க', 'அதற்குத்', 'தக'].map((word, i) => ({ word, x: 11.4 - i * 4.05, z: i % 2 ? -30.6 : -34.6 }));
export const FAULTS = [{ x: -81, z: -36, bad: 'No title', good: 'Title added' }, { x: -76, z: -21.5, bad: 'No alt text', good: 'Alt text added' }, { x: -56.4, z: -23, bad: 'No main heading', good: 'Heading added' }];
export const CARD = { x: -85, z: -68 };
export const SLOT = { x: -61.4, z: -65.4 };
export const DOCK = { x: -13, z: -72 };
export const SWITCH = { x: 12.6, z: -5.4 };
export const RINGS = [[-61, 35.5, -31], [-70, 29, -36], [-77, 22.5, -28], [-68, 16, -24], [-61, 9.5, -33]];
export const BALLOONS = [[-66, 32, -33], [-60, 27, -27], [-74, 26, -32], [-80, 19, -35], [-72, 19.5, -23], [-64, 13, -29], [-73, 11, -37]];
export const SPARKS = [[4, 4.6], [22, 4.6, 2], [6, -7, 2.6], [-13, -6], [31, -2], [57.6, 8], [56, -20, 4], [59, -47], [43, -47.4], [33, -31], [23, -32, 9.4], [13, -48], [-15, -48], [-8, -41], [-17.6, -30], [-44, -44], [-30, -35.4], [-83, -20.5], [-66, -26, 4.6], [-54.6, -34], [-78, -54, 6.2], [-87, -81], [-59, -80.6], [-48, -72, 12.6]].map(([x, z, y]) => ({ x, z, y: y ?? null }));

/* ---------- Solid things ---------- */
export const CHIPS = [[-11, -5.6, 4.6, 3, 'SKRISHNA|Rev 2026'], [32, 7.9, 4, 1.8, 'CHAI-20|Runs hot'], [29.8, -9.2, 2.8, 2.6, 'NO-ADS|Ever'], [10.6, -44, 4.6, 3.4, 'CURIOSITY|Always on'], [-13.6, -43, 4, 2.6, 'NO-LOGIN|Ever'], [-83, -42.4, 4, 2.6, 'WHY-NOT|Rev 7'], [-86.4, -75, 3, 2.8, 'WIP|Hands off'], [-34, -84, 4.4, 3, 'KRINC|hello']];
export const CANS = [[-15, 8.4, .7, 1.8], [15.2, 8.2, .8, 2], [15, -8.2, .7, 1.7], [48, -9.6, .9, 2.4], [51, -9.8, .75, 1.9], [59.4, -2, .8, 2.1], [59.8, -36, .9, 2.3], [59.8, -40, .7, 1.7], [45, -29, .7, 1.7], [6, -50, .8, 2.1], [3.6, -50, .65, 1.6], [-18, -38, .9, 2.3], [-84, -29, .9, 2.4], [-53.8, -44, .8, 2], [-88, -63, .7, 1.8], [-58, -76, .8, 2], [-9, -87, 1, 2.6], [-12, -87.4, .8, 2]];
export const COILS = [[43.6, -8], [-65.6, -22], [-71.8, -37.4], [-82, -79], [-9, -65.4]];
const chipBox = ([x, z, w, d]) => [x - w / 2, z - d / 2 - .4, x + w / 2, z + d / 2 + .4];
const heightAt = (x, z) => BOARDS.find((b) => inside(b.rect, x, z))?.y ?? 0;
export const FENCE = [[-50, -47.4], [-42.6, -40.9], [-36.1, -34.4], [-29.6, -27]].map(([a, b]) => [46.6, a, 47.4, b]);
export const BOXES = [
  ...BOARDS.filter((b) => b.part).map((b) => ({ r: [b.part[0] - 3.7, b.part[1] - 1.8, b.part[0] + 3.8, b.part[1] + 1.7], y: b.y })),
  ...CHIPS.map((c) => ({ r: chipBox(c), y: heightAt(c[0], c[1]) })), ...FENCE.map((r) => ({ r, y: 5 })),
];
export const ROUNDS = [...CANS.map(([x, z, r]) => ({ x, z, r: r * 1.1, y: heightAt(x, z), kick: 0 })), ...COILS.map(([x, z]) => ({ x, z, r: 1.5, y: heightAt(x, z), kick: 9 }))];
export const LOOSE = [[-2, 7.6], [1.6, 8.6], [9, 1], [-6, 7], [39, 8], [45, 4.6], [50, -4], [60, -30.4], [40, -34], [9, -38], [-5, -37.6], [-16, -33], [-33, -36], [-74, -28], [-60, -29], [-78, -43], [-70, -65], [-66, -70], [-83, -72], [-30, -68], [-20, -66]];

/* ---------- Gold roads ---------- */
export const ROADS = {
  start: [[[-11, 4.6], [17, 4.6]], [[12.6, 4.6], [12.6, -5.4]]],
  tracks: [[[27, 4.6], [53, 4.6], [56, 1.6], [56, -12]]],
  safespace: [[[56, -27], [56, -45], [44, -45], [43, -44], [43, -34], [41, -32], [30, -32]], [[56, -38.5], [43, -38.5]], [[56, -32], [41, -32]]],
  kuralagam: [[[16, -32], ...LEAVES.map((l) => [l.x, l.z]), [-16.4, -32], [-20, -32]]],
  icarus: [[[-26, -31], [-48, -31]]],
  crawlix: [[[-69, -31], [-78, -31], [-78, -46]], [[-78, -36], [-81, -36]], [[-76, -31], [-76, -21.5]], [[-69, -31], [-58.4, -31], [-56.4, -29], [-56.4, -23]]],
  filo: [[[-78, -61], [-78, -68], [-85, -68]], [[-78, -68], [-64, -68], [-61.4, -65.4]], [[-66, -68], [-62, -72], [-56, -72]]],
  contact: [[[-40, -72], [-13, -72]]],
};
export const toRoad = (id, x, z) => { let best = 99; for (const r of ROADS[id]) for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1]; const dx = r[i][0] - ax; const dz = r[i][1] - az; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
/** The line the power follows, from the battery to the antenna. `after` names the board that must be done first. */
export const JOURNEY = [
  { from: 'start', to: 'tracks', pts: [[-11, 4.6], [53, 4.6]] }, { from: 'tracks', to: 'safespace', pts: [[56, 1.6], [56, -32], [47, -32]] },
  { from: 'safespace', to: 'kuralagam', pts: [[43, -32], [16, -32]] }, { from: 'kuralagam', to: 'icarus', pts: [[11.4, -34.6], [-12.9, -34.6], [-20, -32]] },
  { from: 'crawlix', to: 'filo', pts: [[-69, -31], [-78, -31], [-78, -66]] }, { from: 'filo', to: 'contact', pts: [[-78, -68], [-66, -68], [-62, -72], [-13, -72]] },
];
