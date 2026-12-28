import { vec, unit, path, clamp, ease, sin, cos, lift, min, max, sqrt } from "../shape.js";
import { stroke as S } from "../color.js";
import { marks, seed, seq } from "./brush.js";
// Open silhouette around the cheek. Rows are placed at the light-facing
// crest. Unlike a tube, a lock can narrow into a thin flat lip or shear
// into an off-centre point without swinging off the side of the head.
// x height depth halfspan yaw ridge outsideLift skew (millimetres)
export function blade(h, s, id, rows, o = {}) {
  const {
    m = 8,
    n = Math.max(17, 3 * rows.length),
    back = 4,
    density = 0.245,
    taper = 0.684,
    weight = 0.337,
    light = 0.31,
    stamp = true,
    depth = 0.64,
    lift: glint = 1570,
    flip = false,
  } = o;
  const k = id + " " + s,
    r = seed(seq(k));
  const curve = path(
    rows.map(([x, y, z, w, t = 0.83, b, tilt = 0, sk = 0]) => [
      x,
      y,
      z,
      w,
      t,
      b ?? min(7.6, w * density),
      tilt,
      sk,
    ]),
    { rate: 0.47 },
  );
  const roll = (u, v, b) => {
    const [x, y, z, w, t, A, tilt, sk] = curve(v),
      a = 2 * u - 1,
      j = a + sk * (1 - a * a),
      W = max(0.054, w);
    const H = clamp(A, 0.025, W * 0.757);
    const cut = clamp(1 - j * j);
    const d = H * ((b ? -depth * sqrt(cut) : cut ** taper) - 1);
    return vec(s * (x + W * j * cos(t) + sin(t) * d), y + tilt * j, z - W * j * sin(t) + cos(t) * d);
  };
  const ink = marks(k, {
    shine: light,
    lines: 0.39,
    edges: 0.667,
    band: glint,
    ink: {
      place: "head",
      rate: 1.321,
      under: 0.194,
      back: 0.57,
      root: 0.144,
      edge: 0.448,
      end: 0.041,
      contrast: 0.321,
      weight,
      left: 0.049,
      right: 0.054,
    },
  });
  if (stamp) {
    const f = (v) => (flip ? 1 - v : v);
    const d = 0.086 * r();
    ink.strokes.push(
      S(-0.189, [
        [f(0.24 + d), 0.239, 0],
        [f(0.168 + d), 0.436, 0.012],
        [f(0.171), 0.642, 0.021],
        [f(0.197), 0.811, 0.011],
        [f(0.225 + d), 0.931, 0],
      ]),
      S(-0.117, [
        [f(0.866), 0.939, 0.041],
        [f(0.763), 0.707, 0.019],
        [f(0.746), 0.529, 0.009],
        [f(0.81), 0.337, 0],
      ]),
    );
  }
  const g = h.surface(k, m, n, roll, {
    reverse: s === 1,
    back,
    tension: 0.21,
    ink: { ...ink, ...o.ink },
    align: (p, u, v, b, N, i) => {
      const [, y, , w, t, , D] = curve(v);
      const up = 0.41 * ease(1557, 1656, y);
      const main = unit(s * sin(t), up, cos(t));
      const side = 2 * u - 1;
      if (i === 0 || i === m || i === m + back)
        return unit(s * side * cos(t), (D / max(1, w)) * side, -side * sin(t))
          .lerp(main, 0.57)
          .normalize();
      return N.lerp(b ? main.negate() : main, b ? 0.684 : 0.738 - 0.18 * side * side).normalize();
    },
  });
  return g;
}

export function hime(h, s) {
  // The back blade tucks behind the temple, a second blade sweeps in
  // towards the cheek, and a fine outer point separates above the jaw.
  blade(
    h,
    s,
    "temple leaf",
    [
      [31, 1669, -18, 6, 0.727, 1.92],
      [60, 1651, 8, 17, 0.811, 5.4, 3],
      [80, 1626, 24, 23, 0.937, 6, 5],
      [100, 1591, 32, 27, 1.029, 6.81, 7],
      [108, 1549, 23, 25, 1.219, 6, 5],
      [107, 1513, 19, 22, 1.277, 6.8, 5],
      [100, 1484, 20, 19, 1.081, 4.81, 4],
      [89, 1464 + s * 1.8, 29, 12, 1.051, 3, 5],
      [72, 1453 + s * 3, 37, 0.07, 0.909],
    ],
    { density: 0.24, light: 0.255, flip: true },
  );
  blade(
    h,
    s,
    "face leaf",
    [
      [22, 1673, -5, 5, 0.755, 2],
      [42, 1662, 17, 11, 0.798, 4, 2],
      [65, 1640, 42, 19, 0.846, 5.88, 4],
      [78, 1615, 56, 22, 0.898, 6.81, 5],
      [86, 1584, 62, 22, 0.939, 6.8, 4],
      [91, 1543, 55, 21, 0.986, 6.22, 3],
      [90, 1504, 49, 17, 0.936, 5.4, 2],
      [83, 1476, 51, 13, 0.764, 4.6, 2],
      [72, 1458 + s * 1.64, 56, 9, 0.652, 2.34, 3],
      [55, 1448 + s * 2.6, 57, 0.06, 0.524],
    ],
    { stamp: false, weight: 0.429, light: 0.29 },
  );
  blade(
    h,
    s,
    "edge of fan",
    [
      [77, 1595, 48, 2, 0.935],
      [93, 1556, 53, 5, 0.98],
      [96, 1520, 49, 7.4, 0.938],
      [92, 1488, 46, 5, 0.958],
      [86, 1464, 46, 3, 0.772],
      [74, 1446 + s * 4, 47, 0.075, 0.652],
    ],
    { stamp: false, light: 0.16, density: 0.262, weight: 0.267, m: 5, back: 3 },
  );
}

// A guided cheek lock with optional authored twist. Preserve the span at
// the temple, then slim the tip as it wraps the jaw. Fan directions turn
// with the cheek instead of picking a single plane for the whole lock.
export function cheekBlade(h, s, rows, opts = {}) {
  const { name = "side silk", depth = 1, fill = 1, lean = 0, trace = true, place = "head" } = opts;
  const q = rows.map(([x, y, z, w, q, skew = 0], i) => {
    const a = q ?? min(1.442, max(0.132, Math.atan2(x, max(6, z + 33)) - 0.031 + lean));
    const tuft = lift(y, 1390, 1450, 1510, 1580);
    const width = w * (0.928 - 0.113 * tuft) * fill;
    const d = min(width * 0.39, 7.591, (opts.ridge ?? 0.308) * w) * depth;
    const tilt = (rows[i + 1]?.[0] ?? x) - x;
    const rise = min(width * 0.45, max(-width * 0.13, (w * 0.146 + max(0, -tilt) * 0.23) * ease(0.2, 13, w)));
    return [x, y, z, width, a, d, rise, skew];
  });
  const out = blade(h, s, name, q, {
    light: opts.shine ?? 0.294,
    flip: opts.flip,
    stamp: trace,
    weight: opts.weight ?? 0.332,
    n: opts.n ?? Math.max(21, 3 * rows.length),
    ink: { place, ...opts.ink },
  });
  return out;
}
