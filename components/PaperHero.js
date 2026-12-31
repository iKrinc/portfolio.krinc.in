'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { centre, splitPolygon, touches } from '@/lib/cut';

const MAX_PIECES = 14;
const HEAL_AFTER = 2600;
const HEAL_TIME = 520;

/** Moves a point from sheet space into the space of a piece that has drifted and turned. */
function toLocal(piece, [x, y]) {
  const [cx, cy] = centre(piece.poly);
  const r = (-piece.rot * Math.PI) / 180;
  const px = x - cx - piece.dx;
  const py = y - cy - piece.dy;
  return [px * Math.cos(r) - py * Math.sin(r) + cx, px * Math.sin(r) + py * Math.cos(r) + cy];
}

function cutPieces(pieces, a, b) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const normal = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
  let changed = false;
  const next = pieces.flatMap((piece) => {
    const la = toLocal(piece, a);
    const lb = toLocal(piece, b);
    const halves = touches(piece.poly, la, lb) && splitPolygon(piece.poly, la, lb);
    if (!halves) return [piece];
    changed = true;
    return halves.map((poly, i) => {
      const dir = i === 0 ? 1 : -1;
      // Re-centring a turned piece on its new middle shifts it, so carry that shift over.
      const from = centre(piece.poly);
      const to = centre(poly);
      const r = (piece.rot * Math.PI) / 180;
      const ox = to[0] - from[0];
      const oy = to[1] - from[1];
      return {
        id: `${piece.id}${i}`,
        poly,
        dx: piece.dx + ox * Math.cos(r) - oy * Math.sin(r) - ox,
        dy: piece.dy + ox * Math.sin(r) + oy * Math.cos(r) - oy,
        rot: piece.rot,
        push: { x: normal[0] * dir * 13, y: normal[1] * dir * 13 + 3, rot: dir * (1.2 + (poly[0][0] % 7) / 5) },
      };
    });
  });
  return changed && next.length <= MAX_PIECES ? next : null;
}

const spread = (pieces) =>
  pieces.map(({ push, ...p }) =>
    push ? { ...p, dx: p.dx + push.x, dy: p.dy + push.y, rot: p.rot + push.rot } : p);

