// Geometry for slicing the paper in the hero.

const side = (p, a, b) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);

/** Splits a convex polygon by the infinite line a–b. Returns null when the line misses it. */
export function splitPolygon(poly, a, b) {
  const left = [];
  const right = [];
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length];
    const sp = side(p, a, b);
    const sq = side(q, a, b);
    if (sp >= 0) left.push(p);
    if (sp <= 0) right.push(p);
    if (sp * sq < 0) {
      const t = sp / (sp - sq);
      const hit = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      left.push(hit);
      right.push(hit);
    }
  });
  return area(left) > 60 && area(right) > 60 ? [left, right] : null;
}

export function area(poly) {
  let sum = 0;
  poly.forEach(([x, y], i) => {
    const [nx, ny] = poly[(i + 1) % poly.length];
    sum += x * ny - nx * y;
  });
  return Math.abs(sum) / 2;
}

export function centre(poly) {
  const n = poly.length;
  return [poly.reduce((s, p) => s + p[0], 0) / n, poly.reduce((s, p) => s + p[1], 0) / n];
}

/** True when the segment a–b passes through, or ends inside, a convex polygon. */
export function touches(poly, a, b) {
  const steps = 24;
  for (let i = 0; i <= steps; i++) {
    const p = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps];
    const signs = poly.map((v, k) => side(p, v, poly[(k + 1) % poly.length]));
    if (signs.every((s) => s >= 0) || signs.every((s) => s <= 0)) return true;
  }
  return false;
}
