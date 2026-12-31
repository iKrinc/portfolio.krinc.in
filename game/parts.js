// Everything on the board. All shapes and textures are made here; there are no model or image files.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { parseQuickAdd, formatPaise } from '../lib/quick-add.js';
import { BALLOONS, BAR, BLOCKS, BOARDS, BOOSTS, BUGS, CANS, CARD, CHIPS, COILS, DOCK, FENCE, GATES, JUMP, KEYCAPS, LEAVES, LEDGE, LIFT, RAMPS, RINGS, ROADS, ROUNDS, SLOT, BOXES, inside, toRoad } from './layout.js';
import { TASKS, verdict } from './sim.js';


let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const span = (a, b) => a + rnd() * (b - a);
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

/* ---------- Surfaces ---------- */
function grain(size, dots, lo, hi, streak = 1) { // roughness and bump share one noise picture
  const [c, g] = canvas(size, size); g.fillStyle = `rgb(0,${(lo + hi) / 2},0)`; g.fillRect(0, 0, size, size);
  for (let i = 0; i < dots; i++) { const v = span(lo, hi) | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rnd() * size, rnd() * size, span(1, 3) * streak, span(1, 2.4)); }
  const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
const fine = grain(256, 9000, 130, 255); const brushed = grain(256, 5000, 120, 250, 22);
const weave = (() => { const [c, g] = canvas(64, 64); g.fillStyle = '#808080'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? '#8c8c8c' : '#747474'; g.fillRect(i * 8 + 1, j * 8 + 1, 6, 6); } const t = tex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1.4, 1.4); return t; })();
const std = (color, roughness, metalness = 0, o = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...o });
const hero = (color, roughness, metalness, o = {}) => { const m = new THREE.MeshPhysicalMaterial({ color, roughness, metalness, roughnessMap: fine, bumpMap: fine, bumpScale: .25, ...o }); m.userData = { cc: m.clearcoat, bump: m.bumpScale, map: m.roughnessMap }; HERO.push(m); return m; };
export const HERO = [];
export const M = {
  trace: std(0xffffff, .42, 0, { transparent: true, opacity: .16, depthWrite: false }), shade: std(0x000000, .6, 0, { transparent: true, opacity: .35, depthWrite: false }), road: std(0xc98a2e, .5, 1, { roughnessMap: fine, bumpMap: fine, bumpScale: .1 }), gold: std(0xdca044, .5, 1, { roughnessMap: fine }), steel: std(0xc3c8cc, .46, 1, { roughnessMap: brushed }),
  black: std(0x15171a, .72, 0, { roughnessMap: fine, bumpMap: fine, bumpScale: .5 }), plastic: std(0x1d2226, .38), ivory: std(0xece4cf, .5), copper: std(0xc9713a, .3, 1), tan: std(0xc49a6c, .55), white: std(0xf0eee6, .45),
  paint: hero(0xff4a22, .42, .1, { clearcoat: 1, clearcoatRoughness: .04, bumpScale: .05 }), glass: hero(0x10181c, .1, .2, { clearcoat: 1, roughnessMap: null, bumpMap: null }), sleeve: std(0x233c8c, .34), rubber: std(0x17181a, .85),
};
export const boardMat = (color) => { const m = std(color, .5, 0, { bumpMap: weave, bumpScale: .5 }); m.userData = { cc: 0, bump: .5, map: null }; HERO.push(m); return m; };
const perf = (() => { const [c, g] = canvas(64, 64); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd9a0'; g.beginPath(); g.arc(32, 32, 14, 0, 7); g.fill(); g.fillStyle = '#1a0f06'; g.beginPath(); g.arc(32, 32, 8, 0, 7); g.fill(); const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

const geo = { box: (w, h, d, r = .08) => new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) < 1 ? 1 : 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1)), cyl: (r, h, n = 36) => new THREE.CylinderGeometry(r, r, h, n) };
const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o; };

/* ---------- Printing on the board ---------- */
let FONT = '"Anek Tamil", sans-serif'; let SIGN = 'Tektur, "Anek Tamil", sans-serif';
export function setFonts(text, sign) { FONT = text; SIGN = sign; }
function wrap(g, text, width) { const out = ['']; for (const w of text.split(' ')) { const t = `${out.at(-1)} ${w}`.trim(); if (g.measureText(t).width > width && out.at(-1)) out.push(w); else out[out.length - 1] = t; } return out; }
function print(w, d, draw, px = 112, y = 0) { // white ink, lit like everything else
  const [c, g] = canvas(w * px, d * px); g.scale(px, px); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.textBaseline = 'alphabetic'; draw(g);
  const m = new THREE.MeshStandardMaterial({ color: 0xf6f3e8, map: tex(c), transparent: true, roughness: .75, depthWrite: false, emissive: 0xf6f3e8, emissiveMap: null, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -4 });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.y = y + .035; o.receiveShadow = true; return o;
}
function ribbon(points, w, y) { // a flat copper trace with rounded corners
  const gs = [];
  points.forEach(([x, z], i) => { const c = new THREE.CircleGeometry(w / 2, 14); c.rotateX(-Math.PI / 2); c.translate(x, y, z); gs.push(c); if (!i) return; const [a, b] = points[i - 1]; const l = Math.hypot(x - a, z - b); const p = new THREE.PlaneGeometry(l, w); p.rotateX(-Math.PI / 2); p.rotateY(-Math.atan2(z - b, x - a)); p.translate((x + a) / 2, y, (z + b) / 2); gs.push(p); });
  return gs;
}

/* ---------- Contact shadows ---------- */
const blobTex = (() => { const [c, g] = canvas(64, 64); const r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(0,10,14,.85)'); r.addColorStop(.6, 'rgba(0,10,14,.45)'); r.addColorStop(1, 'rgba(0,10,14,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return tex(c); })();
const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6 });
export const blobs = new THREE.Group();
export function blob(x, z, w, d, y = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMat); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .045, z); blobs.add(m); return m; }

