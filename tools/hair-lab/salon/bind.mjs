import { Ray } from "three";
import { vec, unit, path, ease, lift, bell, PI, tau, sin, cos, max, clamp } from "./comb.mjs";

// Ray-fit a stroke of arbitrary length to the cut beneath it. Sample
// before adding the braid so a previous crossing never lifts the next.
// Smoothing the distance removes tiny dents between the swept locks.
export function layOnHair(h, knots, { count = 59, center = vec(0, 1552, -30), lift = 3 } = {}) {
  const line = path(knots, { rate: 1 });
  const vertices = [];
  for (let i = 0; i < h.pos.length; i += 3) vertices.push(vec().fromArray(h.pos, i));
  const cast = new Ray(center),
    hit = vec();
  const sample = [];
  for (let i = 0; i <= count; i++) {
    const v = i / count,
      dir = vec(...line(v))
        .sub(center)
        .normalize();
    cast.direction.copy(dir);
    let height = 0;
    for (let j = 0; j < h.faces.length; j += 3)
      if (
        cast.intersectTriangle(
          vertices[h.faces[j]],
          vertices[h.faces[j + 1]],
          vertices[h.faces[j + 2]],
          false,
          hit,
        )
      ) {
        height = max(height, center.distanceTo(hit));
      }
    if (!height) throw Error("Open seam on binding path at " + v.toFixed(3));
    sample.push({ dir, height });
  }
  const surface = sample.map(({ dir, height }, i) => {
    const blend = (k) => sample[clamp(i + k, 0, count)].height;
    const h0 = (blend(-2) + blend(-1) * 4 + 6 * height + blend(1) * 4 + blend(2)) / 16;
    const offset = typeof lift === "function" ? lift(i / count) : lift;
    return center
      .clone()
      .addScaledVector(dir, h0 + offset)
      .toArray();
  });
  const at = path(surface, { rate: 1 });
  return (v) => vec(...at(v));
}
const tangent = (p, t) =>
  p(t + 0.0004)
    .sub(p(t - 0.0004))
    .normalize();
const axis = vec(0, 1552, -30);
const radial = (p) => p.clone().sub(axis).normalize();

// The crossing runs on a figure eight in the moving cross section.
// Each of the three bundles passes above and below its neighbours.
// A flat crown merges into a round undercut at each turn.
export function plait(
  h,
  name,
  line,
  { turns = 3, width = 16, normal = radial, start = 0, m = 9, n = Math.ceil(36 * turns), twist = 0 } = {},
) {
  const up = (v) => {
    const p = line(v),
      t = tangent(line, v),
      forward = normal(p, v);
    const side = vec()
      .crossVectors(t, forward)
      .normalize()
      .applyAxisAngle(t, twist * 2 * (v - 0.5));
    return { p, side, n: vec().crossVectors(side, t) };
  };
  for (let i = 0; i < 3; i++) {
    const phase = (v) => tau * (i / 3 + v * turns + start);
    const envelope = (v) => width * (0.27 + 0.73 * lift(v, 0, 0.092, 0.919, 1));
    const center = (v) => {
      const { p, side, n } = up(v);
      const a = phase(v),
        w = envelope(v);
      return p.addScaledVector(side, cos(a) * w * 0.61).addScaledVector(n, sin(2 * a) * w * 0.323);
    };
    const ring = (v) => {
      const phi = phase(v);
      const t = tangent(center, v);
      const side = vec().crossVectors(t, up(v).n).normalize();
      const N = vec().crossVectors(side, t);
      const size = envelope(v) * (0.957 + 0.081 * cos(2 * phi));
      return (u) => {
        const a = tau * u;
        return center(v)
          .addScaledVector(side, sin(a) * 0.537 * size)
          .addScaledVector(N, cos(a) * 0.361 * size);
      };
    };
    let at;
    h.surface(
      name + " " + i,
      m,
      n,
      (u, v) => {
        if (u === 0) at = ring(v);
        return at(u);
      },
      {
        closed: true,
        tension: 0.29,
        ink: {
          role: "twist",
          place: "head",
          static: true,
          island: true,
          rim: 0.55,
          rate: 1.03,
          cover: 0.163,
          local: (u, v, under, x, y, z, occ) => {
            const phi = phase(v);
            const valley = ease(0.55, -0.5, cos(u * tau));
            const slice = bell(u - 0.847 - 0.076 * sin(phi), 0.019) * 0.096;
            return (
              0.115 -
              0.14 * ease(1498, 1683, y) +
              0.263 * valley -
              0.102 * sin(phi * 2) +
              slice -
              0.07 * bell(sin(u * tau) + 0.17, 0.23) * max(0, sin(phi * 2))
            );
          },
        },
      },
    );
  }
}

