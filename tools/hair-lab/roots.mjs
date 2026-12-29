import { Hair, vec, ease, lift, radial, abs } from "../../src/detailed/hair/shape.js";
import { pull } from "../../src/detailed/hair/cuts/satin.js";

// Keep the catalog's ear and nape fit, with a lower-density ground under
// the long locks. Join the triangles on the scalp in normal space, too.
class Base extends Hair {
  accent(name, ...rest) {
    // The common chart paints the relief along these two flanks. Avoid
    // superimposing the thin, raised inlays from the catalog comb.
    if (/^(under pen|edge inlay)/.test(name)) return;
    return super.accent(name, ...rest);
  }
  surface(name, m, n, sample, opts) {
    if (name === "silk pull") {
      m = 80;
      n = 30;
      opts.ink.disk = true;
    }
    // These shallow relief patches sit under the seven terminal sections.
    // Keep horizontal sample counts used by their normal calculation.
    if (name.startsWith("temple sweep")) n = 13;
    if (/^(roots |tendril |silk pull ear)/.test(name)) n = Math.max(8, Math.round(0.67 * n));
    return super.surface(name, m, n, sample, opts);
  }
}
export function roots(pin) {
  const h = new Base("silk");
  pull(h, {
    goal: pin,
    close: { tilt: 1.5, inset: 0.34 },
    sd: 58,
    front: false,
    fringe: false,
    lean: 0.46,
    tidy: 0.67,
  });
  for (const p of h.parts) {
    // Keep a little relief above the temple, rolled back into the shell.
    // The pulled comb was designed to support more than one fringe.
    if (p.name.startsWith("temple sweep")) {
      for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
        const v = vec().fromArray(h.pos, i);
        const radius = Math.hypot(v.x / 110, (v.y - 1552) / 123, (v.z + 29) / 125);
        const inset = lift(v.y, 1490, 1548, 1607, 1653) * ease(57, 91, abs(v.x));
        v.addScaledVector(radial(v), -Math.max(0, (radius - 1.005) * 69) * inset).toArray(h.pos, i);
      }
    }
    p.ink = {
      role: "root",
      static: true,
      rate: p.name === "silk pull" ? 1.18 : 0.76,
      disk: p.name === "silk pull",
    };
  }
  return h;
}

