import { vec, unit, radial, path, ease, PI, sin, cos, abs, lift, mix, min, max, sqrt } from "../shape.js";
import { stroke as S } from "../color.js";
import { furl, seed, relief } from "./brush.js";
import { nape } from "../flow/nape.js";

// Cross sections. The edge turns under an ear, then sweeps away from
// the shoulder. The increasing width below it is independent of curl.
const basic = [
  [1667, 18, -50, -19, 0, 1.8],
  [1661, 49, -90, -13, 0, 1.87],
  [1634, 84, -126, -2, 0, 1.87],
  [1595, 103, -148, 3, 0, 1.83],
  [1548, 108, -152, 4, 0, 1.82],
  [1504, 111, -148, -25, 0, 1.664],
  [1456, 114, -144, -62, 0, 1.378],
  [1410, 120, -149, -98, 0, 1.055],
  [1360, 128, -154, -119, 0, 0.759],
];
export function train(h, o = {}) {
  const {
    name = "fall",
    sd = 79,
    flow = 0,
    width = 1,
    swirl = 0,
    blunt = 0.2,
    tip = 1000,
    lean = 0,
    base = 0.728,
    extra = [],
    body = 0.41,
  } = o;
  const r = seed(sd),
    layers = extra.length
      ? extra
      : [
          [1285, 134, -158, -127, 1, 0.54],
          [1170, 146, -158, -134, 5, 0.47],
          [tip + 57, 150, -150, -116, 13, 0.47],
          [tip, 149, -123, -94, 19, 0.61],
        ];
  const stations = o.rows || [...basic, ...layers],
    H = path(stations);

  const domain = (q, t) => {
    const [y, w, z, k, d, a] = H(t);
    const top = ease(0.59, 0, t),
      hold = ease(1450, 1270, y);
    const l = q + swirl * top * lift(t, 0, 0.19, 0.32, 0.62) + flow * 0.024 * sin(t * 9 + q * 2.6);
    const x = (w * width * sin(a * l)) / sin(min(a, PI / 2)) + d + lean * hold;
    const turn = (1 - cos(a * l)) / (1 - cos(a));
    const Z = z + turn * (k - z);
    const f = lift(t, 0.046, 0.275, 0.78, 1);
    const Y =
      y +
      (o.part ?? 0) * top * 0.25 * q +
      f * (1.5 * sin(PI * l * 2) + 2.6 * l) -
      hold * (o.fan ?? 0) * (1 - l * l);
    const p = vec(x, Y, Z);
    const normal = unit(sin(a * l) * (1 - 0.29 * hold), max(0, (y - 1550) / 105), -cos(a * l) - 0.16 * hold);
    const n = radial(p)
      .lerp(normal, ease(1658, 1587, y))
      .normalize();
    const raised = f * (0.916 * sin(19 * l + 2 * t) + 0.49 * cos(37 * l) + 0.71 * sin(7 * l - 3 * t));
    p.addScaledVector(n, raised);
    return { p, n };
  };
  const marks0 = [];
  for (let x = 0.021; x < 1; x += 0.031 + r() * 0.043) {
    const b = 0.025 * (r() - 0.5),
      w = 0.012 + 0.018 * r();
    marks0.push(
      S(-0.127 - r() * 0.115, [
        [x, 0.016, w],
        [x + b, 0.31, w * 0.23],
        [x + b * 1.24, 0.41 + 0.29 * r(), 0],
      ]),
    );
    if (r() < 0.65)
      marks0.push(
        S(-0.09 - r() * 0.115, [
          [x, 0.367 + r() * 0.24, 0],
          [x - b, 0.73, 0.004],
          [x - 2 * b, 0.972, w],
        ]),
      );
  }
  const N = stations.length - 1;
  const bend = body;
  const E = (q) => base + (1 - 0.71 * abs(q)) * bend * 0.151 + 0.038 * cos(q * 10 + 2) + 0.018 * sin(17 * q);
  // The hidden return surface reveals the root at the nape and then
  // disappears into the curtain before the ends separate.
  const curtain = h.surface(
    name + " bed",
    42,
    25,
    (u, v, b) => {
      const q = u * 2 - 1,
        stop = E(q),
        t = v * stop;
      const { p, n } = domain(q, t);
      const depth =
        (8 + lift(t, 2 / N, 5 / N, 6 / N, 8.3 / N) * 23 + 5 * ease(0.29, 0.62, t)) * sqrt(max(0, 1 - q ** 8));
      if (b) p.addScaledVector(n, -depth);
      return p;
    },
    {
      back: 24,
      cap: false,
      tension: 0.21,
      align: (p, u, v, b, N) => {
        const q = u * 2 - 1,
          dir = domain(q, E(q) * v).n;
        if (b) dir.negate();
        return N.lerp(dir, 0.72).normalize();
      },
      ink: {
        root: 0.227,
        place: "back",
        end: 0.2,
        rate: 0.84,
        shade: 0.084,
        left: 0.113,
        right: 0.121,
        weight: 0.25,
        contrast: 0.35,
        edge: 0.373,
        back: 0.59,
        under: 0.32,
        cast: (u, v) => 0.035 * sin(u * 33 + 0.54 * v) + 0.058 * lift(v, 0.36, 0.59, 0.79, 0.94),
        strokes: marks0,
      },
    },
  );
  if (o.nape !== false) nape(h);
  const lock = (label, keys, o = {}) =>
    furl(h, name + " " + label, keys, domain, {
      place: "back",
      n: Math.max(22, keys.length * 3),
      m: 8,
      back: 4,
      align: 0.737,
      thickness: 0.27,
      limit: 11,
      edges: 0.71,
      shine: 0.234,
      full: true,
      ink: { end: 0.066, edge: 0.411, root: 0.213 },
      ...o,
    });
  for (const [j, s] of [-1, 1].entries()) {
    const e = (o.edges ?? [0.971, 0.928])[j];
    lock(
      "edge" + s,
      [
        [0.636 * s, 0, 0.24, -9],
        [0.687 * s, 0.118, 0.292, 5],
        [0.694 * s, 2.8 / N, 0.319, 7.9],
        [0.762 * s, 4.14 / N, 0.27, 8.6],
        [0.812 * s, 5.72 / N, 0.212, 9],
        [0.849 * s, 6.86 / N, 0.184, 8.4],
        [s * 0.857, mix(7 / N, e, 0.287), 0.194, 9.3],
        [s * (0.89 + 0.081 * flow), mix(7 / N, e, 0.64), 0.186, 7.4],
        [s * (0.92 + 0.098 * flow), e - 0.052, 0.105, 4.6],
        [s * (0.85 + 0.14 * flow), e, 0.002 + blunt * 0.07, 1.8],
      ],
      { m: 9, n: 32, ink: { edge: 0.52, right: 0.092, left: 0.086, end: 0.043 } },
    );
    lock(
      "underrun" + s,
      [
        [s * 0.803, 4.1 / N, 0.061, -8],
        [s * 0.842, 5.46 / N, 0.087, -3.123],
        [s * 0.875, 6.61 / N, 0.105, 1.584],
        [s * 0.906, mix(7 / N, e, 0.3), 0.144, 0.76],
        [s * (0.966 + 0.052 * flow), mix(7 / N, e, 0.53), 0.12, -1.9],
        [s * (0.95 + 0.12 * flow), e - 0.12, 0.091, -5.87],
        [s * (0.84 + 0.21 * flow), e - 0.022, 0.004, -9],
      ],
      { m: 6, n: 23, shine: 0, ink: { shade: 0.167, edge: 0.42 } },
    );
  }
  return { domain, lock, curtain, N };
}
export function wearLong(h, o = {}) {
  const { domain, lock, N } = train(h, o);
  const { sd = 87, flow = 0, blunt = 0.19, sweep = 0 } = o;
  const r = seed(sd + 112);
  const tips = o.tips ?? [-0.783, -0.496, -0.086, 0.212, 0.559, 0.878];
  const ends = o.ends ?? [0.893, 0.971, 1, 0.939, 0.976, 0.884];
  const origin = [-0.669, -0.45, -0.261, 0.123, 0.412, 0.63];
  for (let j = 0; j < tips.length; j++) {
    const q = tips[j],
      f = ends[j],
      l = origin[j],
      s = l < 0 ? -1 : 1;
    const w = [0.212, 0.232, 0.259, 0.314, 0.236, 0.18][j],
      h0 = j % 2 === 0;

    const center = l + 0.052 * sin(j * 3.6) + s * 0.035;
    const bend = sweep * 0.08;
    const hem = o.hem,
      foot = hem ? hem[j] : 0.0;
    const mid = mix(q, center, 0.46);

    const first = s * 0.02 + center * 0.86;
    const height = (h0 ? 14.3 : 10.1) + 2.4 * r();
    const tail = mix(6.6 / N, f, 0.68);
    const start = 1 / N;
    const a = 0.047 * r();
    lock(
      "plume" + j,
      [
        [first * 0.68 + bend * 1.49, start * 0.31 + a, w * 0.71, -4],
        [first + bend * 1.8, 1.27 / N + a * 0.31, w * 1.04, 4.32],
        [l * 0.962 + bend * 0.59, 2.66 / N, w * 1.13, 9.371 - 1.97 * r()],
        [center - bend * 0.29, 4.25 / N, w * 1.17, height * 0.73, -0.06 * s],
        [center - bend * 0.63, 5.69 / N, w * 0.993, height * 0.86, 0.09 * s],
        [mid - bend * 0.7, 6.8 / N, w * 1.074, height + 0.86 * s],
        [mid - bend + 0.053 * flow * s, mix(6.8 / N, f, 0.384), w * 1.067, height - 0.9 + 0.8 * s, 0.097 * s],
        [q - bend * 0.65 + 0.048 * flow * s, tail, w * 0.907, height - 3.7, 0.147 * s],
        ...(hem
          ? [
              [q + 0.027 * flow * s, f - 0.04, w * 0.864, height - 5.3, 0.085 * s],
              [q + foot * 0.76, f - 0.017, w * 0.645, height - 6.07, 0.26 * s, -0.003 * s, 0.004],
              [q + foot, f, w * (0.47 + 0.06 * blunt), height - 7.66, 0.074, -0.004 * s, 0.001],
            ]
          : [
              [q + 0.027 * flow * s, f - 0.049, w * (0.475 + 0.22 * blunt), height - 5.7, 0.15 * s],
              [
                q + (j - 2.5) * 0.019 + flow * 0.057 * s,
                f,
                w * (0.005 + 0.305 * blunt),
                height - 7.66,
                0,
                -0.012 * s,
                0.003,
              ],
            ]),
      ],
      {
        m: j === 2 || j === 3 ? 10 : 8,
        n: 36,
        limit: 10.73,
        thickness: 0.215,
        edges: 0.69,
        shine: j % 3 === 1 ? 0.168 : 0.274,
        ink: { rate: 0.92, end: 0.043, edge: 0.437, weight: 0.35, left: 0.069, right: 0.079, contrast: 0.33 },
      },
    );
    if (hem) {
      const side = j % 2 ? 1 : -1;
      lock(
        "inlay" + j,
        [
          [mid - bend + 0.023 * side, 0.431, 0.015, height - 8.41],
          [q * 0.5 + mid * 0.5 + 0.021 * side, 0.618, 0.032, height - 1.76],
          [q + 0.079 * side, 0.784, 0.047, height + 1.77],
          [q + 0.094 * side, f - 0.084, 0.048, height - 0.71],
          [q + 0.095 * side + foot * 0.3, f - 0.033, 0.032, height - 2.46],
          [q + 0.092 * side + foot * 0.9, f + 0.004, 0.018, height - 4.35],
          [q + 0.085 * side + foot * 1.23, min(1, f + 0.014), 0.001, height - 5.16],
        ],
        {
          m: 5,
          n: 18,
          back: 3,
          edge: 0.726,
          shine: 0,
          lines: 0.54,
          ink: {
            weight: 0.197,
            edge: (t) => 0.263 * ease(0.216, 0.761, t),
            left: 0.04,
            right: 0.034,
            contrast: 0.204,
            root: 0.01,
          },
        },
      );
    }
    if ([1, 2, 4].includes(j)) {
      relief(
        h,
        "plume pen" + j,
        (o.name ?? "fall") + " plume" + j,
        [
          [0.72, 0.165, -3, 4.4, 2],
          [0.728, 0.314, 1.7, 6.11, 3.7],
          [0.685, 0.42, 3.76, 6.4, 3.8],
          [0.611, 0.585, 4.18, 5.82, 3.35],
          [0.603, 0.713, 3.88, 5, 3],
          [0.665, 0.856, 2.17, 2.91, 1.5],
          [0.732, 0.948, -0.94, 0.055, 0.03],
        ],
        { n: 20, ink: { weight: 0.235, edge: 0.266, contrast: 0.193 } },
      );
    }
  }
  // Break the hard outer boundary with a single finer contour on each side.
  for (const side of [-1, 1]) {
    const end = side < 0 ? 0.843 : 0.914,
      d = 0.04 * flow;
    lock(
      "outside gliss" + side,
      [
        [0.82 * side, 3.4 / N, 0.034, -1],
        [0.935 * side, 4.61 / N, 0.036, 2.4],
        [0.977 * side, 5.56 / N, 0.031, 5.49],
        [1.004 * side, 6.68 / N, 0.027, 6.97],
        [(1.045 + d) * side, mix(7 / N, end, 0.381), 0.027, 6.43],
        [(1.097 + d) * side, end - 0.067, 0.02, 4.38],
        [(0.972 + d * 3) * side, end, 0.001, 0.11],
      ],
      { m: 4, n: 23, back: 2, shine: 0.21, edges: 0.39, lines: 0.42, ink: { edge: 0.48 } },
    );
  }
  return { domain, lock, N };
}
