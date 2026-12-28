import { path, sin, cos, vec, unit, clamp, mix, max, abs, min, ease, lift, bell, PI } from "../shape.js";
import { furl, seed, stroke } from "./brush.js";
import { stroke as S } from "../color.js";
import { parting } from "./part.js";
import { cap } from "./head.js";
import { bobNape, temples } from "./nape.js";
import { whorl } from "./whorl.js";

// Short lengths are measured along a shared cut line, not from the
// root of each individual section. Use distinct shapes at the jaw,
// behind the ear and at the nape. Angles start at the back of the head.
export function salon(h, i, o = {}) {
  const {
    part = 0,
    w = 114,
    d = 125,
    z = -27,
    bottom = 1432,
    angle = 138,
    jaw = 0,
    ear = 0,
    under = 9,
    fold = 4,
    turn = 0,
    hook = 0,
    lean = 0,
    side = 0,
    kick = 0,
    rise = 0,
    step = 0,
    shape,
    front = 0,
  } = o;
  const rand = seed(i * 741 + 23),
    b = bottom;
  cap(h, { part, width: -3, height: -4, brow: i === 27 ? 29 : 4, seed: i });
  bobNape(h, { sd: i, lean: turn * 0.09 });
  temples(h, { subtle: 0.5 });
  // A short inner turn hugs the skull behind each ear when the longer
  // outer mass drapes away from the neck.
  for (const s of [-1, 1])
    stroke(
      h,
      "tuck at nape " + s,
      [
        [78, 1551, -96, 10, 6, 0.838, 0.191, -0.533],
        [87, 1527, -83, 23, 9, 0.866, 0.063, -0.532],
        [86, 1504, -80, 24, 11, 0.827, -0.171, -0.561],
        [78, 1480, -66, 20, 9, 0.813, -0.383, -0.442],
        [66, 1459, -47, 17, 7, 0.895, -0.491, -0.273],
        [53, 1446, -47, 11, 6, 0.843, -0.537, -0.227],
        [41, 1438, -49, 0.12, 0.09, 0.764, -0.642, -0.178],
      ],
      {
        mirror: s,
        m: 7,
        n: 17,
        shine: 0,
        ink: { static: true, shade: 0.083, edge: 0.216, weight: 0.206, contrast: 0.212 },
      },
    );
  const profile = path(
    shape || [
      [1671 + rise, 4, 5],
      [1661 + rise, 51, 55],
      [1625 + rise * 0.75, 90, 100],
      [1577, 106 + (w - 114) * 0.71, 117 + (d - 125) * 0.74],
      [mix(1577, b, 0.24), w - 1, d],
      [mix(1577, b, 0.49), w, d],
      [mix(1577, b, 0.732), w - 0.095 * under, d - 0.22 * under],
      [mix(1577, b, 0.901), w - 0.45 * under, d - 0.69 * under],
      [b, w - under, d - 1.12 * under],
    ],
  );
  const map = (q, t) => {
    const s = q < 0 ? -1 : 1,
      Q = abs(q),
      face = ease(83, 137, Q);
    const u = ease(0.37, 1, t),
      upper = ease(0.486, 0, t),
      upperBack = ease(0.72, 0.1, t);
    const body = lift(t, 0.25, 0.516, 0.84, 1.124);
    const [y0, rx, rz] = profile(t);
    const a0 =
      q +
      turn * lift(t, 0.01, 0.264, 0.79, 1.23) +
      s * hook * face * ease(0.602, 1, t) +
      s * side * lift(t, 0.2, 0.43, 0.79, 1.11);
    const a = (a0 * PI) / 180;
    const atEar = bell(Q - 99, 22),
      x = sin(a),
      c = cos(a);
    const wa = 1.87 * sin(a * 4.14 + u) * u + 0.672 * cos(a * 7.64) * u;
    const sweep = kick * lift(t, 0.55, 0.72, 0.89, 1.061) * atEar;
    const xx =
      x * (rx + sweep + wa + atEar * body * (1.577 + 1.434 * ease(0.49, 0.63, t))) + part * upper + lean * u;
    const yy = y0 + u * (jaw * face + ear * atEar + step * x + 1.132 * sin(5 * a + 0.287 * i));
    const zz =
      z - (rz + wa + front * face * body) * c + fold * (1 - 0.691 * face) * ease(0.63, 1, t) + 1.7 * upperBack;
    const bevel = o.bevel || 0;
    const p = vec(xx - x * bevel * ease(0.75, 1, t) * face, yy, zz - ease(0.71, 1, t) * bevel * 0.614 * face);
    const tilt =
      clamp((yy - 1554) * 0.0087, 0, 1) * ease(0.53, 0.023, t) +
      0.29 * ease(0.451, 0.191, t) -
      min(0.595, under * 0.024) * ease(0.644, 1, t);
    return { p, n: unit(x, tilt, -c * 0.991) };
  };
  const span = angle - 0.77;
  // Keep the underside connected to the outside layers. Leave a
  // slightly longer, softly broken edge at the back of each panel.
  const lining = [];
  for (let j = 1; j < 14; j++) {
    const u = j / 14 + 0.011 * sin(j * 3.92);
    lining.push(
      S(-0.241, [
        [u + 0.015, 0.575, 0.001],
        [u, 0.799, 0.004],
        [u - 0.011, 0.926, 0.006],
        [u - 0.025, 0.999, 0.012],
      ]),
    );
  }
  h.surface(
    "bob lining",
    66,
    24,
    (u, v, inside) => {
      const q = (2 * u - 1) * span;
      const a = abs(q);
      const t =
        v *
          (0.926 -
            0.059 * ease(angle - 31, angle, a) +
            0.005 * ease(72, 0, a) +
            0.012 * sin(0.211 * q) +
            0.015 * cos(0.353 * q)) +
        0.007;
      const { p, n } = map(q, t);
      const turnIn = (3.3 + 1.59 * sin(0.267 * q + v)) * ease(0.811, 1, v) + 5.33 * ease(span - 14, span, a);
      p.addScaledVector(
        n,
        -1.55 -
          turnIn -
          (inside
            ? (6.55 + 1.34 * cos(0.277 * q + v)) * sin(u * PI) ** 0.24 * ease(1, 0.931, v) * ease(0, 0.053, v)
            : 0),
      );
      return p;
    },
    {
      cap: false,
      back: 66,
      tension: 0.12,
      ink: {
        static: true,
        shade: 0.087,
        edge: 0.118,
        root: 0.11,
        weight: 0.109,
        under: 0.307,
        contrast: 0.278,
        lining,
        strokes: lining,
      },
      align: (p, u, v, b, N) =>
        N.lerp(map((2 * u - 1) * span, 0.94 * v).n.multiplyScalar(b ? -1 : 1), 0.714).normalize(),
    },
  );
  // Each broad sheet shares its breast and rim normals with the other
  // sections. Only the final 25% forks, wraps or recedes.
  const layer = (name, keys, opts = {}) => {
    const { fine = false, low = false, light = 0.211, strokes = [], width, ink = {}, ...extra } = opts;
    const m = width ?? (fine ? 6 : 12);
    return furl(h, "salon " + name, keys, map, {
      m,
      n: fine ? 20 : 28,
      back: fine ? 3 : 6,
      reverse: false,
      align: 0.831,
      edge: 0.851,
      limit: fine ? 3.623 : 5.79,
      under: 1.067,
      thickness: fine ? 0.21 : 0.185,
      soft: 0.576,
      full: !fine,
      shine: low ? 0.062 : light,
      lines: fine ? 0.714 : 0.897,
      ratePath: 0.106,
      ink: {
        fitted: true,
        stretch: 0.851,
        rate: fine ? 1 : 1.36,
        edge: fine ? 0.358 : 0.303,
        weight: fine ? 0.323 : 0.342,
        contrast: fine ? 0.29 : 0.261,
        shade: low ? 0.103 : 0.014,
        root: 0.105,
        end: fine ? 0.066 : 0.047,
        under: 0.37,
        left: 0.038,
        right: 0.054,
        ...(strokes.length ? { strokes } : {}),
        ...ink,
      },
      ...extra,
    });
  };
  const base = (edges, locks = []) => {
    for (let j = 1; j < edges.length; j++) {
      const an = edges[j - 1],
        bn = edges[j],
        W = (bn - an) * 0.5,
        c = (an + bn) * 0.5;

      const [end = 1, lip = 0.39, curve = 0, turn = 0, lean = 0, body = 7.4, fold = 0, tip = 0, roll = 0] =
        locks[j - 1] || [];
      const k = rand() - 0.37,
        p = body,
        E = W * lip;
      // Keep edges close almost to the end on blunt cuts. A narrower
      // opening leads to a higher, softer dart instead of a gap.
      const C = curve * 0.83 + c,
        t = end - 0.0024;
      const w0 = t - 0.232;
      const scallop = lip > 0.6 ? 0.651 : 0.273;
      const skew = (rand() - 0.5) * 0.131;
      const marks = [
        S(-0.226, [
          [0.376 + skew, 0.937, 0.001],
          [0.346, 0.978, 0.005],
          [0.337, 0.997, 0.015],
        ]),
        S(-0.159, [
          [0.21, 0.37, 0.0],
          [0.18, 0.616, 0.009],
          [0.13, 0.813, 0.013],
          [0.07, 1, 0.017],
        ]),
        S(-0.113, [
          [0.856, 0.073, 0.016],
          [0.904, 0.31, 0.007],
          [0.897, 0.544, 0],
        ]),
      ];
      if (j % 2)
        marks.push(
          S(-0.213, [
            [0.7765, 0.545, 0],
            [0.813, 0.714, 0.006],
            [0.886, 0.847, 0.019],
            [0.908, 0.958, 0.001],
          ]),
        );
      layer(
        "panel " + j,
        [
          [c * 0.849, 0.087, W * 0.784, -8],
          [c + turn * 0.32, 0.2, W * 1.069, 1.55],
          [c + turn * 0.61, 0.334, W * 1.168, p * 0.71],
          [c + turn * 0.865, 0.491, W * 1.122, p, k * 0.139],
          [c + turn * 0.793, 0.641, W * 1.118, p + 0.44, k * 0.113, 0.25 * lean],
          [c + 0.58 * turn + 0.04 * curve, w0, W * 1.109, p + 0.74 + roll, k * 0.113, 0.56 * lean],
          [c + 0.27 * turn + 0.22 * curve, t - 0.116, W * 1.077, p + 0.79 + roll, 0.096 * k, 0.73 * lean],
          [
            c + 0.557 * curve,
            t - 0.048,
            W * (0.773 + 0.234 * lip),
            p + 0.56 + tip,
            0.012,
            0.863 * lean,
            0.011 * scallop,
          ],
          [C, t - 0.009, max(E, 0.213 * W + 0.766 * E), p - 0.17 + tip, 0.018, lean, 0.01 * scallop],
          [c + curve, t, max(0.006, E), p - 1.32 + tip, 0.031, lean, fold],
        ],
        { light: 0.242 + rand() * 0.066, strokes: marks, ink: { edge: 0.343, contrast: 0.256 } },
      );
    }
  };
  const arc = (s, n, keys, opts = {}) =>
    layer(
      n + " " + s,
      keys.map(([q, t, w, d, a = 0, l = 0, k = 0]) => [s * q, t, w, d, a * s, s * l, k]),
      opts,
    );
  return { map, base, layer, arc };
}
export function salonCrown(
  h,
  i,
  {
    x = 0,
    z = -51,
    twist = 17,
    centre = 0,
    bow = 3,
    vol = 0.25,
    soft = 0.76,
    fork = 0.78,
    reach = 1,
    split = false,
    fan,
  } = {},
) {
  const r = whorl({
    x,
    z,
    twist,
    dark: 0.817,
    depth: 0.794,
    core: 0.74,
    fan: fan || [
      [59, 0.176, 106, 0.981],
      [106, 0.27, 115, 0.625],
      [153, 0.128, 108, 0.77],
      [193, -0.036, 107, 0.676],
      [232, -0.121, 86, 0.791],
      [302, -0.077, 92, 0.804],
    ],
  });
  const end = split ? 62 : 32;
  const height = (Z) => mix(x, centre, ease(z - 9, 57, Z)) + bow * sin((Z - z) * 0.034);
  const darts = split
    ? [
        [1, z + 8, 0.26, -0.001, 101, 0.74],
        [-1, z + 11, 0.113, 0.00167, 87, 0.808],
        [1, z + 34, 0.58, -0.0016, 100, 0.682],
        [-1, z + 51, 0.63, -0.00104, 93, 0.784],
        [1, z + 76, 0.83, -0.0026, 72, 0.631],
      ]
    : [
        [1, z + 6, 0.561, -0.00116, 99, 0.664],
        [-1, z + 11, 0.288, 0.0021, 90, 0.778],
        [-1, z + 27, 1.26, -0.00133, 61, 0.72],
        [1, z + 24, 0.978, 0.0034, 66, 0.686],
      ];
  const flow = (X, Z) => {
    let { t, d } = r(X, Z);
    const f = lift(Z, z - 8, z + 13, end - 26, end) * reach,
      x0 = X - height(Z);
    t += f * (0.149 * bell(x0, 3.9) + 0.208 * ease(1.174, 0.14, abs(x0 + 0.483 * sin(Z * 0.221))));
    d += f * (3.667 * bell(x0, 3.921) - 1.287 * bell(abs(x0) - 10.11, 10.191));
    for (const [s, a, b, c, len, z0] of darts) {
      const p = s * (X - height(a));
      if (p < 0 || p > len) continue;
      const v = Z - a - p * (b + c * p) + 1.26 * sin(p * 0.076 + 0.82);
      const q = fork * lift(p, -1, 6, len * 0.39, len) * z0;
      t += q * (0.109 * bell(v, 4.8) + 0.289 * ease(1.36, 0.19, abs(v)) + 0.146 * bell(v + 2, 2.19));
      d += q * (3.61 * bell(v, 4.21) - 1.4 * bell(v + 6.99, 6.77));
    }
    return { d: d * soft, t: min(0.567, t * 0.894) };
  };
  parting(h, { sd: i, x, z, vol, flow, blend: 1, power: 0.974, style: "fringe" });
}