// A flattened spiral, with broad overlapping sections rolled around
// an inset core. The ends turn under the core instead of meeting at a
// single pole. The sweep can be tilted without changing the spiral.
export function coil(h, { at, axis = unit(0.03, 0.15, -1), size = 1, roll = 1, count = 6 }) {
  const right = vec()
    .crossVectors(axis, vec(0, 1, 0))
    .normalize();
  const up = vec().crossVectors(right, axis);
  const point = (a, r, d) =>
    at
      .clone()
      .addScaledVector(right, cos(a) * r * size)
      .addScaledVector(up, 0.905 * sin(a) * r * size)
      .addScaledVector(axis, d * size);
  const q = (a, t, delta = 0) => {
    const b = (t - 0.46) * 3.28;
    const phi = a + roll * (2.4 * (t - 0.37) + 0.6 * ease(0.57, 0.94, t));
    const r =
      14 +
      46 * cos(b) +
      4.76 * sin(phi * 2 + 0.037) +
      2.91 * cos(a * 3) +
      1.32 * cos(5 * a + 1.74) +
      delta * cos(b) -
      3 * ease(0.78, 0.97, t);
    const d = 34 * sin(b) + delta * sin(b) + 6 * cos(2 * a + 0.52) * sin(PI * t) - 10 * ease(0.8, 0.98, t);
    return point(phi, r, d);
  };
  const shade = (u, v, b, x, y, z, occ) => 0.23 + 0.22 * ease(0.46, 0.97, v);
  h.surface("rose core", 26, 14, (u, v) => q(u * tau, v, -2), {
    closed: true,
    reverse: true,
    ink: { role: "liner", island: true, static: true, local: shade },
  });
  // Interleave unequal sections. A rim on the leading edge casts the
  // separation. Let the central light follow the uncurling spiral.
  const widths = Array.from({ length: count }, (_, i) => 1 + 0.28 * sin(3.81 * i + 0.94));
  const scale = tau / widths.reduce((a, b) => a + b);
  let a0 = 0.32;
  for (const [i, width] of widths.entries()) {
    const span = width * scale;
    const start = a0;
    a0 += span;
    h.surface(
      "petal " + i,
      8,
      24,
      (u, v, b) => {
        const t = 0.04 + 0.916 * v;
        const w = (u - 0.5) * 1.48;
        const s = start + (0.5 + w + 0.08 * sin(t * 4)) * span;
        const loft =
          (b ? -4 - 3 * sin(PI * u) : -3 + 13 * sin(PI * u) ** 0.744 + 0.9 * cos(i * 2)) *
          lift(v, 0, 0.25, 0.76, 0.97);
        return q(s, t, loft);
      },
      {
        back: 3,
        reverse: true,
        tension: 0.44,
        ink: {
          role: "lock",
          static: true,
          place: "head",
          island: true,
          rim: 0.81,
          cover: 0.143,
          rate: 1.08,
          local: (u, v, b) => {
            const mid = 0.197 + 0.076 * sin(4 * v + i * 5),
              turn = lift(v, 0.12, 0.42, 0.77, 0.95);
            const ridge =
              i % 2 === 0
                ? 0.123 * bell(u - 0.687 - 0.09 * sin(v * 6 + 0.4), 0.026) * lift(v, 0.33, 0.6, 0.81, 0.97)
                : 0;
            return (
              0.038 +
              0.263 * ease(mid + 0.05, mid - 0.09, u) +
              0.165 * bell(u - mid, 0.032) * turn +
              0.15 * ease(0.72, 0.985, u) -
              0.105 * bell(u - 0.48, 0.16) * turn +
              0.103 * ease(0.7, 0.97, v) +
              0.11 * (b ? 1 : 0) +
              0.054 * sin(i * 3) +
              ridge
            );
          },
        },
      },
    );
  }
  // A narrow outer section breaks the circular outline and leads the
  // eye back into the middle. Follow the convex face until it turns in.
  const wrap = (name, steps, ink = {}) =>
    h.lock(
      name,
      steps.map(([a, r, d, w, k]) => [...point(a, r, d).toArray(), w * size, k * size]),
      {
        n: 29,
        m: 7,
        static: true,
        facing: (p, v) => p.clone().sub(at).addScaledVector(axis, 12).normalize(),
        ink: {
          island: true,
          rim: 0.74,
          local: (u, v, b) =>
            0.007 +
            0.238 * ease(0.31, 0.09, u) +
            0.215 * ease(0.72, 0.96, u) +
            (b ? 0.16 : 0) +
            0.13 * bell(u - 0.638 + 0.142 * sin(v * 6), 0.036) * lift(v, 0.36, 0.58, 0.79, 0.98),
          ...ink,
        },
      },
    );
  wrap("turning loop", [
    [2.73, 45, -9, 5, 3],
    [2.68, 61, 4, 14, 7],
    [2.26, 66, 14, 19, 9],
    [1.88, 64, 25, 22, 10],
    [1.41, 53, 35, 22, 10],
    [1, 39, 42, 17, 9],
    [0.49, 26, 40, 13, 6],
    [-0.3, 15, 27, 8, 3],
    [-0.78, 9, 13, 0.05, 0.04],
  ]);
  wrap("lower return", [
    [-0.25, 49, -8, 5, 3],
    [-0.68, 60, 6, 10, 5],
    [-1.1, 64, 14, 12, 6],
    [-1.6, 63, 19, 9, 4],
    [-1.95, 58, 21, 7, 3],
    [-2.45, 45, 23, 4, 2],
    [-2.85, 33, 15, 0.035, 0.03],
  ]);
  // A small folded lock passes through the eye, closing the centre
  // seen from below. Its grain runs across the roll, like the final tuck.
  const face = () => axis.clone();
  const core = [
    [2, 34, 7, 5],
    [2.23, 26, 29, 17],
    [2.3, 19, 41, 17],
    [2.61, 8, 44, 16],
    [-1.08, 11, 45, 16],
    [-0.74, 27, 38, 17],
    [-0.56, 39, 25, 12],
    [-0.2, 44, 5, 3],
  ];
  h.lock(
    "tuck",
    core.map(([a, r, d, w]) => [...point(a, r, d).toArray(), w * size, 7 * size]),
    {
      n: 18,
      m: 7,
      facing: face,
      static: true,
      ink: {
        island: true,
        rim: 0.42,
        local: (u, v, b) =>
          0.051 +
          0.221 * ease(0.38, 0.14, u) +
          0.16 * ease(0.76, 0.96, u) +
          (b ? 0.14 : 0) +
          0.145 * bell(u - 0.63 - 0.142 * sin(v * 6), 0.026) * lift(v, 0.31, 0.59, 0.76, 0.87),
      },
    },
  );
}
