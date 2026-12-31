'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const W = 180;
const H = 232;
// Sky colours from the full game, top then bottom.
const SKIES = [['#87ceeb', '#fde68a'], ['#f59e6c', '#7b4b94'], ['#0d1b2a', '#1a2a40']];
const KINDS = [
  { kind: 'bird', w: 14, h: 7 },
  { kind: 'balloon', w: 18, h: 26 },
  { kind: 'plane', w: 40, h: 11 },
];

function rects(ctx, x, y, list) {
  for (const [c, rx, ry, rw, rh] of list) {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x + rx), Math.round(y + ry), rw, rh);
  }
}

function drawPlayer(ctx, x, y, t) {
  const flap = Math.floor(t * 6) % 2;
  rects(ctx, x, y, [
    ['#ff6a00', -13, -3 - flap, 8, 5], ['#ff9500', -16, -6 - flap, 6, 4],
    ['#ff6a00', 5, -3 - flap, 8, 5], ['#ff9500', 10, -6 - flap, 6, 4],
    ['#ffffff', -5, -4, 10, 9], ['#7a4a28', -4, -11, 8, 3], ['#f5c878', -4, -8, 8, 5],
    ['#f5c878', -4, 5, 3, 6], ['#f5c878', 1, 5, 3, 6], ['#444444', -5, 11, 4, 2], ['#444444', 1, 11, 4, 2],
  ]);
}

function drawObstacle(ctx, o, t) {
  const flap = Math.floor(t * 8 + o.x) % 2;
  const art = {
    bird: [['#2b2b3a', 0, 3, 14, 3], ['#2b2b3a', 3, flap ? 0 : 5, 4, 3], ['#f2a03d', o.v > 0 ? 14 : -2, 3, 2, 2]],
    balloon: [['#e74c3c', 2, 0, 14, 16], ['#e74c3c', 0, 3, 18, 10], ['#ffd2c9', 4, 3, 3, 6], ['#7a4a28', 6, 21, 6, 5], ['#7a4a28', 5, 16, 1, 5], ['#7a4a28', 12, 16, 1, 5]],
    plane: [['#f4f6f8', 0, 4, 40, 5], ['#c94f3d', o.v > 0 ? 0 : 34, 0, 6, 5], ['#9fb3c1', 14, 8, 14, 3], ['#5b7f99', o.v > 0 ? 31 : 4, 5, 5, 2]],
  };
  rects(ctx, o.x, o.y, art[o.kind]);
}

function newGame() {
  return { x: W / 2, target: W / 2, speed: 62, depth: 0, spawn: 0.5, t: 0, obstacles: [], clouds: [[20, 60], [120, 130], [60, 200]].map(([x, y]) => ({ x, y })) };
}

function paint(ctx, g) {
  const sky = SKIES[Math.floor(g.depth / 350) % SKIES.length];
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, sky[0]);
  grad.addColorStop(1, sky[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.55;
  g.clouds.forEach((c) => rects(ctx, c.x, c.y, [['#ffffff', 0, 4, 34, 7], ['#ffffff', 7, 0, 18, 6]]));
  ctx.globalAlpha = 1;
  g.obstacles.forEach((o) => drawObstacle(ctx, o, g.t));
  drawPlayer(ctx, g.x, 62, g.t);
}

export default function IcarusDemo() {
  const canvas = useRef(null);
  const game = useRef(null);
  const frame = useRef(0);
  const keys = useRef(new Set());
  const [state, setState] = useState('ready');
  const [metres, setMetres] = useState(0);
  const [best, setBest] = useState(0);

  useEffect(() => {
    const g = newGame();
    g.obstacles = [{ kind: 'balloon', w: 18, h: 26, x: 28, y: 150, v: 0 }, { kind: 'bird', w: 14, h: 7, x: 140, y: 100, v: -1 }, { kind: 'plane', w: 40, h: 11, x: 122, y: 158, v: 1 }];
    paint(canvas.current.getContext('2d'), g);
    return () => cancelAnimationFrame(frame.current);
  }, []);

  const start = useCallback(() => {
    cancelAnimationFrame(frame.current);
    const ctx = canvas.current.getContext('2d');
    const g = newGame();
    game.current = g;
    keys.current.clear();
    setMetres(0);
    setState('playing');
    canvas.current.focus({ preventScroll: true });
    let last = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      g.t += dt;
      g.speed = Math.min(190, 62 + g.t * 2.6);
      g.depth += g.speed * dt * 0.35;
      setMetres(Math.floor(g.depth));

      if (keys.current.has('ArrowLeft')) g.target -= 150 * dt;
      if (keys.current.has('ArrowRight')) g.target += 150 * dt;
      g.target = Math.max(14, Math.min(W - 14, g.target));
      g.x += (g.target - g.x) * Math.min(1, dt * 12);

      g.spawn -= dt;
      if (g.spawn <= 0) {
        const k = KINDS[Math.floor(Math.random() * KINDS.length)];
        const v = (Math.random() < 0.5 ? -1 : 1) * (k.kind === 'balloon' ? 4 : 12 + Math.random() * 24);
        g.obstacles.push({ ...k, x: Math.random() * (W - k.w), y: H + 10, v });
        g.spawn = Math.max(0.38, 1.05 - g.t * 0.012);
      }
      g.obstacles.forEach((o) => { o.y -= g.speed * dt; o.x += o.v * dt; });
      g.obstacles = g.obstacles.filter((o) => o.y > -40);
      g.clouds.forEach((c) => {
        c.y -= g.speed * 0.4 * dt;
        if (c.y < -14) { c.y = H + 6; c.x = Math.random() * (W - 34); }
      });
      paint(ctx, g);

      const hit = g.obstacles.some((o) => g.x + 5 > o.x + 1 && g.x - 5 < o.x + o.w - 1 && 72 > o.y + 1 && 53 < o.y + o.h - 1);
      if (hit) {
        setBest((b) => Math.max(b, Math.floor(g.depth)));
        setState('over');
        game.current = null;
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }, []);

  // Stop when the game scrolls out of view, so it never runs unseen.
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting && game.current) {
        cancelAnimationFrame(frame.current);
        game.current = null;
        setState('ready');
      }
    });
    seen.observe(canvas.current);
    return () => seen.disconnect();
  }, []);

  const steer = (e) => {
    if (!game.current) return;
    const r = canvas.current.getBoundingClientRect();
    game.current.target = ((e.clientX - r.left) / r.width) * W;
  };
  const press = (e, down) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (!game.current) return;
    e.preventDefault();
    if (down) keys.current.add(e.key); else keys.current.delete(e.key);
  };

  return (
    <div className="demo icarus">
      <canvas
        ref={canvas} width={W} height={H} tabIndex={state === 'playing' ? 0 : -1}
        role="img" aria-label="Icarus falling past birds, balloons and planes"
        onPointerMove={steer} onPointerDown={steer}
        onKeyDown={(e) => press(e, true)} onKeyUp={(e) => press(e, false)} onBlur={() => keys.current.clear()}
        className={state === 'playing' ? 'playing' : undefined}
      />
      {state === 'playing' && <p className="icarus-score">{metres} m</p>}
      {state !== 'playing' && (
        <div className="icarus-menu">
          {state === 'over' && <p role="status">You fell {metres} m.{best > metres ? ` Your best is ${best} m.` : ''}</p>}
          <button type="button" onClick={start}>{state === 'over' ? 'Fall again' : 'Start falling'}</button>
        </div>
      )}
    </div>
  );
}