export default function PaperHero({ children }) {
  const matRef = useRef(null);
  const sheetRef = useRef(null);
  const piecesRef = useRef(null);
  const startRef = useRef(null);
  const timers = useRef([]);
  const [pieces, setPiecesState] = useState(null);
  const [healing, setHealing] = useState(false);
  const [line, setLine] = useState(null);
  const [scars, setScars] = useState([]);

  const setPieces = useCallback((next) => {
    piecesRef.current = next;
    setPiecesState(next);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const heal = useCallback(() => {
    if (!piecesRef.current) return;
    setHealing(true);
    setPieces(piecesRef.current.map((p) => ({ ...p, dx: 0, dy: 0, rot: 0 })));
    timers.current.push(setTimeout(() => { setPieces(null); setHealing(false); }, HEAL_TIME));
  }, [setPieces]);

  /** a and b are in the coordinates of the unrotated sheet. */
  const cut = useCallback((a, b) => {
    const sheet = sheetRef.current;
    if (!sheet || Math.hypot(b[0] - a[0], b[1] - a[1]) < 30) return;
    const w = sheet.offsetWidth;
    const h = sheet.offsetHeight;
    const whole = [{ id: 'p', poly: [[0, 0], [w, 0], [w, h], [0, h]], dx: 0, dy: 0, rot: 0 }];
    const next = cutPieces(piecesRef.current ?? whole, a, b);
    if (!next) return;
    clearTimers();
    setHealing(false);
    setPieces(next);
    // Two frames: paint the halves touching, then let them slide apart.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (piecesRef.current === next) setPieces(spread(next));
    }));
    timers.current.push(setTimeout(heal, HEAL_AFTER));
  }, [clearTimers, heal, setPieces]);

  const cutAcross = useCallback((tilt) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    const w = sheet.offsetWidth;
    const h = sheet.offsetHeight;
    cut([-20, h * (0.5 + tilt)], [w + 20, h * (0.5 - tilt)]);
  }, [cut]);

  // One demonstration cut on arrival, so people discover the paper is real.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const intro = setTimeout(() => { if (!startRef.current && !piecesRef.current) cutAcross(0.22); }, 1100);
    return () => clearTimeout(intro);
  }, [cutAcross]);

  useEffect(() => {
    let width = window.innerWidth;
    const reset = () => {
      if (window.innerWidth === width) return;
      width = window.innerWidth;
      clearTimers();
      setHealing(false);
      setPieces(null);
    };
    window.addEventListener('resize', reset);
    return () => { window.removeEventListener('resize', reset); clearTimers(); };
  }, [clearTimers, setPieces]);

  const point = (e) => {
    const r = matRef.current.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  };

  /** Converts mat coordinates to sheet coordinates, undoing the sheet's resting tilt. */
  const onSheet = ([x, y]) => {
    const sheet = sheetRef.current;
    const mat = matRef.current.getBoundingClientRect();
    const box = sheet.getBoundingClientRect();
    const m = new DOMMatrix(getComputedStyle(sheet).transform).inverse();
    const p = m.transformPoint({
      x: x + mat.left - (box.left + box.width / 2),
      y: y + mat.top - (box.top + box.height / 2),
    });
    return [p.x + sheet.offsetWidth / 2, p.y + sheet.offsetHeight / 2];
  };

  const down = (e) => {
    if (e.button !== 0 || e.target.closest('a, button')) return;
    startRef.current = point(e);
    if (e.pointerType === 'mouse') e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e) => {
    if (startRef.current) setLine([startRef.current, point(e)]);
  };
  const up = (e) => {
    const a = startRef.current;
    startRef.current = null;
    setLine(null);
    if (!a) return;
    const b = point(e);
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 30) return;
    setScars((s) => [...s.slice(-7), { id: e.timeStamp, a, b }]);
    cut(onSheet(a), onSheet(b));
  };
  const cancel = () => { startRef.current = null; setLine(null); };

  return (
    <div className="bench-top" ref={matRef} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      <svg className="scars" aria-hidden="true">
        {scars.map(({ id, a, b }) => (
          <line key={id} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} onAnimationEnd={() => setScars((s) => s.filter((x) => x.id !== id))} />
        ))}
      </svg>

      <div className={`sheet${pieces ? ' is-cut' : ''}`} ref={sheetRef}>
        <div className="sheet-face">{children}</div>
        {pieces && (
          <div className={`pieces${healing ? ' is-healing' : ''}`} aria-hidden="true" inert>
            {pieces.map((p) => {
              const [cx, cy] = centre(p.poly);
              return (
                <div
                  key={p.id}
                  className="piece"
                  style={{ transformOrigin: `${cx}px ${cy}px`, transform: `translate(${p.dx}px, ${p.dy}px) rotate(${p.rot}deg)` }}
                >
                  <div className="sheet-face" style={{ clipPath: `polygon(${p.poly.map(([x, y]) => `${x}px ${y}px`).join(',')})` }}>
                    {children}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <svg className="blade-line" aria-hidden="true">
        {line && <line x1={line[0][0]} y1={line[0][1]} x2={line[1][0]} y2={line[1][1]} />}
      </svg>

      <button type="button" className="knife" onClick={() => cutAcross((Math.random() - 0.5) * 0.7)}>
        <svg viewBox="0 0 260 64" width="260" height="64" aria-hidden="true">
          <path d="M4 40 L40 18 L74 18 L74 44 L10 44 Z" fill="#DDE4E1" />
          <path d="M52 18 L42 44 M64 18 L54 44" stroke="#9BA8A2" strokeWidth="1.5" />
          <path d="M66 12 H232 Q254 12 254 32 Q254 52 232 52 H80 Q66 52 66 38 Z" fill="#FFD21F" />
          <rect x="92" y="25" width="116" height="13" rx="6.5" fill="#14251E" />
          <rect x="112" y="19" width="34" height="25" rx="5" fill="#14251E" />
          <path d="M120 24 V39 M129 24 V39 M138 24 V39" stroke="#FFD21F" strokeWidth="2.5" />
          <circle cx="234" cy="32" r="6" fill="#1D6149" />
        </svg>
        <span>Cut the paper</span>
      </button>
    </div>
  );
}
