// The map: ten boards that form one closed lap, and what joins them. No drawing code here, so tests can use it.
// x runs right, z runs towards the viewer, y is up. Rectangles are [x0, z0, x1, z1].
// `see` is how many units across the camera shows: [on a wide screen, on a tall phone].
export const BOARDS = [
  { id: 'start', name: 'Krishna', rect: [-105, -10, -71, 10], y: 0, enter: [-101.5, 4.6, 0], part: [-88, -7.2], see: [29, 16], mask: 0x06505c },
  { id: 'skills', name: 'What I use', rect: [-61, -12, -27, 10], y: 3, enter: [-58, 4.6, 0], part: [-51, -8.4], see: [29, 16.5], mask: 0x7a1c4c },
  { id: 'work', name: 'At work', rect: [-17, -12, 17, 10], y: 6, enter: [-14, 4.6, 0], part: [-6, -8.4], see: [29, 16], mask: 0x24513f },
  { id: 'tracks', name: 'Tracks', rect: [27, -12, 61, 10], y: 0, enter: [30, 4.6, 0], part: [36, -7.6], see: [28, 17], mask: 0x0b3f86 },
  { id: 'safespace', name: 'SafeSpace', rect: [30, -50, 62, -27], y: 5, enter: [56, -29.5, -Math.PI / 2], part: [37, -45.4], see: [29, 18.5], mask: 0x0d5a34 },
  { id: 'kuralagam', name: 'Kuralagam', rect: [-20, -52, 16, -27], y: 9, enter: [14, -32, Math.PI], part: [-2, -47], see: [27, 16], mask: 0x7a1826 },
  { id: 'icarus', name: 'Icarus', rect: [-48, -46, -26, -27], y: 42, enter: [-29, -31, Math.PI], part: [-37, -41], see: [29, 17], mask: 0x4b2a86 },
  { id: 'crawlix', name: 'Crawlix', rect: [-86, -46, -52, -18], y: 2, enter: [-69, -27, Math.PI], part: [-62, -41], see: [31, 18], mask: 0x15181c },
  { id: 'filo', name: 'Filo', rect: [-130, -46, -96, -22], y: 6, enter: [-98.6, -31, Math.PI], part: [-112, -41.6], see: [28, 16.5], mask: 0x7d5128, perf: true },
  { id: 'contact', name: 'Contact', rect: [-149, -10, -115, 10], y: 2, enter: [-122, -7, Math.PI / 2], part: [-137, -6], see: [28, 17.5], mask: 0x06505c },
];
export const boardById = Object.fromEntries(BOARDS.map((b) => [b.id, b]));

const smooth = (t) => t * t * (3 - 2 * t);
/** Slopes. `h(t)` is the height along the slope; `wedge` slopes sit on a board and end in the air. */
export const RAMPS = [
  { rect: [-71, 1.6, -61, 7.6], axis: 'x', h: (t) => 3 * smooth(t) + Math.sin(t * Math.PI) * .9 },
  { rect: [-27, 1.6, -17, 7.6], axis: 'x', h: (t) => 3 + 3 * smooth(t) + Math.sin(t * Math.PI) * .9 },
  { rect: [53, -27, 59, -12], axis: 'z', h: (t) => 5 * smooth(1 - t) },
  { rect: [16, -35, 30, -29], axis: 'x', h: (t) => 5 + 4 * smooth(1 - t) + Math.sin(t * Math.PI) * 1.2 },
  { rect: [-96, -34, -86, -28], axis: 'x', h: (t) => 2 + 4 * smooth(1 - t) + Math.sin(t * Math.PI) * .8 },
  { rect: [-125, -22, -119, -10], axis: 'z', h: (t) => 2 + 4 * smooth(1 - t) + Math.sin(t * Math.PI) * .8, jumper: true },
  { rect: [-115, 1.6, -105, 7.6], axis: 'x', h: (t) => 2 * smooth(1 - t) + Math.sin(t * Math.PI) * 1.2, jumper: true },
  { rect: [12.4, 1.8, 17, 7.4], axis: 'x', h: (t) => 6 + 1.7 * t, wedge: true },
  { rect: [-74, -26.4, -70, -22.8], axis: 'x', h: (t) => 2 + 1.3 * t, wedge: true },
];
/** The gap you fly across. Miss it and you are put back before the ramp. */
export const JUMP = { rect: [17, 1.6, 27, 7.6], retry: [-2, 4.6, 0] };
/** The bar in front of that ramp. It lifts when the work board is cleared. */
export const BAR = { x: 8.1, z0: 1.4, z1: 7.8 };
/** Strips that throw the car forward along `a`. */
export const BOOSTS = [{ rect: [-54, 3, -49, 6.2], y: 3, a: 0, v: 15 }, { rect: [8.6, 1.8, 17, 7.4], y: 6, a: 0, v: 16.5, after: 'work' }, { rect: [-43.4, -33, -38.4, -29], y: 42, a: Math.PI, v: 13 }];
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
/** Bugs crawl around these spots until you catch them. */
export const BUGS = [{ x: -79, z: -39, r: 2.2, bad: 'No title', good: 'Title added' }, { x: -78, z: -23.4, r: 1.8, bad: 'No alt text', good: 'Alt text added' }, { x: -57.4, z: -25, r: 2.6, bad: 'No main heading', good: 'Heading added' }];
export const bugAt = (i, t) => { const b = BUGS[i]; const k = t * (.7 + i * .12) + i * 2; return { x: b.x + Math.cos(k) * b.r, z: b.z + Math.sin(k * 2) * b.r * .55, a: Math.atan2(Math.cos(k * 2) * 1.1, -Math.sin(k)) }; };
export const CARD = { x: -104, z: -31 };
export const SLOT = { x: -122, z: -31 };
export const DOCK = { x: -130, z: 4.6 };
export const RINGS = [[-61, 35.5, -31], [-70, 29, -36], [-77, 22.5, -28], [-68, 16, -24], [-61, 9.5, -33]];
export const BALLOONS = [[-66, 32, -33], [-60, 27, -27], [-74, 26, -32], [-80, 19, -35], [-72, 19.5, -23], [-64, 13, -29], [-73, 11, -37]];

