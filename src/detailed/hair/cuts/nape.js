import { vec, unit, path, ease, PI, sin, cos, abs, bell, lift, mix, min } from "../shape.js";
import { stroke as S } from "../color.js";
import { furl, seed, stroke } from "./brush.js";

// Short undercut hugging the line from the mastoid to the neck.
// Every section turns into the neck, with feathered tips on top.
export function taper(h, o = {}) {
  const { name = "neck", sd = 21, extra = 0, swirl = 0, span = 1, tip = 0.72, layer = 1, vol = 0 } = o;
  const r = seed(sd);
  const cross = path([
    [1493, 81, -114, -39],
    [1475, 87, -126, -30],
    [1450, 83, -115, -26],
    [1431, 72, -103, -18],
    [1420, 62, -91, -14],
    [1413, 54, -80, -8],
    [1404, 48, -67, -4],
  ]);
  const chart = (q, t) => {
    const [Y, X, Z, H] = cross(t);
    const bend = lift(t, 0.0, 0.24, 0.88, 1.21);
    const a = 1.301 * q * span;
    const y = Y + (extra + 14 * abs(q) ** 1.58 + 1.34 * sin(q * 21) + 0.86 * cos(q * 12)) * ease(0.14, 1, t);
    const x = (X * sin(a)) / 0.968 + swirl * bend * (1 - 0.8 * q * q);
    const z = Z + ((H - Z) * (1 - cos(a))) / 0.734 - vol * bend + 1.06 * cos(31 * q + 2.12 * t) * bend;
    return { p: vec(x, y, z), n: unit(sin(a), -0.236 - 0.648 * ease(0.36, 1, t), -cos(a)) };
  };
  const strokes = [];
  for (let j = 0; j < 16; j++) {
    const a = (j + r()) / 16,
      d = 0.054 * (r() - 0.5);
    strokes.push(
      S(-0.17 - r() * 0.123, [
        [a, 0.07, 0.031],
        [a + d, 0.58, 0.01],
        [a + 2 * d, 0.917, 0],
      ]),
    );
  }
  h.surface(
    name + " underside",
    34,
    11,
    (u, v, b) => {
      const q = 2 * u - 1,
        t = v * 0.96;
      const p = chart(q, t);
      const d = lift(t, -0.017, 0.216, 0.82, 1);
      if (b) {
        p.p.z += 20 * d * (1 - q * q);
        p.p.y += 11 * d * (1 - q * q);
      }
      return p.p;
    },
    {
      back: 18,
      tension: 0.24,
      cap: true,
      ink: { place: "head", static: true, shade: 0.113, weight: 0.28, edge: 0.29, strokes, end: 0.14, root: 0.22 },
      align: (p, u, v, b, N) => N.lerp(chart(2 * u - 1, v).n.multiplyScalar(b ? -1 : 1), 0.769).normalize(),
    },
  );
  if (!layer) return;
  const slots = [-0.927, -0.695, -0.33, -0.154, 0.17, 0.523, 0.72, 0.925];
  for (let j = 0; j < 7; j++) {
    const x = (slots[j] + slots[j + 1]) * 0.5,
      w = (slots[j + 1] - slots[j]) * 0.5;
    const d = x * 0.144 + 0.057 * (r() - 0.5);
    const e = tip + 0.144 * r() - 0.041 * abs(x);
    const f = 4 + r() * 6;
    furl(
      h,
      name + " undercut " + j,
      [
        [x + d, 0.02, w * 0.42, -4],
        [x + d, 0.292, w * 1.4, f * 0.6],
        [x + d * 0.371, 0.484, w * 1.34, f],
        [x - d * 0.07, mix(0.491, e, 0.583), w * 0.839, f * 0.923],
        [x - d * 0.25, e - 0.065, w * 0.46, f * 0.694],
        [x - d * 0.45, e, 0.001, f * 0.46],
      ],
      chart,
      {
        m: 6,
        n: 13,
        back: 3,
        limit: 5,
        thickness: 0.31,
        shine: 0,
        ink: { static: true, edge: 0.328, weight: 0.33, shade: 0.07 },
      },
    );
  }
}

