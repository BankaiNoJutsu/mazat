import { vec, unit, radial, path, ease, PI, sin, cos, abs, bell, lift, wrap, mix, max } from "../shape.js";
import { stroke as S } from "../color.js";
import { furl, seed, relief } from "./brush.js";

// The part is where the open hairline meets the top of the cranium.
// Vary its depth and slant independently of the centre of the forehead.
export function cap(h, o = {}) {
  const {
    part = 0,
    swirl = 0,
    height = 0,
    width = 0,
    brow = 0,
    nape = 0,
    temple = 0,
    fade = false,
    round = 0,
    seed: sd = 7,
  } = o;
  const r = seed(sd);
  function shape(u, v) {
    const a = (u - 0.5) * 2 * PI,
      ang = abs(a);
    const around = ease(0.47, 1.29, ang);
    const behind = ease(1.51, 2.603, ang);
    const line =
      1.19 -
      0.046 * bell(ang - 0.29, 0.223) +
      0.65 * around +
      (0.576 + (fade ? -0.24 : 0.0)) * behind +
      0.046 * sin(a * 3.52) * sin(a) -
      0.0085 * (brow * (1 - around) + temple * around * (1 - behind) + nape * behind);
    const phi = 0.00012 + v * (line + 0.089 * (1 - around) - 0.00013);
    const t = sin(phi);
    const root = 1 - ease(0, 1.18, phi);
    const k = lift(v, 0.07, 0.27, 0.74, 1);
    const a0 = a + (0.055 * sin(a * 2 - 0.72) + swirl) * sin(PI * v) + 0.043 * sin(5 * a) * k;
    const bend = (0.66 * cos(17 * a + 0.64) + 1.04 * sin(10 * a + 0.21) + 1.3 * sin(a * 5)) * k;
    const bulk = 1 + round * 0.009 * bell(phi - 1.13, 0.42) * k;
    const inset = ease(0.77, 1, v) * max(0.45, 1 - 0.22 * behind);
    const x =
      (104 + width + bend - 14 * inset) * t * sin(a0) * bulk + part * root * (0.33 + 0.67 * ease(1.47, 0.14, phi));
    const z =
      -30 +
      (119 + (cos(a0) < 0 ? -0.25 : 0) + bend - 11.65 * inset + 9.6 * inset * (1 - around)) * t * cos(a0) * bulk +
      root * (o.forward ?? 0);
    const y =
      1552 +
      (116 + height) * cos(phi) +
      1.5 * sin(a * 5 + 0.7) * k +
      sin(PI * v) * sin(a0) * 0.9 +
      ease(0.67, 1, v) * (behind * 4 - 6) -
      2.54 * bell(x - part, 4) * root;
    return vec(x, y, z);
  }
  const strokes = [];
  let u = 0.005;
  for (let j = 0; u < 0.995; j++) {
    const a = 0.007 + 0.018 * r(),
      b = (0.5 - u) * 0.048;
    strokes.push(
      S(-(0.126 + r() * 0.156), [
        [u, 0.01, a],
        [u + b * 0.47, 0.19, 0.0036 + r() * 0.006],
        [u + b * 0.93, 0.438, 0.0008 + r() * 0.0028],
        [u + b, 0.54 + 0.31 * r(), 0],
      ]),
    );
    if (j % 3 !== 0)
      strokes.push(
        S(-0.137, [
          [u + 0.016, 0.18 + r() * 0.26, 0],
          [u + 0.022, 0.72, 0.0055],
          [u + 0.016, 0.977, 0.021],
        ]),
      );
    u += 0.025 + 0.049 * r();
  }
  const ink = {
    static: true,
    edge: 0.29,
    left: 0.001,
    right: 0.001,
    weight: 0.12,
    root: 0.23,
    contrast: 0.28,
    end: 0.289,
    mass: 0,
    shade: 0.042,
    strokes,
    cast: (u, v) =>
      0.07 * bell(v - 0.06, 0.12) + 0.2 * ease(0.53, 0.99, v) + 0.019 * cos((u + 0.012 * v) * PI * 32),
    light: (u, v, y) => 0.131 * bell(y - 1572 - 3 * cos(u * 124), 4) * lift(v, 0.15, 0.34, 0.61, 0.84),
  };
  h.surface("crown ground", 64, 18, (u, v) => shape(u, v), {
    closed: true,
    reverse: true,
    cap: false,
    align: (p, u, v, b, N) => N.lerp(radial(p), 0.78).normalize(),
    ink,
  });
  return (u, v) => {
    const p = shape(wrap(u), v);
    return { p, n: radial(p) };
  };
}
// Front projected in radians around the skull and flow length from
// crown to brow. The last quarter flattens instead of falling into the eye.
const front = path([
  [1664, 7, 5],
  [1671, 20, 23],
  [1666, 47, 46],
  [1654, 68, 70],
  [1632, 89, 93],
  [1600, 101, 114],
  [1561, 106, 123],
  [1523, 104, 121],
  [1485, 96, 115],
  [1447, 86, 112],
  [1409, 75, 112],
]);
export function face(o = {}) {
  const { part = 0, fore = 0, height = 0, splay = 0, lift: up = 0, lean = 0 } = o;
  return function plane(a, t) {
    const [Y, X, Z] = front(t);
    const outer = abs(sin(a));
    const root = ease(0.602, 0.028, t);
    const center = ease(0.693, 0.118, t);
    const dir = a + lean * lift(t, 0.035, 0.3, 0.67, 0.86);
    const arch = lift(t, 0.07, 0.235, 0.381, 0.67);
    const x = (X + outer * (splay + 1.3) * lift(t, 0.21, 0.43, 0.77, 1)) * sin(dir) + part * root;
    const y = Y + height * root + up * arch + 3 * outer * arch;
    const z = -30 + (Z + fore * lift(t, 0.1, 0.37, 0.67, 0.95)) * cos(dir) + 5 * center;
    const p = vec(x, y, z);
    return { p, n: unit(sin(dir), max(-0.048, (y - 1555) / 109), cos(dir)) };
  };
}
export function fringe(h, domain, name, keys, o = {}) {
  return furl(h, name, keys, domain, {
    reverse: true,
    limit: 8.4,
    thickness: 0.31,
    m: 7,
    n: 20,
    flat: 0.7,
    edge: 0.693,
    align: 0.664,
    full: true,
    ...o,
  });
}
export function crownSweep(h, chart, label, rows, o = {}) {
  return furl(h, label, rows, chart, {
    reverse: true,
    thickness: 0.27,
    edge: 0.73,
    align: 0.73,
    limit: 8,
    shine: 0.19,
    n: 19,
    ink: { edge: 0.44, root: 0.18, end: 0.08, ...o.ink },
    ...o,
  });
}
// Blunt and irregular cut fringes use individually lapped panels. The
// rounded turn under the tip is distinct from the width of the cut.
export function block(h, o = {}) {
  const {
    label = "silk fringe",
    drift = 0,
    div = 0,
    span = 0.806,
    curve = 0.0,
    extra = 0,
    point = 0,
    base = 0.695,
    seed: sd = 3,
    ends = [-0.84, -0.589, -0.494, -0.165, -0.019, 0.32, 0.49, 0.704, 0.84],
    steps = [],
    offsets = [],
    leans = [],
    fold = 0,
    thick = 0,
  } = o;
  const plane = face(o),
    r = seed(sd + 905);
  const size = ends.length - 1;
  const pivot = (div + 1) * 0.5 * size;
  for (let i = 0; i < size; i++) {
    const s = i < pivot ? -1 : 1;
    const x0 = ends[i],
      x1 = ends[i + 1],
      a = (x1 + x0) / 2,
      w = (x1 - x0) / 2;
    const center = (a * span) / 0.806;
    const t = base + (steps[i] ?? (r() - 0.45) * 0.018) + curve * abs(a) + 0.004;
    const bias = (r() - 0.5) * 0.416;
    const lean = leans[i] ?? (r() - 0.5) * 0.012;
    const sh = offsets[i] ?? s * 0.022 + drift;
    const net = point > 0 ? point * (0.59 + r() * 0.386) : 0;
    const k = i % 3,
      depth = (o.fine ? (i % 2 ? 1.33 : 0.32) : i % 2 ? 2.7 : 0.4) + thick;
    const gap = max(0, r() * extra);
    0.688 * (0.72 + 0.61 * r());
    const root = 0.046 + abs(a) * 0.04 + r() * 0.028;
    const slope = fold + 0.3 * r();
    const J = [
      [a * 0.824, root, w * 0.952, -5, bias],
      [a * 0.984 + sh * 0.84, 0.179, w * 1.49, -0.32 + depth * 0.42, bias],
      [a * 1.06 + sh, 0.323, w * 1.33, 2.6 + depth * 0.54, bias + 0.028],
      [a * 1.038 + sh * 0.83, 0.481, w * 1.245, depth + 3.23, bias * 0.77, lean * 0.31],
      [mix(a, center, 0.59) + sh * 0.62, mix(0.461, t, 0.61), w * 1.188, depth + 2.9, bias, lean * 0.62],
      [
        center + sh * 0.345,
        mix(0.486, t, 0.84),
        w * (1.045 - net * 0.43),
        depth + 1.52 - net * 0.3,
        bias * 0.69,
        lean,
      ],
      [
        center + sh * 0.14,
        t - 0.009,
        w * (1.001 - net * 0.82) - gap,
        depth - 0.27,
        bias * 0.38,
        lean,
        0.004 * slope,
      ],
      [center, t, w * (0.984 - net) - gap, depth - 1.04 - slope, bias * 0.23, lean, 0.0034 * slope],
    ];
    const name = label + " " + i;
    fringe(h, plane, name, J, {
      n: 21,
      m: w > 0.112 ? 8 : 5,
      back: w > 0.112 ? 4 : 3,
      thickness: o.fine ? 0.186 : 0.342,
      limit: 7.3,
      lines: o.fine ? 0.57 : 0.84,
      edges: o.fine ? 0.541 : 0.65,
      shine: 0.27 + 0.13 * r(),
      band: 1570 + 4 * sin(a * 3),
      ink: { end: 0.05, edge: 0.416, contrast: 0.263, left: 0.041, right: 0.053, root: 0.19 },
    });
    if (!o.fine && (k === 1 || i === size - 1) && w > 0.103) {
      relief(
        h,
        name + " wisp",
        name,
        [
          [0.15, 0.19, -4, 1.66, 1.2],
          [0.203, 0.344, 0.43, 2.34, 1.4],
          [0.2, 0.48, 1.9, 2.56, 1.38],
          [0.17, 0.664, 2.2, 1.733, 1.24],
          [0.215, 0.855, 0.85, 0.79, 0.44],
          [0.276, 0.95, -0.26, 0.06, 0.039],
        ],
        { n: 17, ink: { edge: 0.326, weight: 0.186, left: 0.02, right: 0.039, contrast: 0.16 } },
      );
    }
  }
}
