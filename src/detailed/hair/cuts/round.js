import { vec, unit, radial, path, ease, sin, cos, abs, bell, lift, mix, max, sqrt } from "../shape.js";
import { stroke as S } from "../color.js";
import { furl, seed, relief } from "./brush.js";

// A sequence of sections, opening out from a diving part, then
// narrowing again under the occipital bone or sweeping under the jaw.
// z+ moves a tip towards the face. The length of the front wings
// is independent of the graduation at the back of the head.
export function arcBob(h, o = {}) {
  const {
    sd = 3,
    part = 0,
    bulge = 0,
    apron = 0,
    depth = 0,
    length = 0,
    wide = 0,
    turn = 0,
    drift = 0,
    fan = 0,
    curl = 0,
    height = 0,
    roll = 0,
    notch = 0.4,
    blunt = 0.43,
    tilt = 0,
    behind = 0,
    sway = 0,
    delta = 0,
    edge = 0.0,
    label = "arc",
    drop = 0,
  } = o;
  const profile = path(
    o.rows || [
      [1666 + height, 13, 21, 19, -27, 1.742],
      [1659 + height, 44, 60, 56, -27, 1.892],
      [1636 + height * 0.67, 81, 94, 87, -27, 2.15],
      [1593, 103, 116, 115, -29, 2.272],
      [1549, 111 + wide * 0.72, 123 + depth * 0.5, 119, -29, 2.265 + edge],
      [1507 + length * 0.12, 113 + wide + bulge * 0.7, 122 + depth, 118, -28 + behind * 0.1, 2.232 + edge],
      [1472 + length * 0.39, 112 + wide + bulge, 111 + depth, 114, -25 + behind * 0.22, 2.221 + edge],
      [
        1449 + length * 0.69,
        105 + wide * 0.97 + bulge * 0.94 + fan * 0.29,
        96 + depth,
        107,
        -22 + behind * 0.42,
        2.242 + edge,
      ],
      [
        1436 + length * 0.85,
        95 + wide * 0.87 + bulge * 0.79 + fan * 0.72,
        80 + depth * 0.93,
        106,
        -16 + behind * 0.75,
        2.272 + edge + turn * 0.46,
      ],
      [
        1427 + length,
        83 + wide * 0.72 + bulge * 0.64 + fan,
        65 + depth * 0.83,
        104,
        -10 + behind,
        2.324 + edge + turn,
      ],
    ],
  );
  const domain = (q, t) => {
    const [y, w, b, f, z, a] = profile(t);
    const side = abs(q),
      head = ease(0.43, 0.01, t),
      jaw = ease(0.49, 1, t),
      c = lift(t, 0.017, 0.26, 0.89, 1.1);
    const bias = sway * bell(t - 0.521, 0.205);
    const l =
      q +
      drift * c * 0.101 * (1 - jaw) +
      roll * sin(t * 5 - 0.67) * c * 0.046 +
      bias * 0.047 +
      delta * jaw * (1 - side);
    const A = l * a + curl * jaw * ease(0.31, 0.93, side) * Math.sign(q);
    const ripple = c * (1.3 * sin(l * 9 + t * 3) + 0.825 * cos(18 * l - 2 * t) + 0.74 * sin(31 * l));
    const x = (w + ripple) * sin(A) + part * head + tilt * jaw;
    const Y =
      y +
      jaw *
        (apron * ease(0.22, 1, side) +
          drop * max(0, 1 - 1.3 * side) +
          q * 2.3 +
          notch * (4 * cos(l * 11 + t) + 3 * sin(l * 19))) +
      3.1 * c * sin(4 * l + t * 1.7);
    const Z = z - (mix(f, b, ease(-0.19, 0.29, cos(A))) + ripple) * cos(A);
    const p = vec(x, Y, Z);
    // Draw the side sections into the part, without making a cowlick
    // or a row of little spikes over the temple.
    const enter = lift(t, 0.051, 0.182, 0.317, 0.469) * ease(0.274, 0.873, side);
    const cover = ease(0.31, 0.074, t) * ease(0.186, 0.848, side);
    p.z += cover * 15 + enter * 6;
    p.x += Math.sign(x) * enter * 2.6;
    p.y += enter * 3.6;
    if (enter + cover) {
      const radialR = sqrt(max(0.01, 1 - (p.x / 115) ** 2 - ((p.z + 28) / 135) ** 2));
      p.y = mix(p.y, 1552 + (119 + height) * radialR, 0.41 * enter);
    }
    const n = radial(p)
      .lerp(unit(sin(A), max(-0.34 * jaw, (y - 1551) * 0.0083), -cos(A)), ease(1661, 1582, y))
      .normalize();
    return { p, n };
  };
  const r = seed(sd + 462);
  const lines = [];
  for (let x = 0.017; x < 0.98; x += 0.032 + 0.039 * r()) {
    const b = 0.034 * (r() - 0.5);
    lines.push(
      S(-0.127 - r() * 0.134, [
        [x, 0.046, 0.024],
        [x + b, 0.27, 0.012],
        [x + b * 1.5, 0.533, 0],
      ]),
    );
    if (r() < 0.7)
      lines.push(
        S(-0.1 - r() * 0.09, [
          [x - 0.022, 0.341, 0],
          [x + b - 0.021, 0.72, 0.0042],
          [x + 2 * b, 0.995, 0.026],
        ]),
      );
  }
  const to = (q) => (o.pad ?? 0.832) - 0.05 * abs(q) + 0.021 * sin(q * 12) * notch + 0.049 * blunt;
  h.surface(
    label + " core",
    52,
    20,
    (u, v, b) => {
      const q = 2 * u - 1,
        t = v * to(q);
      const { p, n } = domain(q, t);
      const margin = 12 + ease(0.314, 0.716, t) * 11;
      p.addScaledVector(n, -(b ? margin * sqrt(max(0, 1 - q ** 12)) : 0) - 1.86 - 3.1 * ease(0.785, 1, v));
      if (b) p.y += ease(0.627, 1, v) * 4;
      return p;
    },
    {
      back: 23,
      cap: true,
      tension: 0.183,
      align: (p, u, v, b, N) => {
        const q = u * 2 - 1,
          n = domain(q, v * to(q)).n;
        return N.lerp(b ? n.negate() : n, 0.75).normalize();
      },
      ink: {
        place: "head",
        edge: 0.37,
        left: 0.068,
        right: 0.081,
        weight: 0.228,
        root: 0.26,
        end: 0.116,
        shade: 0.086,
        contrast: 0.32,
        strokes: lines,
        under: 0.36,
        cast: (u, v) => 0.032 * cos(u * 61 + 3 * v) + 0.103 * lift(v, 0.36, 0.64, 0.85, 1.02),
      },
    },
  );
  const lock = (name, keys, opts = {}) =>
    furl(h, label + " " + name, keys, domain, {
      thickness: 0.285,
      n: 22,
      m: 8,
      back: 4,
      limit: 9.55,
      align: 0.706,
      edge: 0.693,
      shine: 0.288,
      full: true,
      edges: 0.817,
      ink: { root: 0.252, end: 0.05, weight: 0.414, edge: 0.43, left: 0.053, right: 0.077, contrast: 0.319 },
      ...opts,
    });
  // Uneven boundaries let the upper layer pass the ends of the one
  // underneath. Rhythm and the lean of the cut differ for each bob.
  const edges = o.panels ?? [-1.04, -0.823, -0.705, -0.42, -0.265, 0.05, 0.302, 0.444, 0.683, 0.866, 1.03];
  for (let i = 0; i < edges.length - 1; i++) {
    const a = edges[i],
      b = edges[i + 1],
      w = (b - a) * 0.5,
      x = a + w,
      s = x < 0 ? -1 : 1;
    const k = (r() - 0.5) * 0.74,
      u = (r() - 0.5) * 0.64;
    const tilt = o.endLean?.[i] ?? (r() - 0.5) * 0.098 * notch + 0.011 * s;
    const tip = x + (o.shifts?.[i] ?? 0.23 * w * k + s * jawShift(x));
    const y = o.ends?.[i] ?? 0.977 + notch * ((r() - 0.48) * 0.119 - 0.02) - 0.014 * abs(x);
    const yaw = o.bends?.[i] ?? 0.031 * k * w + 0.047 * u - 0.011 * s;
    const bore = (o.bulk?.[i] ?? (i % 2 ? 6.72 : 9.58)) + r() * 2.2;
    const cut = o.cut?.[i] ?? blunt;
    const j = x * 0.763 - s * 0.046 - 0.076 * drift;
    const style = abs(x) > 0.72,
      tail = w * cut;
    const rise = 2.31 + 2.77 * k + (style ? 0.66 : 1.21);
    const start = 0.021 + 0.083 * r();
    function jawShift(x) {
      return 0.022 * abs(x) * notch;
    }
    const name = "cascade " + i;
    lock(
      name,
      [
        [j, start, w * 0.9, -6],
        [x * 0.863 - 0.052 * drift, 0.192, w * 1.466, bore * 0.396 + rise],
        [x * 0.933 + yaw, 0.315, w * 1.411, bore * 0.764 + rise * 0.754, k * 0.4],
        [x + yaw * 0.964, 0.45, w * 1.33, bore + 0.019 + rise * 0.126, k * 0.52],
        [x + yaw * 0.84, 0.581, w * 1.289, bore + 1.11, u * 0.45, tilt * 0.34],
        [mix(x, tip, 0.394) + yaw * 0.31, 0.719, w * 1.193, bore + 1.23, u * 0.491, tilt * 0.75],
        [
          mix(x, tip, 0.721) - yaw * 0.26,
          mix(0.725, y, 0.546),
          w * (0.834 + 0.29 * cut),
          bore + 1.06,
          u * 0.331,
          tilt,
        ],
        [
          mix(x, tip, 0.896) - yaw * 0.17,
          y - 0.051,
          w * (0.237 + 0.725 * cut),
          bore - 0.563,
          k * 0.473,
          tilt,
          0.0031,
        ],
        [tip, y, 0.001 + tail, bore - 3.2, k * 0.234, tilt, 0.005 * (0.5 + k)],
      ],
      {
        m: w > 0.11 ? 8 : 6,
        n: 24,
        thickness: 0.163 + 0.062 * r(),
        shine: style ? 0.322 : 0.247 + u * 0.1,
        band: 1570 + 3.62 * s,
        edges: 0.772,
        ink: { end: 0.04, edge: 0.435, weight: 0.361, root: 0.213, left: 0.071, right: 0.068 },
      },
    );
    const ribs = h.parts.at(-1).ink;
    const mirror = w < 0.11 ? i % 2 === 0 : k > 0;
    const X = (x) => (mirror ? x : 1 - x);
    ribs.strokes = [
      ...ribs.strokes,
      S(-0.136, [
        [X(0.133), 0.311 + k * 0.04, 0],
        [X(0.187), 0.487, 0.011],
        [X(0.157), 0.684, 0.017],
        [X(0.198), 0.797, 0.013],
        [X(0.291), 0.905, 0.001],
      ]),
      S(-0.218, [
        [X(0.69), 0.593 + u * 0.27, 0],
        [X(0.763), 0.774, 0.006],
        [X(0.781), 0.901, 0.018],
        [X(0.842), 0.995, 0.051],
      ]),
    ];
    if ((o.laced ?? [0, 2, 5, 7, 9]).includes(i)) {
      const flip = s * (r() > 0.5 ? 1 : -1);
      const F = (t) => (flip > 0 ? t : 1 - t);
      relief(
        h,
        label + " secondary " + i,
        label + " " + name,
        [
          [F(0.416), 0.18, -4, 2, 1],
          [F(0.39), 0.315, 0.7, 2.83, 1.7],
          [F(0.314), 0.504, 3.3, 4.18, 2.3],
          [F(0.24), 0.664, 3.78, 4.7, 2.5],
          [F(0.21), 0.803, 2.85, 3.48, 1.66],
          [F(0.28), 0.91, 1.72, 1.97, 1.1],
          [F(0.352), 0.987, -1, 0.092, 0.06],
        ],
        { n: 16, ink: { edge: 0.329, weight: 0.19, contrast: 0.268 } },
      );
    }
  }
  for (let s of [-1, 1]) {
    if (o.strays === false) continue;
    const x = s * (0.61 + 0.235 * r()),
      a = o.wave ?? 0.03;
    lock(
      "sidelight " + s,
      [
        [x - 0.077 * s, 0.285, 0.031, -3],
        [x, 0.485, 0.04, 7],
        [x + 0.027 * s, 0.59, 0.048, 12],
        [x + 0.054 * s, 0.695, 0.035, 15.1],
        [x + 0.041 * s, 0.767, 0.032, 15.6],
        [x, 0.86, 0.018, 12.82],
        [x - a * s, 0.92, 0.0006, 6],
      ],
      { m: 4, back: 2, n: 19, shine: 0.19, lines: 0.28, ink: { weight: 0.175, edge: 0.375 } },
    );
  }
  return { domain, lock };
}