/* ---------- Screens: each runs a small loop of the real thing ---------- */
const seg = { '-': 'g', 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 5: 'afgcd', 6: 'afgedc', 8: 'abcdefg' };
const SKILLS = ['React', 'React Native', 'Next.js', 'Flutter', 'TypeScript', 'Vue', 'Unity', 'GSAP', 'Git', 'Figma'];
const SCREENS = {
  skills: { w: 512, h: 288, glow: 1.1, draw(g, t, st) {
    g.fillStyle = '#1b0d04'; g.fillRect(0, 0, 512, 288); const n = st.fell.skills; const all = st.done.includes('skills'); g.fillStyle = '#ffb35c'; g.font = `800 40px ${SIGN}`; g.fillText(all ? (n > 9 ? 'Strike' : 'In my toolbox') : `${n} of 10 down`, 26, 60);
    SKILLS.forEach((s, i) => { g.fillStyle = all || i < n ? '#ffe9cc' : '#5a351a'; g.font = `600 27px ${FONT}`; g.fillText(s, 26 + (i % 2) * 240, 112 + Math.floor(i / 2) * 38); }); } },
  work: { w: 512, h: 288, glow: 1.15, draw(g, t, st) {
    const n = st.fell.work; const all = st.done.includes('work'); this.k = (this.k ?? 0) + (((all ? 3 : n) / 3) - (this.k ?? 0)) * .12; const k = this.k + Math.sin(t * 13) * .006; g.fillStyle = '#04140e'; g.fillRect(0, 0, 512, 288); g.lineWidth = 26; for (let i = 0; i < 24; i++) { const a = Math.PI * (1 + i / 24); g.strokeStyle = i / 24 < k ? ['#ff5a3c', '#ffc23c', '#4dea8a'][Math.min(2, Math.floor(i / 8))] : '#17382b'; g.beginPath(); g.arc(256, 196, 150, a, a + Math.PI / 24 - .035); g.stroke(); }
    const a = Math.PI * (1 + k); g.strokeStyle = '#f2fff8'; g.lineWidth = 9; g.beginPath(); g.moveTo(256, 196); g.lineTo(256 + Math.cos(a) * 118, 196 + Math.sin(a) * 118); g.stroke(); g.fillStyle = '#f2fff8'; g.textAlign = 'center'; g.font = `650 30px ${FONT}`; g.fillText(all ? 'Core Web Vitals: 20 to 35% better' : ['The page is slow', 'Better', 'Nearly there', 'Fast'][n], 256, 258, 490); g.textAlign = 'left'; } },
  kuralagam: { w: 512, h: 288, glow: .8, draw(g, t, st) {
    const has = (i) => st.leaves.includes(i); const all = st.leaves.length === LEAVES.length; g.fillStyle = '#f0dfb4'; g.fillRect(0, 0, 512, 288); g.font = `800 29px ${SIGN}`;
    [[0, 4, 84], [4, 7, 130]].forEach(([a, b, y]) => { let x = 28; const line = LEAVES.slice(a, b); g.font = `800 29px ${SIGN}`; const wide = line.reduce((n, l) => n + g.measureText(l.word).width, 0) + 12 * line.length; g.font = `800 ${Math.min(29, (29 * 440) / wide)}px ${SIGN}`; for (let i = a; i < b; i++) { const w = LEAVES[i].word + (i === 6 ? '.' : ''); g.fillStyle = has(i) ? '#4a2508' : '#c9ae6c'; g.fillText(w, x, y); x += g.measureText(w).width + 12; } });
    g.fillStyle = '#4a2508'; g.font = `600 20px ${FONT}`; g.fillText(all ? 'Learn well what is worth learning. Then live by it.' : `${st.leaves.length} of 7 words`, 28, 194); g.font = `600 19px ${FONT}`; g.fillText('391', 28, 250); for (let i = 0; i < 42; i++) { const a = all ? Math.abs(Math.sin(i * 1.7 + t * 9) * Math.sin(i * .4 + t * 2)) * 26 : 2; g.fillRect(90 + i * 9, 243 - a / 2, 4, a + 2); } } },
  tracks: { w: 512, h: 288, glow: 1.15, draw(g, t, st) {
    const line = st.keys.filter(Boolean).join(' '); const e = st.keys.every(Boolean) ? parseQuickAdd(line) : null;
    g.fillStyle = '#06130f'; g.fillRect(0, 0, 512, 288); g.fillStyle = '#b8ffd9'; g.font = `600 42px ${FONT}`; g.fillText(line + (t % 1 < .5 ? '▏' : ''), 28, 76); g.fillStyle = '#1d5a41'; g.fillRect(28, 100, 456, 3);
    if (!e) { g.fillStyle = '#7fb99c'; g.font = `600 28px ${FONT}`; g.fillText('One key from each pair', 28, 160); return; }
    g.fillStyle = '#ffd35c'; g.font = `800 74px ${SIGN}`; g.fillText(formatPaise(e.paise), 28, 184); g.fillStyle = '#e9fff3'; g.font = `600 30px ${FONT}`; g.fillText(`${e.description}, paid by ${e.account}`, 28, 236); } },
  icarus: { w: 384, h: 320, glow: 1, draw(g, t) {
    const s = g.createLinearGradient(0, 0, 0, 320); s.addColorStop(0, '#2b87d8'); s.addColorStop(1, '#ffc37a'); g.fillStyle = s; g.fillRect(0, 0, 384, 320); const y = (o, v) => 340 - ((t * v + o) % 420); g.fillStyle = '#ffffffcc'; [[40, 0, 90], [250, 160, 120], [140, 300, 70]].forEach(([x, o, v]) => { g.fillRect(x, y(o, v), 90, 16); g.fillRect(x + 18, y(o, v) - 12, 48, 12); });
    const ob = [[90, 0], [220, 140], [300, 280]].map(([x, o]) => [x, y(o, 170)]); ob.forEach(([x, q]) => { g.fillStyle = '#d6244a'; g.beginPath(); g.ellipse(x, q, 22, 27, 0, 0, 7); g.fill(); g.fillRect(x - 6, q + 34, 12, 10); });
    const near = ob.filter((o) => o[1] > 90 && o[1] < 330).sort((a, b) => a[1] - b[1])[0]; const goal = near ? (near[0] > 190 ? near[0] - 110 : near[0] + 110) : 190; this.x = (this.x ?? 190) + (goal - (this.x ?? 190)) * .16; const x = this.x; g.fillStyle = '#fff'; g.fillRect(x - 11, 92, 22, 30); g.fillStyle = '#ff7a1a'; g.fillRect(x - 46, 88, 36, 13); g.fillRect(x + 10, 88, 36, 13); g.fillStyle = '#7a4a2a'; g.fillRect(x - 9, 74, 18, 18); g.fillStyle = '#143a66'; g.fillRect(x - 11, 122, 8, 18); g.fillRect(x + 3, 122, 8, 18); g.font = `800 24px ${SIGN}`; g.fillText(`${Math.floor(t * 31) % 9000} m`, 14, 34); } },
  safespace: { w: 512, h: 176, glow: 1.1, draw(g, t, st) {
    const i = st.gate ?? -1; const L = i < 0 ? ['Which link', 'is safe?'] : [GATES[i].url, verdict(GATES[i].url).safe ? 'Looks fine' : 'Keep out']; g.fillStyle = '#b9d63a'; g.fillRect(0, 0, 512, 176); g.fillStyle = '#a9c630'; for (let r = 0; r < 2; r++) for (let c = 0; c < 17; c++) g.fillRect(18 + c * 28, 22 + r * 68, 25, 58); g.fillStyle = '#1c2f05'; L.forEach((s, r) => { g.font = `650 ${s.length > 16 ? 40 : 46}px ${FONT}`; g.fillText(s, 24, 68 + r * 68); }); } },
  crawlix: { w: 384, h: 384, glow: 1.1, draw(g, t, st) {
    g.fillStyle = '#04161b'; g.fillRect(0, 0, 384, 384); g.strokeStyle = '#12424c'; g.lineWidth = 2; for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48, 384); g.moveTo(0, i * 48); g.lineTo(384, i * 48); g.stroke(); } const head = (t * 160) % 520; const P = [100, 192, 284]; g.strokeStyle = '#5ff2ff'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x < 384; x += 3) { const p = P.reduce((s, q, i) => s + (st.bugs.includes(i) ? 0 : Math.exp(-((x - q) ** 2) / 90) * 105), 0); g.lineTo(x, 236 + Math.sin(x * .12 + t * 2) * 7 - p); } g.stroke(); g.fillStyle = '#c7f8ff'; g.fillRect(Math.min(head, 384), 60, 3, 220);
    g.textAlign = 'center'; g.font = `650 28px ${FONT}`; const n = 3 - st.bugs.length; g.fillText(n ? `${n} to catch` : 'All clear', 192, 322); g.textAlign = 'left'; } },
  filo: { w: 512, h: 224, glow: 1.5, draw(g, t, st) {
    g.fillStyle = '#120406'; g.fillRect(0, 0, 512, 224); const D = (ch, x) => { const P = { a: [10, 0, 50, 10], b: [60, 10, 10, 58], c: [60, 78, 10, 58], d: [10, 136, 50, 10], e: [0, 78, 10, 58], f: [0, 10, 10, 58], g: [10, 68, 50, 10] }; for (const q in P) { g.fillStyle = seg[ch]?.includes(q) ? '#ff3b26' : '#2a0a0a'; g.fillRect(x + P[q][0], 38 + P[q][1], P[q][2], P[q][3]); } }; const n = st.card === 'done' ? [1, 8, 3, 0] : '----'; [40, 142, 290, 392].forEach((x, i) => D(n[i], x)); if (t % 1 < .6) { g.fillStyle = '#ff3b26'; g.fillRect(242, 78, 13, 13); g.fillRect(242, 128, 13, 13); } } },
};
function screen(id, w, h, round) {
  const s = SCREENS[id]; const [c, g] = canvas(s.w, s.h); const t = tex(c); const m = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: .2, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0 });
  const face = mesh(round ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h), m, 0, 0, 0, false);
  return { face, m, tick(time, st) { g.setTransform(1, 0, 0, 1, 0, 0); s.draw(g, time, st); t.needsUpdate = true; }, glow: s.glow };
}

/* ---------- Lamps ---------- */
export function lamp(color, x, y, z, r = .2) { const m = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(color).multiplyScalar(.5), roughness: .15, clearcoat: 1, emissive: color, emissiveIntensity: 0 }); const g = new THREE.CapsuleGeometry(r, r * 1.1, 6, 16); return mesh(g, m, x, y, z, false); }

