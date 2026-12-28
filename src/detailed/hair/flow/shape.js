// Art direction lives in millimetres on Mazat's reference head.
// u runs across a section, v follows the comb from its origin.
import { Vector3 as V } from "three";
export const vec = (...v) => new V(...v);
export const { sin, cos, abs, sqrt, PI, atan2, exp, pow, max, min } = Math;
export const mix = (a, b, k) => a + (b - a) * k;
export const clamp = (x, a = 0, b = 1) => min(b, max(x, a));
export const ease = (a, b, x) => {
  let t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const bell = (x, w) => exp((-x * x) / (w * w));
export const lift = (v, a, b, c, d) => ease(a, b, v) * ease(d, c, v);
export const unit = (...v) => vec(...v).normalize();
export const along = (a, b, k) => a.clone().lerp(b, k);
export const sum = (a, b, k = 1) => a.clone().addScaledVector(b, k);
export const diff = (a, b) => a.clone().sub(b);
export const cross = (a, b) => vec().crossVectors(a, b).normalize();
export const radial = (p) => unit(p.x, (p.y - 1552) * 0.84, (p.z + 31) * 0.845);
export const wrap = (u) => u - Math.floor(u);
export function spiral(a, b, t) {
  const r = Math.acos(clamp(a.dot(b), -1, 1));
  return r < 0.001
    ? along(a, b, t).normalize()
    : sum(a.clone().multiplyScalar(sin((1 - t) * r)), b, sin(t * r)).normalize();
}
// Vector spline, optionally parameterised by distance. Respect the specified
// endpoint tangents without forcing the same spacing on tight and open turns.
export function path(knots, { cyclic = false, rate = 0 } = {}) {
  let K = knots;
  if (cyclic) K = [...K, K[0]];
  const n = K.length - 1;
  const L = [0];
  for (let j = 0; j < n; j++)
    L.push(L[j] + (rate ? max(0.01, Math.hypot(...K[j].slice(0, 3).map((x, k) => x - K[j + 1][k]))) ** rate : 1));
  const times = L.map((t) => t / L[n]);
  const D = K.map((row, i) =>
    row.map((x, j) => {
      const a = i === 0 ? (cyclic ? n - 1 : 0) : i - 1,
        b = i === n ? (cyclic ? 1 : n) : i + 1;
      const before = times[i] - (times[a] - (a > i ? 1 : 0)),
        after = times[b] - times[i] + (b < i ? 1 : 0);
      const lo = (x - K[a][j]) / before,
        hi = (K[b][j] - x) / after;
      if (!before) return hi;
      if (!after) return lo;
      return (lo * after + hi * before) / (before + after);
    }),
  );
  const f = (x) => {
    if (cyclic) x = wrap(x);
    else x = clamp(x);
    let i = 1;
    while (i < n && x > times[i]) i++;
    let w = times[i] - times[i - 1],
      k = (x - times[i - 1]) / w;
    const r = 1 - k;
    return K[i].map(
      (v, j) => mix(K[i - 1][j], v, k * k * (3 - 2 * k)) + w * r * k * (r * D[i - 1][j] - k * D[i][j]),
    );
  };
  f.times = times;
  return f;
}
export const curves = (rows, opts) => {
  const p = path(rows, opts);
  return (t) => vec(...p(t));
};
const F = (a, u, v) => (typeof a === "function" ? a(u, v) : a);
const handed = (t, n) => cross(t, n);
function guide(keys, opts = {}) {
  // Key sections are placed at the light-facing crest. A side vector can
  // describe the span directly, or a facing vector guides a tapered curl.
  const { widths = false, mirror = 1, bias = 0, roll = 0, rate = 0.57 } = opts;
  const line = path(
    keys.map((k) =>
      widths
        ? [k[0] * mirror, k[1], k[2], k[3] * mirror, k[4], k[5], k[6]]
        : [k[0] * mirror, k[1], k[2], k[3], k[4] ?? k[3] * 0.55, k[5] ?? 0, k[6] ?? 0, k[7] ?? 1, k[8] ?? 0],
    ),
    { rate },
  );
  const center = (t) => vec(...line(t));
  const sample = (v) => {
    const val = line(v),
      p = vec(...val);
    let tangent = diff(center(v + 0.0001), center(v - 0.0001)).normalize();
    let w, n, h;
    if (widths) {
      w = vec(val[3], val[4], val[5]);
      h = max(0.025, val[6]);
      // Project out only as much longitudinal shear as the artist requests.
      if (opts.square) w.addScaledVector(tangent, -opts.square * w.dot(tangent));
      if (mirror === -1) w.negate();
      n = cross(w, tangent);
    } else {
      let dir = opts.facing ? opts.facing(p, v) : vec(mirror * val[5], val[6], val[7]);
      w = handed(tangent, dir);
      w.applyAxisAngle(tangent, mirror * (val[8] + F(roll, v)));
      n = cross(w, tangent);
      w.multiplyScalar(max(0.048, val[3]));
      h = max(0.018, min(val[4], 1.64 * w.length()));
    }
    const skew = mirror * F(bias, v);
    return { p, w, n, h, skew, tangent };
  };
  return sample;
}
function dimensions(grid, m, n) {
  let w = 0,
    h = 0,
    maxWidth = 0;
  for (let j = 0; j <= n; j++) {
    let r = 0;
    for (let i = 0; i < m; i++) r += grid[j][i].distanceTo(grid[j][i + 1]);
    w += r / (n + 1);
    maxWidth = max(maxWidth, r);
  }
  for (let i = 0; i <= m; i++) for (let j = 0; j < n; j++) h += grid[j][i].distanceTo(grid[j + 1][i]) / (m + 1);
  return [mix(w, maxWidth, 0.63), h];
}
export class Hair {
  constructor(cut) {
    this.cut = cut;
    this.pos = [];
    this.nor = [];
    this.faces = [];
    this.parts = [];
    this.data = {};
  }
  finish() {
    const { pos, faces, nor, parts } = this;
    if (!pos.length || !pos.every(Number.isFinite) || !nor.every(Number.isFinite)) throw Error("Invalid geometry");
    const index = new (pos.length > 3 * 65534 ? Uint32Array : Uint16Array)(faces);
    return {
      flow: this.cut,
      pos: Float32Array.from(pos, (x) => x * 0.001),
      normal: new Float32Array(nor),
      uv: new Float32Array((2 * pos.length) / 3),
      index,
      parts,
    };
  }
  // A rectangular surface with an optional continuous underside. Shading
  // normals are combed along the form so the lit side reads as a single plane.
  surface(name, m, n, point, opts = {}) {
    if (this.data[name]) throw Error("Repeated " + name);
    const { back = 0, closed = false, reverse = false, align, ink = {}, tension = 0 } = opts;
    const grid = [],
      norm = [],
      start = this.pos.length;
    const trip = !!back || closed;
    const stride = m + 1 + back,
      N = stride - 1,
      sign = reverse ? -1 : 1;
    const base = start / 3;
    const id = (j, i) => base + stride * j + i;
    for (let j = 0; j <= n; j++) {
      const v = j / n,
        pts = [];
      for (let i = 0; i <= N; i++) {
        const u = i <= m ? i / m : 1 - (i - m) / back;
        const p = point(u, v, i > m);
        pts.push(p);
        this.pos.push(p.x, p.y, p.z);
        if (!Number.isFinite(p.x + p.y + p.z)) throw Error("Bad point in " + name + " at " + i + " " + j);
      }
      grid.push(pts);
    }
    const [width, height] = dimensions(grid, m, n);
    const el = { start, stride: stride * 3, length: n + 1, name, m, n, back, closed, ink, width, height };
    this.parts.push(el);
    for (let j = 0; j <= n; j++) {
      const row = grid[j],
        nrow = [];
      for (let i = 0; i <= N; i++) {
        const v = j / n,
          u = i <= m ? i / m : 1 - (i - m) / back;
        let left = max(0, i - 1),
          right = min(N, i + 1);
        if (trip && (i === 0 || i === N)) {
          left = N - 1;
          right = 1;
        }
        const du = diff(row[right], row[left]),
          dv = diff(grid[min(n, j + 1)][i], grid[max(0, j - 1)][i]);
        let normal = cross(du, dv).multiplyScalar(sign);
        if (align) normal = align(row[i], u, v, i > m, normal, i);
        if (normal.lengthSq() < 0.01) normal = radial(row[i]);
        nrow.push(normal.normalize());
        if (j < n && i < N) {
          const a = id(j, i),
            b = a + 1,
            c = a + stride,
            d = c + 1;
          const ad = grid[j][i].distanceToSquared(grid[j + 1][i + 1]);
          const bc = grid[j][i + 1].distanceToSquared(grid[j + 1][i]);
          if (ad < bc) {
            if (reverse) this.faces.push(a, d, b, a, c, d);
            else this.faces.push(a, b, d, a, d, c);
          } else if (reverse) this.faces.push(a, c, b, b, c, d);
          else this.faces.push(a, b, c, b, d, c);
        }
      }
      norm.push(nrow);
    }
    if (back && opts.cap !== false && back >= 2) {
      // Fan from the middle of the lower lip so the curved top and
      // the underside both close without inserting a central seam.
      const hub = m + Math.floor(back / 2);
      for (let j of [0, n]) {
        if (grid[j][0].distanceTo(grid[j][m]) < 0.045) continue;
        for (let i = 0; i < N; i++) {
          if (i === hub || i + 1 === hub) continue;
          if (reverse !== (j === 0)) this.faces.push(id(j, hub), id(j, i + 1), id(j, i));
          else this.faces.push(id(j, hub), id(j, i), id(j, i + 1));
        }
      }
    }
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= N; i++) {
        let normal = norm[j][i];
        if (tension) {
          const avg = norm[max(0, j - 1)][i]
            .clone()
            .add(norm[min(n, j + 1)][i])
            .normalize();
          normal = along(normal, avg, tension).normalize();
        }
        this.nor.push(normal.x, normal.y, normal.z);
      }
    const item = {
      el,
      grid,
      norm,
      at: (u, v, d = 0) => {
        const x = clamp(u) * m,
          y = clamp(v) * n,
          i = min(m - 1, Math.floor(x)),
          j = min(n - 1, Math.floor(y));
        const get = (Q) =>
          along(along(Q[j][i], Q[j][i + 1], x - i), along(Q[j + 1][i], Q[j + 1][i + 1], x - i), y - j);
        return get(grid).addScaledVector(get(norm).normalize(), d);
      },
    };
    this.data[name] = item;
    return item;
  }
  // A lapped section. It has a flatter light face, an arched underside
  // and a very thin rim. A twist is controlled with the same section frames.
  silk(name, keys, opts = {}) {
    const {
      m = 6,
      n = max(13, Math.round(2.55 * (keys.length - 1))),
      back = m < 5 ? 2 : 4,
      profile = 0.72,
      depth = 0.8,
      flat = 0.65,
      weight = 1,
      relief,
      edge = 0.48,
    } = opts;
    const guideAt = typeof keys === "function" ? keys : guide(keys, opts);
    let last = -1,
      A;
    const row = (v) => {
      if (v !== last) {
        last = v;
        A = guideAt(v);
      }
      return A;
    };
    const surface = (u, v, b) => {
      const { p, w, n, h, skew = 0 } = row(v);
      const x = 2 * u - 1,
        B = x + skew * (1 - x * x),
        y = max(0, 1 - B * B);
      const s = b ? -F(depth, v) * sqrt(y) : pow(y, F(profile, v));
      const H = (s - 1) * h * F(weight, v) + (relief ? relief(u, v, b) : 0);
      return sum(sum(p, w, B), n, H);
    };
    const { light } = opts;
    const align = (p, u, v, b, N, i) => {
      const a = row(v);
      let ref = light ? light(p, u, v, a) : a.n;
      const side = 2 * u - 1;
      if (u === 0 || u === 1)
        return along(a.w.clone().normalize().multiplyScalar(Math.sign(side)), ref, edge).normalize();
      if (b) ref = ref.clone().negate();
      return N.lerp(ref, F(flat, v) * (1 - 0.38 * side * side)).normalize();
    };
    const strip = this.surface(name, m, n, surface, { ...opts, back, align, tension: opts.tension ?? 0.32 });
    strip.frame = guideAt;
    return strip;
  }
  // Pen strokes that lift out of an existing lock, keep their tangent
  // through a turn, and may return into that same surface.
  accent(name, guide, keys, opts = {}) {
    const parent = typeof guide === "string" ? this.data[guide] : guide;
    const curve = path(keys, { rate: 0 });
    const P = (v) => {
      const [u, t, d] = curve(v);
      return parent.at(u, t, d);
    };
    const sample = (v) => {
      const [u, t, , w, h, tilt = 0] = curve(v),
        p = P(v);
      const tangent = diff(P(v + 0.0015), P(v - 0.0015)).normalize();
      const r = diff(parent.at(u, t, 1), parent.at(u, t));
      let W = cross(tangent, r).applyAxisAngle(tangent, tilt);
      return {
        p,
        w: W.clone().multiplyScalar(max(0.055, w)),
        n: cross(W, tangent),
        h: max(0.03, h ?? 0.47 * w),
        tangent,
      };
    };
    return this.silk(name, sample, { m: 4, n: 18, back: 2, flat: 0.8, ...opts });
  }
}