// A hairline that turns over the helix. The top lip feeds the main
// comb. The lower, thinner one follows the skin in front of the ear.
export function temples(h, { name = "roots", tidy = 0.6, extra = 0, subtle = 0, pulled = false } = {}) {
  for (let s of [-1, 1]) {
    stroke(
      h,
      name + " bridge " + s,
      [
        [65, 1592, 18, 10, 5, 0.74, 0.382, 0.525],
        [93, 1570, 19, 24, 10, 0.918, 0.19, 0.351],
        [100, 1547, 8, 22, 9, 0.984, 0.16, 0.22],
        [98, 1526, -1, 20, 8, 0.992, 0.034, 0.14],
        [95, 1513, -6, 15, 7, 0.994, -0.04, 0.126],
        [91, 1496, -9, 9, 5, 0.976, -0.16, 0.142],
        [84, 1484, -13, 0.13, 0.093, 0.952, -0.2, 0.147],
      ],
      {
        mirror: s,
        m: 7,
        n: 17,
        shine: 0.112,
        edges: 0.7,
        ink: { static: true, shade: 0.09, weight: 0.242, edge: 0.29, contrast: 0.24 },
      },
    );
    stroke(
      h,
      name + " catch " + s,
      [
        [92, 1565, 15, 7, 4, 0.947, 0.18, 0.416],
        [103, 1552, -8, 19, 8, 0.983, 0.145, 0.206],
        [105, 1544, -29, 18, 8, 0.956, 0.23, -0.098],
        [102, 1540, -51, 16, 7, 0.956, 0.231, -0.327],
        [91, 1532, -70, 11, 5, 0.875, 0.25, -0.506],
        [86, 1518, -82, 0.14, 0.08, 0.846, 0.23, -0.572],
      ],
      {
        mirror: s,
        m: 6,
        n: 17,
        shine: 0.086,
        edges: 0.53,
        ink: { static: true, shade: 0.074, weight: 0.219, edge: 0.282, contrast: 0.22 },
      },
    );
    stroke(
      h,
      name + " turn " + s,
      [
        [96, 1541, -57, 6, 4, 0.939, 0.24, -0.426],
        [94, 1512, -63, 19, 8, 0.918, 0.06, -0.447],
        [87, 1487, -61, 15, 7, 0.92, -0.186, -0.461],
        [69, 1468, -56, 13, 6, 0.913, -0.321, -0.404],
        ...(pulled
          ? [
              [61, 1458, -58, 9, 4, 0.865, -0.474, -0.28],
              [51, 1452, -62, 5, 3, 0.836, -0.575, -0.16],
              [43, 1449, -63, 0.1, 0.05, 0.788, -0.587, -0.189],
            ]
          : [
              [58, 1457, -52, 11, 5, 0.865, -0.474, -0.28],
              [48, 1441, -45, 6, 4, 0.836, -0.575, -0.16],
              [39, 1435, -43, 0.1, 0.05, 0.788, -0.587, -0.189],
            ]),
      ],
      {
        mirror: s,
        m: 6,
        n: 16,
        shine: 0,
        edges: 0.55,
        ink: { static: true, shade: 0.087, edge: 0.288, contrast: 0.24 },
      },
    );
  }
}
// Keep the layered sweep clear of the ear itself. Covering styles
// deliberately ignore this inset.
export function ears(h, from = 0) {
  for (let k = from; k < h.parts.length; k++) {
    const el = h.parts[k],
      p = h.pos;
    const { start, stride, length } = el;
    if (el.name.includes("bridge") || el.name.includes("turn ")) continue;
    for (let j = start; j < start + stride * length; j += 3) {
      const x = abs(p[j]),
        y = p[j + 1],
        z = p[j + 2];
      if (z < -80 || z > 5 || y > 1551 || y < 1454 || x < 85) continue;
      const u = lift(z, -78, -44, -24, 1) * lift(y, 1454, 1478, 1516, 1548);
      const cord = 88.9 + 2.96 * ease(1480, 1530, y);
      p[j] = Math.sign(p[j]) * mix(x, min(x, cord + (x - cord) * 0.195), u);
    }
    if (!el.ink.static) el.ink.fitted = true;
  }
}

