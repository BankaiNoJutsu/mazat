import { vec, unit, diff, path, mix, sin, cos, PI, max, min, ease, cross } from "../shape.js";
import { Quaternion } from "three";
import { furl, seed, relief } from "./brush.js";
import { plait } from "./weave.js";
import { stroke as S } from "../color.js";
import { coil } from "../flow/coil.js";
// A circular bundle follows a spline. The contour stays broad over the
// knot and separates into independently rolled ends after it clears it.
// Each station is xyz, radius in two directions and local twist.
export function plume(h, name, rows, o = {}) {
  const {
    sd = 313,
    s = 1,
    turn = 0,
    roll = 0,
    axis = [1, 0, 0],
    rise = 0,
    weight = 1,
    place = "head",
    width = 1,
    start = 0,
    fuzz = 0,
    pivot = null,
  } = o;
  const r = seed(sd),
    S0 = unit(...axis);
  const F = path(
    rows.map((a) => [a[0], a[1], a[2], a[3], a[4] ?? a[3] * 0.823, a[5] ?? 0]),
    { rate: o.rate ?? 0.49 },
  );
  const base = (t) => vec(...F(t));
  let last = {};
  function guide(t) {
    if (t === last.t) return last;
    const [x, y, z, a, b, c] = F(t);
    const T = diff(base(t + 0.001), base(t - 0.001)).normalize();
    const B = cross(S0, T),
      A = cross(T, B);
    return (last = { t, x, y, z, a: max(0.17, a) * width, b: max(0.11, b) * width, c, A, B });
  }
  const chart = (u, t) => {
    const { x, y, z, a, b, c, A, B } = guide(t),
      k = u * 2 * PI + c + turn * t + roll * sin(PI * t);
    const p = vec(x, y, z)
      .addScaledVector(A, a * sin(k))
      .addScaledVector(B, b * cos(k));
    const n = A.clone().multiplyScalar(sin(k)).addScaledVector(B, cos(k)).normalize();
    p.x *= s;
    n.x *= s;
    return { p, n };
  };
  const ink = { place, pivot, skip: true, ...o.ink };
  const steps = o.n ?? max(16, rows.length * 3);
  const rev = s < 0;
  const ends = o.ends || [0.946, 0.884, 0.996, 0.937, 0.865, 0.972, 0.921];
  const slots = o.slots || [-0.091, 0.105, 0.213, 0.383, 0.562, 0.69, 0.838, 0.909];
  const length = ends.length;
  const core = o.core ?? max(0.37, min(...ends) - 0.046);
  const strokes = [];
  for (let i = 0; i < 16; i++) {
    const u = (i + 0.5) / 16;
    strokes.push(
      S(-0.172, [
        [u, 0.0, 0.025],
        [u + 0.022, 0.323, 0.009],
        [u, 0.68, 0],
      ]),
    );
  }
  h.surface(
    name + " heart",
    23,
    steps,
    (u, v) => {
      const t = mix(0, core, v);
      let { p, n } = chart(u, t);
      const G = guide(t);
      p.addScaledVector(n, -0.88 * min(G.a, G.b) * (0.108 + 0.206 * ease(0.79, 1, v)));
      return p;
    },
    {
      closed: true,
      cap: false,
      tension: 0.166,
      reverse: rev,
      ink: {
        ...ink,
        contrast: 0.398,
        weight: 0.144,
        mass: 0,
        edge: 0.34,
        root: 0.26,
        end: 0.203,
        left: 0,
        right: 0,
        shade: 0.081,
        strokes,
        cast: (u, v) => 0.026 * cos(43 * u + v * 0.674) + 0.032 * sin(22 * u + 2 * v),
      },
    },
  );
  const lock = (k, path, opts = {}) =>
    furl(h, name + " " + k, path, chart, {
      place,
      thickness: 0.38,
      edge: 0.646,
      n: steps,
      m: 7,
      back: 3,
      reverse: rev,
      limit: 13,
      align: 0.614,
      shine: 0,
      full: true,
      ...opts,
      ink: {
        ...ink,
        root: 0.263,
        end: 0.057,
        contrast: 0.346,
        edge: 0.427,
        weight: 0.36,
        rate: 0.906,
        ...opts.ink,
      },
    });
  for (let j = 0; j < length; j++) {
    const u = (slots[j] + slots[j + 1]) * 0.5,
      w = (slots[j + 1] - slots[j]) * 0.5;
    const d = 0.055 * (r() - 0.5),
      bend = o.curve?.[j] ?? 0.121 * (r() - 0.526) + roll * 0.032,
      a = u + d;
    const y = ends[j],
      e = (0.73 + 0.538 * r()) * weight;
    const k = (o.flare?.[j] ?? (r() - 0.477) * 15) + fuzz * (7 + r() * 17);
    const name1 = "section " + j;
    const gleam =
      o.flash === false
        ? null
        : [
            0.334 + 0.064 * sin(u * 7 + 1),
            0.48,
            0.6 + r() * 0.24,
            0.007 + r() * 0.009,
            0.18 + r() * 0.112,
            0.06 * cos(8 * u),
          ];
    lock(
      name1,
      [
        [u - 0.021, start, w * 0.754, -3],
        [u, 0.102, w * 1.259, 4.3 * e],
        [a, 0.221, w * 1.382, 6.44 * e],
        [a + 0.67 * bend, 0.384, w * 1.21, 8.66 * e],
        [u + 0.98 * bend, 0.521, w * 1.225, 8.3 * e],
        [u + bend * 0.512, 0.655, w * 1.12, 8.7 * e + rise],
        [a - bend * 0.529, mix(0.667, y, 0.423), w * 0.942, 9.54 * e + rise],
        [a - bend * 0.731, mix(0.667, y, 0.717), w * 0.64, 7.04 * e + 0.38 * k],
        [a - 0.73 * bend, y - 0.038, w * 0.284, 5.73 * e + 0.69 * k],
        [a - bend * 0.645, y, 0.0012, 4.34 * e + k],
      ],
      { glint: gleam, n: steps + 5, m: w > 0.084 ? 8 : 6 },
    );
    if ((o.pen ?? [0, 2, 5]).includes(j)) {
      relief(
        h,
        name + " thin" + j,
        name + " " + name1,
        [
          [0.62, 0.044, -1, 1.39, 0.977],
          [0.651, 0.211, 2.01, 3.32 * e, 1.89 * e],
          [0.75, 0.419, 3.4 * e, 4.42 * e, 2.39 * e],
          [0.8, 0.592, 3.27 * e, 4.11 * e, 2.08 * e],
          [0.76, 0.775, 2.44 * e, 3.09 * e, 1.44 * e],
          [0.619, 0.952, 0.37, 0.06, 0.05],
        ],
        { n: 19, ink: { ...ink, weight: 0.223, contrast: 0.31, edge: 0.343 } },
      );
    }
  }
  return { chart, lock };
}
// Adapt the individually modeled rope twist to a lower or sideways tie,
// keeping all paint and every relief attached to its parent lock.
export function rollup(h, name, center, axis, radii = [1, 1, 1], o = {}) {
  const l = h.parts.length;
  const T = new Quaternion().setFromUnitVectors(unit(0.19, 0.934, -0.32), unit(...axis));
  const q = new Quaternion().setFromAxisAngle(unit(...axis), o.turn ?? 0);
  const origin = vec(-1, 1661, -121),
    to = vec(...center),
    scale = vec(...radii);
  const P = vec();
  const store = h.data;
  h.data = {};
  coil(h);
  h.data = store;
  for (const p of h.parts.slice(l)) {
    p.name = name + " " + p.name;
    for (let j = p.start; j < p.start + p.stride * p.length; j += 3) {
      P.fromArray(h.pos, j)
        .sub(origin)
        .applyQuaternion(T)
        .applyQuaternion(q)
        .multiply(scale)
        .add(to)
        .toArray(h.pos, j);
      P.fromArray(h.nor, j).applyQuaternion(T).applyQuaternion(q).divide(scale).normalize().toArray(h.nor, j);
    }
    Object.assign(p.ink, { pivot: center, skip: true, place: "head" });
  }
}
export function wreath(h, name, c, normal, rad, thick, loops = 3.38, o = {}) {
  const n = unit(...normal),
    a = vec(1, 0, 0);
  a.addScaledVector(n, -a.dot(n)).normalize();
  let b = cross(a, n);
  const keys = [],
    side = o.lift ?? 0;
  for (let i = 0; i <= 19; i++) {
    const d = (o.start ?? 0.369) + ((o.total ?? 6.29) * i) / 19;
    const out = a.clone().multiplyScalar(cos(d)).addScaledVector(b, sin(d));
    const P = vec(...c)
      .addScaledVector(a, rad * cos(d))
      .addScaledVector(b, rad * (o.squash ?? 0.945) * sin(d))
      .addScaledVector(n, side * cos(d * 2));
    const N = n.clone().lerp(out, 0.572).normalize();
    keys.push([...P.toArray(), thick, ...N.toArray()]);
  }
  plait(h, name, keys, {
    loops,
    rise: 0.29,
    width: 0.477,
    full: 1.09,
    ink: { skip: true, pivot: o.pivot ?? c, rate: 1.1 },
  });
}