// Hand placed secondary leaves on the back. The angles are local
// fractions of the comb. Taper each new layer to a different height.
const leaves = {
  27: [
    [-0.59, -0.733, -0.57, 0.9, 0.038, 11.74],
    [-0.22, -0.37, -0.149, 0.952, 0.088, 13.96],
    [0.073, -0.012, 0.177, 0.827, 0.045, 12.683],
    [0.421, 0.344, 0.529, 0.96, 0.047, 13.15],
  ],
  28: [
    [-0.453, -0.319, -0.267, 0.896, 0.056, 12.48],
    [-0.086, -0.113, 0.053, 0.958, 0.083, 14.01],
    [0.287, 0.211, 0.38, 0.901, 0.051, 12.18],
    [0.68, 0.702, 0.842, 0.907, 0.05, 11.673],
  ],
  29: [
    [-0.544, -0.604, -0.543, 0.938, 0.074, 13.53],
    [-0.03, -0.158, -0.22, 0.924, 0.052, 12.377],
    [0.242, 0.205, 0.32, 0.939, 0.078, 13.433],
    [0.56, 0.53, 0.615, 0.876, 0.048, 12.11],
  ],
  31: [
    [-0.507, -0.433, -0.575, 0.886, 0.068, 13.8],
    [0.389, 0.44, 0.357, 0.936, 0.071, 13.764],
    [0.71, 0.737, 0.851, 0.921, 0.066, 12.377],
  ],
  33: [
    [-0.684, -0.594, -0.72, 0.809, 0.079, 12.01],
    [-0.276, -0.289, -0.247, 0.866, 0.073, 14.178],
    [0.13, 0.036, 0.185, 0.958, 0.088, 13.834],
    [0.48, 0.37, 0.545, 0.897, 0.052, 11.8],
  ],
  34: [
    [-0.717, -0.739, -0.753, 0.839, 0.057, 12.69],
    [-0.252, -0.297, -0.26, 0.973, 0.058, 12.773],
    [0.024, -0.074, -0.015, 0.966, 0.041, 12.429],
    [0.493, 0.493, 0.568, 0.932, 0.083, 13.514],
  ],
  35: [
    [-0.454, -0.544, -0.587, 0.953, 0.065, 13.03],
    [-0.137, -0.163, -0.263, 0.838, 0.045, 12.327],
    [0.12, 0.221, 0.127, 0.913, 0.065, 14.14],
    [0.491, 0.611, 0.598, 0.934, 0.082, 12.864],
  ],
  36: [
    [-0.394, -0.482, -0.439, 0.943, 0.059, 13.22],
    [-0.146, -0.099, -0.195, 0.851, 0.089, 12.786],
    [0.214, 0.274, 0.191, 0.931, 0.087, 13.315],
    [0.537, 0.567, 0.486, 0.901, 0.063, 13.68],
  ],
};
export function lap({ lock }, sd) {
  const r = seed(sd * 26 + 121);
  for (let [i, [a, b, c, end, W, H]] of (leaves[sd] || []).entries()) {
    const gap = c - b;
    r(); // Keep the authored random sequence for the next lock.
    const f = 0.19 + r() * 0.18;
    lock(
      "overlay " + i,
      [
        [a * 0.658, 0.096, W * 0.66, -8],
        [a * 0.789, 0.214, W * 0.986, 3.5],
        [mix(a, b, 0.446), 0.347, W, 8.674],
        [b, 0.488, W * 1.153, H - 1.47],
        [b - gap * 0.055, 0.622, W, H - 0.05, f],
        [mix(b, c, 0.356), mix(0.621, end, 0.48), W * 0.73, H, -0.194],
        [mix(b, c, 0.724), mix(0.62, end, 0.83), W * 0.317, H - 0.88],
        [c, end, 0.0005, H - 2],
      ],
      {
        m: 6,
        back: 3,
        n: 19,
        full: false,
        limit: 4.12,
        thickness: 0.204,
        lines: 0.406,
        shine: 0.167,
        ink: { end: 0.03, root: 0.172, weight: 0.267, edge: 0.344, contrast: 0.273, left: 0.06, right: 0.06 },
      },
    );
  }
}