// The underside of a tied style grows upward. Its contour has a soft
// central dip and two small points, then turns into the gathered shell.
export function gatheredNape(h, { sd = 4, lean = 0, flush = false } = {}) {
  const r = seed(sd + 135);
  const curve = path([
    [1410, 40, -44, -12],
    [1415, 53, -66, -16],
    [1427, 63, -87, -25],
    [1447, 78, -108, -38],
    [1476, 86, -118, -51],
    [1500, 80, -108, -65],
  ]);
  const chart = (q, v) => {
    const [Y, X, Z, H] = curve(v),
      a = q * 1.256;
    const softness = lift(v, 0, 0.141, 0.348, 0.637);
    const dip =
      4.45 * bell(q - 0.42, 0.12) +
      8.21 * bell(q + 0.08, 0.085) +
      3.86 * bell(q + 0.591, 0.061) +
      2.93 * bell(q + 0.316, 0.115);
    const x = sin(a) * X * (flush ? 1.072 - 0.153 * ease(0.733, 1, abs(q)) : 1.051) + lean * softness;
    const y = Y + ((flush ? 23 : 30) * abs(q) ** 1.42 + 1.16 * sin(19 * q)) * ease(1, 0.312, v) - dip * softness;
    const z = Z + ((H - Z) * (1 - cos(a))) / 0.691 + 0.87 * cos(q * 26) * softness + dip * 0.35 * softness;
    return {
      p: vec(x, y, z + (flush ? 3 * bell(q, 0.58) - 4.6 * ease(0.826, 1, abs(q)) : 0)),
      n: unit(sin(a), -0.796 + 0.56 * v, -cos(a)),
    };
  };
  const strokes = [];
  for (let j = 0; j < 27; j++) {
    const u = (j + r()) / 27,
      d = (0.5 - r()) * 0.12,
      w = 0.013 * r() + 0.007;
    strokes.push(
      S((flush ? 0.39 : 1) * (-0.176 - r() * 0.133), [
        [u, 0.14, w],
        [u + d * 0.23, 0.35, 0.43 * w],
        [u + d, 0.63 + r() * 0.21, 0.0004],
      ]),
    );
  }
  h.surface(
    "nape upsweep",
    48,
    13,
    (u, v, b) => {
      let { p, n } = chart(1 - u * 2, v);
      if (b) p.addScaledVector(n, -13 * lift(v, -0.03, 0.16, 0.83, 1.04) * sin(u * PI));
      return p;
    },
    {
      back: 22,
      tension: 0.33,
      ink: {
        place: "head",
        static: true,
        contrast: 0.32,
        shade: 0.061,
        weight: 0.24,
        edge: 0.268,
        strokes,
        end: 0.12,
        root: 0.16,
      },
      align: (p, u, v, b, N) => N.lerp(chart(1 - u * 2, v).n.multiplyScalar(b ? -1 : 1), 0.774).normalize(),
    },
  );
  if (flush) return;
  for (let j = 0; j < 6; j++) {
    const u = -0.83 + j * 0.329,
      d = -u * 0.24 + 0.121 * (r() - 0.5),
      w = 0.143 + 0.102 * r();
    furl(
      h,
      "nape flick " + j,
      [
        [u, 0.129, 0.003, -3],
        [u + d * 0.16, 0.263, w * 0.46, 2.24],
        [u + d * 0.41, 0.438, w * 0.912, 3.2],
        [u + d * 0.75, 0.619, w * 1.132, 1.52],
        [u + d, 0.831, w * 0.56, -4.2],
      ],
      chart,
      {
        m: 5,
        n: 11,
        reverse: true,
        back: 3,
        limit: 4,
        thickness: 0.21,
        shine: 0,
        ink: { static: true, edge: 0.23, contrast: 0.223, shade: 0.039 },
      },
    );
  }
}
// The visible undercut of a bob has an ascending hairline. Use the
// mastoid and the hairline as endpoints instead of a cylinder around
// the neck. Finer tapered locks slant up into the weight line.
export function bobNape(h, { sd = 2, lean = 0, soft = 0 } = {}) {
  const r = seed(72 + sd);
  const ring = path([
    [1435, 38, -73, -39],
    [1438, 45, -84, -40],
    [1449, 56, -99, -43],
    [1473, 76, -121, -48],
    [1499, 88, -132, -47],
    [1539, 86, -116, -52],
  ]);
  const comb = (q, v) => {
    const [y, w, z, side] = ring(v);
    const high = ease(0.63, 0, v),
      move = ease(0.13, 0.71, v);
    const a = 1.251 * q + lean * move * 0.052;
    const dart = 4.45 * bell(q - 0.47, 0.11) + 3.8 * bell(q + 0.29, 0.082) + 1.95 * bell(q - 0.073, 0.099);
    const x = w * sin(a) * 1.054;
    const b = high * (12.3 * q * q + 0.746 * sin(27 * q + sd) - dart);
    const p = vec(
      x,
      y + b - ease(0.1, 0.44, v) * 3.5,
      z + ((side - z) * (1 - cos(a))) / 0.684 + 2.54 * ease(0.1, 0, v),
    );
    const n = unit(sin(a), -0.47 + 0.21 * move, -cos(a));
    if (v < 0.038) p.addScaledVector(n, -6 * ease(0.038, 0, v));
    return { p, n };
  };
  const strokes = [];
  for (let j = 0; j < 16; j++) {
    const u = (j + 0.6 * r()) / 16,
      b = 0.115 * (r() - 0.5);
    strokes.push(
      S(-0.175 - 0.117 * r(), [
        [u, 0, 0.028],
        [u + b * 0.45, 0.254, 0.007],
        [u + b, 0.431 + r() * 0.346, 0],
      ]),
    );
  }
  h.surface(
    "soft hairline",
    37,
    17,
    (u, v, b) => {
      const { p, n } = comb(1 - 2 * u, v);
      if (b) p.addScaledVector(n, -10 * sin(u * PI) * sin(v * PI));
      return p;
    },
    {
      back: 12,
      ink: { static: true, shade: 0.135, weight: 0.19, contrast: 0.246, edge: 0.196, strokes },
      tension: 0.39,
    },
  );
  const spans = [-0.942, -0.617, -0.37, 0.02, 0.241, 0.65, 0.958];
  for (let j = 0; j < 6; j++) {
    const q = (spans[j] + spans[j + 1]) * 0.501;
    const d = 0.12 * lean - 0.18 * q + 0.136 * (r() - 0.531);
    const w = (spans[j + 1] - spans[j]) * 0.55;
    furl(
      h,
      "collar " + j,
      [
        [q, 0.023 + r() * 0.172, 0.002, -1],
        [q + d * 0.14, 0.217, w * 0.54, 2.82],
        [q + d * 0.47, 0.413, w * 1.27, 3.78 + soft],
        [q + d, 0.605, w * 1.37, 2.61 + soft],
        [q + d, 0.798, w * 0.66, -6],
      ],
      comb,
      {
        reverse: true,
        back: 2,
        m: 5,
        n: 13,
        limit: 3.561,
        thickness: 0.21,
        shine: 0,
        ink: { static: true, edge: 0.312, weight: 0.244, contrast: 0.254 },
      },
    );
  }
}