/* ---------- The part on each board ---------- */
const legs = (o, n, w, z, y = .22) => { for (let i = 0; i < n; i++) { const x = -w / 2 + (w * i) / (n - 1); o.add(mesh(geo.box(.16, .5, .16, .03), M.gold, x, y, z)); } };
const TILT = -.62;
const framed = (id, color) => (o) => { const s = screen(id, 5.6, 3.15); const p = new THREE.Group(); p.position.set(0, 1.6, .1); p.rotation.x = TILT; p.add(mesh(geo.box(6.6, 4, .36, .16), hero(color, .4, 0, { clearcoat: .7, clearcoatRoughness: .15 })), mesh(geo.box(5.9, 3.45, .22, .08), M.glass, 0, 0, .18), s.face); s.face.position.z = .3; [-3, 3].forEach((x) => [-1.75, 1.75].forEach((y) => p.add(mesh(geo.cyl(.13, .5, 6).rotateX(Math.PI / 2), M.steel, x, y, .06)))); o.add(p); legs(o, 6, 3.4, 1.6); return s; };
const BUILD = {
  start(o) { // the chip that runs everything here
    o.position.z -= .7; o.add(mesh(geo.box(6.4, 1, 3.4, .1), M.black, 0, .62, 0)); const pins = []; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const q = new THREE.BoxGeometry(.26, .14, .8); q.translate(-2.9 + i * .527, .1, s * 1.95); pins.push(q); const r = new THREE.BoxGeometry(.26, .5, .12); r.translate(-2.9 + i * .527, .32, s * 1.74); pins.push(r); } joined(o, pins, M.steel, true);
    const l = print(5.8, 2.8, (g) => { g.font = `800 1.02px ${SIGN}`; g.fillText('SKRISHNA', .1, 1.15, 5.6); g.font = `600 .5px ${FONT}`; g.fillText('Engineer. Runs on curiosity', .1, 2, 5.6); }); l.position.set(0, 1.135, 0); l.material.emissiveMap = l.material.map; l.material.emissive.set(0xffb040); o.add(l); return { m: null, tick() {}, glow: 0, extra(t, on) { l.material.emissiveIntensity = on ? 1.6 : .12; } }; },
  skills: framed('skills', 0xffc52e), work: framed('work', 0x2f9ee0),
  kuralagam(o) { const s = screen('kuralagam', 5.4, 3.04); const p = new THREE.Group(); p.position.set(-.85, 1.55, .1); p.rotation.x = TILT; p.add(mesh(geo.box(6, 3.6, .4, .16), M.ivory), s.face); s.face.position.z = .205; o.add(p); legs(o, 8, 4.6, 1.5); const k = new THREE.Group(); k.position.set(3.6, 0, .9); k.add(mesh(geo.cyl(1.05, .7), M.black, 0, .35), mesh(new THREE.TorusGeometry(.9, .13, 12, 40).rotateX(Math.PI / 2), M.rubber, 0, .7), mesh(new THREE.SphereGeometry(.42, 24, 12), M.steel, 0, .52)); o.add(k); return s; },
  tracks(o) { const s = screen('tracks', 5.6, 3.15); const p = new THREE.Group(); p.position.set(0, 1.6, .1); p.rotation.x = TILT; p.add(mesh(geo.box(6.4, 3.9, .3, .1), std(0x06505c, .5)), mesh(geo.box(5.9, 3.45, .22, .08), M.glass, 0, 0, .18), s.face); s.face.position.z = .3; [-3, 3].forEach((x) => [-1.75, 1.75].forEach((y) => p.add(mesh(geo.cyl(.13, .36, 6).rotateX(Math.PI / 2), M.gold, x, y, .06)))); o.add(p); legs(o, 6, 3.4, 1.6); return s; },
  icarus(o) { const s = screen('icarus', 3.5, 2.92); const p = new THREE.Group(); p.position.set(0, 1.5, .1); p.rotation.x = TILT; p.add(mesh(geo.box(7.2, 3.7, .7, .34), hero(0xf5c02e, .45, 0, { clearcoat: .7, clearcoatRoughness: .15 })), mesh(geo.box(3.9, 3.25, .1, .05), M.glass, 0, 0, .34), s.face); s.face.position.z = .4; p.add(mesh(geo.box(.42, 1.25, .24, .08), M.black, -2.75, .1, .42), mesh(geo.box(1.25, .42, .24, .08), M.black, -2.75, .1, .42)); [[2.45, -.25], [3.05, .4]].forEach(([x, y]) => p.add(mesh(geo.cyl(.29, .26).rotateX(Math.PI / 2), M.paint, x, y, .42))); o.add(p); return s; },
  safespace(o) { const s = screen('safespace', 5.7, 1.96); const p = new THREE.Group(); p.position.set(0, 1.15, .1); p.rotation.x = TILT; p.add(mesh(geo.box(6.9, 3, .24, .06), std(0x1c5a34, .5)), mesh(geo.box(6.3, 2.4, .42, .06), M.steel, 0, 0, .14), s.face); s.face.position.z = .36; o.add(p); legs(o, 14, 5.8, 1.35); const a = lamp(0xff2a1a, -2.9, .5, 2.1, .24); const b = lamp(0x2cff6a, 2.9, .5, 2.1, .24); o.add(a, b); s.extra = (t, on, still, st) => { const k = st.gate ?? -1; const good = k >= 0 && verdict(GATES[k].url).safe; a.material.emissiveIntensity = k >= 0 && !good ? 7 : 0; b.material.emissiveIntensity = good ? 7 : 0; }; return s; },
  crawlix(o) { const s = screen('crawlix', 3.1, 3.1, true); const p = new THREE.Group(); p.position.set(-1.1, 1.65, .1); p.rotation.x = TILT; p.add(mesh(geo.cyl(1.85, 1.1).rotateX(Math.PI / 2), M.steel, 0, 0, -.35), mesh(new THREE.TorusGeometry(1.68, .17, 14, 60), M.steel, 0, 0, .2), s.face); s.face.position.z = .21; o.add(p, mesh(geo.box(6.6, .9, 3, .2), M.black, 0, .45, -.1)); [[1.7, -.5], [2.7, -.5], [1.7, .7], [2.7, .7]].forEach(([x, z], i) => { const k = mesh(geo.cyl(.36, .42, 28), i % 3 ? M.steel : M.paint, x, 1.1, z); o.add(k, mesh(geo.box(.06, .03, .3, .01), M.white, x, 1.32, z - .15, false)); }); return s; },
  filo(o) { const s = screen('filo', 5.2, 2.28); const p = new THREE.Group(); p.position.set(0, 1.2, .1); p.rotation.x = TILT; p.add(mesh(geo.box(6, 3, 1, .1), M.black, 0, 0, -.3), s.face); s.face.position.z = .21; o.add(p); legs(o, 10, 5, 1.6); // still on jumper wires
    [[0xffc21f, -2.4], [0x3fa0ff, -1.9], [0xff4a22, -1.4]].forEach(([c, x], i) => { const q = new THREE.CatmullRomCurve3([[x, .1, -1.2], [x - .3, 2.6 + i * .2, -1.7], [x - 2.2 + i * .3, 1.4, -.6], [-3.6 - i * .1, .1, 1 + i * .5]].map((v) => new THREE.Vector3(...v))); o.add(mesh(new THREE.TubeGeometry(q, 28, .09, 8), std(c, .4))); }); return s; },
  contact(o) { o.add(mesh(geo.box(4.6, .9, 3, .12), M.steel, -1, .45, 0)); const l = print(3.6, 1.6, (g) => { g.fillStyle = '#20282c'; g.font = `800 .62px ${SIGN}`; g.fillText('Radio', .1, .7); g.font = `600 .36px ${FONT}`; g.fillText('hello@krinc.in', .1, 1.25); }); l.material.color.set(0x30383c); l.position.set(-.9, .93, .1); o.add(l, mesh(geo.cyl(.34, .8, 20), M.gold, 2.5, .4, -.2), mesh(geo.cyl(.2, 4.6, 16), M.rubber, 2.5, 3, -.2)); const tip = lamp(0xff5a2a, 2.5, 5.4, -.2, .24); o.add(tip); const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .035, 6, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 1.6, .5), transparent: true, opacity: 0, depthWrite: false })); r.position.set(2.5, 5.4, -.2); o.add(r); return r; });
    return { m: null, tick() {}, glow: 0, extra(t, on, still) { tip.material.emissiveIntensity = on ? 8 : 0; rings.forEach((r, i) => { const k = still ? (i + 1) / 4 : (t * .5 + i / 3) % 1; r.scale.setScalar(.3 + k * 2.4); r.material.opacity = on ? 1 - k : 0; }); } }; },
};