// One patch follows a sequence of independently sculpted cross sections.
// Unlike a tube, its exposed edge can drift back over the ear while the
// other edge sweeps forward to frame the cheek. Coordinates run from
// inside to outside or outside to inside, with explicit winding.
export function panel(h, name, rows, o = {}) {
  const {
    m = 8,
    n = (rows.length - 1) * 3,
    back = 4,
    reverse = false,
    blend = 0.56,
    depth = 9,
    soft = 0.4,
    relief,
    skin,
  } = o;
  const f = path(rows, { rate: o.rate ?? 0 });
  const count = rows[0].length / 3;
  const spacing = o.references || Array.from({ length: count }, (_, k) => k / (count - 1));
  let cache = null;
  function frame(v) {
    if (cache?.v === v) return cache;
    const q = f(v),
      knots = spacing.map((t, i) => q.slice(i * 3, i * 3 + 3));
    const guide = path(knots);
    const center = vec(...guide(0.5));
    const axis = diff(vec(...knots.at(-1)), vec(...knots[0]));
    const t0 = vec(...f(v - 0.0001).slice((count >> 1) * 3)),
      t1 = vec(...f(v + 0.0001).slice((count >> 1) * 3));
    const normal = cross(axis, t1.sub(t0)).multiplyScalar(reverse ? -1 : 1);
    const half = axis.length() / 2;
    const point = (u) => vec(...guide(u));
    cache = { v, normal, point, half, axis, center };
    return cache;
  }
  function surface(u, v, b) {
    const { point, normal, half } = frame(v);
    const x = 2 * u - 1,
      f = max(0, 1 - x * x);
    if (!b) {
      let p = point(u);
      if (relief && u > 0 && u < 1) p.addScaledVector(normal, relief(u, v));
      return p;
    }
    let p = along(point(0), point(1), u);
    return p.addScaledVector(normal, -min(F(depth, v), 0.72 * half) * f ** 0.66);
  }
  const shape = h.surface(name, m, n, surface, {
    ...o,
    back,
    reverse,
    align: (p, u, v, b, N, i) => {
      const a = frame(v),
        side = 2 * u - 1;
      const ref = skin ? skin(p, u, v, a) : a.normal;
      if ((!b && (i === 0 || i === m)) || i === m + back)
        return a.axis.clone().normalize().multiplyScalar(Math.sign(side)).lerp(ref, F(soft, v)).normalize();
      if (b) return N.lerp(ref.clone().negate(), 0.63).normalize();
      return N.lerp(ref, F(blend, v)).normalize();
    },
    tension: o.tension ?? 0.33,
  });
  shape.frame = frame;
  return shape;
}