/* ---------- Things to knock over. w, h, d are the full size; y is the bottom. ---------- */
const NAME = 'KRISHNA'; const SKILLS = ['React', 'Next.js', 'Flutter', 'React Native', 'TypeScript', 'Vue', 'Unity', 'GSAP', 'Figma', 'Git'];
const CRATE = [0xff8a1f, 0xf3efe2, 0x2f9ee0, 0xffc52e, 0xe0344a, 0x5cc46a];
const crates = (board, x, z, rows, s = 1.05) => { const { y } = boardById[board]; return rows.flatMap((n, h) => Array.from({ length: n }, (_, i) => ({ board, kind: 'crate', x, z: z + (i - (n - 1) / 2) * (s + .06), y: y + h * s, w: s, h: s, d: s, color: CRATE[(i * 2 + h * 3 + Math.round(Math.abs(x))) % 6] }))); };
const pins = [1, 2, 3, 4].flatMap((n, r) => Array.from({ length: n }, (_, i) => [r, i - (n - 1) / 2]));
export const BLOCKS = [
  ...[...NAME].map((label, i) => ({ board: 'start', kind: 'letter', label, x: -95.6 + i * 2.55, z: 4.6, y: 0, w: 2.15, h: 2.7, d: 1.3, color: CRATE[[0, 2, 3, 4, 5, 0, 2][i]] })),
  ...crates('start', -74.6, -5.6, [3, 2, 1]),
  ...pins.map(([r, i], k) => ({ board: 'skills', kind: 'pin', label: SKILLS[k], x: -43 + r * 1.9, z: 4.6 + i * 1.75, y: 3, w: 1.25, h: 2.5, d: 1.45, color: CRATE[k % 6] })),
  ...crates('skills', -33, -7, [3, 2, 1]),
  ...[['Huge image', -8.4, 4], ['Unused script', -2, 5.2], ['Layout shift', 4.4, 4.2]].map(([label, x, z], i) => ({ board: 'work', kind: 'slow', label, x, z, y: 6, w: 2.3, h: 2, d: 2.6, color: [0xe0344a, 0xff8a1f, 0xffc52e][i] })),
  ...crates('work', 12, -6, [3, 2, 1]),
  ...crates('tracks', 36.6, 4.6, [4, 3, 2]),
  ...crates('safespace', 37, -32, [4, 3, 2]),
  ...Array.from({ length: 26 }, (_, i) => ({ board: 'kuralagam', kind: 'domino', x: 13 - i * 1.08, z: -28.35, y: 9, w: .26, h: 1.7, d: 1, color: i % 2 ? 0xf3efe2 : 0xffc52e })),
  ...crates('icarus', -46.2, -31, [4, 3]),
  ...crates('crawlix', -67, -31, [3, 2, 1]), ...crates('crawlix', -71.4, -31.4, [3, 2, 1]), ...crates('crawlix', -66.4, -24.6, [2, 1]),
  ...[0, 1, 2].flatMap((h) => [0, 1, 2, 3].map((i) => ({ board: 'filo', kind: 'later', label: 'Later', x: -113, z: -31 + (i - 1.5) * 1.62, y: 6 + h * .95, w: .95, h: .95, d: 1.56, color: CRATE[(i + h) % 6] }))),
  ...crates('contact', -118.4, -5, [2, 1]),
];
/** How many must fall before a board counts as done. */
export const FELL = { start: 7, skills: 10, work: 3 };