/* ---------- The boards ---------- */
/** Where a board's edge is open because a slope or the lift meets it. */
function openings(b) {
  const joins = [JUMP.rect, ...RAMPS.filter((r) => !r.wedge).map((r) => r.rect), LIFT.rect, [LEDGE.x - 4, LEDGE.z0, LEDGE.x, LEDGE.z1]]; const [x0, z0, x1, z1] = b.rect; const e = .3;
  const sides = { n: [], s: [], w: [], e: [] }; const near = (r) => [r[0] + .5, r[1] + .5, r[2] - .5, r[3] - .5];
  for (const j of joins) { const r = near(j); const lx = r[0] > x0 - e && r[2] < x1 + e; const lz = r[1] > z0 - e && r[3] < z1 + e; if (j === joins.at(-1) && b.id !== 'icarus') continue; if (lx && Math.abs(j[3] - z0) < e) sides.n.push([j[0], j[2]]); if (lx && Math.abs(j[1] - z1) < e) sides.s.push([j[0], j[2]]); if (lz && Math.abs(j[2] - x0) < e) sides.w.push([j[1], j[3]]); if (lz && Math.abs(j[0] - x1) < e) sides.e.push([j[1], j[3]]); }
  return sides;
}
const spans = (a, b, gaps) => { const out = []; let at = a; for (const [p, q] of [...gaps].sort((m, n) => m[0] - n[0])) { if (p - at > .4) out.push([at, p]); at = q; } if (b - at > .4) out.push([at, b]); return out; };
const many = (to, g, m, list, shadow = true) => { const o = new THREE.InstancedMesh(g, m, list.length); const d = new THREE.Object3D(); list.forEach(([x, y, z, r = 0], i) => { d.position.set(x, y, z); d.rotation.y = r; d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.castShadow = shadow; o.receiveShadow = true; o.computeBoundingSphere(); to.add(o); return o; };
const joined = (to, gs, m, shadow = false) => { const o = mesh(mergeGeometries(gs), m, 0, 0, 0, shadow); to.add(o); return o; };
const ink = (o, c) => { o.material.color.set(c); return o; };

function cable(r) { // a ribbon cable laid along the slope
  const [x0, z0, x1, z1] = r.rect; const alongX = r.axis === 'x'; const N = 40; const wires = 16; const W = alongX ? z1 - z0 : x1 - x0; const L = alongX ? x1 - x0 : z1 - z0; const pos = []; const uv = []; const idx = []; const cols = wires * 4 + 1;
  for (let i = 0; i <= N; i++) { const t = i / N; const h = r.h(t); for (let j = 0; j < cols; j++) { const s = j / (cols - 1); const lift = Math.sqrt(Math.max(0, 1 - ((((s * wires) % 1) || (j % 4 ? 0 : 1)) * 2 - 1) ** 2)) * .13; pos.push(alongX ? x0 + L * t : x0 + W * s, h + lift - .05, alongX ? z0 + W * s : z0 + L * t); uv.push(s, t); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < cols - 1; j++) { const a = i * cols + j; const b = a + cols; if (alongX) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const [c, k] = canvas(wires * 8, 4); const RAIN = ['#7a3b1c', '#c2281f', '#f07a1c', '#f2c61f', '#2f9c4a', '#2a5fc4', '#7b3fb0', '#8d9296']; for (let i = 0; i < wires; i++) { k.fillStyle = r.jumper ? RAIN[i % 8] : i === 0 ? '#c2281f' : i % 2 ? '#a9b0b3' : '#c3c9cb'; k.fillRect(i * 8, 0, 8, 4); }
  const o = mesh(g, std(0xffffff, .42, 0, { map: tex(c), side: THREE.DoubleSide }));
  const ends = [0, 1].map((t) => { const h = r.h(t); const w = W + .7; return alongX ? mesh(geo.box(.9, .8, w, .08), M.black, x0 + L * t, h - .42, (z0 + z1) / 2) : mesh(geo.box(w, .8, .9, .08), M.black, (x0 + x1) / 2, h - .42, z0 + L * t); });
  const rails = [0, 1].flatMap((s) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; const h = r.h(t) + .16; pts.push(alongX ? new THREE.Vector3(x0 + L * t, h, z0 + W * s) : new THREE.Vector3(x0 + W * s, h, z0 + L * t)); } return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .16, 8), M.gold); });
  return [o, ...ends, ...rails];
}
function wedge(r) { const [x0, z0, x1, z1] = r.rect; const s = new THREE.Shape(); const y0 = r.h(0); const y1 = r.h(1); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false }); g.translate(0, 0, z0); return mesh(g, hero(0xff8a1f, .45, 0, { clearcoat: .6, clearcoatRoughness: .2, bumpMap: null, roughnessMap: null })); }

