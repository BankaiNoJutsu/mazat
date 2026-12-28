import { vec, unit, path, ease, PI, sin, cos, abs, bell, lift, mix, max, radial } from "../shape.js";
import { stroke as S } from "../color.js";
import { furl, seed } from "./brush.js";

// A continuous veil (angle around the back, progress to nape). The
// supporting fabric turns under the silhouette at different heights.
// It remains round behind the ear even when a lock curls outwards.
const round = [
  [1674, 0.16, 0.16, -28],
  [1671, 32, 36, -28],
  [1659, 62, 72, -29],
  [1636, 85, 98, -31],
  [1605, 103, 116, -31],
  [1569, 112, 128, -30],
  [1531, 114, 128, -29],
  [1496, 109, 119, -27],
  [1466, 102, 105, -25],
  [1439, 91, 92, -25],
  [1416, 75, 78, -24],
  [1392, 57, 66, -23],
];
export function veil(h, o = {}) {
  const {
    rows = round,
    span = 2.112,
    part = 0,
    shift = 0,
    lift: up = 0,
    volume = 0,
    depth = 0,
    from = 0,
    tilt = 0.08,
    sway = 0,
    apron = 17,
    thickness = 11,
    reach = 0.872,
    ear = 0,
    fold = 0.18,
    wave = 0,
    shade = 0.076,
    slope = 0,
    rate = 1,
    name = "wrap",
    sd = 1,
    place = "head",
    sweep = 0.13,
  } = o;
  const rand = seed(sd * 3917 + 26),
    stations = path(rows);
  const chart = (a, t) => {
    const [Y, W, D, C] = stations(t);
    const s = sin(a),
      edge = ease(1.077, 2.13, abs(a)),
      root = ease(0.483, 0.08, t);
    const west = lift(t, 0.089, 0.417, 0.64, 0.984);
    const turn = ease(0.425, 0.965, t);
    const x = abs(a),
      b = a + tilt * west + sweep * Math.sin(PI * t) * turn;
    const relief = fold * (2.14 * sin(4.028 * a + 3 * t) + 1.2 * cos(7.17 * a - 1.7 * t)) * west;
    const bulge = ear * bell(x - 1.541, 0.46) * lift(t, 0.31, 0.55, 0.757, 0.89);
    const z = cos(b),
      u = sin(b);
    const varX = (volume + relief) * west + bulge;
    const X = (W + varX) * u + part * root + shift * west + sway * turn;
    const B = C - (D + varX + depth * west) * z;
    const A =
      Y + up * root + turn * (apron * edge + slope * s + wave * (0.67 * sin(5 * a + 1) + 0.46 * sin(9 * a - 0.41)));
    const p = vec(X, A, B);
    const ny = max(-0.529 * ease(1610, 1431, Y), (Y - 1554) / 115);
    const n = unit(u, ny, -z)
      .lerp(radial(p), ease(1481, 1655, Y) * 0.77)
      .normalize();
    return { p, n };
  };
  const hem = (a) =>
    reach + 0.013 * cos(7 * a - 0.33) + 0.018 * cos(3.51 * a + 0.19) - 0.056 * ease(1.33, 2, abs(a));
  const under = (u, v, b) => {
    const a = (2 * u - 1) * span;
    const border = ease(span - 0.38, span, abs(a));
    const k = v * hem(a) + from * (1 - v);
    const { p, n } = chart(a, k),
      turn = ease(0.836, 1, v);
    const inward = b ? sin(PI * u) ** 0.329 * thickness : 0;
    p.addScaledVector(n, -0.11 - 7 * border - 7.7 * turn - inward);
    p.y += turn * inward * 0.61;
    return p;
  };
  const str = [];
  for (let i = 0; i < 22; i++) {
    const u = (i + 0.13 + rand() * 0.73) / 22,
      w = 0.006 + rand() * 0.007,
      d = rand() * 0.045 - 0.018;
    str.push(
      S(-0.073 - 0.081 * rand(), [
        [u, 0.03, w],
        [u + 0.43 * d, 0.306, w * 0.264],
        [u + d, 0.425 + rand() * 0.21, 0],
      ]),
    );
    str.push(
      S(-0.084 - 0.093 * rand(), [
        [u + d - 0.016, 0.494 + rand() * 0.16, 0],
        [u + 0.613 * d, 0.813, 0.31 * w],
        [u, 0.997, w],
      ]),
    );
  }
  h.surface(name + " bed", 62, 25, under, {
    back: 29,
    tension: 0.25,
    ink: {
      place,
      weight: 0.051,
      edge: 0.167,
      contrast: 0.302,
      rate: 0.883,
      shade,
      root: 0.061,
      end: 0.144,
      left: 0.071,
      right: 0.077,
      strokes: str,
    },
    align: (p, u, v, b, N) =>
      N.lerp(
        chart((2 * u - 1) * span, v * hem((2 * u - 1) * span)).n.multiplyScalar(b ? -1 : 1),
        0.698,
      ).normalize(),
  });
  const layer = (key, keys, z = {}) =>
    furl(h, name + " " + key, keys, chart, {
      m: 10,
      back: 5,
      n: 29,
      thickness: 0.199,
      limit: 7.86,
      lean: 0.06,
      edge: 0.786,
      align: 0.788,
      shine: 0.146,
      lines: 0.681,
      place,
      edges: 0.863,
      band: 1573,
      ...z,
      ink: {
        root: 0.161,
        end: 0.052,
        left: 0.057,
        right: 0.063,
        under: 0.236,
        edge: 0.391,
        rate,
        contrast: 0.293,
        weight: 0.392,
        ...z.ink,
      },
    });
  return { chart, layer };
}
export function looseNape(h) {
  const { layer } = veil(h, {
    sd: 53,
    part: 5,
    ear: 4.7,
    tilt: -0.033,
    volume: 0.826,
    reach: 0.841,
    apron: 16,
    wave: 5.1,
    fold: 0.522,
    slope: -5,
    span: 2.03,
    sweep: -0.137,
  });
  // From the occiput towards the ties. The tilt reverses on descent
  // under the ears and the two sides break at unequal heights.
  const pieces = [
    [-2.051, -1.819, -1.908, -1.761, 0.287, 0.397, 0.362, 0.931, 7.3, -0.03],
    [-1.396, -1.296, -1.435, -1.673, 0.412, 0.509, 0.311, 0.988, 7.76, -0.053],
    [-0.666, -0.682, -0.912, -1.284, 0.377, 0.451, 0.396, 0.953, 7.02, -0.036],
    [-0.236, -0.17, -0.404, -0.766, 0.461, 0.41, 0.38, 0.945, 7.81, 0.033],
    [0.151, 0.317, 0.076, -0.071, 0.458, 0.397, 0.296, 0.947, 8.43, -0.042],
    [0.834, 0.887, 0.751, 0.39, 0.463, 0.476, 0.462, 0.947, 8.81, -0.051],
    [1.433, 1.441, 1.321, 1.588, 0.419, 0.495, 0.353, 0.969, 8.63, 0.032],
    [1.829, 1.951, 1.823, 1.667, 0.301, 0.288, 0.343, 0.921, 8.52, 0.012],
  ];
  for (const [i, [A, B, C, D, w, t, s, e, z, lean]] of pieces.entries()) {
    const bias = i % 2 ? 0.133 : -0.085;
    layer(
      "fold " + i,
      [
        [A * 0.843, 0.053, w * 0.634, -3],
        [A, 0.228, w, 4.76],
        [B, 0.44, t, z - 1.16, bias],
        [mix(B, C, 0.619), 0.626, t * 0.94, z + 0.36, bias, lean * 0.66],
        [C, 0.755, s, z, bias, lean],
        [mix(C, D, 0.35), mix(0.753, e, 0.491), s * 0.611, z - 1.22, bias, lean * 0.8],
        [mix(C, D, 0.628), mix(0.754, e, 0.771), s * 0.252, z + 0.638, bias, lean * 0.36],
        [D, e, 0.003, 8.82],
      ],
      { m: 11, back: 5, n: 28, shine: 0.134 },
    );
  }
  for (const s of [-1, 1]) {
    // Blade pass over the side of the bob, a long hook beneath it.
    layer(
      "curl " + s,
      [
        [s * 1.844, 0.092, 0.162, -4],
        [s * 1.487, 0.311, 0.332, 6.2],
        [s * 1.414, 0.503, 0.277, 9.74],
        [s * 1.54, 0.64, 0.214, 11.6],
        [s * 1.772, 0.741, 0.119, 11.27],
        [s * 2.227, 0.804 + s * 0.016, 0.0017, 12.123],
      ],
      { shine: 0.173, ink: { weight: 0.341 } },
    );
    layer(
      "low hook " + s,
      [
        [s * 0.751, 0.331, 0.13, -6],
        [s * 1.096, 0.487, 0.27, 7.99],
        [s * 1.137, 0.627, 0.241, 11.1],
        [s * 1.078, 0.739, 0.139, 12.72],
        [s * 1.123, 0.818, 0.089, 14.07],
        [s * 1.326, 0.914 - s * 0.014, 0.0013, 16.2],
      ],
      { m: 6, n: 20, back: 3, ink: { weight: 0.312 } },
    );
  }
  layer(
    "neck trace",
    [
      [-0.131, 0.518, 0.081, -1],
      [-0.097, 0.651, 0.144, 7.7],
      [-0.117, 0.737, 0.165, 11.53],
      [-0.189, 0.841, 0.142, 13.27],
      [-0.358, 0.897, 0.076, 12.76],
      [-0.61, 0.924, 0.002, 13.92],
    ],
    { n: 20, m: 7, shine: 0.07, ink: { weight: 0.302 } },
  );
  layer(
    "back turn",
    [
      [0.192, 0.33, 0.193, -4],
      [0.497, 0.488, 0.239, 6.2],
      [0.573, 0.685, 0.214, 11.241],
      [0.491, 0.821, 0.171, 12.81],
      [0.31, 0.902, 0.107, 12.725],
      [0.031, 0.966, 0.002, 11.45],
    ],
    { n: 24, m: 8, shine: 0.107, ink: { weight: 0.366 } },
  );
  layer(
    "last loose strand",
    [
      [-0.861, 0.196, 0.131, -2.6],
      [-0.557, 0.332, 0.221, 5.9],
      [-0.364, 0.551, 0.197, 10.1],
      [-0.412, 0.681, 0.126, 11.63],
      [-0.592, 0.777, 0.059, 12.4],
      [-0.916, 0.835, 0.002, 12.91],
    ],
    { n: 22, m: 8, shine: 0.14 },
  );
}
