import { along, diff, sum, path, ease, PI, sin, cos, abs, bell, lift, min, max, sqrt } from "../shape.js";
import { stroke as S, shine } from "../color.js";

// Small banks of tapered brush marks used across the crowns, temples, and
// ends. Each has an authored lean, so they travel with the comb direction.
const cuts = [
  [
    [0.21, 0.024, 0.118],
    [0.184, 0.227, 0.054],
    [0.217, 0.459, 0.008],
    [0.25, 0.58, 0],
  ],
  [
    [0.8, 0.0, 0.202],
    [0.725, 0.174, 0.072],
    [0.732, 0.268, 0.019],
    [0.682, 0.423, 0],
  ],
  [
    [0.933, 0.03, 0.067],
    [0.834, 0.317, 0.023],
    [0.821, 0.49, 0],
  ],
  [
    [0.09, 0.156, 0.0],
    [0.24, 0.496, 0.02],
    [0.232, 0.58, 0.023],
    [0.232, 0.72, 0.0],
  ],
  [
    [0.806, 0.376, 0],
    [0.731, 0.594, 0.019],
    [0.717, 0.751, 0.048],
    [0.57, 0.994, 0.152],
  ],
  [
    [0.078, 0.312, 0],
    [0.125, 0.481, 0.013],
    [0.113, 0.723, 0.056],
    [0.183, 0.981, 0.155],
  ],
  [
    [0.77, 0.265, 0],
    [0.852, 0.502, 0.027],
    [0.916, 0.683, 0.138],
    [1, 0.964, 0.04],
  ],
  [
    [0.265, 0.574, 0],
    [0.293, 0.748, 0.033],
    [0.364, 0.841, 0.109],
    [0.433, 1, 0.034],
  ],
  [
    [0.44, 0.02, 0.148],
    [0.446, 0.176, 0.046],
    [0.383, 0.276, 0.013],
    [0.35, 0.444, 0],
  ],
  [
    [0.234, 0.193, 0],
    [0.324, 0.427, 0.024],
    [0.21, 0.614, 0],
  ],
  [
    [0.694, 0.516, 0],
    [0.713, 0.652, 0.013],
    [0.796, 0.78, 0.051],
    [0.832, 0.988, 0.156],
  ],
  [
    [0.976, 0.508, 0],
    [0.893, 0.706, 0.034],
    [0.915, 0.86, 0.048],
    [0.881, 0.984, 0.107],
  ],
];
export const seq = (s) => {
  let k = 13;
  for (let i = 0; i < s.length; i++) k = (Math.imul(31, k) + s.charCodeAt(i)) >>> 0;
  return k;
};
export const seed = (x) => () => {
  x = (1664525 * x + 1013904223) >>> 0;
  return (x >>> 0) / 4294967296;
};
export function marks(name, opts = {}) {
  const k = seq(name),
    r = seed(k),
    edges = opts.edges ?? 1;
  const strokes = [];
  const flip = r() < 0.5;
  const str = (i, v, w = 1) =>
    S(
      v,
      cuts[i].map(([x, y, s]) => [flip ? 1 - x : x, y, w * s]),
    );
  const amt = (opts.lines ?? 1) * 1.123;
  if (amt) {
    strokes.push(str(k % 3, -(0.12 + r() * 0.117) * amt, 0.72 + r() * 0.62));
    if (k % 5 !== 1) strokes.push(str(4 + ((k >> 3) % 4), -(0.125 + r() * 0.089) * amt, 0.7 + r() * 0.38));
    if (k % 4 === 0 || opts.full) strokes.push(str(8 + ((k >> 4) % 4), -0.105 * amt, 0.69));
    if (k % 4 === 1) strokes.push(str(9, 0.078 * amt, 0.62));
  }
  if (opts.glint) strokes.push(...shine(...opts.glint));
  const ledge = opts.shine ?? 0.26;
  // A reflection reads across the neighboring sections at a common
  // height. Gaps at the edges and a tapered point break the band.
  const center = (opts.band ?? 1571) + 10.8 * (r() - 0.5);
  const lean = 15 * (r() - 0.5),
    gap = 0.112 + r() * 0.45;
  const width = 0.532 + 0.408 * r(),
    offset = (1 - width) * r();
  const strength = ledge * (k % 6 === 0 ? 0.18 : 0.78 + 0.43 * r());
  const size = opts.size ?? 2.66 + 1.96 * r();
  const light = (u, v, y) => {
    if (!ledge || abs(y - center) > 26) return 0;
    const x = (flip ? 1 - u : u) - offset,
      t = x / width;
    if (t <= 0 || t >= 1) return 0;
    const d = abs(t - gap);
    const half = size * lift(t, 0, 0.19, 0.76, 1) * (0.79 + 0.24 * cos(14 * t) + 0.15 * cos(33 * t));
    const crest = (opts.spike ?? 1) * size * (1.18 * ease(0.067, 0, d) + 0.44 * ease(0.035, 0, abs(t - 0.732)));
    const h = y - (center + (t - 0.5) * lean - 2.23 * sin(PI * t));
    return (
      1.19 *
      strength *
      (lift(h, -half - 1, -half + 0.15, half + crest - 0.1, half + crest + 0.95) *
        (0.87 + 0.13 * cos(11 * x)) *
        ease(0.008, 0.037, abs(t - 0.68)) +
        0.115 * bell(h, 10.5))
    );
  };
  return {
    rate: opts.rate ?? 1,
    contrast: 0.34,
    weight: 0.521 * edges,
    root: 0.249,
    end: 0.059,
    edge: 0.52,
    left: 0.046 + 0.047 * r(),
    right: 0.053 + 0.061 * r(),
    under: 0.35,
    light,
    strokes,
    ...opts.ink,
  };
}
export function stroke(h, name, keys, o = {}) {
  const {
    fine = false,
    wide = false,
    mirror = 1,
    place = "head",
    flat = fine ? 0.82 : 0.72,
    m = fine ? 4 : wide ? 8 : 6,
    back = fine ? 2 : wide ? 5 : 3,
    n = Math.max(fine ? 10 : 15, Math.round((keys.length - 1) * (fine ? 2.45 : 2.86))),
  } = o;
  const i = marks(name, {
    ...(fine ? { lines: 0.27, shine: 0.128, edges: 0.42, rate: 0.68 } : wide ? { full: true } : {}),
    ...o,
    ink: { place, ...(fine ? { root: 0.27, end: 0.03, edge: 0.46, weight: 0.266, contrast: 0.24 } : {}), ...o.ink },
  });
  return h.silk(name, keys, {
    m,
    back,
    n,
    flat,
    mirror,
    edge: 0.61,
    profile: 0.77,
    depth: 0.67,
    tension: 0.29,
    ...o,
    ink: i,
  });
}
export function fil(h, name, keys, o = {}) {
  return stroke(h, name, keys, { fine: true, ...o });
}
export function relief(h, name, parent, keys, o = {}) {
  const p = h.data[parent];
  if (!p) throw Error("Missing parent " + parent);
  return h.accent(name, p, keys, {
    m: 4,
    n: Math.max(12, keys.length * 3),
    back: 2,
    flat: 0.8,
    edge: 0.68,
    ...o,
    ink: marks(name, {
      lines: 0.4,
      edges: 0.54,
      shine: 0.13,
      ...o,
      ink: { place: p.el.ink.place, root: 0.193, end: 0.045, edge: 0.408, contrast: 0.276, ...o.ink },
    }),
  });
}
// Draw on a parametric comb. Guides give an across coordinate, distance
// along the comb, half width, lift and sometimes a bias to either edge.
// The opposing face turns into the previous layer, even at cropped ends.
export function furl(h, name, coords, domain, opts = {}) {
  const {
    m = 7,
    back = 4,
    n = Math.max(12, 3 * (coords.length - 1)),
    reverse = false,
    thickness = 0.33,
    edge = 0.63,
    align = 0.64,
    place = "head",
    under = 0.74,
  } = opts;
  const c = path(
    coords.map((a) => [a[0], a[1], a[2], a[3] ?? 0, a[4] ?? 0, a[5] ?? 0, a[6] ?? 0]),
    { rate: opts.ratePath ?? 0 },
  );
  let prev = {};
  function at(t) {
    if (prev.t === t) return prev;
    const [u, v, w, d, b, lean, cut] = c(t),
      width = max(0.00034, w);
    const z = domain(u, v, t),
      p0 = domain(u - width, v - lean, t).p,
      p1 = domain(u + width, v + lean, t).p;
    const H = min(opts.limit ?? 10.4, p0.distanceTo(p1) * thickness * 0.5);
    return (prev = { t, u, v, width, d, b, lean, H, z, cut });
  }
  function surface(s, t, below) {
    const { u, v, width, d, b, lean, H, cut } = at(t);
    let a = 2 * s - 1;
    a += b * (1 - a * a);
    const q = domain(u + a * width, v + lean * a + cut * (1 - a * a), t);
    const lift = below ? -(1 + under) * H * sqrt(max(0, 1 - a * a)) : 0;
    return sum(q.p, q.n, d - H * (1 - Math.pow(max(0, 1 - a * a), opts.soft ?? 0.78)) + lift);
  }
  const ink = marks(name, { ...opts, ink: { place, ...opts.ink } });
  const alignFn = (p, u, v, b, n, i) => {
    const frm = at(v);
    const q = domain(frm.u + (2 * u - 1) * frm.width, frm.v, v);
    let r = q.n;
    if (i === 0 || i === m || i === m + back) {
      let t = diff(domain(frm.u + 0.0001, frm.v, v).p, domain(frm.u - 0.0001, frm.v, v).p).normalize();
      if (i !== m) t.negate();
      return t.lerp(r, edge).normalize();
    }
    if (b) r = r.clone().negate();
    return along(n, r, align * (1 - 0.18 * (2 * u - 1) ** 2)).normalize();
  };
  return h.surface(name, m, n, surface, {
    reverse,
    back,
    tension: 0.315,
    cap: opts.cap ?? true,
    align: alignFn,
    ink,
  });
}