export function buildWorld(scene, touch) {
  const world = { boards: {}, zones: {}, loose: [] }; const FLOOR = -16;
  const roadShade = M.shade;
  for (const b of BOARDS) {
    const root = new THREE.Group(); scene.add(root); const [x0, z0, x1, z1] = b.rect; const W = x1 - x0; const D = z1 - z0; const cx = (x0 + x1) / 2; const cz = (z0 + z1) / 2; const y = b.y;
    const mat = boardMat(b.mask); if (b.perf) mat.map = perf; const slab = mesh(geo.box(W, 1, D, .16), mat, cx, y - .5, cz); const uv = slab.geometry.attributes.uv; const pos = slab.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), pos.getZ(i)); root.add(slab);
    const roads = ROADS[b.id]; joined(root, roads.flatMap((r) => ribbon(r, 2.5, y + .01)), roadShade); joined(root, roads.flatMap((r, i) => ribbon(r, 1.9, y + .02 + i * .002)), M.road);
    // legs, corner screws and a gold rim that shows where you can't drive
    const corners = [[x0 + 1, z0 + 1], [x1 - 1, z0 + 1], [x0 + 1, z1 - 1], [x1 - 1, z1 - 1]]; const tall = y - 1 - FLOOR;
    corners.forEach(([x, z]) => { root.add(mesh(new THREE.CylinderGeometry(.6, .6, tall, 6), M.gold, x, FLOOR + tall / 2, z, false), mesh(geo.cyl(.66, .26, 28), M.steel, x, y + .13, z), mesh(geo.box(.9, .06, .16, .02), M.black, x, y + .26, z, false)); });
    const gaps = openings(b); const rim = []; const bar = (w, d, x, z) => { const q = geo.box(w, .34, d, .1); q.translate(x, y + .16, z); rim.push(q); };
    spans(x0, x1, gaps.n).forEach(([p, q]) => bar(q - p, .24, (p + q) / 2, z0 + .14)); spans(x0, x1, gaps.s).forEach(([p, q]) => bar(q - p, .24, (p + q) / 2, z1 - .14)); spans(z0, z1, gaps.w).forEach(([p, q]) => bar(.24, q - p, x0 + .14, (p + q) / 2)); spans(z0, z1, gaps.e).forEach(([p, q]) => bar(.24, q - p, x1 - .14, (p + q) / 2)); joined(root, rim, M.gold, true);
    // lamps along the back and front edges
    const spots = []; for (let x = x0 + 2.4; x < x1 - 2; x += 2.6) for (const z of [z0 + .75, z1 - .75]) if (![...gaps.n, ...gaps.s].some(([p, q]) => x > p - .6 && x < q + .6) && toRoad(b.id, x, z) > 1.6) spots.push([x, y + .16, z]);
    const lampMat = new THREE.MeshBasicMaterial({ color: 0x10201f }); many(root, geo.box(.5, .3, .34, .06), lampMat, spots, false);
    // loose stock: resistors and capacitors, with thin traces between them
    const hold = [b.part[0] - 4.8, b.part[1] - 2.4, b.part[0] + 7.4, b.part[1] + 8.4]; const busy = [...KEYCAPS.map((k) => [k.x, k.z, 2.6]), ...LEAVES.map((l) => [l.x, l.z, 2.8]), ...BUGS.map((f) => [f.x, f.z, f.r + 2.4]), [CARD.x, CARD.z, 2.4], [SLOT.x, SLOT.z, 3], [SLOT.x, SLOT.z - 2.6, 3], [DOCK.x, DOCK.z, 3], ...TASKS.map((_, i) => [-145.4 + i * 3.3, 8, 2.2]), [-71, -31, 6], [-46, -31, 3], ...BLOCKS.map((q) => [q.x, q.z, 1.7]), ...ROUNDS.map((o) => [o.x, o.z, o.r + .8]), ...GATES.flatMap((g) => [[51.6, g.z, 3.4], [47, g.z, 3]]), ...RAMPS.map((r) => [(r.rect[0] + r.rect[2]) / 2, (r.rect[1] + r.rect[3]) / 2, 3.4])];
    const free = (x, z, m = 0) => inside(b.rect, x, z, -1.4) && toRoad(b.id, x, z) > 1.7 + m && !inside(hold, x, z, m) && !busy.some((q) => Math.hypot(x - q[0], z - q[1]) < q[2] + m) && !BOXES.some((o) => o.y === y && inside(o.r, x, z, .7 + m));
    const smd = []; for (let i = 0; i < 400 && smd.length < W * D / 17; i++) { // neat rows, the way a machine places them
      const x = Math.round(span(x0, x1)); const z = Math.round(span(z0, z1)); const n = 3 + Math.floor(rnd() * 4); const across = rnd() < .6; const row = []; for (let k = 0; k < n; k++) row.push([x + (across ? k * .92 : 0), y + .2, z + (across ? 0 : k * .92), across ? Math.PI / 2 : 0]);
      if (row.every((q) => free(q[0], q[2], .1) && !smd.some((u) => Math.hypot(u[0] - q[0], u[2] - q[2]) < 1.7))) smd.push(...row);
    }
    if (smd.length > 1) { many(root, geo.box(.78, .34, .44, .04), M.steel, smd); many(root, geo.box(.46, .37, .47, .03), M.tan, smd.filter((_, i) => i % 2)); many(root, geo.box(.46, .37, .47, .03), M.black, smd.filter((_, i) => i % 2 === 0)); }
    if (!b.perf) { const thin = []; const holes = []; for (let n = 0; n < 9; n++) { const x = span(x0 + 2, x1 - 8); const z = span(z0 + 2, z1 - 5); const k = 5; for (let i = 0; i < k; i++) { const o = i * .34; const p = [[x, z + o], [x + 3.5 + o * .4, z + o], [x + 5.6 + o * .4, z + 2.1 + o]]; if (!p.every((q) => !(b.id === 'safespace' && q[0] > 47) && !BLOCKS.some((o) => o.board === b.id && Math.hypot(o.x - q[0], o.z - q[1]) < 2) && inside(b.rect, q[0], q[1], -1) && toRoad(b.id, q[0], q[1]) > 1.4 && !inside(hold, q[0], q[1]))) continue; thin.push(...ribbon(p, .13, y + .007)); [p[0], p[2]].forEach(([hx, hz]) => { const r = new THREE.RingGeometry(.05, .14, 12); r.rotateX(-Math.PI / 2); r.translate(hx, y + .026, hz); holes.push(r); }); } } if (thin.length) { joined(root, thin, M.trace); joined(root, holes, M.gold); } }
    world.boards[b.id] = { b, root, lampMat, glow: 0 };
  }
  const R = (id) => world.boards[id].root;
  const rootAt = (x, z) => R(BOARDS.find((b) => inside(b.rect, x, z)).id); const yAt = (x, z) => BOARDS.find((b) => inside(b.rect, x, z)).y;
  for (const r of RAMPS) { if (r.wedge) { const w = wedge(r); rootAt(r.rect[0], r.rect[1]).add(w); } else scene.add(...cable(r)); }

  /* Chips, capacitors, coils */
  for (const [x, z, w, d, label] of CHIPS) { const y = yAt(x, z); const root = rootAt(x, z); const h = .55; root.add(mesh(geo.box(w, h, d, .06), M.black, x, y + h / 2 + .08, z)); const [a, c] = label.split('|'); const l = ink(print(w * .86, d * .8, (g) => { g.font = `600 ${Math.min(.62, d * .22)}px ${FONT}`; g.fillText(a, .1, d * .34, w * .8); g.font = `500 ${Math.min(.44, d * .16)}px ${FONT}`; g.fillText(c, .1, d * .6, w * .8); }), 0x8f9798); l.position.set(x, y + h + .09, z); root.add(l); const pins = []; const n = Math.floor(w / .36); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const q = new THREE.BoxGeometry(.17, .1, .5); q.translate(x - w / 2 + (w * (i + .5)) / n, y + .07, z + s * (d / 2 + .2)); pins.push(q); } joined(root, pins, M.steel, true); blob(x, z, w * 1.5, d * 1.6, y); }
  for (const [x, z, r, h] of CANS) { const y = yAt(x, z); rootAt(x, z).add(mesh(geo.cyl(r * .93, h, 32), M.steel, x, y + h / 2 + .16, z), mesh(geo.cyl(r, h * .97, 32), M.sleeve, x, y + h / 2 + .12, z), mesh(geo.box(r * 2.15, .22, r * 2.15, .05), M.plastic, x, y + .11, z), mesh(new THREE.CylinderGeometry(r + .012, r + .012, h * .9, 12, 1, true, -.5, .7), M.white, x, y + h / 2 + .12, z, false)); blob(x, z, r * 4, r * 4, y); }
  world.coils = COILS.map(([x, z]) => { const y = yAt(x, z); const o = new THREE.Group(); o.position.set(x, y, z); o.add(mesh(new THREE.TorusGeometry(.95, .42, 12, 36).rotateX(Math.PI / 2), M.plastic, 0, .5, 0)); const q = []; for (let i = 0; i < 20; i++) { const t = new THREE.TorusGeometry(.49, .085, 6, 14); t.translate(.95, 0, 0); t.rotateY((i / 20) * Math.PI * 2); t.translate(0, .5, 0); q.push(t); } joined(o, q, M.copper, true); scene.add(o); blob(x, z, 4.6, 4.6, y); return { o, x, z, kick: 0 }; });
  FENCE.forEach(([x0, z0, x1, z1]) => { const f = R('safespace'); f.add(mesh(geo.box(x1 - x0, .7, z1 - z0, .06), M.black, (x0 + x1) / 2, 5.35, (z0 + z1) / 2)); const pins = []; for (let z = z0 + .3; z < z1 - .1; z += .55) { const q = new THREE.BoxGeometry(.18, 1.7, .18); q.translate((x0 + x1) / 2, 5.95, z); pins.push(q); } if (pins.length) joined(f, pins, M.gold, true); });

  /* Strips that throw you forward: the pattern runs the way they push */
  { const root = R('work'); const arm = new THREE.Group(); arm.position.set(BAR.x, 7.1, BAR.z1); const n = 9; const d = (BAR.z1 - BAR.z0) / n; for (let i = 0; i < n; i++) arm.add(mesh(geo.box(.26, .36, d, .05), i % 2 ? M.white : M.paint, 0, 0, -d * (i + .5))); arm.children.forEach((q) => { q.userData.keep = true; }); const l = lamp(0xff2a1a, BAR.x, 8, BAR.z1 + .4, .22); root.add(mesh(geo.box(.8, 1.7, .8, .1), M.steel, BAR.x, 6.85, BAR.z1 + .4), arm, l); world.bar = { arm, l, open: 0 }; }
  world.boosts = BOOSTS.map(({ rect: [x0, z0, x1, z1], y, a }) => { const [c, g] = canvas(64, 64); g.fillStyle = '#ff5a22'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff3d0'; g.beginPath(); g.moveTo(8, 0); g.lineTo(28, 0); g.lineTo(52, 32); g.lineTo(28, 64); g.lineTo(8, 64); g.lineTo(32, 32); g.fill(); const t = tex(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((x1 - x0) / (z1 - z0) * 1.6, 1); const flip = a > 1; const kick = RAMPS.find((r) => r.wedge && r.rect[0] < x1 && r.rect[2] > x0 && Math.abs(r.rect[1] - z0) < 1); const L = (kick ? kick.rect[0] : x1) - x0;
    const m = std(0xffffff, .5, 0, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }); const o = mesh(new THREE.PlaneGeometry(L, z1 - z0).rotateX(-Math.PI / 2).rotateY(flip ? Math.PI : 0), m, x0 + L / 2, y + .045, (z0 + z1) / 2, false); scene.add(o); if (kick) { const w = kick.rect[2] - kick.rect[0]; const rise = kick.h(1) - kick.h(0); const up = mesh(new THREE.PlaneGeometry(Math.hypot(w, rise), z1 - z0).rotateX(-Math.PI / 2).rotateZ(Math.atan2(rise, w)), m, (kick.rect[0] + kick.rect[2]) / 2, y + rise / 2 + .05, (z0 + z1) / 2, false); scene.add(up); } return t; });

  /* Tracks: keycaps you press by driving over them */
  world.caps = KEYCAPS.map((k) => { const o = new THREE.Group(); o.position.set(k.x, 0, k.z); const m = hero(0xf2ead6, .5, 0, { clearcoat: .35, clearcoatRoughness: .3 }); m.emissive.set(0x18c46a); m.emissiveIntensity = 0; const l = ink(print(3, 1.4, (g) => { g.textAlign = 'center'; g.font = `800 .96px ${SIGN}`; g.fillText(k.word, 1.5, .98, 2.7); }), 0x0b2a30); l.position.y = .4; o.add(mesh(geo.box(3.3, .5, 3.3, .22), m, 0, .14, 0), l); R('tracks').add(o); R('tracks').add(mesh(geo.box(3.7, .12, 3.7, .05), M.black, k.x, .04, k.z)); return { ...k, o, m, down: 0 }; });
  const orWord = [[42.4, 'What'], [47.2, 'How much'], [52, 'Paid by']].map(([x, t]) => { const l = print(4, .7, (g) => { g.textAlign = 'center'; g.font = `600 .5px ${FONT}`; g.fillText(t, 2, .5); }); l.position.set(x, .035, .1); return l; }); R('tracks').add(...orWord);

  /* SafeSpace: three gates, one safe link */
  world.gates = GATES.map((g) => { const v = verdict(g.url); const root = R('safespace'); const sign = print(7, 1.3, (c) => { c.font = `800 .84px ${SIGN}`; c.fillText(g.url, .1, .9, 6.7); }); sign.position.set(51.9, 5.045, g.z - .2); const why = print(7, 1.5, (c) => { c.font = `600 .46px ${FONT}`; wrap(c, v.why, 6.6).slice(0, 2).forEach((s, i) => c.fillText(s, .1, .5 + i * .56)); }); ink(why, v.safe ? 0x8dffb0 : 0xffb3a0); why.position.set(51.9, 5.045, g.z + 1.4); why.visible = false; const base = print(7.3, 4.1, (c) => { c.fillStyle = '#fff'; c.beginPath(); c.roundRect(0, 0, 7.3, 4.1, .3); c.fill(); }, 24); ink(base, 0x07331d); base.position.set(51.9, 5.03, g.z + .3); base.renderOrder = -1; const arm = new THREE.Group(); arm.position.set(47, 5.9, g.z + 2.1); for (let i = 0; i < 6; i++) arm.add(mesh(geo.box(.26, .34, .7, .05), i % 2 ? M.white : M.paint, 0, 0, -.35 - i * .7)); const l = lamp(0xff2a1a, 47, 7.2, g.z + 2.6, .2); root.add(base, sign, why, arm, l); arm.children.forEach((q) => { q.userData.keep = true; }); return { arm, why, l, v, open: 0 }; });

  /* Kuralagam: seven palm leaves, one word each */
  const leafTex = (() => { const [c, g] = canvas(256, 160); g.fillStyle = '#d2a75a'; g.fillRect(0, 0, 256, 160); for (let i = 0; i < 50; i++) { g.fillStyle = `rgba(90,50,10,${span(.04, .16)})`; g.fillRect(0, rnd() * 160, 256, span(.6, 2)); } g.fillStyle = '#5a3410'; g.beginPath(); g.arc(20, 80, 6, 0, 7); g.arc(236, 80, 6, 0, 7); g.fill(); return tex(c); })();
  world.leaves = LEAVES.map((l, i) => { const o = new THREE.Group(); o.position.set(l.x, 9, l.z); const m = std(0xffffff, .55, 0, { map: leafTex, emissive: 0xffa02a, emissiveIntensity: 0 }); const w = ink(print(3.6, 1.6, (g) => { g.textAlign = 'center'; g.font = `800 .86px ${SIGN}`; g.fillText(l.word, 1.8, 1.05, 3.1); }), 0x3a1c06); w.position.y = .2; o.add(mesh(geo.box(3.7, .2, 2.5, .08), m, 0, .08, 0), w); o.rotation.y = i % 2 ? .06 : -.06; R('kuralagam').add(o); blob(l.x, l.z, 5, 3.6, 9); return { o, m, on: 0 }; });

  /* The tower lift, and what you fall past */
  const [lx0, lz0, lx1, lz1] = LIFT.rect; const lcx = (lx0 + lx1) / 2; const lcz = (lz0 + lz1) / 2; const deck = new THREE.Group(); deck.position.set(lcx, 9, lcz); const arrow = print(4, 4, (g) => { g.beginPath(); g.moveTo(2, .5); g.lineTo(3.5, 2.2); g.lineTo(2.5, 2.2); g.lineTo(2.5, 3.5); g.lineTo(1.5, 3.5); g.lineTo(1.5, 2.2); g.lineTo(.5, 2.2); g.fill(); }); deck.add(mesh(geo.box(6, .5, 6, .12), M.steel, 0, -.25, 0), ink(arrow, 0x20282c)); scene.add(deck); world.deck = deck;
  for (const [x, z] of [[lx0 - .1, lz0 - .4], [lx1 + .1, lz0 - .4]]) scene.add(mesh(geo.cyl(.22, 60, 16), M.steel, x, 14, z, false)); scene.add(mesh(geo.box(7, .8, 1, .2), M.black, lcx, 44.4, lz0 - .4));
  world.rings = RINGS.map(([x, y, z]) => { const m = new THREE.MeshStandardMaterial({ color: 0xffc04a, metalness: .6, roughness: .3, emissive: 0xff9a20, emissiveIntensity: 1.6 }); const o = mesh(new THREE.TorusGeometry(2.7, .2, 12, 48).rotateX(Math.PI / 2), m, x, y, z, false); scene.add(o); return { o, m }; });
  const BC = [0xe0344a, 0x2f9ee0, 0xffc52e, 0x5cc46a]; world.balloons = BALLOONS.map(([x, y, z], i) => { const o = new THREE.Group(); o.position.set(x, y, z); const m = hero(BC[i % 4], .25, 0, { clearcoat: 1, clearcoatRoughness: .08, bumpScale: .02 }); const s = mesh(new THREE.SphereGeometry(1.35, 28, 20), m, 0, 0, 0, false); s.scale.y = 1.16; o.add(s, mesh(geo.cyl(.03, 2.7, 6), M.white, 0, -2.8, 0, false)); scene.add(o); return { o, y, kick: 0 }; });
  const target = print(12, 12, (g) => { g.lineWidth = .5; for (const r of [1.4, 3.2, 5]) { g.beginPath(); g.arc(6, 6, r, 0, 7); g.stroke(); } }, 48); target.position.set(-69, 2.05, -31); target.material.opacity = .5; R('crawlix').add(target);

  /* Crawlix: three bugs that crawl about */
  world.bugs = BUGS.map((f) => { const o = new THREE.Group(); const m = hero(0xe0344a, .3, 0, { clearcoat: 1, clearcoatRoughness: .08, bumpScale: .02 }); const shell = mesh(new THREE.SphereGeometry(.78, 24, 14), m, 0, .42, 0); shell.scale.set(1.15, .72, 1); const eye = lamp(0xff3a1a, .86, .5, .26, .12); const eye2 = lamp(0xff3a1a, .86, .5, -.26, .12); const legsOf = [-1, 1].flatMap((s) => [-.5, 0, .5].map((x) => { const g = new THREE.Group(); g.position.set(x, .3, s * .6); const q = mesh(geo.box(.1, .1, .8, .03), M.steel, 0, 0, s * .35); q.rotation.x = s * .5; g.add(q); return g; })); o.add(shell, mesh(geo.box(1.5, .06, .06, .02), M.black, -.05, .99, 0, false), mesh(new THREE.SphereGeometry(.4, 16, 10), M.black, .72, .4, 0), eye, eye2, ...legsOf); scene.add(o);
    const word = (t, c) => { const l = ink(print(6, 1, (g) => { g.textAlign = 'center'; g.font = `800 .7px ${SIGN}`; g.fillText(t, 3, .7); }), c); l.renderOrder = 2; scene.add(l); return l; }; return { o, m, legsOf, eyes: [eye, eye2], b: blob(f.x, f.z, 3.4, 2.8, 2), bad: word(f.bad, 0xffa08a), good: word(f.good, 0x9dffb8), hop: 0 }; });

  /* Filo: carry the message to the clock */
  const note = (w) => { const o = new THREE.Group(); const [c, g] = canvas(256, 176); g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 256, 176); g.fillStyle = '#1a2b30'; g.font = `800 34px ${SIGN}`; g.fillText('Rent is due', 22, 66); g.fillText('Friday 6:30 pm', 22, 112, 212); const ct = tex(c); const f = std(0xffffff, .6, 0, { map: ct, emissive: 0xffffff, emissiveMap: ct, emissiveIntensity: .35, side: THREE.DoubleSide }); o.add(mesh(new THREE.PlaneGeometry(w, w * .69), f)); return o; }; world.note = note(2.9); R('filo').add(world.note); world.carry = note(1.7);
  const slot = mesh(new THREE.TorusGeometry(1.5, .14, 10, 44).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffe0a0, roughness: .3, metalness: .4, emissive: 0xff7a2a, emissiveIntensity: 0 }), SLOT.x, 6.07, SLOT.z, false); const sl = print(5, .9, (g) => { g.textAlign = 'center'; g.font = `600 .52px ${FONT}`; g.fillText('Drop the note here', 2.5, .6); }); sl.position.set(SLOT.x - .4, 6.045, SLOT.z - 2.6); R('filo').add(slot, sl); world.slot = slot;

  /* The end: a holder for the battery, and a lamp for each project */
  const end = R('contact'); const dock = mesh(new THREE.TorusGeometry(1.6, .16, 12, 48).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffe0a0, roughness: .3, metalness: .4, emissive: 0xffa02a, emissiveIntensity: 0 }), DOCK.x, 2.08, DOCK.z, false); const plus = print(3, 3, (g) => { g.lineWidth = .3; g.beginPath(); g.moveTo(1.5, .8); g.lineTo(1.5, 2.2); g.moveTo(.8, 1.5); g.lineTo(2.2, 1.5); g.stroke(); }); plus.position.set(DOCK.x, 2.05, DOCK.z); ink(plus, 0x0b2a30); end.add(dock, mesh(new THREE.CircleGeometry(1.9, 48).rotateX(-Math.PI / 2), M.gold, DOCK.x, 2.03, DOCK.z, false), plus); world.dock = dock;
  world.tally = TASKS.map((t, i) => { const x = -145.4 + i * 3.3; const l = lamp(0xffa02a, x, 2.3, 7.5, .26); const n = print(3.2, .7, (g) => { g.textAlign = 'center'; g.font = `600 .46px ${FONT}`; g.fillText(BOARDS.find((b) => b.id === t).name, 1.6, .48); }); n.position.set(x, 2.045, 8.6); end.add(l, n); return l; });

  /* Things lying on the desk, far below */
  const desk = mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), std(0xd9813f, .8), 0, FLOOR, 0, false); scene.add(desk); world.desk = desk;
  const wood = (l, r, c, x, z, rot) => { const o = new THREE.Group(); o.add(mesh(new THREE.CylinderGeometry(r, r, l, 6).rotateZ(Math.PI / 2), std(c, .5), 0, 0, 0, false), mesh(new THREE.ConeGeometry(r, r * 2.6, 6).rotateZ(-Math.PI / 2), std(0xe8c79a, .7), l / 2 + r * 1.3, 0, 0, false), mesh(new THREE.ConeGeometry(r * .36, r, 12).rotateZ(-Math.PI / 2), M.black, l / 2 + r * 2.2, 0, 0, false), mesh(geo.cyl(r * 1.02, 3.4, 24).rotateZ(Math.PI / 2), M.steel, -l / 2 - 1.6, 0, 0, false), mesh(geo.cyl(r, 3, 24).rotateZ(Math.PI / 2), std(0xe46a7c, .8), -l / 2 - 4.6, 0, 0, false)); o.position.set(x, FLOOR + r, z); o.rotation.y = rot; return o; };
  const driver = new THREE.Group(); driver.add(mesh(geo.cyl(4.4, 26, 12).rotateZ(Math.PI / 2), hero(0xffb81f, .3, 0, { clearcoat: 1, clearcoatRoughness: .1 }), 0, 0, 0, false), mesh(geo.cyl(1.3, 40, 20).rotateZ(Math.PI / 2), M.steel, 32, 0, 0, false)); driver.position.set(-30, FLOOR + 4.4, 34); driver.rotation.y = -.5;
  const cup = new THREE.Group(); cup.add(mesh(new THREE.CylinderGeometry(7, 5.4, 15, 40, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xdff1f5, roughness: .08, clearcoat: 1, transparent: true, opacity: .28, side: THREE.DoubleSide }), 0, 7.5, 0, false), mesh(new THREE.CylinderGeometry(6.6, 5.3, 12, 40), std(0xa8602c, .35), 0, 6.2, 0, false)); cup.position.set(31, FLOOR, -72);
  scene.add(wood(70, 2.6, 0x2f9c4a, 34, 34, .12), driver, cup);

  /* Blocks to knock over */
  const face = (b) => {
    const [c, g] = canvas(256, Math.round((256 * b.h) / Math.max(b.w, b.d))); g.fillStyle = `#${new THREE.Color(b.color).getHexString()}`; g.fillRect(0, 0, c.width, c.height); g.fillStyle = [0x2f9ee0, 0xe0344a, 0xff8a1f, 0x5cc46a].includes(b.color) && b.kind === 'letter' ? '#fffaf0' : '#10252b'; g.textAlign = 'center';
    const words = b.label.split(b.kind === 'slow' || b.kind === 'pin' ? ' ' : '|'); const size = b.kind === 'letter' ? 250 : Math.min(c.height * .5, 480 / Math.max(...words.map((q) => q.length))); g.font = `800 ${size}px ${SIGN}`; const m = g.measureText('H'); words.forEach((q, i) => g.fillText(q, 128, c.height / 2 + m.actualBoundingBoxAscent / 2 + (i - (words.length - 1) / 2) * size * 1.02, 232)); return tex(c);
  };
  /** One material per block: plain sides all read a single corner of the picture. */
  const labelled = (b) => { const g = geo.box(b.w, b.h, b.d, .12); const plain = { letter: [0, 1, 2, 3], pin: [2, 3], slow: [3, 4], later: [2, 3, 4, 5] }[b.kind]; const uv = g.attributes.uv; const n = uv.count / 6; for (const s of plain) for (let i = s * n; i < (s + 1) * n; i++) uv.setXY(i, .02, .02); g.clearGroups(); return g; };
  const faces = new Map(); const sets = new Map(); world.blocks = BLOCKS.map((b, i) => {
    if (b.label) { const key = b.kind + b.label + b.color; if (!faces.has(key)) { const t = face(b); faces.set(key, { m: std(0xffffff, .42, 0, { map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 }), g: labelled(b) }); } const f = faces.get(key); const o = mesh(f.g, f.m); o.userData.keep = true; scene.add(o); return { o, b }; }
    const key = b.board + b.kind; if (!sets.has(key)) sets.set(key, { list: [], b }); const s = sets.get(key); s.list.push(i); return { s, n: s.list.length - 1, b }; });
  for (const s of sets.values()) { const o = new THREE.InstancedMesh(geo.box(s.b.w, s.b.h, s.b.d, .1), std(0xffffff, .45), s.list.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; s.list.forEach((i, n) => o.setColorAt(n, new THREE.Color(BLOCKS[i].color))); s.o = o; scene.add(o); }
  const at = new THREE.Matrix4(); const V = new THREE.Vector3(); const Q = new THREE.Quaternion(); const ONE = new THREE.Vector3(1, 1, 1);
  /** `drop(i)` lifts a block while it is falling into place at the start. */
  world.moveBlocks = (list, all, drop) => { let any = false; list.forEach(({ body: { position: a, quaternion: q, sleepState } }, i) => { const up = drop ? drop(i) : 0; if (!all && sleepState === 2 && !up) return; any = true; const w = world.blocks[i]; V.set(a.x, a.y + up, a.z); Q.set(q.x, q.y, q.z, q.w); if (w.o) { w.o.position.copy(V); w.o.quaternion.copy(Q); } else { at.compose(V, Q, ONE); w.s.o.setMatrixAt(w.n, at); w.s.o.instanceMatrix.needsUpdate = true; } }); return any; };

  /* The marker on whatever you should drive to, and the dots that lead there */
  const LIME = new THREE.Color(0xc8ff2e); const lit = new THREE.MeshStandardMaterial({ color: 0x8fdc00, roughness: .35, emissive: 0x7cd600, emissiveIntensity: .45 }); const pin = () => { const o = new THREE.Group(); const top = mesh(new THREE.SphereGeometry(.62, 24, 16), lit, 0, 1.9, 0, false); const tip = mesh(new THREE.ConeGeometry(.5, 1.5, 24).rotateX(Math.PI), lit, 0, .95, 0, false); const eye = mesh(new THREE.SphereGeometry(.27, 16, 12), M.black, 0, 2.12, .42, false); o.add(top, tip, eye); const halo = new THREE.Mesh(new THREE.RingGeometry(.86, 1.02, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: LIME, transparent: true, opacity: .9, depthWrite: false })); scene.add(o, halo); return { o, halo }; };
  world.pins = [pin(), pin(), pin()];

  /* The parts and their printed notes */
  return (projects) => {
    for (const p of projects) {
      const b = BOARDS.find((q) => q.id === p.id); const [x, z] = b.part; const root = R(p.id); const o = new THREE.Group(); o.position.set(x, b.y, z); const s = BUILD[p.id](o); root.add(o); blob(x, z, 10, 5.4, b.y);
      const words = print(8.4, 3.3, (g) => { g.font = `800 1.02px ${SIGN}`; g.fillText(p.name, .1, .92, 8.1); g.font = `600 .52px ${FONT}`; const lines = wrap(g, p.text, 8.2); if (lines.length > 3) console.error('Too long for the board:', p.name); lines.forEach((l, i) => g.fillText(l, .1, 1.62 + i * .66)); }, 128); words.position.set(x + .3, b.y + .035, z + 3.7); root.add(words);
      let bx = x - 3.8; const keys = p.links.map(([label, url]) => { const [, mg] = canvas(8, 8); mg.font = `650 50px ${FONT}`; const w = mg.measureText(label).width / 100 + .7; const k = mesh(geo.box(w, .16, .92, .07), M.gold, bx + w / 2, b.y + .08, z + 6); const l = ink(print(w, .92, (g) => { g.textAlign = 'center'; g.font = `650 .52px ${FONT}`; g.fillText(label, w / 2, .65); }, 128), 0x0b2a30); l.position.set(k.position.x, b.y + .17, k.position.z); root.add(k, l); bx += w + .25; return { label, url, x: k.position.x, y: b.y + .16, z: k.position.z, w, d: .92 }; });
      world.zones[p.id] = { ...p, b, x, z, y: b.y, screen: s, keys, level: 0, clock: 0, last: -9 };
    }
    for (const q of Object.values(world.boards)) bake(q.root);
    scene.add(blobs); return world;
  };
}

