// Starts the game inside `host`: camera, controls, menu, sound and the drawing loop.
import * as THREE from 'three';
import { BOARDS, JOURNEY, ground } from './layout.js';
import { film, studio } from './look.js';
import { HERO, blob, blobs, buildWorld, car as makeCar, setFonts } from './parts.js';
import { PROJECTS } from './projects.js';
import { TASKS, createSim } from './sim.js';
import { createSound } from './sound.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const ease = (dt, k) => 1 - Math.exp(-dt * k);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export async function start(host, { fonts = {}, onText = () => {} } = {}) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; const touch = matchMedia('(pointer: coarse)').matches;
  const text = fonts.text ?? 'Saira, sans-serif'; const tamil = fonts.tamil ?? '"Anek Tamil", sans-serif'; setFonts(text, tamil);
  const canvas = el('canvas', { className: 'view', tabIndex: 0, ariaLabel: 'A toy car on a giant circuit board. Drive with the arrow keys. The menu lists every project.' });
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  await Promise.all([document.fonts.load(`750 40px ${text}`), document.fonts.load(`500 40px ${text}`), document.fonts.load(`700 40px ${tamil}`, 'கற்க')]).catch(() => {});
  const stop = new AbortController(); const on = (t, type, fn, o = {}) => t.addEventListener(type, fn, { signal: stop.signal, ...o });

  /* ---------- Page pieces ---------- */
  const linksBox = el('div', { className: 'pads' }); const live = el('p', { className: 'sr', ariaLive: 'polite' }); const stick = el('div', { className: 'stick', hidden: true }, el('i'));
  const menuButton = el('button', { type: 'button', className: 'menu-button', textContent: 'Menu' }); const skip = el('button', { type: 'button', className: 'skip', textContent: 'Skip', hidden: true });
  const menu = el('dialog', { className: 'menu', ariaLabel: 'Menu' }); host.append(canvas, linksBox, stick, skip, menuButton, menu, live);

  /* ---------- Scene ---------- */
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.info.autoReset = false;
  const scene = new THREE.Scene(); const dayBack = new THREE.Color(0xb9682f); const nightBack = new THREE.Color(0x140d12); scene.background = dayBack.clone(); const envTarget = studio(renderer); scene.environment = envTarget.texture;
  const flat = new THREE.HemisphereLight(0xffffff, 0x886644, 0); const sun = new THREE.DirectionalLight(0xffe9cc, 2.3); const dayColor = new THREE.Color(0xffe9cc); const nightColor = new THREE.Color(0x8fb4ff); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.normalBias = .04; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 2, far: 90 }); scene.add(flat, sun, sun.target);
  const sim = createSim({ drop: calm ? 0 : 7 }); const world = buildWorld(scene, touch)(PROJECTS); world.addLoose(sim.loose); const car = makeCar(); scene.add(car.o, car.guide); car.body.add(world.carry); world.carry.position.set(-.25, 2.25, 0); world.carry.rotation.y = 0;
  const carBlob = blob(0, 0, 4, 2.7); const camera = new THREE.PerspectiveCamera(28, 1, 4, 320); const pipe = film(renderer); const sound = createSound();

  /* ---------- Size, and backing off when the device is slow ---------- */
  const LEVELS = [[1.75, 4], [1.35, 4], [1, 2], [.8, 0]]; let level = 0; let dpr = Math.min(devicePixelRatio, 1.75); let w = 1; let h = 1; let aspect = 1;
  function resize() { w = host.clientWidth || w; h = host.clientHeight || h; aspect = w / h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); pipe.size(w * dpr, h * dpr); camera.aspect = aspect; camera.updateProjectionMatrix(); }
  const watch = new ResizeObserver(resize); watch.observe(host); resize();
  function slower() { if (level === 3) return; level += 1; dpr = Math.min(devicePixelRatio, LEVELS[level][0]); pipe.samples(LEVELS[level][1]); if (level === 3) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; pipe.end.uniforms.dof.value = 0; } resize(); }

  /* ---------- Controls: arrow keys, a mouse, or a thumb anywhere on the screen ---------- */
  const held = new Set(); let press = null; let idle = 0; let lean = 0; let showEnd = 0; const input = { keys: null, dir: null, brake: false };
  const KEY = { ArrowUp: 'up', w: 'up', ArrowDown: 'down', s: 'down', ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right', ' ': 'brake' }; const keyOf = (e) => KEY[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  const busy = () => document.activeElement?.closest('button, a, summary, dialog');
  on(window, 'keydown', (e) => { if (host.hidden || menu.open || e.ctrlKey || e.metaKey || e.altKey) return; const k = keyOf(e); if (k && !(k === 'brake' && busy())) { e.preventDefault(); if (!e.repeat) held.add(k); return; } if ((e.key === 'm' || e.key === 'M') && !e.repeat) openMenu(); if (e.key === 'Enter' && !busy() && !e.repeat) linksBox.querySelector('a, button')?.click(); });
  on(window, 'keyup', (e) => held.delete(keyOf(e))); on(window, 'blur', () => { held.clear(); press = null; stick.hidden = true; });
  on(canvas, 'pointerdown', (e) => { if (press) return; press = { id: e.pointerId, x: e.offsetX, y: e.offsetY, ox: e.offsetX, oy: e.offsetY, thumb: e.pointerType !== 'mouse' }; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true }); if (press.thumb) { stick.hidden = false; stick.style.transform = `translate(${press.ox}px, ${press.oy}px)`; stick.firstChild.style.transform = ''; } });
  on(canvas, 'pointermove', (e) => { if (!press || e.pointerId !== press.id) return; press.x = e.offsetX; press.y = e.offsetY; if (press.thumb) { const dx = press.x - press.ox; const dy = press.y - press.oy; const d = Math.hypot(dx, dy); if (d > 58) { press.ox += dx * (1 - 58 / d); press.oy += dy * (1 - 58 / d); stick.style.transform = `translate(${press.ox}px, ${press.oy}px)`; } const k = Math.min(1, 46 / (d || 1)); stick.firstChild.style.transform = `translate(${dx * k}px, ${dy * k}px)`; } });
  const lift = (e) => { if (press && e.pointerId === press.id) { press = null; stick.hidden = true; } }; on(canvas, 'pointerup', lift); on(canvas, 'pointercancel', lift);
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
    held.clear(); press = null; stick.hidden = true; host.classList.add('paused'); const st = sim.st;
    const go = BOARDS.map((b) => { const p = PROJECTS.find((q) => q.id === b.id); const did = st.done.includes(b.id) || (b.id === 'contact' && st.ended); const row = el('li', { className: did ? 'on' : '' }, el('button', { type: 'button', textContent: p?.name ?? 'Start', onclick: () => { closeMenu(); travel(b.id); } })); if (p && b.id !== 'contact') row.append(el('a', { href: p.links[0][1], target: '_blank', rel: 'noopener', textContent: p.links[0][0] })); return row; });
    const flip = (label, get, set) => { const b = el('button', { type: 'button', className: 'flip', textContent: label }); const show = () => b.setAttribute('aria-pressed', get()); b.onclick = () => { set(); show(); }; show(); return b; };
    menu.replaceChildren(el('div', { className: 'menu-in' },
      el('header', {}, el('h2', { textContent: 'Krishna' }), el('button', { type: 'button', className: 'close', textContent: 'Back to the board', onclick: closeMenu })),
      el('section', {}, el('h3', { textContent: `${st.done.length} of 6 running` }), el('ul', { className: 'places' }, ...go)),
      el('section', { className: 'side' }, el('h3', { textContent: `${st.sparks.length} of ${sim.total} sparks found` }),
        el('button', { type: 'button', className: 'flip plain', textContent: 'Rewind to the start', onclick: () => { closeMenu(); doRewind(); } }), flip('Sound', () => sound.on, () => sound.toggle()), flip('Daylight', () => sim.st.day, () => { sim.st = { ...sim.st, day: !sim.st.day }; }), el('button', { type: 'button', className: 'flip plain', textContent: 'Read as text', onclick: () => { closeMenu(); onText(); } }),
        el('details', {}, el('summary', {}, 'Picture quality, ', fpsText, ' fps'), ...Object.keys(LOOKS).map((k) => flip(k, () => looks[k], () => { looks[k] = !looks[k]; LOOKS[k](looks[k]); })))),
      el('footer', {}, ...PROJECTS.at(-1).links.filter(([, u]) => u !== '#rewind').map(([t, u]) => el('a', { href: u, textContent: t, ...(u.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) })))));
    if (!menu.open) menu.showModal();
  }
  menuButton.onclick = openMenu;
  function travel(id) { sim.resume(); showEnd = 0; sim.place(id); lean = 0; idle = 0; snap = calm; }
  function doRewind() { showEnd = 0; lean = 0; if (sim.rewind()) skip.hidden = false; else snap = true; } skip.onclick = () => sim.skip();

  /* ---------- What just happened ---------- */
  const NAME = Object.fromEntries(PROJECTS.map((p) => [p.id, p])); const tell = (t) => { live.textContent = t; }; let kick = 0;
  function react(e) {
    sound.play(e, sim.st);
    if (e.type === 'done') { if (e.id !== 'icarus') lean = 3.6; tell(`${NAME[e.id].name} is running. ${NAME[e.id].text}`); } if (e.type === 'arrive' && NAME[e.id]) tell(`${NAME[e.id].name}. ${NAME[e.id].text}`); if (e.type === 'no') tell(`That link is not safe. ${e.why}`); if (e.type === 'land') kick = Math.min(.26, e.hard * .016);
    if (e.type === 'missing') { missing = 4; tell(`Still dark: ${e.missing.map((m) => NAME[m].name).join(', ')}. Open the menu to go there.`); } if (e.type === 'balloon') world.balloons[e.i].kick = 1; if (e.type === 'bounce') { const c = world.coils.find((o) => Math.hypot(o.x - e.x, o.z - e.z) < 3.5); if (c) c.kick = 1; }
    if (e.type === 'end') { held.clear(); press = null; stick.hidden = true; auto = null; // so a key still held down can't skip the ending
      showEnd = calm ? .1 : 7.5; tell('Everything is running. You can write to hello@krinc.in, or rewind to the start.'); } if (e.type === 'rewound') { skip.hidden = true; snap = calm; tell('Back at the start.'); }
  }

  /* ---------- Power flowing along the journey ---------- */
  const path = JOURNEY.map((j) => { const pts = [[...j.pts[0]]]; for (let i = 1; i < j.pts.length; i++) { const [ax, az] = j.pts[i - 1]; const [bx, bz] = j.pts[i]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 1.2)); for (let k = 1; k <= n; k++) pts.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]); } let y = BOARDS.find((b) => b.id === j.from).y; const q = pts.map(([x, z]) => { y = ground(x, z, y + .3, 9) ?? y; return new THREE.Vector3(x, y + .1, z); }); let len = 0; const at = q.map((v, i) => (len += i ? v.distanceTo(q[i - 1]) : 0)); return { ...j, q, at, len }; });
  const DASH = 90; const flow = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.08, .8, 4, 8).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.7, .8) }), DASH); flow.frustumCulled = false; flow.count = 0; scene.add(flow); const dummy = new THREE.Object3D(); const ax = new THREE.Vector3(1, 0, 0); const dv = new THREE.Vector3();
  function runFlow(t, st) { let n = 0; for (const j of path) { const need = j.from === 'start' ? st.seen.includes('tracks') : j.from === 'crawlix' ? st.done.includes('crawlix') : st.done.includes(j.from); if (!need) continue; for (let s = ((calm ? 0 : t * 7) % 5.5); s < j.len && n < DASH; s += 5.5) { let i = 1; while (i < j.at.length - 1 && j.at[i] < s) i++; const k = (s - j.at[i - 1]) / (j.at[i] - j.at[i - 1] || 1); dummy.position.lerpVectors(j.q[i - 1], j.q[i], k); dv.subVectors(j.q[i], j.q[i - 1]).normalize(); dummy.quaternion.setFromUnitVectors(ax, dv); dummy.updateMatrix(); flow.setMatrixAt(n++, dummy.matrix); } } flow.count = n; flow.instanceMatrix.needsUpdate = true; }

  /* ---------- Draw the state of the game ---------- */
  let missing = 0; let day = 1; let endGlow = 0; const lampDay = new THREE.Color(0x10201f); const to = (o, k, v, dt, s = 8) => { o[k] += (v - o[k]) * ease(dt, s); };
  function show(dt, t) {
    const st = sim.st; const c = sim.car; const falling = sim.mode === 'fall' || (sim.mode === 'rewind' && sim.falling);
    car.o.position.set(c.x, c.y, c.z); car.o.rotation.y = -c.a; kick *= Math.exp(-dt * 7); const roll = sim.mode === 'fall' ? c.turn * .3 : clamp(c.turn * c.v * .013, -.16, .16); car.body.rotation.x += (roll - car.body.rotation.x) * ease(dt, 9); car.body.position.y = -kick; const pitch = Math.atan(c.slope); car.o.rotation.order = 'YXZ'; car.o.rotation.z = pitch; if (car.wheels) car.wheels.forEach((q) => { if (q.front) q.h.rotation.y = -c.turn * .5; q.w.rotation.z = c.spin; }); car.back.emissiveIntensity = input.brake || (c.gas ?? 0) * c.v < 0 ? 6 : 1.2;
    car.wings.forEach(({ w: q, s }) => { to(q.scale, 'z', falling ? 1 : .02, dt, 9); q.visible = q.scale.z > .05; q.rotation.x = -s * (falling && !calm ? .15 + Math.sin(t * 9) * .12 : .1); }); car.cell.visible = !st.ended; world.carry.visible = st.card === 'carried'; world.note.visible = st.card === 'waiting'; world.note.position.set(-85, 9.5 + (calm ? 0 : Math.sin(t * 2.4) * .15), -68); world.note.rotation.set(-.5, calm ? 0 : Math.sin(t) * .25, 0); world.carry.rotation.set(-.3, c.a, 0);
    const floor = ground(c.x, c.z, c.y + .3, sim.lift.y); carBlob.visible = floor !== null; carBlob.position.set(c.x, (floor ?? 0) + .06, c.z); carBlob.rotation.z = -c.a; carBlob.scale.setScalar(clamp(1 - (c.y - (floor ?? 0)) * .04, .35, 1));
    to(sim, 'dayShown', st.ended && showEnd > 0 ? .45 : st.day ? 1 : 0, dt, 2.2); day = sim.dayShown; scene.environmentIntensity = .07 + day * .53; sun.intensity = .35 + day * 1.95; sun.color.lerpColors(nightColor, dayColor, day); scene.background.lerpColors(nightBack, dayBack, day); world.desk.material.color.setHex(0xd9813f).multiplyScalar(.12 + day * .88);
    const parked = lean > 0 || showEnd > 0; car.beam.visible = !parked && c.grounded && Math.abs(c.slope) < .1; car.beam.material.opacity = 1 - day * .45; car.light.intensity = (1 - day) * 260 * (parked ? .15 : 1);

    for (const { b, lampMat } of Object.values(world.boards)) { const run = st.ended ? 1 : b.id === 'start' ? (st.seen.includes('tracks') ? 1 : 0) : b.id === 'contact' ? 0 : st.done.includes(b.id) ? 1 : 0; const q = world.boards[b.id]; to(q, 'glow', run * (st.ended && !calm ? .75 + .5 * Math.sin(t * 5 - b.rect[0] * .08) : 1), dt, 4); lampMat.color.setRGB(lampDay.r + q.glow * 4.4, lampDay.g + q.glow * 2.1, lampDay.b + q.glow * .5); }
    for (const p of Object.values(world.zones)) {
      const did = p.id === 'contact' ? st.ended : st.done.includes(p.id); const here = sim.board.id === p.id; const awake = did || (here && p.id !== 'contact'); to(p, 'level', awake ? 1 : 0, dt, 4); if (awake) p.clock += dt; else p.clock = 0;
      const rate = p.last > t ? -1 : t - p.last; if (p.level > .02 && (rate < 0 || rate > (here ? .05 : .4)) && Math.hypot(p.x - look.x, p.z - look.z) < 60) { p.last = t; p.screen.tick(calm ? 2.9 : p.clock, st); } const flick = p.clock < .6 && !calm ? (Math.sin(p.clock * 70) > -.2 ? 1 : .2) : 1; if (p.screen.m) p.screen.m.emissiveIntensity = p.level * flick * p.screen.glow; p.screen.extra?.(p.clock, did, calm, st);
    }
    to(sim, 'titleGlow', st.ended ? 1 : 0, dt, 1.5); const tm = world.title.material; if (!tm.emissiveMap) { tm.emissive.set(0xffb040); tm.emissiveMap = tm.map; tm.needsUpdate = true; } tm.emissiveIntensity = sim.titleGlow * 2 + (1 - day) * .12;
    to(world.lightSwitch.position, 'y', st.day ? .2 : .06, dt);
    world.caps.forEach((k) => { const chosen = st.keys[k.row] === k.word; const over = sim.board.id === 'tracks' && Math.abs(c.x - k.x) < 1.8 && Math.abs(c.z - k.z) < 1.8; to(k.o.position, 'y', over ? -.3 : chosen ? -.16 : 0, dt, 16); to(k.m, 'emissiveIntensity', chosen ? .55 : 0, dt); });
    world.gates.forEach((g, i) => { const s = st.gates[i]; to(g, 'open', s === 'open' ? 1 : 0, dt, 5); g.arm.rotation.x = g.open * 1.45; g.why.visible = !!s; g.l.material.emissive.setHex(s === 'open' ? 0x2cff6a : 0xff2a1a); g.l.material.emissiveIntensity = s ? 7 : .8; });
    world.leaves.forEach((l, i) => { to(l, 'on', st.leaves.includes(i) ? 1 : 0, dt, 6); l.m.emissiveIntensity = l.on * .42; }); world.deck.position.y = sim.lift.y;
    const sky = !(sim.board.id === 'crawlix' && sim.mode === 'drive'); world.rings.forEach((r, i) => { r.o.visible = sky; r.m.emissiveIntensity = st.rings.includes(i) ? 6 : 1.6; if (!calm) r.o.rotation.z = Math.sin(t + i) * .06; }); world.balloons.forEach((b, i) => { b.o.visible = sky; b.kick *= Math.exp(-dt * 3); b.o.position.y = b.y + (calm ? 0 : Math.sin(t * .9 + i) * .25); b.o.scale.setScalar(1 + Math.sin(b.kick * 9) * b.kick * .25); }); world.coils.forEach((o) => { o.kick *= Math.exp(-dt * 6); o.o.scale.set(1 + o.kick * .16, 1 - o.kick * .3, 1 + o.kick * .16); });
    world.faults.forEach((f, i) => { const ok = st.faults.includes(i); f.good.visible = ok; f.bad.visible = !ok; f.l.material.emissive.setHex(ok ? 0x2cff6a : 0xff3a1a); f.l.material.emissiveIntensity = ok ? 3.5 : calm ? 5 : Math.sin(t * 23 + i) * Math.sin(t * 7.1) > .1 ? 7 : .6; });
    world.slot.material.emissiveIntensity = st.card === 'carried' ? 2.4 + (calm ? 0 : Math.sin(t * 5) * 1.4) : st.card === 'done' ? 1.4 : .1; missing = Math.max(0, missing - dt); world.tally.forEach((l, i) => { const ok = st.done.includes(TASKS[i]); l.material.emissive.setHex(ok ? 0xffa02a : 0xff2a1a); l.material.emissiveIntensity = ok ? 5 : missing && Math.sin(t * 12) > 0 ? 8 : 0; }); world.dock.material.emissiveIntensity = st.ended ? 5 : st.done.length === 6 ? 2.6 + (calm ? 0 : Math.sin(t * 5) * 1.6) : .2;
    world.sparks.forEach((s, i) => { s.o.visible = !st.sparks.includes(i); if (s.o.visible && !calm) { s.o.rotation.y = t * 2 + i; s.o.position.y = s.y + 1.05 + Math.sin(t * 2.4 + i) * .1; } });
    world.loose.forEach(({ n, o, ball, b }) => { if (o.position.x === n.x && o.position.z === n.z) return; o.position.x = b.position.x = n.x; o.position.z = b.position.z = n.z; if (!ball) o.rotation.y += (n.vx + n.vz) * dt * .8; });
    runFlow(t, st);
    const g = sim.goal(); const wantGuide = g && c.grounded && !parked; car.guide.visible = !!wantGuide; if (wantGuide) { const a = Math.atan2(g.z - c.z, g.x - c.x); const r = 2.35 + (calm ? 0 : Math.sin(t * 5) * .12); const gx = c.x + Math.cos(a) * r; const gz = c.z + Math.sin(a) * r; car.guide.position.set(gx, (ground(gx, gz, c.y + .6, sim.lift.y) ?? c.y) + .32, gz); car.guide.rotation.y = -a; car.guide.scale.setScalar(.62); }
    const u = pipe.end.uniforms; if (looks['Glow and film colour']) u.glow.value = 1.1 * clamp(60 / dist, .35, 1); u.tape.value = calm ? 0 : sim.tape; u.time.value = t % 100;
  }

  /* ---------- Camera ---------- */
  const look = new THREE.Vector3(0, 0, -1); let dist = 0; let snap = true; const dir = new THREE.Vector3(0, 1, .92).normalize(); const wantDir = new THREE.Vector3(); const corner = new THREE.Vector3(); let zoneShown = null;
  function shoot(dt, active) {
    const c = sim.car; const st = sim.st; const T = 2 * Math.tan((camera.fov * Math.PI) / 360); const wide = (n) => n / (T * aspect); const small = h < 480; const z = world.zones[sim.board.id]; const closeBy = z && Math.abs(c.x - z.x) < 13 && c.z - z.z < 17 && Math.abs(c.y - z.y) < 1;
    idle = active ? 0 : idle + dt; if (active && lean > 0 && lean < 2.6) lean = 0; lean = Math.max(0, lean - dt); const ended = sim.mode === 'end' || (st.ended && sim.board.id === 'contact' && closeBy);
    const zoom = z && sim.mode !== 'fall' && sim.mode !== 'rewind' && closeBy && (lean > 0 || (idle > 1.6 && c.grounded && Math.abs(sim.lift.y - sim.lift.to) < .1) || sim.mode === 'end');
    let tx; let ty; let tz; let td; wantDir.set(0, 1, .92);
    if (showEnd > 0) { showEnd -= dt; tx = -14; ty = 8; tz = -38; td = Math.min(520, Math.max(wide(aspect < 1 ? 118 : 168), 112 / T)); wantDir.set(0, 1, .8); if (active && showEnd < 6) showEnd = 0; }
    else if (zoom) { tx = z.x + .35; ty = z.y; tz = z.z + 2.7; td = Math.max(wide(10.2), 13 / T); }
    else if (sim.mode === 'fall' || (sim.mode === 'rewind' && sim.falling)) { tx = c.x * .75 - 69 * .25; ty = c.y - 5; tz = c.z * .75 - 31 * .25 + 1; td = Math.max(wide(22), 21 / T); wantDir.set(0, 1, .42); }
    else { const intro = sim.board.id === 'start' && !st.seen.includes('tracks') && c.x < 3 && sim.mode !== 'rewind'; const far = sim.mode === 'rewind' ? 1.25 : 1; const riding = Math.abs(sim.lift.y - sim.lift.to) > .1; tx = intro ? clamp(c.x * .35, -2, 0) : c.x + c.vx * .3; tz = intro ? .4 : c.z + c.vz * .3 - 2.6; ty = intro ? 0 : c.y; td = (small ? 26 : clamp(wide(27), 32, Math.max(32, wide(13.2)))) * far * (riding ? 1.35 : 1); td = Math.max(td, wide(13.2)); if (intro && aspect < 1) tx = 0; if (sim.board.id === 'safespace' && !st.done.includes('safespace') && c.x > 47) tx = clamp(tx, 50, 52.2); }
    const k = snap ? 1 : ease(dt, showEnd > 0 ? 1.1 : zoom ? 3 : sim.mode === 'rewind' ? 7 : 4.4); look.x += (tx - look.x) * k; look.y += (ty - look.y) * (snap ? 1 : ease(dt, showEnd > 0 ? 1.1 : 7)); look.z += (tz - look.z) * k; dist += (td - dist) * (snap || !dist ? 1 : ease(dt, showEnd > 0 ? 1.1 : 2.6)); dir.lerp(wantDir.normalize(), snap ? 1 : ease(dt, 2.4)).normalize(); snap = false;
    camera.far = Math.max(320, dist * 1.9); camera.near = Math.max(2, dist * .1); camera.updateProjectionMatrix(); camera.position.copy(look).addScaledVector(dir, dist); camera.lookAt(look); camera.updateMatrixWorld();
    const wideShot = dist > 80; const s = wideShot ? 95 : clamp(dist * .75, 24, 46); const sc = sun.shadow.camera; if (Math.abs(sc.right - s) > 2) { Object.assign(sc, { left: -s, right: s, top: s, bottom: -s, far: wideShot ? 260 : 110 }); sc.updateProjectionMatrix(); } const up = wideShot ? 3.4 : 1.3; sun.target.position.copy(look); sun.position.set(look.x - 13 * up, look.y + 26 * up, look.z - 12 * up);

    // Real links, laid exactly over the gold buttons.
    const nowZone = z && closeBy && showEnd <= 0 && sim.mode !== 'rewind' && sim.mode !== 'fall' && (zoom || idle > .5) ? z : null;
    if (nowZone !== zoneShown) { zoneShown = nowZone; linksBox.replaceChildren(...(nowZone?.keys ?? []).map((q) => (q.url === '#rewind' ? el('button', { type: 'button', textContent: 'Rewind to the start', onclick: doRewind }) : el('a', { href: q.url, textContent: q.label, ...(q.url.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) })))); }
    if (zoneShown) [...linksBox.children].forEach((a, i) => { const b = zoneShown.keys[i]; const X = []; const Y = []; for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { corner.set(b.x + (sx * b.w) / 2, b.y, b.z + (sz * b.d) / 2).project(camera); X.push(((corner.x + 1) / 2) * w); Y.push(((1 - corner.y) / 2) * h); } const x0 = Math.min(...X); const y0 = Math.min(...Y); const pad = Math.max(0, (44 - (Math.max(...Y) - y0)) / 2); a.style.cssText = `transform:translate(${x0.toFixed(1)}px,${(y0 - pad).toFixed(1)}px);width:${(Math.max(...X) - x0).toFixed(1)}px;height:${(Math.max(...Y) - y0 + pad * 2).toFixed(1)}px`; });
    return zoom || ended;
  }

  /* ---------- Loop ---------- */
  let last = performance.now(); let frames = 0; let since = 0; let slow = 0; let pose = ''; let calls = 0; let tris = 0; let clock = 0; sim.dayShown = 1; sim.titleGlow = 0;
  function tick(dt) { clock += dt; const active = readInput(); if (sim.mode === 'end' && active && showEnd <= 0) sim.resume(); for (const e of sim.step(dt, input)) react(e); if (sim.mode === 'end' && showEnd <= 0) idle = 9; const zoomed = shoot(dt, active); show(dt, clock); return zoomed; }
  function draw() { const c = sim.car; const now = [c.x, c.y, c.z, c.a, look.x, look.y, look.z, sim.lift.y, world.gates[2].open + world.gates[1].open, dist].map((v) => v.toFixed(2)).join(); renderer.shadowMap.needsUpdate = now !== pose; pose = now; renderer.info.reset(); pipe.render(scene, camera, dist, dist * .15); calls = renderer.info.render.calls; tris = renderer.info.render.triangles; }
  renderer.setAnimationLoop((now) => {
    const raw = (now - last) / 1000; last = now; if (host.hidden || document.hidden || menu.open) return; frames += 1; since += raw;
    if (since > 1) { fps = frames / since; fpsText.textContent = Math.round(fps); frames = 0; since = 0; slow = fps < 48 ? slow + 1 : 0; if (slow > 1) { slow = 0; slower(); } }
    tick(Math.min(raw, .05)); draw();
  });
  canvas.focus({ preventScroll: true });
  const api = {
    sim, world, renderer, scene, camera, pipe, travel, openMenu, rewind: doRewind, stats: () => ({ calls, tris, dpr, level, fps: Math.round(fps) }),
    run(seconds, drive) { for (let i = 0; i < seconds * 30; i++) { drive?.(sim, input); tick(1 / 30); } return { board: sim.board.id, mode: sim.mode, done: sim.st.done.length }; },
    set auto(f) { auto = f; }, focus() { canvas.focus({ preventScroll: true }); },
    stop() { renderer.setAnimationLoop(null); stop.abort(); watch.disconnect(); sound.stop(); scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [o.material].flat()) if (m) { m.map?.dispose(); m.dispose(); } }); envTarget.dispose(); pipe.dispose(); renderer.dispose(); host.replaceChildren(); },
  };
  return api;
}
