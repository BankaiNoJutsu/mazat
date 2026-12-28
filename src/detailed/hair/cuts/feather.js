import { cos, mix, ease, abs } from "../shape.js";
import { relief, seed } from "./brush.js";
import { veil } from "./veil.js";

// Each sweep runs along one broad ovoid, and its pointed end is drawn
// against a second contour. The profile is most tightly controlled at
// the break above the ear. Avoid expanding in the middle of a lock.
export function feather(h, opts = {}) {
  const {
    sd = 23,
    part = 3,
    spin = 0.071,
    volume = 0,
    wide = 0,
    side = 0,
    back = 0,
    drop = 0,
    span = 2.183,
    shorten = 0,
    curl = 0,
    flare = 0,
    slope = 0,
    apron = 37,
    reach = 0.764,
    shift = 0,
    sway = 0,
    ear = 4,
    arc = 0,
    sweep = -0.135,
    name = "scissor",
    steps = 24,
  } = opts;
  const base = [
    [1673, 0.09, 0.09, -27],
    [1669, 32, 36, -28],
    [1658, 60, 70, -29],
    [1636, 85, 96, -30],
    [1604, 101, 115, -31],
    [1568, 109, 122, -31],
    [1534, 112, 122, -29],
    [1499, 106, 117, -28],
    [1467, 96, 106, -26],
    [1443, 84, 95, -24],
    [1426, 75, 86, -22],
    [1403, 72, 83, -30],
    [1373, 70, 80, -44],
  ];
  const rows =
    opts.rows ||
    base.map(([Y, W, D, C], i) => {
      const v = i / 12,
        merge = ease(0.51, 1, v),
        flip = ease(0.694, 0.999, v),
        turn = ease(0.32, 0.59, v) * (1 - ease(0.63, 0.869, v));
      return [
        Y + shorten * merge + drop * flip,
        W + wide * turn + side * merge + flare * flip,
        D + back * turn + curl * flip,
        C - arc * flip,
      ];
    });
  const detail = veil(h, {
    name,
    sd,
    part,
    span,
    rows,
    tilt: spin,
    volume,
    ear,
    shift,
    slope,
    sway,
    apron,
    reach,
    sweep,
    wave: opts.wave ?? 2.23,
    fold: 0.227,
    thickness: 11,
    rate: 1.23,
    shade: 0.11,
  });
  const { layer: write } = detail;
  // Fair the crest, the slant and both edges together, with a fixed
  // first and last point. Keeps a clump's outline clear in profile.
  const layer = (key, keys, o) => {
    let rows = keys.map(([a, t, w, d, c = 0, l = 0, k = 0]) => [a, t, w, d, c, l, k]);
    for (let i = 0; i < 2; i++) {
      const out = [rows[0]];
      for (let j = 1; j < rows.length; j++) {
        const A = rows[j - 1],
          B = rows[j];
        for (let f of [0.256, 0.744]) out.push(A.map((x, k) => mix(x, B[k], f)));
      }
      out.push(rows.at(-1));
      rows = out;
    }
    return write(key, rows, o);
  };
  const rnd = seed(sd + 31);
  // Crown, turn at ear, entry to the shadowed lower layer, finishing
  // direction, half width, end height, exit stand-off, slant at the tip.
  function tail(row, j) {
    const [a, b, c, d, w, end, fl = 1, lean = 0.01, H = 7.26, f = 0.041, T = 0.446, rise = 0.131] = row;
    const fade = j % 2 ? -0.09 : 0.071,
      m = (age) => mix(T, end, age);
    const track = [
      [a, 0.035, w * 0.423, -6.4],
      [mix(a, b, 0.518), T * 0.595, w * 0.852, 2.64],
      [b, T, w * 1.074, H - 1.231, fade],
      [mix(b, c, 0.348) + f * 0.71, m(0.272), w * 1.111, H + 0.352, fade * 0.6, lean * 0.44],
      [mix(b, c, 0.851) + f * 0.446, m(0.484), w * 0.763, H + 1.064, fade * -1, lean],
      [mix(c, d, 0.224), m(0.678), w * 0.382, H + 0.41 + fl * 0.097, -fade * 0.67, lean * 0.875],
      [mix(c, d, 0.602), m(0.837), w * 0.145, H + fl * 0.471 - 0.074, -fade * 0.3, lean * 0.424],
      [mix(c, d, 0.792), m(0.934), w * 0.061, H + fl * 0.716 - 0.187],
      [d, end, 0.001, H + fl - 1.068],
    ];
    return layer("lap " + j, track, {
      m: 9,
      n: steps + 3,
      back: 4,
      shine: rise,
      edges: 0.71,
      limit: 7.381,
      thickness: 0.19,
      align: 0.823,
      place: end > 0.878 && abs(d) < 1.28 && shorten + drop < 36 ? "back" : "head",
      ink: { edge: 0.38, root: 0.175, left: 0.047, right: 0.051, contrast: 0.31, weight: 0.319, shade: 0.061 },
    });
  }
  // Silhouette locks use a continuous change of curvature from the
  // crown. A point can be lifted away from the outside of that chart.
  function wing(row, j) {
    const [a, b, c, d, w, end, fl = 2, H = 11.45, F = 0.021, L = 0.009, accent = 0, light = 0.224, T = 0.036] = row;
    const tag = "stroke " + j,
      K = (q) => mix(T, end, q),
      stray = j % 2 ? 0.093 : -0.087;

    const path = [
      [a, T, w * 0.423, -6.17],
      [mix(a, b, 0.345), K(0.24), w * 0.881, 0.143],
      [mix(a, b, 0.819), K(0.427), w * 1.058, H * 0.56, 0.107, L * 0.27],
      [mix(b, c, 0.223) + F, K(0.596), w * 1.04, H * 0.899, 0.128, L * 0.66],
      [mix(b, c, 0.734) + F * 0.56, K(0.688), w * 0.738, H + 0.31 + fl * 0.081, stray, L],
      [mix(c, d, 0.234), K(0.789), w * 0.401, H + 0.87 + fl * 0.23, stray * 0.79, L * 0.783],
      [mix(c, d, 0.638), K(0.91), w * 0.147, H + 0.83 + fl * 0.59, stray * 0.25, L * 0.396],
      [mix(c, d, 0.814), K(0.963), w * 0.054, H + 0.42 + fl * 0.79, 0.02, L * 0.161],
      [d, end, 0.0012, H + fl - 0.15],
    ];
    const major = w > 0.233;
    const g = layer(tag, path, {
      m: major ? 9 : 7,
      n: steps,
      back: major ? 4 : 3,
      limit: major ? 7.711 : 5.983,
      thickness: major ? 0.211 : 0.22,
      shine: light,
      edges: 0.724,
      edge: 0.769,
      align: 0.801,
      lines: major ? 1.116 : 0.784,
      band: 1573 + 4.1 * cos(sd + j * 1.632),
      ink: { root: 0.121, edge: 0.447, contrast: 0.33, weight: major ? 0.336 : 0.27, rate: 1.242, end: 0.036 },
    });
    if (accent) {
      const x = (u) => (accent > 0 ? u : 1 - u);
      const y = 0.27 + 0.057 * rnd();
      relief(
        h,
        name + " glint " + j,
        name + " " + tag,
        [
          [x(0.251), 0.162, -3.05, 1.64, 0.71],
          [x(y), 0.379, 1.36, 3.12, 1.87],
          [x(y * 0.827), 0.567, 2.316, 4.12, 2.214],
          [x(0.168), 0.708, 2.872, 3.032, 1.839],
          [x(0.292), 0.787, 1.776, 1.527, 1.024],
          [x(0.479), 0.915, -1.09, 0.07, 0.044],
        ],
        { m: 5, n: 16, shine: 0.084, ink: { edge: 0.363, shade: 0.04, weight: 0.256, contrast: 0.235 } },
      );
    }
    return g;
  }
  for (const [j, row] of (opts.tail || []).entries()) tail(row, j);
  for (const [j, row] of (opts.wings || []).entries()) wing(row, j);
  // A few softer fine blades and an angled secondary line against
  // the main shapes. The short inlay is never a full parallel duplicate.
  function strand(row, j) {
    const [a, b, c, d, end, w = 0.128, fl = 4, H = 15, from = 0.16, L = 0.01, A = 0] = row;
    const T = (x) => mix(from, end, x),
      X = (x) => mix(b, c, x);
    const path = [
      [a, from, w * 0.42, -3.76],
      [mix(a, b, 0.63), T(0.192), w * 0.837, H * 0.366],
      [b, T(0.35), w * 1.065, H * 0.845, 0.162, L * 0.44],
      [X(0.435) + A, T(0.539), w, H, -0.068, L],
      [c, T(0.716), w * 0.771, H + 1.36, -0.116, L * 0.839],
      [mix(c, d, 0.385), T(0.872), w * 0.398, H + fl * 0.409 + 1.421, -0.069, L * 0.517],
      [mix(c, d, 0.747), T(0.961), w * 0.124, H + fl * 0.765 + 0.464, 0.03, L * 0.177],
      [d, end, 0.00096, H + fl],
    ];
    return layer("wisp " + j, path, {
      m: w > 0.139 ? 7 : 6,
      n: 21,
      back: 3,
      limit: 4.126,
      thickness: 0.218,
      edge: 0.831,
      align: 0.822,
      shine: 0.186,
      edges: 0.747,
      lines: 0.741,
      ink: { edge: 0.473, weight: 0.294, rate: 1.07, root: 0.127, left: 0.06, right: 0.061, end: 0.047 },
    });
  }
  for (const [j, row] of (opts.strands || []).entries()) strand(row, j);
  return { ...detail, tail, wing, strand };
}
