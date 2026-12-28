import {
  vec,
  unit,
  diff,
  sum,
  radial,
  path,
  spiral,
  clamp,
  ease,
  PI,
  sin,
  cos,
  abs,
  bell,
  lift,
  wrap,
  min,
} from "./shape.js";
import { stroke as S, shine } from "./color.js";
// A single scalp chart. Every generatrix runs from a real hairline point
// to the same fastening, including the fibres climbing from under the ears.
const C = vec(0, 1551, -30),
  scale = vec(105.8, 118, 124);
const roots = [
  [0, 1592, 72],
  [27, 1596, 71],
  [53, 1584, 57],
  [74, 1555, 30],
  [94, 1504, 2],
  [95, 1516, -23],
  [93, 1505, -50],
  [82, 1467, -51],
  [64, 1447, -58],
  [34, 1434, -67],
  [0, 1430, -69],
];
const sample = path(roots);
const D = unit(0, 0.759, -0.688);
function fan(u, v) {
  const a = 2 * u,
    t = a > 1 ? 2 - a : a,
    s = a > 1 ? -1 : 1;
  const base = vec(...sample(t));
  base.x *= s;
  const unit0 = diff(base, C).divide(scale);
  const size = unit0.length();
  // Lift away from the head along the comb, and sink both edges underneath.
  const start = 0.058;
  const k = (v - start) / (1 - start);
  const d = spiral(unit0.normalize(), D, k);
  const wave = lift(v, 0.06, 0.36, 0.58, 0.985);
  d.applyAxisAngle(D, (s * (-0.092 * sin(PI * t * 1.38) + 0.027) + 0.031) * wave * sin(t * PI));
  let r = 1 + (size - 1) * (1 - ease(0.02, 0.42, k)) - 0.102 * ease(start, 0, v);
  r +=
    lift(v, 0.06, 0.26, 0.74, 0.99) *
    (0.008 * cos(12 * PI * u - 0.5 * v) + 0.009 * sin(20 * PI * u + v - 0.1) + 0.005 * sin(34 * PI * u + v));
  r += 0.024 * bell(t - 0.58, 0.29) * bell(k - 0.37, 0.37);
  r += 0.016 * bell(t - 0.77, 0.13) * bell(k - 0.075, 0.133);
  r += 0.012 * bell(t - 1, 0.24) * bell(k - 0.35, 0.206);
  r -= 0.036 * bell(t - 1, 0.23) * bell(k - 0.182, 0.128);
  r += 0.05 * bell(k - 0.8, 0.13);
  r -= 0.045 * ease(0.885, 0.995, k);
  const raw = d.multiply(scale).multiplyScalar(r).add(C);
  // The gathered layer is underneath the long surface locks at the crown.
  // Leave room for the part and roll so each guide can be read end to end.
  // Tiny irregular wisps carved into one turning edge, no separate
  // wedges protrude from the surface of the nape.
  if (t > 0.72) {
    const f = lift(v, 0.003, 0.052, 0.08, 0.215);
    const p = raw.x;
    const wisps = bell(p + 25, 6) * 4.2 + bell(p + 12, 5) * 9.3 + bell(p - 8, 5.2) * 6.5 + bell(p - 28, 8) * 2.86;
    raw.y -= f * wisps;
    raw.z += 0.28 * f * wisps;
  }
  const recess = ease(1550, 1625, raw.y) * ease(-140, -94, raw.z) * ease(112, 56, abs(raw.x));
  return sum(raw, radial(raw), -8.2 * recess - 3.32 * bell(raw.y - 1644, 26) * bell(raw.z + 69, 33));
}
function fanInk() {
  const strokes = [];
  const split = (u, v, e, b, w, alpha, lean = 0) => {
    const tip = wrap(u + e);
    strokes.push(
      S(alpha, [
        [u, v, 0.002],
        [u + e * 0.07, v + (b - v) * 0.24, w * 0.71],
        [u + e * 0.47 + lean, v + (b - v) * 0.55, w * 0.41],
        [tip, b, 0],
      ]),
    );
  };
  for (const [u, b, turn, w, a] of [
    [0.035, 0.56, -0.019, 0.012, -0.29],
    [0.098, 0.53, 0.013, 0.012, -0.39],
    [0.16, 0.49, -0.013, 0.018, -0.38],
    [0.201, 0.58, 0.026, 0.024, -0.37],
    [0.27, 0.26, 0.009, 0.023, -0.33],
    [0.308, 0.37, -0.019, 0.014, -0.34],
    [0.346, 0.45, -0.024, 0.038, -0.35],
    [0.37, 0.58, -0.023, 0.013, -0.27],
    [0.454, 0.48, -0.032, 0.024, -0.29],
    [0.52, 0.28, -0.025, 0.015, -0.25],
    [0.542, 0.51, 0.016, 0.022, -0.3],
    [0.61, 0.31, -0.016, 0.024, -0.38],
    [0.637, 0.51, 0.033, 0.012, -0.36],
    [0.691, 0.6, -0.017, 0.021, -0.38],
    [0.745, 0.22, -0.028, 0.025, -0.38],
    [0.775, 0.42, 0.01, 0.017, -0.31],
    [0.832, 0.47, 0.036, 0.02, -0.33],
    [0.915, 0.46, 0.028, 0.013, -0.27],
    [0.985, 0.55, -0.011, 0.018, -0.35],
  ]) {
    split(u, 0.944, turn, b, w * 0.84, a * 0.72, w * 0.34);
    if (w >= 0.018) split(u + 0.019, 0.87, turn * 0.85, b + 0.09, w * 0.38, -0.164, w * 0.17);
  }
  for (const [u, v, b, e, w, a] of [
    [0.205, 0.092, 0.52, 0.013, 0.009, -0.18],
    [0.282, 0.062, 0.39, 0.019, 0.021, -0.16],
    [0.35, 0.044, 0.3, 0.003, 0.007, -0.17],
    [0.399, 0.084, 0.48, -0.01, 0.012, -0.14],
    [0.435, 0.056, 0.19, -0.027, 0.007, -0.24],
    [0.469, 0.041, 0.34, -0.015, 0.014, -0.18],
    [0.494, 0.02, 0.25, 0.009, 0.01, -0.16],
    [0.538, 0.057, 0.5, -0.027, 0.01, -0.15],
    [0.558, 0.046, 0.3, -0.014, 0.007, -0.16],
    [0.604, 0.05, 0.35, 0.022, 0.015, -0.21],
    [0.67, 0.09, 0.36, 0.015, 0.008, -0.15],
    [0.723, 0.056, 0.4, 0.026, 0.019, -0.16],
  ]) {
    strokes.push(
      S(a * 0.81, [
        [u, v, w * 0.73],
        [u + e * 0.29, v + 0.075, w],
        [u + e * 0.5, (v + b) * 0.5, w * 0.61],
        [u + e, b, 0],
      ]),
    );
  }
  return {
    left: 0,
    right: 0,
    mass: 0,
    edge: 0.66,
    root: 0,
    end: 0,
    rate: 0.91,
    contrast: 0.48,
    roll: (u, v, h) => clamp(0.255 * v + 0.121 * ease(0.61, 0.968, v)),
    cast: (u, v) => 0.44 * ease(0.295, 0.03, v) + 0.61 * ease(0.53, 0.91, v) + 0.036 * cos(PI * 14 * u + v * 1.7),
    strokes: [
      ...strokes,
      ...shine(0.404, 0.365, 0.098, 0.021, 0.18, 0.075),
      ...shine(0.438, 0.616, 0.119, 0.017, 0.197, -0.074),
      S(0.088, [
        [0.413, 0.14, 0],
        [0.435, 0.29, 0.014],
        [0.448, 0.53, 0],
      ]),
      S(0.065, [
        [0.556, 0.26, 0],
        [0.555, 0.365, 0.014],
        [0.556, 0.586, 0],
      ]),
    ],
  };
}
export function gather(hair) {
  // Denser sampling at the nape without adding rows to the dome.
  const res = (u) => u + 0.023 * sin(2 * PI * u) - 0.004 * sin(4 * PI * u);
  const head = hair.surface("sweep", 78, 24, (u, v) => fan(res(u), min(v, 0.995)), {
    closed: true,
    ink: fanInk(),
    align: (p, u, v, b, N) => N.lerp(radial(p), 0.78).normalize(),
  });
  // The temples curve above the helix. Their outer silhouettes join the
  // chart in the last third, producing a tuck rather than a cut end.
  function fold(s, which, keys, m = 6, n = 20) {
    const path0 = path(keys);
    const p = (u, v, b) => {
      const [a, w, d, bias] = path0(v);
      const x = u * 2 - 1,
        r = x + bias * (1 - x * x),
        t = 1 - r * r;
      const vChart = which[0] + (which[1] - which[0]) * v;
      const tChart = a + r * w;
      const p = fan(s > 0 ? tChart : 1 - tChart, vChart);
      const h = b ? -3 - 5 * t : -3 + (d + 3) * t ** 0.62;
      return sum(p, radial(p), h);
    };
    return hair.surface("temple " + s + " " + which[0], m, n, p, {
      reverse: s < 0,
      back: 3,
      align: (p, u, v, b, N) => N.lerp(radial(p).multiplyScalar(b ? -1 : 1), 0.69).normalize(),
      ink: {
        root: 0.27,
        end: 0.32,
        right: 0.17,
        left: 0.079,
        edge: 0.55,
        weight: 0.26,
        shade: 0.023,
        strokes: [
          S(-0.213, [
            [0.994, 0.02, 0.11],
            [0.845, 0.26, 0.069],
            [0.846, 0.47, 0.048],
            [0.734, 0.633, 0.014],
            [0.681, 0.803, 0.0],
          ]),
          S(-0.144, [
            [0.79, 0.678, 0],
            [0.82, 0.767, 0.058],
            [0.719, 0.981, 0.12],
          ]),
          S(-0.122, [
            [0.05, 0.194, 0.05],
            [0.073, 0.29, 0.038],
            [0.211, 0.48, 0],
          ]),
          S(-0.27, [
            [0.215, 0.462, 0],
            [0.194, 0.64, 0.02],
            [0.285, 0.814, 0.059],
            [0.402, 1, 0.23],
          ]),
          ...shine(0.312, 0.617, 0.58, 0.019, 0.135, -0.04),
        ],
      },
    });
  }
  for (const s of [1, -1]) {
    fold(
      s,
      [0.02, 0.96],
      [
        [0.214, 0.007, -1, 0],
        [0.247, 0.055, 2.98, 0.21],
        [0.28, 0.066, 5.3, 0.13],
        [0.294, 0.072, 5.6, -0.03],
        [0.309, 0.07, 6.3, 0.032],
        [0.305, 0.062, 4.6, 0.17],
        [0.319, 0.048, 1, 0],
      ],
      9,
      24,
    );
    // Deliberate hooks leave the nape. Two shadow planes feed the bun,
    // with one fine return following the curve under each ear.
    const c = (u, v, d, w, q) => [s > 0 ? u : 1 - u, v, d, w, q];
    const trail = { root: 0.29, left: 0.096, right: 0.12, edge: 0.71, contrast: 0.28, end: 0.106, shade: 0.072 };
    hair.accent(
      "pinch " + s,
      "sweep",
      [
        c(0.328, 0.85, -8, 9, 6),
        c(0.353, 0.652, 1.6, 11, 6.3),
        c(0.378, 0.53, 3.97, 14, 7),
        c(0.385, 0.36, 4.5, 13, 6.3),
        c(0.396, 0.24, 3.4, 8.4, 4.6),
        c(0.406, 0.13, 1.5, 4, 1.9),
        c(0.41, 0.064, -2, 0.08, 0.05),
      ],
      {
        m: 5,
        n: 21,
        back: 3,
        ink: {
          ...trail,
          edge: 0.6,
          shade: 0,
          roll: (u, v) => 0.32 * (1 - v),
          strokes: [
            S(-0.24, [
              [0.09, 0.14, 0.09],
              [0.16, 0.333, 0.042],
              [0.2, 0.591, 0],
            ]),
          ],
        },
      },
    );
    hair.silk(
      "nape " + s,
      [
        [85, 1557, -83, 4.55, 2.36, 0.91, -0.05, -0.52],
        [98, 1521, -67, 6.45, 4, 0.88, -0.2, -0.46],
        [94, 1495, -73, 7.8, 4.32, 0.82, -0.23, -0.52],
        [82, 1470, -79, 6.17, 3.53, 0.75, -0.12, -0.65],
        [s > 0 ? 65 : 68, 1446, -81, 4.42, 2.56, 0.69, 0.04, -0.71],
        [s > 0 ? 59 : 62, 1427, -72, 2.39, 1.54, 0.64, 0.13, -0.79],
        [s > 0 ? 64 : 71, s > 0 ? 1407 : 1415, -61, 0.08, 0.05, 0.5, 0, -0.8],
      ],
      { mirror: s, m: 4, n: 19, back: 2, ink: { ...trail, shade: 0.131, roll: (u, v) => 0.137 + 0.84 * v * v } },
    );
    if (s > 0)
      hair.silk(
        "loose end",
        [
          [-62, 1495, -57, 1.86, 0.88, -0.68, -0.2, -0.72],
          [-76, 1470, -74, 1.91, 1.09, -0.73, -0.3, -0.86],
          [-75, 1448, -75, 1.63, 0.98, -0.61, -0.24, -1],
          [-64, 1426, -68, 1.04, 0.72, -0.47, 0, -0.87],
          [-62, 1409, -58, 0.05, 0.027, -0.41, -0.08, -1],
        ],
        { m: 3, n: 15, back: 2, ink: { ...trail, shade: 0.136, roll: (u, v) => 0.206 + 0.741 * v * v } },
      );
  }
  // The two light loose strands start along the comb. They pull clear
  // in the last few millimetres below the curved hairline.
  hair.silk(
    "low twist",
    [
      [-18, 1492, -111, 4, 2, -0.12, -0.48, -1],
      [-18, 1460, -102, 4.12, 2.3, -0.11, -0.61, -1],
      [-13, 1442, -92, 3.87, 2.15, -0.09, -0.5, -1],
      [-5, 1428, -82, 2.71, 1.48, -0.06, -0.42, -1],
      [-1, 1421, -77, 0.06, 0.03, -0.11, -0.35, -1],
    ],
    {
      m: 4,
      n: 15,
      back: 2,
      ink: { root: 0.117, shade: 0.138, roll: (u, v) => 0.26 * v, edge: 0.43, weight: 0.18, contrast: 0.17 },
    },
  );
  return head;
}
