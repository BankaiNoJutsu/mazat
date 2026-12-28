import { Vector3 } from "three";

export const vec = (...a) => new Vector3(...a);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const fade = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const radial = (c) => vec(c.x, Math.max(-0.035, (c.y - 1.551) * 0.81), c.z + 0.035).normalize();
export const point = (p, i = 0) => vec().fromArray(p, i);
const midpoint = (a, b) => a.clone().lerp(b, 0.5);
const length = (ps) => ps.slice(1).reduce((s, p, i) => s + p.c.distanceTo(ps[i].c), 0);
export function noise(a, b = 0) {
  let x = Math.imul(0x9e3779b9, a + 4) ^ Math.imul(0x85ebca6b, b + 103);
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}
function path(points, rig = false) {
  const start = points[0].c,
    end = points.at(-1).c,
    mid = points[points.length >> 1].c;
  const seed =
    ((mid.x * 2e4) | 0) ^
    Math.imul((mid.z * 2e4) | 0, 1234567) ^
    Math.imul((end.x * 2e4) | 0, 88781) ^
    ((end.y * 2e4) | 0);
  return {
    points,
    start,
    end,
    mid,
    seed,
    rig,
    length: length(points),
    width: Math.max(...points.map((p) => p.w.length())),
    thick: Math.max(...points.map((p) => p.h.length())),
  };
}
// Original Studio strokes have five control vertices across their arched face.
// Keep the true part line, crown, direction and bends. Rebuild the surface later.
export function readBrush(pos, uv) {
  const curves = [];
  let ps = [];
  for (let k = 0; k < pos.length; k += 15) {
    const c = midpoint(point(pos, k), point(pos, k + 12)),
      w = point(pos, k + 12).sub(c),
      h = point(pos, k + 6).sub(c);
    if (w.lengthSq() > 1e-12 && h.lengthSq() > 1e-12) ps.push({ c, w, h });
    if (uv[(k / 15) * 10 + 1] === 1) {
      if (ps.length > 1) curves.push(path(ps));
      ps = [];
    }
  }
  if (ps.length || !curves.length) throw Error("Incomplete Mazat guide sequence");
  return curves;
}
// The seven older native VRMs use a sequence of UV strips per lock. Splitting
// components at seams or by welded position loses paired strands with a common root.
// Reassemble adjacent strips by their entire shared edge, then derive local sections.
export function readNative({ pos, uv, index }) {
  const curves = [];
  let q = [];
  function flush() {
    if (!q.length) return;
    if (equal(q[0], q.at(-1))) q.pop();
    const n = q.length,
      L = q[0].length;
    if (n < 2 || n > 4 || L < 2) throw Error("Unknown native profile " + n + " x " + L);
    const centers = q[0].map((_, j) => q.reduce((sum, b) => sum.add(b[j]), vec()).multiplyScalar(1 / n));
    const tangent = (j) =>
      centers[Math.min(L - 1, j + 1)]
        .clone()
        .sub(centers[Math.max(0, j - 1)])
        .normalize();
    // Choose a fixed orientation once per lock to avoid jumps at folded tips.
    const axes = (j, k) => {
      const x = q[k][j],
        y = q[(k + 1) % n][j],
        t = tangent(j);
      let w = y.clone().sub(x).multiplyScalar(0.5),
        h;
      if (n === 2)
        h = vec()
          .crossVectors(w, t)
          .normalize()
          .multiplyScalar(0.45 * w.length());
      if (n === 3) h = q[(k + 2) % 3][j].clone().sub(midpoint(x, y)).multiplyScalar(0.56);
      if (n === 4) h = midpoint(x, y).sub(centers[j]);
      return { w, h, t };
    };
    const options = q.map((col, k) => {
      let val = 0;
      for (let j = 1; j < L - 1; j++) {
        const { w, h } = axes(j, k),
          r = radial(centers[j]);
        val += h.normalize().dot(r) * 0.8 + Math.min(2, w.length() / 0.009) * 0.24;
      }
      return val;
    });
    const k = options.indexOf(Math.max(...options));
    let sign = 0;
    const ps = centers.map((c, j) => {
      const { w, h, t } = axes(j, k);
      sign += vec().crossVectors(w, t).dot(h);
      if (n === 3) c = c.clone().addScaledVector(h, 0.15);
      return { c, w, h };
    });
    if (sign < 0) for (const p of ps) p.w.negate();
    const good = ps.filter(({ w, h }) => w.lengthSq() > 1e-13 && h.lengthSq() > 1e-13);
    if (good.length > 1) curves.push(path(good, true));
    q = [];
  }
  function equal(a, b) {
    if (a.length !== b.length) return false;
    for (let j = 0; j < a.length; j++) if (a[j].distanceToSquared(b[j]) > 1e-12) return false;
    return true;
  }
  const y = (i) => uv[index[i] * 2 + 1];
  const isCap = (i) => Math.max(y(i), y(i + 1), y(i + 2)) - Math.min(y(i), y(i + 1), y(i + 2)) < 1e-6;
  const v = (i) => point(pos, index[i] * 3);
  for (let a = 0; a < index.length;) {
    if (isCap(a)) {
      flush();
      a += 3;
      continue;
    }
    let b = a + 6;
    while (b < index.length && !isCap(b) && y(b + 2) >= y(b - 4) - 0.2) b += 6;
    const e = [],
      f = [];
    for (let j = a; j < b; j += 6) {
      e.push(v(j + 2));
      f.push(v(j + 1));
    }
    e.push(v(b - 6));
    f.push(v(b - 2));
    if (q.length && (!equal(q.at(-1), e) || equal(q[0], q.at(-1)))) flush();
    if (!q.length) q = [e];
    q.push(f);
    a = b;
  }
  flush();
  return curves;
}
// Cubic, affine-preserving guide interpolation. Keep exact ends. A separate
// section field lets the centreline and flat outer face bend independently.
export function evaluate(p, t) {
  const ps = p.points,
    last = ps.length - 1,
    s = clamp(t) * last,
    i = Math.min(last - 1, Math.floor(s)),
    f = s - i;
  const B = ps[i],
    C = ps[i + 1],
    A = ps[i - 1],
    D = ps[i + 2];
  const a = (1 - f) ** 3 / 6,
    d = f ** 3 / 6,
    b = (4 - 6 * f * f + 3 * f ** 3) / 6,
    c = (1 + 3 * f + 3 * f * f - 3 * f ** 3) / 6;
  const blend = (k) => {
    const v = vec()
      .addScaledVector(B[k], b + (A ? 0 : 2 * a) - (D ? 0 : d))
      .addScaledVector(C[k], c + (D ? 0 : 2 * d) - (A ? 0 : a));
    if (A) v.addScaledVector(A[k], a);
    if (D) v.addScaledVector(D[k], d);
    return v;
  };
  return { c: blend("c"), w: blend("w"), h: blend("h") };
}