/* ---------- Solid things ---------- */
export const CHIPS = [[-100.6, -6.4, 4.4, 2.8, 'KRINC|hello'], [-37.4, -8.6, 4.4, 2.8, 'BUILT-IN|Curiosity'], [5.6, -8.8, 4.4, 2.8, 'WCAG|Works for all'], [32, 7.9, 4, 1.8, 'CHAI-20|Runs hot'], [29.8, -9.2, 2.8, 2.6, 'NO-ADS|Ever'], [10.6, -44, 4.6, 3.4, 'CURIOSITY|Always on'], [-13.6, -43, 4, 2.6, 'NO-LOGIN|Ever'], [-83, -43, 4, 2, 'WHY-NOT|Rev 7'], [-100.4, -42.4, 4, 2.8, 'WIP|Hands off'], [-125.6, -41, 3.4, 2.8, 'OFFLINE|Still works']];
export const CANS = [[-103, 8.4, .7, 1.8], [-73, 8.4, .8, 2], [-73.4, -8.2, .7, 1.7], [-29, -10, .9, 2.4], [-58.6, 8.6, .7, 1.8], [-29.6, 8.6, .7, 1.7], [-15, -10, .8, 2.1], [15, -9.8, .9, 2.4], [48, -9.6, .9, 2.4], [51, -9.8, .75, 1.9], [59.4, -2, .8, 2.1], [59.8, -36, .9, 2.3], [59.8, -40, .7, 1.7], [45, -29, .7, 1.7], [6, -50, .8, 2.1], [3.6, -50, .65, 1.6], [-18, -38, .9, 2.3], [-84, -20, .9, 2.4], [-53.8, -44, .8, 2], [-128, -24, .7, 1.8], [-98, -24, .8, 2], [-147, -8, 1, 2.6], [-147, 7.6, .8, 2], [-117, -8.2, .8, 2]];
export const COILS = [[-78, -2.6], [-31.6, -2], [9.6, -2], [43.6, -8], [-55.4, -34.6], [-83.4, -36.6], [-104, -25], [-118, -36]];
const chipBox = ([x, z, w, d]) => [x - w / 2, z - d / 2 - (z - d / 2 - heightAt.edge(x, z) < 3 ? 3 : .4), x + w / 2, z + d / 2 + .4];
const heightAt = Object.assign( (x, z) => BOARDS.find((b) => inside(b.rect, x, z))?.y ?? 0, { edge: (x, z) => BOARDS.find((b) => inside(b.rect, x, z))?.rect[1] ?? -99 });
export const FENCE = [[-50, -47.4], [-42.6, -40.9], [-36.1, -34.4], [-29.6, -27]].map(([a, b]) => [46.6, a, 47.4, b]);
/** Fills the gap between a can and a board edge when it is too narrow to drive through, so the car cannot get wedged behind one. */
const behind = ([x, z, r]) => {
  const [x0, z0, x1, z1] = BOARDS.find((b) => inside(b.rect, x, z)).rect; const w = r * .8; const tight = (d) => d < r * 1.1 + 1.9;
  const a = tight(x - x0) ? x0 : x - w; const b = tight(x1 - x) ? x1 : x + w; const c = tight(z - z0) ? z0 : z - w; const d = tight(z1 - z) ? z1 : z + w;
  return a === x0 || b === x1 || c === z0 || d === z1 ? [{ r: [a, c, b, d], y: heightAt(x, z) }] : [];
};
export const BOXES = [
  ...BOARDS.map((b) => ({ r: [b.part[0] - 3.7, b.rect[1], b.part[0] + 3.8, b.part[1] + 1.7], y: b.y })),
  ...CHIPS.map((c) => ({ r: chipBox(c), y: heightAt(c[0], c[1]) })), ...FENCE.map((r) => ({ r, y: 5 })), ...CANS.flatMap(behind),
];
export const ROUNDS = [...CANS.map(([x, z, r]) => ({ x, z, r: r * 1.1, y: heightAt(x, z), kick: 0 })), ...COILS.map(([x, z]) => ({ x, z, r: 1.5, y: heightAt(x, z), kick: 9 }))];

/* ---------- Gold roads ---------- */
export const ROADS = {
  start: [[[-105, 4.6], [-71, 4.6]]],
  skills: [[[-61, 4.6], [-27, 4.6]]],
  work: [[[-17, 4.6], [17, 4.6]]],
  tracks: [[[27, 4.6], [53, 4.6], [56, 1.6], [56, -12]]],
  safespace: [[[56, -27], [56, -45], [44, -45], [43, -44], [43, -34], [41, -32], [30, -32]], [[56, -38.5], [43, -38.5]], [[56, -32], [41, -32]]],
  kuralagam: [[[16, -32], ...LEAVES.map((l) => [l.x, l.z]), [-16.4, -32], [-20, -32]]],
  icarus: [[[-26, -31], [-48, -31]]],
  crawlix: [[[-58, -31], [-86, -31]], [[-79, -31], [-79, -38]], [[-78, -31], [-78, -23]], [[-58, -31], [-57, -30], [-57, -25]]],
  filo: [[[-96, -31], [-122, -31], [-122, -22]]],
  contact: [[[-122, -10], [-122, 4.6]], [[-130, 4.6], [-115, 4.6]]],
};
export const toRoad = (id, x, z) => { let best = 99; for (const r of ROADS[id]) for (let i = 1; i < r.length; i++) { const [ax, az] = r[i - 1]; const dx = r[i][0] - ax; const dz = r[i][1] - az; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return best; };