// Rows in reference-head mm. The first two dimensions following XYZ are
// half width and crown height. A rotating section gives the fringe a flat
// face at the brow and a narrow folded edge when seen in profile.
function ribbon(h, name, rows, role, style = {}) {
  const { side = -1, ...rest } = style;
  const light = role === "fly";
  const opts = {
    m: light ? 4 : 7,
    back: light ? 2 : 4,
    flat: 0.76,
    edge: 0.53,
    n: light ? 19 : 28,
    ink: { role, place: "head", rate: light ? 0.79 : 1.2, side },
    ...rest,
  };
  opts.n = Math.max(13, Math.round(0.9 * opts.n));
  return h.silk(name, rows, opts);
}
export function frameFace(h) {
  // An off-centre part. Keep the short inner turn and one fine break
  // against the brow. Both broad roots share a single crown highlight.
  ribbon(
    h,
    "west sweep",
    [
      [14, 1653, 5, 11, 5, 0.05, 0.9, 0.39],
      [8, 1645, 51, 26, 12, 0.02, 0.79, 0.63],
      [-8, 1626, 82, 34, 14, -0.03, 0.52, 0.92],
      [-34, 1606, 96, 32, 13, -0.21, 0.27, 0.95],
      [-60, 1583, 88, 26, 11, -0.39, 0.14, 0.93],
      [-80, 1560, 73, 20, 9, -0.63, 0.04, 0.87],
      [-92, 1529, 53, 15, 7, -0.78, 0.01, 0.6],
      [-90, 1505, 52, 10, 4, -0.79, 0, 0.61],
      [-79, 1488, 60, 5, 2, -0.69, 0, 0.82],
      [-66, 1481, 66, 0.07, 0.03, -0.56, 0, 0.85],
    ],
    "bang",
    { bias: -0.15, n: 33, side: 1 },
  );
  // A shallow continuation under the outer bank. Keep the temple
  // sealed in high three-quarter views, without extending the hairline
  // down the face or relying on a black interior stroke.
  ribbon(
    h,
    "under sweep",
    [
      [-24, 1624, 52, 3, 2, -0.28, 0.46, 0.78],
      [-44, 1611, 76, 15, 8, -0.44, 0.4, 0.81],
      [-61, 1595, 77, 20, 9, -0.58, 0.29, 0.83],
      [-72, 1574, 64, 19, 9, -0.66, 0.18, 0.78],
      [-82, 1553, 46, 16, 9, -0.78, 0.08, 0.63],
      [-90, 1532, 29, 9, 5, -0.88, 0.08, 0.47],
      [-90, 1519, 24, 1, 0.5, -0.95, 0.04, 0.3],
    ],
    "lining",
    { n: 19, m: 6, back: 3 },
  );
  ribbon(
    h,
    "east sweep",
    [
      [17, 1645, 10, 8, 6, 0.2, 0.92, 0.35],
      [29, 1644, 40, 23, 14, 0.24, 0.8, 0.59],
      [50, 1621, 66, 28, 11, 0.36, 0.56, 0.83],
      [65, 1595, 78, 24, 11, 0.46, 0.3, 0.91],
      [78, 1575, 72, 20, 9, 0.57, 0.17, 0.85],
      [93, 1554, 53, 15, 8, 0.78, 0.12, 0.66],
      [100, 1535, 32, 9, 5, 0.96, 0.09, 0.33],
      [97, 1521, 17, 0.1, 0.08, 1, 0, 0.24],
    ],
    "bang",
    { bias: 0.13, side: -1 },
  );
  ribbon(
    h,
    "brow turn",
    [
      [15, 1628, 57, 3, 3, 0, 0.56, 1],
      [8, 1610, 84, 14, 6, 0.02, 0.36, 1],
      [-8, 1591, 98, 15, 6, -0.06, 0.21, 1],
      [-31, 1577, 98, 12, 5, -0.21, 0.13, 1],
      [-46, 1564, 90, 9, 4, -0.35, 0.07, 1],
      [-52, 1547, 86, 5.9, 2.7, -0.47, 0.02, 1],
      [-47, 1535, 86, 3, 1.6, -0.42, 0, 1],
      [-38, 1529, 88, 0.055, 0.026, -0.29, 0, 1],
    ],
    "curl",
    { n: 26, side: 1 },
  );
  ribbon(
    h,
    "brow echo",
    [
      [16, 1611, 75, 3, 1, 0.06, 0.41, 1],
      [9, 1596, 91, 6, 3, 0.09, 0.18, 1],
      [-10, 1579, 96, 4, 2, -0.03, 0.1, 1],
      [-20, 1564, 97, 2.6, 1.25, -0.09, 0, 1],
      [-20, 1552, 94, 0.92, 0.52, -0.1, 0, 1],
      [-13, 1544, 91, 0.05, 0.04, -0.09, 0, 1],
    ],
    "fly",
  );
  ribbon(
    h,
    "east inner",
    [
      [14, 1622, 58, 6, 3, 0, 0.42, 1],
      [22, 1607, 83, 12, 6, 0.18, 0.3, 1],
      [30, 1590, 92, 13, 7, 0.23, 0.23, 1],
      [48, 1572, 91, 12, 6, 0.36, 0.1, 1],
      [66, 1561, 83, 9, 5, 0.57, 0.08, 0.91],
      [81, 1556, 66, 5.7, 2, 0.7, 0.04, 0.74],
      [86, 1549, 51, 0.1, 0.05, 0.73, 0, 0.74],
    ],
    "curl",
    { side: -1 },
  );
  ribbon(
    h,
    "east thread",
    [
      [21, 1607, 77, 2, 1, 0.18, 0.2, 1],
      [29, 1588, 87, 4.3, 2, 0.28, 0.1, 1],
      [42, 1568, 89, 3.6, 2, 0.3, 0.1, 1],
      [58, 1556, 82, 1.4, 0.67, 0.44, 0, 1],
      [68, 1549, 81, 0.05, 0.03, 0.58, 0, 1],
    ],
    "fly",
  );
  // A long cheek ribbon on one side, a lighter one rolling the other
  // way on the opposite side. Keep the inner tips out of the eyes.
  for (const s of [-1, 1]) {
    const long = s < 0;
    const shift = long ? 0 : 19;
    ribbon(
      h,
      "temple " + s,
      [
        [66, 1610, 21, 6, 4, 0.72, 0.6, 0.4],
        [82, 1591, 46, 17, 9, 0.83, 0.31, 0.52],
        [98, 1566, 41, 20, 10, 0.9, 0.14, 0.48],
        [103, 1539, 32, 22, 12, 0.92, 0.08, 0.42],
        [101, 1509, 36, 20, 11, 0.89, -0.01, 0.47],
        [89, 1482, 51, 17, 9, 0.79, 0, 0.66],
        [81, 1458, 64, 14, 7.7, 0.65, 0.05, 0.82, 0.12],
        [83, 1430 + shift * 0.47, 75, 12.9, 6.7, 0.61, 0.06, 0.87, 0.17],
        [94, 1404 + shift * 0.67, 81, 10, 5, 0.71, 0.04, 0.74, 0.08],
        [94, 1381 + shift * 0.83, 86, 6.6, 3.3, 0.68, 0, 0.75],
        [83, 1366 + shift, 96, 2.84, 1.2, 0.52, 0, 0.89],
        [long ? 67 : 74, 1361 + shift, 103, 0.078, 0.06, 0.41, 0, 0.9],
      ],
      "cheek",
      { mirror: s, side: s, n: 37, bias: -0.19 },
    );
    ribbon(
      h,
      "temple strand " + s,
      [
        [92, 1579, 37, 2, 1, 0.84, 0.14, 0.52],
        [100, 1551, 42, 4.7, 2, 0.87, 0.1, 0.48],
        [96, 1523, 49, 5, 2, 0.78, 0, 0.56],
        [82, 1492, 66, 4, 1.9, 0.62, 0, 0.79],
        [71, 1462, 75, 3.6, 1.6, 0.56, 0, 0.85],
        [69, 1439 + shift * 0.6, 81, 2.31, 1.19, 0.54, 0, 0.89],
        [78, 1418 + shift * 0.69, 88, 1.43, 0.81, 0.54, 0, 0.89],
        [long ? 89 : 92, 1400 + shift, 92, 0.06, 0.04, 0.48, 0, 0.9],
      ],
      "fly",
      { mirror: s, n: 29 },
    );
    ribbon(
      h,
      "sideburn " + s,
      [
        [82, 1565, 7, 6, 4, 0.98, 0.17, 0.14],
        [98, 1547, -1, 11, 5, 1, 0.07, 0.17],
        [101, 1519, -2, 12, 5, 0.99, 0.03, 0.14],
        [96, 1497, -5, 9, 4, 0.99, 0, 0.14],
        [91, 1480, 1, 5.9, 2.65, 1, 0.06, 0.18],
        [89, 1466, 10, 3, 1.5, 0.95, 0.13, 0.32],
        [91, 1457, 17, 0.06, 0.04, 0.93, 0.1, 0.42],
      ],
      "curl",
      { mirror: s, n: 21, m: 6, back: 3, side: s },
    );
    ribbon(
      h,
      "temple break " + s,
      [
        [96, 1560, 19, 2.3, 1, 1, 0.11, 0.1],
        [105, 1531, 13, 10, 5, 1, 0.08, 0.17],
        [101, 1509, 15, 9, 4.8, 1, 0, 0.27],
        [95, 1482, 24, 5.8, 2.71, 0.91, 0, 0.47],
        [94, 1464, 37, 3.02, 1.6, 0.83, 0, 0.59],
        [99, 1449, 44, 0.07, 0.03, 0.81, -0.01, 0.59],
      ],
      "curl",
      { mirror: s, n: 20, m: 5, back: 3, side: s },
    );
  }
  ribbon(
    h,
    "crown curl",
    [
      [68, 1573, 64, 1.2, 0.7, 0.65, 0.3, 0.71],
      [79, 1561, 71, 4.76, 2.2, 0.62, 0.19, 0.8],
      [89, 1545, 66, 3.84, 1.9, 0.83, 0.13, 0.63],
      [91, 1528, 50, 2, 0.94, 0.9, 0.08, 0.52],
      [91, 1517, 38, 0.06, 0.04, 1, 0.05, 0.47],
    ],
    "fly",
  );
  // A tapered flick near the part. A little twist gives it a changing
  // silhouette in the turn without becoming a horizontal wire on top.
  ribbon(
    h,
    "part lift",
    [
      [9, 1653, -12, 1, 0.61, 0, 0.71, 0.71],
      [7, 1673, -17, 5.67, 2.95, 0, 0.78, 0.62],
      [-4, 1685, -21, 5.03, 2.35, 0, 0.36, 0.94],
      [-21, 1690, -25, 3.7, 1.81, 0, 0.27, 0.95],
      [-39, 1685, -32, 2.06, 0.89, -0.23, 0.59, 0.78],
      [-54, 1672, -44, 0.93, 0.41, -0.48, 0.62, 0.68],
      [-58, 1657, -54, 0.06, 0.04, -0.53, 0.74, 0.51],
    ],
    "fly",
    { n: 27, back: 3, m: 5 },
  );
}

export function combNormals(h) {
  const N = h.nor,
    P = h.pos;
  for (const p of h.parts) {
    if (p.ink.local) continue;
    for (let j = p.start; j < p.start + p.length * p.stride; j += 3) {
      const pos = vec().fromArray(P, j);
      const n = vec().fromArray(N, j);
      const { x, y, z } = pos;
      const dst = radial(pos);
      const shell = p.ink.role === "root";
      const blend = (shell ? 0.65 : 0.11) + 0.79 * ease(1525, 1654, y);
      const fade = ease(1450, 1530, y) * ease(148, 102, abs(x)) * ease(-206, -140, z);
      const alignment = ease(-0.08, 0.52, n.dot(dst));
      n.lerp(dst, Math.min(0.94, blend) * fade * alignment)
        .normalize()
        .toArray(N, j);
    }
  }
}