/* Everything that never moves is joined into one mesh per material. */
function bake(scene) {
  scene.updateMatrixWorld(true); const sets = new Map(); const shared = new Set(Object.values(M));
  scene.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.userData.keep || !shared.has(o.material)) return; const k = o.material.uuid + o.castShadow; if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); });
  for (const list of sets.values()) {
    const g = list.map((o) => { let q = o.geometry.clone(); for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(n)) q.deleteAttribute(n); if (!q.index) q.setIndex([...Array(q.attributes.position.count).keys()]); q.clearGroups(); return q.applyMatrix4(o.matrixWorld); });
    const m = mesh(mergeGeometries(g), list[0].material, 0, 0, 0, list[0].castShadow); list.forEach((o) => o.removeFromParent()); scene.add(m);
  }
}

/* ---------- The car ---------- */
export function car() {
  const o = new THREE.Group(); const body = new THREE.Group(); o.add(body); // points along +x
  const side = (pts, w, m, b = .1) => { const s = new THREE.Shape(); s.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) pts[i].length === 2 ? s.lineTo(...pts[i]) : s.quadraticCurveTo(...pts[i]); const g = new THREE.ExtrudeGeometry(s, { depth: w - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 5, curveSegments: 14 }); g.translate(0, 0, -(w - b * 2) / 2); return mesh(g, m); };
  body.add(side([[-1.1, .34], [1.1, .34], [1.28, .36, 1.24, .56], [1.16, .78, .8, .8], [.35, .86], [-.95, .88], [-1.24, .86, -1.22, .6]], 1.32, M.paint, .13), side([[-.62, .86], [.42, .84], [.2, 1.26, -.02, 1.3], [-.5, 1.3], [-.6, 1.28, -.62, .9]], 1.02, M.glass, .1), mesh(geo.box(.62, .09, .94, .04), M.paint, -.25, 1.4));
  const [c, g] = canvas(256, 256); g.fillStyle = '#d9dcdf'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#6d757a'; g.textAlign = 'center'; g.font = `800 60px ${SIGN}`; g.fillText('+', 128, 74); g.font = `600 36px ${FONT}`; g.fillText('CR2032', 128, 146); const cell = new THREE.Group(); cell.add(mesh(geo.cyl(.62, .2, 48), M.steel), mesh(new THREE.CircleGeometry(.55, 40).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2), std(0xd8dce0, .6, .35, { map: tex(c) }), 0, .105, 0, false)); cell.position.set(-.25, 1.56, 0); body.add(cell);
  const front = new THREE.MeshStandardMaterial({ color: 0xfff2d0, emissive: 0xffdf9a, emissiveIntensity: 5 }); const back = new THREE.MeshStandardMaterial({ color: 0x7a0a05, emissive: 0xff1e0a, emissiveIntensity: 1.2 });
  [-1, 1].forEach((s) => body.add(mesh(new THREE.SphereGeometry(.13, 16, 10), front, 1.24, .6, s * .43, false), mesh(geo.box(.08, .14, .3, .03), back, -1.3, .66, s * .42, false)));
  const wheels = []; for (const x of [.72, -.74]) for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(x, .34, s * .68); const w = new THREE.Group(); w.add(mesh(geo.cyl(.34, .28, 32).rotateX(Math.PI / 2), M.rubber), mesh(geo.cyl(.2, .3, 6).rotateX(Math.PI / 2), M.steel)); h.add(w); o.add(h); wheels.push({ h, w, front: x > 0 }); }
  const [bc, bg] = canvas(128, 64); const lg = bg.createLinearGradient(0, 0, 128, 0); lg.addColorStop(0, 'rgba(255,225,160,.55)'); lg.addColorStop(1, 'rgba(255,225,160,0)'); bg.fillStyle = lg; bg.beginPath(); bg.moveTo(0, 26); bg.lineTo(128, 0); bg.lineTo(128, 64); bg.lineTo(0, 38); bg.fill(); const beam = new THREE.Mesh(new THREE.PlaneGeometry(6, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tex(bc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -8 })); beam.position.set(4.3, .05, 0); o.add(beam);
  const wings = [-1, 1].map((s) => { const w = new THREE.Group(); const q = mesh(geo.box(1.1, .08, 2.6, .04), M.paint, 0, 0, s * 1.3); w.add(q, mesh(geo.box(.5, .1, .7, .04), M.white, -.1, .01, s * 2.2)); w.position.set(0, .95, s * .5); body.add(w); return { w, s }; });
  const lampLight = new THREE.SpotLight(0xffe2a8, 0, 22, .5, .7, 1.2); lampLight.position.set(1.1, 1.3, 0); lampLight.target.position.set(9, 0, 0); o.add(lampLight, lampLight.target);
  return { o, body, wheels, back, beam, wings, cell, light: lampLight };
}
