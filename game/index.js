// Starts the game inside `host`: camera, controls, menu, sound and the drawing loop.
import * as THREE from 'three';
import { BOARDS, BOOSTS, GATES, bugAt, ground } from './layout.js';
import { film, studio } from './look.js';
import { HERO, blob, blobs, buildWorld, car as makeCar, setFonts } from './parts.js';
import { STOPS } from './projects.js';
import { TASKS, clockText, createSim } from './sim.js';
import { createSound } from './sound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const ease = (dt, k) => 1 - Math.exp(-dt * k);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

const MARK = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M11 0h53v53L53 64H0V11z" fill="#c8ff2e"/><path d="M13 11h12v16.500h3.500L42 11h13.500L38.500 31.500l8 9.700a8.500 8.500 0 1 1-8.200 7L28.500 36.500H25V53h-7l-5-5z" fill="#06343c"/><circle cx="46.700" cy="49.500" r="3.300" fill="#c8ff2e"/></svg>')}`; // the same drawing as app/icon.svg

export async function start(host, { fonts = {}, onText = () => {} } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const touch = matchMedia('(pointer: coarse)').matches;
  const text = fonts.text ?? '"Anek Tamil", sans-serif'; const sign = `${fonts.sign ?? 'Tektur'}, ${text}`; setFonts(text, sign); // Tektur has no Tamil letters, so those come from the text font
  const canvas = el('canvas', { className: 'view', tabIndex: 0, ariaLabel: 'Krishna’s portfolio as a toy car game. Drive with the arrow keys. The menu lists every stop and all contact links.' });
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  await Promise.all([document.fonts.load(`600 40px ${text}`), document.fonts.load(`800 40px ${text}`), document.fonts.load(`800 40px ${sign}`), document.fonts.load(`800 40px ${text}`, 'கற்க'), document.fonts.load(`600 40px ${text}`, 'கற்க')]).catch(() => {});
  const stop = new AbortController(); const on = (t, type, fn, o = {}) => t.addEventListener(type, fn, { signal: stop.signal, ...o });

  /* ---------- Page pieces ---------- */
  const linksBox = el('div', { className: 'pads' }); const live = el('p', { className: 'sr', ariaLive: 'polite' }); const stick = el('div', { className: 'stick', hidden: true }, el('i'));
  const menuButton = el('button', { type: 'button', className: 'menu-button', textContent: 'Menu' }); const skip = el('button', { type: 'button', className: 'skip', textContent: 'Skip', hidden: true });
  const task = el('p', { className: 'task' }); const menu = el('dialog', { className: 'menu', ariaLabel: 'Menu' }); host.append(canvas, linksBox, stick, task, skip, menuButton, menu, live);

  /* ---------- Scene ---------- */
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); const dayBack = new THREE.Color(0xb9682f); const nightBack = new THREE.Color(0x140d12); scene.background = dayBack.clone(); const envTarget = studio(renderer); scene.environment = envTarget.texture;
  const flat = new THREE.HemisphereLight(0xffffff, 0x886644, 0); const sun = new THREE.DirectionalLight(0xffe9cc, 2.3); const dayColor = new THREE.Color(0xffe9cc); const nightColor = new THREE.Color(0x8fb4ff); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = .04; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 2, far: 90 }); scene.add(flat, sun, sun.target);
  const sim = createSim({ drop: calm ? 0 : 7 }); const world = buildWorld(scene)(STOPS); const car = makeCar(); scene.add(car.o); car.body.add(world.carry); world.carry.position.set(-.25, 2.25, 0); world.carry.rotation.y = 0;
  const carBlob = blob(0, 0, 4, 2.7); const camera = new THREE.PerspectiveCamera(28, 1, 4, 320); const pipe = film(renderer); const sound = createSound();

  /* ---------- Size, and backing off when the device is slow ---------- */
  const LEVELS = [[1.75, 4], [1.35, 4], [1, 2], [.8, 0]]; let level = 0; let dpr = Math.min(devicePixelRatio, 1.75); let w = 1; let h = 1; let aspect = 1;
  function resize() { w = host.clientWidth || w; h = host.clientHeight || h; aspect = w / h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); pipe.size(w * dpr, h * dpr); camera.aspect = aspect; camera.updateProjectionMatrix(); }
  const watch = new ResizeObserver(resize); watch.observe(host); resize();
  function slower() { if (level === 3) return; level += 1; dpr = Math.min(devicePixelRatio, LEVELS[level][0]); pipe.samples(LEVELS[level][1]); if (level === 3) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; pipe.end.uniforms.dof.value = 0; } resize(); }

  /* ---------- Controls: arrow keys, a mouse, or a thumb anywhere on the screen ---------- */
  const held = new Set(); let press = null; let pinch = null; let userZoom = 1; const fingers = new Map(); let idle = 0; let lean = 0; let showEnd = 0; const input = { keys: null, dir: null, brake: false };
  const KEY = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'brake' }; const keyOf = (e) => KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  const busy = () => document.activeElement?.closest('button, a, summary, dialog');
  on(window, 'keydown', (e) => { if (host.hidden || menu.open || e.ctrlKey || e.metaKey || e.altKey) return; const k = keyOf(e); if (k && !(k === 'brake' && busy())) { e.preventDefault(); if (!e.repeat) held.add(k); return; } if (e.key === '+' || e.key === '=' || e.key === '-') userZoom = clamp(userZoom * (e.key === '-' ? 1.15 : .87), .6, 1.9); if ((e.key === 'm' || e.key === 'M') && !e.repeat) openMenu(); if (e.key === 'Enter' && !busy() && !e.repeat) linksBox.querySelector('a[target]')?.click(); });
  on(window, 'keyup', (e) => held.delete(keyOf(e))); on(window, 'blur', () => { held.clear(); fingers.clear(); pinch = null; press = null; stick.hidden = true; });
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  on(canvas, 'wheel', (e) => { e.preventDefault(); userZoom = clamp(userZoom * Math.exp(clamp(e.deltaY, -120, 120) * .0016), .6, 1.9); }, { passive: false });
  on(canvas, 'pointerdown', (e) => { if (e.pointerType !== 'mouse') { fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); if (fingers.size === 2) { pinch = { d: gap(), z: userZoom }; press = null; stick.hidden = true; return; } } if (press || pinch) return; press = { id: e.pointerId, x: e.offsetX, y: e.offsetY, ox: e.offsetX, oy: e.offsetY, thumb: e.pointerType !== 'mouse' }; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); if (press.thumb) { stick.hidden = false; stick.style.transform = `translate(${press.ox}px, ${press.oy}px)`; stick.firstChild.style.transform = ''; } });
  on(canvas, 'pointermove', (e) => { if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, { x: e.offsetX, y: e.offsetY }); if (pinch && fingers.size >= 2) { userZoom = clamp((pinch.z * pinch.d) / gap(), .6, 1.9); return; } } if (!press || e.pointerId !== press.id) return; press.x = e.offsetX; press.y = e.offsetY; if (press.thumb) { const dx = press.x - press.ox; const dy = press.y - press.oy; const d = Math.hypot(dx, dy); if (d > 58) { press.ox += dx * (1 - 58 / d); press.oy += dy * (1 - 58 / d); stick.style.transform = `translate(${press.ox}px, ${press.oy}px)`; } const k = Math.min(1, 46 / (d || 1)); stick.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`; } });
  const lift = (e) => { fingers.delete(e.pointerId); if (!fingers.size) pinch = null; if (press && e.pointerId === press.id) { press = null; stick.hidden = true; } }; on(canvas, 'pointerup', lift); on(canvas, 'pointercancel', lift);
  const ray = new THREE.Raycaster(); const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0); const hit = new THREE.Vector3(); const nd = new THREE.Vector2();
  let auto = null;
  function readInput() {
    if (auto) { input.keys = null; input.brake = false; input.dir = auto(sim); return true; }
    const x = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0); const y = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0); input.keys = x || y ? { x, y } : null; input.brake = held.has('brake'); input.dir = null;
    if (press?.thumb) { const dx = (press.x - press.ox) / 50; const dz = (press.y - press.oy) / 50; const m = Math.hypot(dx, dz); if (m > .15) input.dir = { x: dx / Math.max(1, m), z: dz / Math.max(1, m) }; }
    else if (press) { nd.set((press.x / w) * 2 - 1, 1 - (press.y / h) * 2); ray.setFromCamera(nd, camera); plane.constant = -sim.car.y; if (ray.ray.intersectPlane(plane, hit)) { const dx = hit.x - sim.car.x; const dz = hit.z - sim.car.z; const d = Math.hypot(dx, dz); if (d > 1) { const m = clamp(d / 6, .35, 1); input.dir = { x: (dx / d) * m, z: (dz / d) * m }; } else input.brake = true; } }
    return !!(input.keys || input.dir || input.brake);
  }

  /* ---------- Menu ---------- */
  const LOOKS = {
    'Studio reflections': (v) => { scene.environment = v ? envTarget.texture : null; flat.intensity = v ? 0 : 1.6; },
    'Surface detail': (v) => HERO.forEach((m) => { m.clearcoat = v ? m.userData.cc : 0; m.bumpScale = v ? m.userData.bump : 0; if (m.userData.map) { m.roughnessMap = v ? m.userData.map : null; m.needsUpdate = true; } }),
    'Soft shadows': (v) => { sun.castShadow = v; blobs.visible = v; pose = ''; },
    'Miniature focus': (v) => { pipe.end.uniforms.dof.value = v ? 1 : 0; },
    'Glow and film colour': (v) => { pipe.end.uniforms.glow.value = v ? 1.1 : 0; renderer.toneMapping = v ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping; pipe.end.needsUpdate = true; },
  };
  const looks = Object.fromEntries(Object.keys(LOOKS).map((k) => [k, true])); let fps = 60; const fpsText = el('span');
  function closeMenu() { menu.close(); } on(menu, 'close', () => { host.classList.remove('paused'); canvas.focus({ preventScroll: true }); });
  on(menu, 'click', (e) => { if (e.target === menu) closeMenu(); });
  function openMenu() {
    if (menu.open) return; fingers.clear(); pinch = null; held.clear(); press = null; stick.hidden = true; host.classList.add('paused'); const st = sim.st;
    const go = BOARDS.map((b) => { const p = STOPS.find((q) => q.id === b.id); const did = st.done.includes(b.id) || (b.id === 'contact' && st.ended); const row = el('li', { className: did ? 'on' : '' }, el('button', { type: 'button', textContent: b.id === 'start' ? 'Start' : p.name, onclick: () => { closeMenu(); travel(b.id); } })); if (!['start', 'contact'].includes(b.id)) row.append(el('a', { href: p.links[0][1], target: '_blank', rel: 'noopener', textContent: p.links[0][0] })); return row; });
    const flip = (label, get, set) => { const b = el('button', { type: 'button', className: 'flip', textContent: label }); const show = () => b.setAttribute('aria-pressed', get()); b.onclick = () => { set(); show(); }; show(); return b; };
    menu.replaceChildren(el('div', { className: 'menu-in' },
      el('header', {}, el('h2', {}, el('img', { src: MARK, alt: '', width: 44, height: 44 }), 'Krishna'), el('button', { type: 'button', className: 'close', textContent: 'Back to the board', onclick: closeMenu })),
      el('nav', { ariaLabel: 'Contact' }, ...STOPS.at(-1).links.filter(([, u]) => u !== '#rewind').map(([t, u]) => el('a', { href: u, textContent: t, ...(u.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) }))),
      el('section', {}, el('h3', { textContent: `${st.done.length} of ${TASKS.length} done on lap ${st.lap}` }), el('ul', { className: 'places' }, ...go)),
      el('section', { className: 'side' }, el('h3', { textContent: `Lap time ${clockText(sim.lapTime)}` }),
        el('button', { type: 'button', className: 'flip plain', textContent: 'Rewind to the start', onclick: () => { closeMenu(); doRewind(); } }), flip('Sound', () => sound.on, () => sound.toggle()), flip('Daylight', () => sim.st.day, () => { sim.st = { ...sim.st, day: !sim.st.day }; }), el('button', { type: 'button', className: 'flip plain', textContent: 'Read as text', onclick: () => { closeMenu(); onText(); } }),
        el('details', {}, el('summary', {}, 'Picture quality, ', fpsText, ' fps'), ...Object.keys(LOOKS).map((k) => flip(k, () => looks[k], () => { looks[k] = !looks[k]; LOOKS[k](looks[k]); }))))));
    if (!menu.open) menu.showModal();
  }
  menuButton.onclick = openMenu;
  const SHOT = { arrive: 2.1, done: 2.6 }; const BACK = .7; // seconds on a board's screen, then on the way back to the car
  const showScreen = (id, kind, wait) => shots.push({ id, won: kind === 'done', wait, t: SHOT[kind] + BACK, tap: SHOT[kind] + BACK - .5 }); const noScreens = () => { shots = []; shot = null; };
  function travel(id) { sim.resume(); noScreens(); if (sim.st.seen.includes(id)) showScreen(id, 'arrive', .5); showEnd = 0; sim.place(id); lean = 0; idle = 0; userZoom = 1; snap = true; }
  function doRewind() { noScreens(); showEnd = 0; lean = 0; if (sim.rewind()) skip.hidden = false; else snap = true; } skip.onclick = () => sim.skip();

  /* ---------- What just happened ---------- */
  const NAME = Object.fromEntries(STOPS.map((p) => [p.id, p])); const tell = (t) => { live.textContent = t; }; let kick = 0; let jolt = 0; let cheer = 0; let shots = []; let shot = null; let tapped = false; let drop = calm ? 0 : 1.6; const HOLD = 1.5; const MEET = 4; const LAP = 2.7; let intro = calm ? 0 : LAP + MEET + HOLD; // the opening: the whole lap, then my sign, then the car
  function react(e) {
    sound.play(e, sim.st);
    if (e.type === 'done') { cheer = 1; tell(`${NAME[e.id].name}: done. ${NAME[e.id].text}`); } if (e.type === 'done' && e.id !== 'icarus') showScreen(e.id, 'done', e.id === 'work' ? .1 : .45); /* the fall runs straight into the next board */ if (e.type === 'arrive' && !(e.id === 'start' && sim.st.lap === 1)) showScreen(e.id, 'arrive', .15); if (e.type === 'knock') jolt = Math.min(.12, jolt + e.hard * .006); if (e.type === 'fix') world.bugs[e.i].hop = 1; if (e.type === 'lap') { drop = calm ? 0 : 1.6; tell(`Lap ${e.n}. Everything is set up again.`); } if (e.type === 'lost') tell('Missed the jump. Have another go.'); if (e.type === 'arrive' && NAME[e.id]) tell(`${NAME[e.id].name}. ${NAME[e.id].text}`); if (e.type === 'no') tell(`That link is not safe. ${e.why}`); if (e.type === 'land') kick = Math.min(.26, e.hard * .016);
    if (e.type === 'missing') { missing = 4; tell(`Still to do: ${e.missing.map((m) => NAME[m].name).join(', ')}. Drive on, or open the menu.`); } if (e.type === 'balloon') world.balloons[e.i].kick = 1; if (e.type === 'bounce') { const c = world.coils.find((o) => Math.hypot(o.x - e.x, o.z - e.z) < 3.5); if (c) c.kick = 1; }
    if (e.type === 'end') { noScreens(); held.clear(); press = null; stick.hidden = true; auto = null; // so a key still held down can't skip the ending
      showEnd = calm ? .1 : 7.5; tell(`Lap done in ${clockText(sim.lapTime)}. Write to hello@krinc.in, rewind to the start, or drive on for another lap.`); } if (e.type === 'rewound') { skip.hidden = true; snap = calm; drop = calm ? 0 : 1.6; tell('Back at the start.'); }
  }

  /* ---------- The way there: dots that run along the road from the car to the marker ---------- */
  const DOTS = 16; const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.3, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xc8ff2e).multiplyScalar(1.25), depthWrite: false, polygonOffset: true, polygonOffsetFactor: -10 }), DOTS); dots.frustumCulled = false; dots.count = 0; scene.add(dots);
  const dummy = new THREE.Object3D(); let way = null; let wayAge = 9;
  function runDots(dt, t, on) {
    wayAge += dt; if (!on) { way = null; wayAge = 9; dots.count = 0; return; } if (wayAge > .12) { way = sim.path(); wayAge = 0; } if (!way) { dots.count = 0; return; }
    let n = 0; let s = 2.4 + (calm ? 0 : (t * 4.5) % 1.7); let at = 0; let y = sim.car.y;
    for (let i = 1; i < way.length && n < DOTS; i++) { const a = i === 1 ? sim.car : way[i - 1]; const b = way[i]; const l = Math.hypot(b.x - a.x, b.z - a.z); while (s < at + l && n < DOTS) { const k = (s - at) / l; const x = a.x + (b.x - a.x) * k; const z = a.z + (b.z - a.z) * k; y = ground(x, z, y + 1.2, sim.lift.y) ?? y; dummy.position.set(x, y + .1, z); dummy.scale.setScalar(clamp((DOTS - n) / 7, .35, 1)); dummy.updateMatrix(); dots.setMatrixAt(n++, dummy.matrix); s += 1.7; } at += l; }
    dots.count = n; dots.instanceMatrix.needsUpdate = true;
  }
  function placePins(t, on) {
    const g = on ? sim.goal() : null; const st = sim.st; const pick = on && !g && sim.level === 'safespace';
    world.pins.forEach(({ o, halo }, i) => { let p = null; if (pick && !st.gates[i]) p = { x: 46.6, z: GATES[i].z, y: 5 }; else if (!i && g) p = { ...g, y: sim.car.y > 38 ? 42 : ground(g.x, g.z, sim.car.y + 5, sim.lift.y) ?? sim.car.y }; const near = p && Math.hypot(p.x - sim.car.x, p.z - sim.car.z) < 1; o.visible = halo.visible = !!p && !near && p.x > (sim.car.y > 38 ? -48 : -999); if (!p) return; o.position.set(p.x, p.y + .5 + (sim.level === 'start' || sim.level === 'skills' || sim.level === 'work' ? 2.2 : .5) * (st.done.includes(sim.level) ? .2 : 1) + (calm ? 0 : Math.abs(Math.sin(t * 3.4)) * .7), p.z); halo.position.set(p.x, p.y + .12, p.z); const k = calm ? 0 : (t * 1.1) % 1; halo.scale.setScalar(1 + k); halo.material.opacity = .9 * (1 - k); });
  }
  let said = ''; const goalText = el('span'); const goalCount = el('b'); task.append(goalText, goalCount);
  function showTask() { const k = shot?.won && shot.t > BACK ? { text: `${NAME[shot.id].name}: done` } : sim.task(); const how = !sim.moved && sim.st.lap === 1 && !shot && sim.board.id === 'start' && sim.mode === 'drive' ? (touch ? ' Drag anywhere to drive.' : ' Drive with the arrow keys.') : ''; const s = `${k.text}${how}|${k.of ? `${k.n} of ${k.of}` : ''}`; if (s === said) return; said = s; const [a, b] = s.split('|'); goalText.textContent = a; goalCount.textContent = b; }

  /* ---------- Draw the state of the game ---------- */
  let first = true; let dropWas = false; let missing = 0; let day = 1; let endGlow = 0; const lampDay = new THREE.Color(0x10201f); const to = (o, k, v, dt, s = 8) => { o[k] += (v - o[k]) * ease(dt, s); };
  function show(dt, t) {
    const st = sim.st; const c = sim.car; const falling = sim.mode === 'fall' || (sim.mode === 'rewind' && sim.falling);
    car.o.position.set(c.x, c.y, c.z); car.o.rotation.y = -c.a; kick *= Math.exp(-dt * 7); const roll = sim.mode === 'fall' ? c.turn * .3 : clamp(c.turn * c.v * .013, -.16, .16); car.body.rotation.x += (roll - car.body.rotation.x) * ease(dt, 9); jolt *= Math.exp(-dt * 9); cheer *= Math.exp(-dt * 2.6); car.body.position.y = -kick + (calm ? 0 : Math.sin(t * 60) * jolt) + (cheer > .05 && c.grounded && !calm ? Math.abs(Math.sin(cheer * 9)) * cheer * .9 : 0); const pitch = Math.atan(c.slope); car.o.rotation.order = 'YXZ'; car.o.rotation.z = pitch; if (car.wheels) car.wheels.forEach((q) => { if (q.front) q.h.rotation.y = -c.turn * .5; q.w.rotation.z = c.spin; }); car.back.emissiveIntensity = input.brake || (c.gas ?? 0) * c.v < 0 ? 6 : 1.2;
    car.wings.forEach(({ w: q, s }) => { to(q.scale, 'z', falling ? 1 : .02, dt, 9); q.visible = q.scale.z > .05; q.rotation.x = -s * (falling && !calm ? .15 + Math.sin(t * 9) * .12 : .1); }); car.cell.visible = !st.ended; world.carry.visible = st.card === 'carried'; world.note.visible = st.card === 'waiting'; world.note.position.set(-104, 7.5 + (calm ? 0 : Math.sin(t * 2.4) * .15), -31); world.note.rotation.set(-.5, calm ? 0 : Math.sin(t) * .25, 0); world.carry.rotation.set(-.3, c.a, 0);
    const floor = ground(c.x, c.z, c.y + .3, sim.lift.y); carBlob.visible = floor !== null; carBlob.position.set(c.x, (floor ?? 0) + .06, c.z); carBlob.rotation.z = -c.a; carBlob.scale.setScalar(clamp(1 - (c.y - (floor ?? 0)) * .04, .35, 1));
    to(sim, 'dayShown', st.ended && showEnd > 0 ? .7 : st.day ? 1 : 0, dt, 2.2); day = sim.dayShown; scene.environmentIntensity = .07 + day * .53; sun.intensity = .35 + day * 1.95; sun.color.lerpColors(nightColor, dayColor, day); scene.background.lerpColors(nightBack, dayBack, day); world.desk.material.color.setHex(0xd9813f).multiplyScalar(.12 + day * .88);
    const parked = lean > 0 || showEnd > 0; car.beam.visible = !parked && c.grounded && Math.abs(c.slope) < .1; car.beam.material.opacity = 1 - day * .45; car.light.intensity = (1 - day) * 260 * (parked ? .15 : 1);

    for (const { b, lampMat } of Object.values(world.boards)) { const run = st.ended ? 1 : b.id === 'contact' ? 0 : st.done.includes(b.id) ? 1 : 0; const q = world.boards[b.id]; to(q, 'glow', run * (st.ended && !calm ? .75 + .5 * Math.sin(t * 5 - b.rect[0] * .08) : 1), dt, 4); lampMat.color.setRGB(lampDay.r + q.glow * 4.4, lampDay.g + q.glow * 2.1, lampDay.b + q.glow * .5); }
    for (const p of Object.values(world.zones)) {
      const did = p.id === 'contact' ? st.ended : st.done.includes(p.id); const here = sim.board.id === p.id || shot?.id === p.id; const awake = did || (here && p.id !== 'contact'); to(p, 'level', awake ? 1 : 0, dt, 4); if (awake) p.clock += dt; else p.clock = 0;
      const rate = p.last > t ? -1 : t - p.last; if (p.level > .02 && (rate < 0 || rate > (here ? .05 : .4)) && Math.hypot(p.x - look.x, p.z - look.z) < 45) { p.last = t; p.screen.tick(calm ? 2.9 : p.clock, st); } const flick = p.clock < .6 && !calm ? (Math.sin(p.clock * 70) > -.2 ? 1 : .2) : 1; if (p.screen.m) p.screen.m.emissiveIntensity = p.level * flick * p.screen.glow; p.screen.extra?.(p.clock, did, calm, st);
    }
    world.caps.forEach((k) => { const chosen = st.keys[k.row] === k.word; const over = sim.board.id === 'tracks' && Math.abs(c.x - k.x) < 1.8 && Math.abs(c.z - k.z) < 1.8; to(k.o.position, 'y', over ? -.3 : chosen ? -.16 : 0, dt, 16); to(k.m, 'emissiveIntensity', chosen ? .55 : 0, dt); });
    world.gates.forEach((g, i) => { const s = st.gates[i]; to(g, 'open', s === 'open' ? 1 : 0, dt, 5); g.arm.rotation.x = g.open * 1.45; g.why.visible = !!s; g.l.material.emissive.setHex(s === 'open' ? 0x2cff6a : 0xff2a1a); g.l.material.emissiveIntensity = s ? 7 : .8; });
    world.leaves.forEach((l, i) => { to(l, 'on', st.leaves.includes(i) ? 1 : 0, dt, 6); l.m.emissiveIntensity = l.on * .42; }); world.deck.position.y = sim.lift.y;
    const far = dist > 80; const sky = far || ((sim.board.id !== 'crawlix' || sim.mode !== 'drive') && Math.abs(look.x + 60) < 45 && look.z < -8); world.rings.forEach((r, i) => { r.o.visible = sky; r.m.emissiveIntensity = st.rings.includes(i) ? 6 : 1.6; if (!calm) r.o.rotation.z = Math.sin(t + i) * .06; }); world.balloons.forEach((b, i) => { b.o.visible = sky; b.kick *= Math.exp(-dt * 3); b.o.position.y = b.y + (calm ? 0 : Math.sin(t * .9 + i) * .25); b.o.scale.setScalar(1 + Math.sin(b.kick * 9) * b.kick * .25); }); world.coils.forEach((o) => { o.kick *= Math.exp(-dt * 6); o.o.scale.set(1 + o.kick * .16, 1 - o.kick * .3, 1 + o.kick * .16); });
    const crawl = far || Math.abs(look.x + 69) < 45; world.bugs.forEach((q, i) => { q.o.visible = crawl; const ok = st.bugs.includes(i); if (!ok) { const p = bugAt(i, sim.time); q.o.position.set(p.x, 2 + (calm ? 0 : Math.abs(Math.sin(t * 9 + i)) * .06), p.z); q.o.rotation.set(0, -p.a, 0); q.hop = 0; q.legsOf.forEach((l, n) => { l.rotation.y = calm ? 0 : Math.sin(t * 16 + n * 2.1) * .35; }); } else { q.hop = Math.max(0, q.hop - dt * 1.4); q.o.position.y = 2.15 + Math.sin(q.hop * Math.PI) * 3; q.o.rotation.x = Math.PI + q.hop * 9; } q.b.position.x = q.o.position.x; q.b.position.z = q.o.position.z; q.m.color.setHex(ok ? 0x3f8f5a : 0xe0344a); q.eyes.forEach((e) => { e.material.emissiveIntensity = ok ? 0 : 5; }); q.bad.visible = !ok; q.good.visible = ok; (ok ? q.good : q.bad).position.set(q.o.position.x, 2.05, q.o.position.z + 1.9); });
    world.slot.material.emissiveIntensity = st.card === 'carried' ? 2.4 + (calm ? 0 : Math.sin(t * 5) * 1.4) : st.card === 'done' ? 1.4 : .1; missing = Math.max(0, missing - dt); world.tally.forEach((l, i) => { const ok = st.done.includes(TASKS[i]); l.material.emissive.setHex(ok ? 0xffa02a : 0xff2a1a); l.material.emissiveIntensity = ok ? 5 : missing && Math.sin(t * 12) > 0 ? 8 : 0; }); world.dock.material.emissiveIntensity = st.ended ? 5 : st.done.length === TASKS.length ? 2.6 + (calm ? 0 : Math.sin(t * 5) * 1.6) : .2;
    if (drop > 0 && intro <= HOLD) drop = Math.max(0, drop - dt); const letters = drop > 0 || dropWas; if (world.moveBlocks(sim.blocks.list, first || sim.mode === 'rewind' || letters, letters ? (i) => (i < 7 ? intro > HOLD ? 400 : 14 * clamp((drop - .9 + i * .13) / .5, 0, 1) ** 2 : 0) : null)) pose = ''; dropWas = drop > 0; first = false;
    world.boosts.forEach((m, i) => { const off = BOOSTS[i].after && !st.done.includes(BOOSTS[i].after); m.offset.x = calm || off ? 0 : -(t * 1.4) % 1; });
    const free = st.done.includes('work'); to(world.bar, 'open', free ? 1 : 0, dt, 6); world.bar.arm.rotation.x = world.bar.open * 1.45; world.bar.l.material.emissive.setHex(free ? 0x2cff6a : 0xff2a1a); world.bar.l.material.emissiveIntensity = 5;
    const guiding = sim.mode === 'drive' && showEnd <= 0 && intro <= 0 && !shot && Math.abs(sim.lift.y - sim.lift.to) < .1; runDots(dt, t, guiding && c.grounded); placePins(t, guiding); showTask(); task.hidden = showEnd > 0 || intro > HOLD;
    const u = pipe.end.uniforms; if (looks['Glow and film colour']) u.glow.value = 1.1 * clamp(60 / dist, .35, 1); u.tape.value = calm ? 0 : sim.tape; u.time.value = t % 100;
  }

  /* ---------- Camera ---------- */
  const look = new THREE.Vector3(0, 0, -1); let dist = 0; let snap = true; const dir = new THREE.Vector3(0, 1, .92).normalize(); const wantDir = new THREE.Vector3(); const corner = new THREE.Vector3(); let zoneShown = null; const mix = (a, b, k) => a + (b - a) * k;
  /** The whole lap in one picture. Turned sideways on a tall phone, where it fits better. */
  function lapView(T) { const side = aspect < .8; wantDir.set(side ? 1 : 0, side ? 1.5 : 1, side ? 0 : .8); return [side ? -34 : -44, 6, -18, Math.min(900, Math.max((side ? 100 : 236) / (T * aspect), (side ? 222 : 86) / T))]; }
  function shoot(dt, active) {
    const c = sim.car; const st = sim.st; const T = 2 * Math.tan((camera.fov * Math.PI) / 360); const wide = (n) => n / (T * aspect); const small = h < 480; const facing = shot && shot.t > BACK; const z = world.zones[facing ? shot.id : sim.board.id]; const closeBy = z && Math.abs(c.x - z.x) < 11 && c.z - z.z < 14.5 && Math.abs(c.y - z.y) < 1; const tall = clamp((1.25 - aspect) / .6, 0, 1); if (active && intro < MEET + HOLD + 1.1) intro = 0; intro = Math.max(0, intro - dt);
    idle = active ? 0 : idle + dt; if (active && lean > 0 && lean < 2.6) lean = 0; lean = Math.max(0, lean - dt); const ended = sim.mode === 'end' || (st.ended && sim.board.id === 'contact' && closeBy);
    const zoom = z && sim.mode !== 'fall' && sim.mode !== 'rewind' && closeBy && (lean > 0 || (idle > 1.8 && (st.done.includes(sim.board.id) || st.ended || (Math.abs(c.x - z.x) < 7 && c.z - z.z < 9)) && c.grounded && Math.abs(sim.lift.y - sim.lift.to) < .1) || sim.mode === 'end');
    let tx; let ty; let tz; let td; wantDir.set(0, 1, .92);
    if (showEnd > 0) { showEnd -= dt; [tx, ty, tz, td] = lapView(T); if (active && showEnd < 6) showEnd = 0; }
    else if (intro > HOLD + MEET) { [tx, ty, tz, td] = lapView(T); snap ||= intro > HOLD + MEET + LAP - .3; }
    else if (facing || (zoom && !shot) || (intro > HOLD && z)) { const last = z.keys.at(-1); const right = Math.max(z.x + 4.6, last.x + last.w / 2 + .5); tx = (z.x - 4.6 + right) / 2; ty = z.y; tz = z.z + 2.7; td = Math.max(wide(right - z.x + 5), 13 / T); }
    else if (sim.mode === 'fall' || (sim.mode === 'rewind' && sim.falling)) { tx = c.x * .75 - 69 * .25; ty = c.y - 5; tz = c.z * .75 - 31 * .25 + 1; td = Math.max(wide(mix(26, 18, tall)), 21 / T) * userZoom; wantDir.set(0, 1, .42); }
    else { // Follow the car, lean towards the next thing to do, and show as much as this board needs.
      const g = sim.mode === 'drive' ? sim.goal() ?? (sim.level === 'safespace' ? { x: 48, z: c.z } : null) : null; const see = sim.board.id === 'start' && !sim.moved ? mix(30, 26, tall) : mix(...sim.board.see, tall); td = Math.max(wide(see), 17.5 / T) * userZoom; const across = td * T * aspect; const gx = g ? g.x - c.x : 0; const gz = g ? g.z - c.z : 0;
      tx = c.x + clamp(gx * .5, -across * .28, across * .28) + c.vx * .12; tz = c.z + clamp(gz * .45, -5.5, 4.5) - mix(4, 3, tall); wantDir.z = mix(.92, .62, tall); ty = c.y; if (sim.board.id === 'start' && !st.done.includes('start')) tx = mix(-90.6, sim.moved ? c.x + across * .2 : -90.4, tall); const { rect: [bx0, , bx1] } = sim.board;
      if (sim.mode === 'rewind') td *= 1.25; else { if (Math.abs(sim.lift.y - sim.lift.to) > .1) td *= 1.35; if (!c.grounded && c.y > -2) td *= 1.12; } }
    if (shot && (Math.abs(ty - look.y) > 20 || calm)) snap = true; // the tower is too far to pan to, so cut
    const k = snap ? 1 : ease(dt, showEnd > 0 ? 1.1 : intro > 0 ? 2.4 : shot ? 4.6 : zoom ? 3 : sim.mode === 'rewind' ? 7 : 4.4); look.x += (tx - look.x) * k; look.y += (ty - look.y) * (snap ? 1 : ease(dt, showEnd > 0 ? 1.1 : intro > 0 ? 2.4 : 7)); look.z += (tz - look.z) * k; dist += (td - dist) * (snap || !dist ? 1 : ease(dt, showEnd > 0 ? 1.1 : intro > 0 ? 2.4 : shot ? 4.2 : 2.6)); dir.lerp(wantDir.normalize(), snap ? 1 : ease(dt, 2.4)).normalize(); snap = false;
    camera.far = Math.max(320, dist * 2.1); camera.near = Math.max(2, dist * .1); camera.updateProjectionMatrix(); camera.position.copy(look).addScaledVector(dir, dist); camera.lookAt(look); camera.updateMatrixWorld();
    const wideShot = dist > 80; const s = wideShot ? clamp(dist * .5, 60, 125) : clamp(dist * .75, 24, 46); const sc = sun.shadow.camera; if (Math.abs(sc.right - s) > 2) { Object.assign(sc, { left: -s, right: s, top: s, bottom: -s, far: wideShot ? 330 : 110 }); sc.updateProjectionMatrix(); } const up = wideShot ? 4.4 : 1.3; sun.target.position.copy(look); sun.position.set(look.x - 13 * up, look.y + 26 * up, look.z - 12 * up);

    // Real links, laid exactly over the gold buttons.
    const meeting = intro > HOLD && intro < HOLD + MEET - 1; const nowZone = z && (meeting || facing || closeBy) && showEnd <= 0 && sim.mode !== 'rewind' && sim.mode !== 'fall' && (meeting || facing || zoom || idle > .5) ? z : null;
    if (nowZone !== zoneShown) { zoneShown = nowZone; linksBox.replaceChildren(...(nowZone?.keys ?? []).map((q) => (q.url === '#rewind' ? el('button', { type: 'button', textContent: 'Rewind to the start', onclick: doRewind }) : el('a', { href: q.url, textContent: q.label, ...(q.url.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) })))); }
    if (zoneShown) [...linksBox.children].forEach((a, i) => { const b = zoneShown.keys[i]; const X = []; const Y = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { corner.set(b.x + (sx * b.w) / 2, b.y, b.z + (sz * b.d) / 2).project(camera); X.push(((corner.x + 1) / 2) * w); Y.push(((1 - corner.y) / 2) * h); } const x0 = Math.min(...X); const y0 = Math.min(...Y); const pad = Math.max(0, (44 - (Math.max(...Y) - y0)) / 2); a.style.cssText = `transform:translate(${x0.toFixed(1)}px,${(y0 - pad).toFixed(1)}px);width:${(Math.max(...X) - x0).toFixed(1)}px;height:${(Math.max(...Y) - y0 + pad * 2).toFixed(1)}px`; });
    return zoom || ended;
  }

  /* ---------- Loop ---------- */
  let last = performance.now(); let frames = 0; let since = 0; let slow = 0; let pose = ''; let calls = 0; let tris = 0; let clock = 0; sim.dayShown = 1;
  /** A level opens and closes on its screen. The whole game waits, then the camera goes back to the car. */
  function hold(dt) {
    if (!shot && shots.length && sim.mode === 'drive' && sim.car.grounded && intro <= 0 && Math.abs(sim.lift.y - sim.lift.to) < .1) { shots[0].wait -= dt; if (shots[0].wait <= 0) { shot = shots.shift(); tapped = false; } }
    if (!shot) return false; shot.t -= dt; if (tapped && shot.t > BACK && shot.t < shot.tap) shot.t = BACK; tapped = false; if (shot.t <= BACK && shots.length) shot = shots.shift(); if (shot.t <= 0) shot = null; return !!shot;
  }
  on(document, 'keydown', (e) => { if (!e.repeat) tapped = true; }); on(canvas, 'pointerdown', () => { tapped = true; });
  function tick(dt) { clock += dt; if (hold(dt)) { idle = 0; shoot(dt, false); show(dt, clock); return true; } const active = readInput(); if (sim.mode === 'end' && active && showEnd <= 0) sim.resume(); for (const e of sim.step(dt, input)) react(e); if (sim.mode === 'end' && showEnd <= 0) idle = 9; const zoomed = shoot(dt, active); show(dt, clock); return zoomed; }
  function draw() { const c = sim.car; const now = [c.x, c.y, c.z, c.a, look.x, look.y, look.z, sim.lift.y, world.gates[2].open + world.gates[1].open, dist].map((v) => v.toFixed(2)).join(); renderer.shadowMap.needsUpdate = now !== pose; pose = now; renderer.info.reset(); pipe.render(scene, camera, dist, dist * .15); calls = renderer.info.render.calls; tris = renderer.info.render.triangles; }
  renderer.setAnimationLoop((now) => {
    const raw = (now - last) / 1000; last = now; if (host.hidden || document.hidden || menu.open) return; frames += 1; since += raw;
    if (since > 1) { fps = frames / since; fpsText.textContent = Math.round(fps); frames = 0; since = 0; slow = fps < 48 ? slow + 1 : 0; if (slow > 1) { slow = 0; slower(); } }
    tick(Math.min(raw, .05)); draw();
  });
  canvas.focus({ preventScroll: true });
  const api = {
    sim, world, renderer, scene, camera, pipe, travel, openMenu, closeMenu, endIntro() { noScreens(); intro = 0; drop = 0; snap = true; }, get zoomed() { return userZoom; }, get task() { return said; }, get shot() { return shot && { id: shot.id, back: shot.t <= BACK }; }, rewind: doRewind, stats: () => ({ calls, tris, dpr, level, fps: Math.round(fps) }),
    run(seconds, drive) { for (let i = 0; i < seconds * 30; i++) { drive?.(sim, input); tick(1 / 30); } return { board: sim.board.id, mode: sim.mode, done: sim.st.done.length }; },
    set auto(f) { auto = f; }, focus() { canvas.focus({ preventScroll: true }); },
    stop() { renderer.setAnimationLoop(null); stop.abort(); watch.disconnect(); sound.stop(); scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); envTarget.dispose(); pipe.dispose(); renderer.dispose(); host.replaceChildren(); },
  };
  return api;
}
