import { vec, unit, along, diff, cross, path, PI, sin, cos, abs, bell, mix, max } from "../shape.js";
import { stroke as S, gleam as G } from "../color.js";

// A braid is three uninterrupted lengths. The thickness is given as the
// half-width of the entire weave in millimetres at each control point.
export function plait(h, name, keys, o = {}) {
  const { loops = 2.4, mirror = 1, phase = 0.212, place = "head", width = 0.425, rise = 0.34, full = 1 } = o;
  const sample = path(
    keys.map(([x, y, z, R, dx = 0, dy = 0, dz = 1]) => [mirror * x, y, z, R, mirror * dx, dy, dz]),
    { rate: 1 },
  );
  const center = (t) => vec(...sample(t));
  function axes(t) {
    const [x, y, z, R, ...n] = sample(t),
      p = vec(x, y, z),
      tangent = diff(center(t + 0.00041), center(t - 0.00041)).normalize();
    const w = cross(tangent, unit(...n));
    return { p, t: tangent, n: cross(w, tangent), w, r: max(0.09, R) };
  }
  const count = Math.round(abs(loops) * 23);
  for (let j = 0; j < 3; j++) {
    const turn = (v) => 2 * PI * (j / 3 + phase + loops * (0.925 * v + 0.075 * v * v));
    function P(v) {
      const { p, w, n, r } = axes(v);
      const a = turn(v);
      return p.addScaledVector(w, mirror * r * 0.608 * cos(a)).addScaledVector(n, r * (0.275 * sin(2 * a) + rise));
    }
    const at = (v) => {
      const c = axes(v),
        a = turn(v);
      const tg = diff(P(v + 0.00011), P(v - 0.00011)).normalize();
      const dir = cross(tg, c.n).applyAxisAngle(tg, -0.318 * mirror * cos(a));
      return {
        p: P(v),
        w: dir.clone().multiplyScalar(c.r * (width - 0.071 * cos(2 * a))),
        n: cross(dir, tg),
        h: c.r * 0.289 * full,
        skew: 0.061 * mirror * cos(a),
      };
    };
    const strokes = [];
    for (let k = -3; k < 2 * loops + 4; k++) {
      const v = (0.125 + k / 2 - j / 3 - phase) / loops,
        t = v + 0.075 * v * (1 - v);
      if (t < -0.08 || t > 1.08) continue;
      const w = 0.13 / loops;
      strokes.push(
        G(0.204, [
          [0.03, t, 0],
          [0.287, t - 0.09 * w, 0.103 * w],
          [0.617, t, 0.17 * w],
          [0.77, t - 0.11 * w, 0.12 * w],
          [0.92, t - 0.18 * w, 0],
        ]),
      );
      strokes.push(
        S(-0.219, [
          [0.237, t - 1.67 * w, 0.13],
          [0.32, t - 0.411 * w, 0.034],
          [0.399, t + 0.759 * w, 0],
        ]),
      );
    }
    h.silk(name + j, at, {
      m: 5,
      n: count,
      back: 3,
      flat: 0.71,
      profile: 0.81,
      edge: 0.61,
      light: (p, u, v, a) => along(a.n, axes(v).n, 0.38).normalize(),
      ink: {
        place,
        root: 0.205,
        shade: 0.047,
        end: 0.147,
        left: 0.117,
        right: 0.123,
        contrast: 0.371,
        edge: 0.552,
        weight: 0.464,
        rate: 1.21,
        strokes,
        ...o.ink,
      },
    });
  }
}
export function binding(h, name, C, A, radius, width = 5, o = {}) {
  const n = unit(...A),
    c = vec(...C),
    t = cross(n, Math.abs(n.z) < 0.8 ? unit(0, 0, 1) : unit(0, 1, 0)),
    s = cross(n, t);
  const { el } = h.surface(
    name,
    21,
    8,
    (u, v) => {
      const y = u * 2 * PI,
        d = v * PI * 2,
        axis = t.clone().multiplyScalar(cos(y)).addScaledVector(s, sin(y));
      return c
        .clone()
        .addScaledVector(axis, radius + width * 0.59 * cos(d))
        .addScaledVector(n, width * (sin(d) + 0.36 * sin(y)));
    },
    {
      closed: true,
      reverse: false,
      ink: {
        place: o.place || "head",
        rate: 1.15,
        edge: 0.57,
        contrast: 0.25,
        root: 0,
        end: 0,
        weight: 0.24,
        shade: 0.234,
        mass: 0,
        left: 0,
        right: 0,
        cast: (u, v) => 0.31 + 0.09 * cos(v * PI * 4) - 0.176 * bell(v - 0.039, 0.065),
        ...o.ink,
      },
    },
  );
  return el;
}
export function band(
  h,
  {
    y = 1554,
    offset = 0,
    end = 1531,
    loops = 3.13,
    size = 12,
    only = 0,
    half = false,
    spread = 0,
    behind = 0,
  } = {},
) {
  for (let s of only ? [only] : [-1, 1]) {
    const H = y + 5 * s;
    const keys = [
      [76, H + 19, 37, size * 0.42, 0.66, 0.21, 0.84],
      [99, H + 14, 22, size * 0.86, 0.87, 0.146, 0.56],
      [112 + spread, H + 5, -6, size, 0.98, 0.18, 0.21],
      [114 + spread, H, -38, size, 1, 0, -0.147],
      [105 + spread, H - 4, -82, size, 0.867, 0.034, -0.49],
      [83 + spread * 0.72, mix(H, end, 0.47), -121 - behind, size, 0.69, 0.04, -0.76],
      [52 + spread * 0.51, mix(H, end, 0.75), -146 - behind, size, 0.37, 0.02, -0.954],
      [20 + offset * s, end + 2, -162 - behind, size * 0.88, 0.12, 0.019, -1],
      [offset * s, end, -158 - behind, size * 0.51, 0, 0, -1],
    ];
    if (half) keys.splice(-2, 2, [29 + offset * s, end, -140, size * 0.37, 0.17, 0.2, -0.95]);
    plait(h, "cross weave" + s, keys, { loops, mirror: s });
  }
}
