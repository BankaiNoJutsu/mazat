import { outlineField, widthSampler } from "../../src/detailed/hair/cuts/contourMap.js";
import {
  abs,
  mix,
  sin,
  cos,
  PI,
  bell,
  ease,
  clamp,
  lift,
  max,
  min,
  atan2,
} from "../../src/detailed/hair/shape.js";
import { surface } from "../../src/detailed/hair/cuts/shadeGroup.js";
import { edge, fold, liftPlane } from "../../src/detailed/hair/cuts/flow/planes.js";

// Start with a continuous part in head space. Keep the top plane quiet
// as it rolls over the side sheets. Split the highlight just at the part.
function charts({ pin: [, goal], key, loose }) {
  const coil = key === "bun";
  const y = coil ? 1629 : 1473;
  // Bend the whole painted comb around a raised tie as a single field.
  // Moving the end of each stroke independently makes the strokes cross.
  function anchor(h, v) {
    const f = 1 - ease(19, 203, abs(h));
    const bound = coil ? ease(1430, 1612, v) : ease(1659, 1475, v);
    return v + (goal - y) * f * bound;
  }
  const cap = surface([-134, -172, 134, 128], 3.6);
  edge(
    cap,
    1,
    [
      [15, 78],
      [15, 63, 2.01],
      [12, 46, 1.75],
      [12, 28, 1.17],
      [10, 5, 2.1],
      [6, -25, 1.23],
      [8, -47],
    ],
    0.288,
  );
  fold(
    cap,
    -1,
    [
      [12, 36],
      [3, 29, 2.07],
      [-28, 21, 1.94],
      [-65, 30],
      [-79, 39],
    ],
    0.131,
    0.252,
  );
  fold(
    cap,
    1,
    [
      [11, 14],
      [24, 9, 1.36],
      [58, -5, 2],
      [94, -33],
    ],
    0.142,
    0.25,
  );
  fold(
    cap,
    -1,
    [
      [7, -23],
      [-12, -27, 1.5],
      [-48, -47, 2.8],
      [-89, -75],
    ],
    0.17,
    0.25,
  );
  liftPlane(
    cap,
    [
      [0, 46],
      [-31, 47, 12],
      [-74, 48],
    ],
    0.094,
  );
  // Unwrap both flanks and the nape as one comb chart. No individual
  // feeder edge is inked here. The same strokes cross every hidden join.
  const rear = surface([-288, 1046, 288, 1712], 2.95);
  for (const s of [-1, 1]) {
    const line = (hand, points, d = 0.215, ink = 0.332) =>
      fold(
        rear,
        s * hand,
        points.map(([h, v, w]) => [h * s, loose ? v : anchor(h, v), w]),
        d,
        ink,
      );
    const gleam = (points) =>
      liftPlane(
        rear,
        points.map(([h, v, w]) => [h * s, loose ? v : anchor(h, v), w]),
        0.112,
      );
    const off = s < 0 ? 1 : -6;
    if (loose) {
      line(1, [
        [232, 1638],
        [202, 1607 + off, 1.89],
        [170, 1565 + off, 3.04],
        [161, 1511 + off, 3.26],
        [154, 1465 + off],
      ]);
      line(-1, [
        [168, 1645 + off],
        [126, 1589, 1.79],
        [113, 1516 + off, 3.78],
        [99, 1450, 3.19],
        [110, 1393 + off, 2.62],
        [118, 1344 + off],
      ]);
      const phase = s < 0 ? -7 : 6;
      line(1, [
        [20, 1665 + off],
        [42, 1607 + off, 2.36],
        [49, 1538 + off, 3.81],
        [45, 1463, 4.2],
        [61 + phase, 1398, 4.16],
        [64 + phase, 1351 + off, 3.48],
        [56 + phase, 1312],
      ]);
      line(
        -1,
        [
          [71, 1493 + off],
          [80, 1429 + off, 1.3],
          [104, 1359 + off, 3.62],
          [87 + phase, 1283 + off, 3.11],
          [72, 1240 + off],
        ],
        0.201,
        0.301,
      );
      gleam([
        [140, 1621],
        [93, 1583, 11],
        [71, 1523, 18],
        [64, 1458],
      ]);
      gleam([
        [48, 1446 + off],
        [56 + phase, 1376, 12],
        [53 + phase, 1326, 14],
        [53, 1270],
      ]);
    } else if (!coil) {
      line(-1, [
        [245, 1620 + off],
        [181, 1590 + off, 1.67],
        [117, 1554 + off, 3.57],
        [65, 1512 + off, 3.06],
        [15, y + 8],
      ]);
      line(
        -1,
        [
          [249, 1578 + off],
          [194, 1551 + off, 2.31],
          [123, 1512 + off, 3.71],
          [50, y + 6, 1.65],
          [12, y + 3],
        ],
        0.211,
        0.318,
      );
      line(
        1,
        [
          [132, 1494 + off],
          [95, 1481 + off, 1.62],
          [49, y - 1, 1.93],
          [20, y + 2],
        ],
        0.18,
        0.264,
      );
      line(
        1,
        [
          [57, 1668],
          [76, 1601 + off, 1.85],
          [63, 1541, 2.74],
          [21, y + 4],
        ],
        0.187,
        0.292,
      );
      gleam([
        [200, 1575 + off],
        [146, 1544 + off, 8],
        [107, 1519, 13],
        [25, y + 4],
      ]);
    } else {
      line(-1, [
        [253, 1604 + off],
        [186, 1586 + off, 2.73],
        [121, 1588 + off, 3.52],
        [76, 1605 + off, 2.57],
        [31, y + 6],
      ]);
      line(1, [
        [231, 1572 + off],
        [167, 1543 + off, 2.1],
        [112, 1551 + off, 4.12],
        [47, y - 2],
      ]);
      line(1, [
        [145, 1503 + off],
        [118, 1512 + off, 1.38],
        [84, 1540 + off, 2.58],
        [56, 1577 + off, 3.13],
        [14, y],
      ]);
      line(-1, [
        [83, 1432],
        [83, 1473 + off, 1.47],
        [55, 1523, 3.11],
        [27, 1584 + off, 3.48],
        [12, y - 3],
      ]);
      gleam([
        [142, 1530],
        [110, 1531, 9],
        [62, 1568, 8],
        [39, 1599],
      ]);
      gleam([
        [32, 1455],
        [34, 1502 + off, 10],
        [18, 1559, 9],
        [5, 1611],
      ]);
    }
  }
  if (loose) {
    fold(
      rear,
      1,
      [
        [-8, 1512],
        [1, 1453, 1.33],
        [12, 1392, 2.59],
        [7, 1310, 3.44],
        [-18, 1210],
      ],
      0.192,
      0.286,
    );
  } else if (coil) {
    edge(
      rear,
      1,
      [
        [5, 1441],
        [-6, 1477, 1.26],
        [-3, 1526, 1.6],
        [5, 1578],
      ],
      0.263,
    );
  } else {
    fold(
      rear,
      1,
      [
        [1, 1670],
        [15, anchor(15, 1615), 1.89],
        [9, anchor(9, 1542), 3.81],
        [-7, goal + 6],
      ],
      0.237,
      0.322,
    );
  }
  return function (x, y, z) {
    const top = ease(1609, 1664, y);
    const arc = 116 * atan2(x, -z - 28);
    const h = loose ? mix(arc, x, ease(1481, 1392, y)) : arc;
    const k = lift(y, loose ? 1228 : 1362, loose ? 1326 : 1438, 1619, 1672) * ease(270, 183, abs(arc));
    return top * cap.get(x, z) + k * rear.get(h, y);
  };
}
// A tapered cel break and a much narrower painted leading edge. Deliberate
// variation in spacing and run length prevents identical hatch marks.
function blade(t, w) {
  return max(
    0.19 * ease(w + 0.016, w - 0.011, abs(t - 0.74 * w)),
    0.304 * ease(0.36 * w + 0.009, 0.34 * w - 0.017, abs(t)),
  );
}
function mark(u, v, at, width, start, peak, end, amp = 1) {
  const t = lift(v, start, peak, peak, end);
  if (!t) return 0;
  return amp * ease(0.002, 0.15, t) * blade(u - at, width * Math.sqrt(t));
}
function pressure(ink, u, v, inside, y) {
  const { role, side = 1, seed = 0 } = ink;
  const w = side === 1 ? u : 1 - u;
  if (role === "root") return 0.055 * ease(1494, 1435, y);
  if (role === "bed") return 0.052 + 0.04 * ease(1340, 1180, y);
  if (role === "fly") return 0.022 + 0.044 * inside;
  if (role === "feed" || role === "grip") return 0.06 * ease(1518, 1460, y);
  if (role === "fall") {
    const amount = sin(seed * 4.45);
    const split = 0.346 + 0.084 * sin(6 * v + seed) + 0.05 * amount;
    const plane = 0.078 * ease(0.41, 0.048, w) + 0.024 * ease(0.61, 0.981, w);
    const shade = lift(v, 0.02, 0.31, 0.81, 0.97) * (plane - 0.077 * bell(w - 0.59, 0.2));
    const core = mark(w, v, split, 0.146, 0.179 + 0.096 * amount, 0.73, 0.978, seed === 1 ? 0.69 : 0.97);
    const second = seed % 2 === 1 ? mark(w, v, 0.84 - 0.162 * sin(v * 5), 0.048, 0.49, 0.8, 0.975, 0.64) : 0;
    const free = ink.curtain
      ? ease(1379, 1190, y)
      : ease((ink.start ?? 1460) + 88, (ink.start ?? 1460) - 96, y);
    return (
      free *
      (0.057 * inside + shade + max(core, second) + 0.207 * ease(0.091, 0, w) * lift(v, 0.15, 0.53, 0.76, 1))
    );
  }
  if (role === "cheek" || role === "curl" || role === "bang") {
    const thin = role === "curl";
    const shadow = mark(
      w,
      v,
      0.23 + 0.082 * sin(5.1 * v + side * 0.3),
      thin ? 0.06 : 0.11,
      0.06,
      0.48,
      0.926,
      thin ? 0.64 : 0.84,
    );
    const split = role === "cheek" ? mark(w, v, 0.88 - 0.17 * ease(0.57, 1, v), 0.041, 0.56, 0.85, 1, 0.51) : 0;
    return (
      max(shadow, split) +
      0.114 * inside +
      0.068 * ease(0.21, 0.025, w) -
      0.052 * bell(w - 0.52, 0.26) * lift(v, 0.12, 0.33, 0.76, 1)
    );
  }
  return 0;
}
function localTone(d, u, v, under, ink) {
  const { role, seed = 0 } = ink;
  if (role === "braid tie") return 0.373;
  if (role === "band") {
    const t = min(v, 1 - v);
    return (
      0.808 +
      0.05 * ease(0.15, 0.02, t) +
      0.013 * sin(6 * PI * u + v) -
      0.578 * lift(v, 0.23, 0.262, 0.322, 0.361) -
      0.181 * lift(v, 0.72, 0.76, 0.81, 0.86)
    );
  }
  if (role === "braid") {
    const phase = ink.phase(v),
      l = sin(2 * phase);
    const f = cos(PI * 2 * u);
    const q = u + sin(phase) * 0.045;
    const ribbon =
      mark(q, v, 0.105, 0.06, 0.018, 0.52, 0.992, 0.78) + mark(q, v, 0.61, 0.053, 0.1, 0.54, 0.98, 0.66);
    return (
      0.202 +
      0.111 * (1 - abs(f)) -
      0.204 * f * l -
      0.046 * abs(f) +
      0.118 * ease(0.75, 1, v) +
      0.088 * lift(v, 0.02, 0.06, 0.12, 0.19) +
      ribbon
    );
  }
  if (role === "core") return 0.263 + 0.21 * ease(0.72, 1, v);
  if (role === "coil") {
    const f = lift(v, 0.08, 0.34, 0.69, 0.99);
    return (
      0.28 -
      0.19 * f +
      0.18 * under +
      0.253 * ease(0.796, 0.994, v) +
      0.12 * ease(0.3, 0.05, u) +
      0.08 * ease(0.83, 1, u) -
      0.096 * bell(u - 0.54, 0.19) * f +
      mark(u, v, 0.212 + 0.08 * sin(6 * v + seed), 0.084, 0.22, 0.54, 0.91, seed % 3 === 1 ? 0.34 : 0.713)
    );
  }
  return d;
}
export function shade(guide, layout, tier = 1) {
  // A camera-independent perimeter bake, performed once per geometry.
  const field = outlineField(guide, tier, true);
  let chart;
  guide.parts[0].releasePaint = () => {
    chart = null;
  };
  for (const part of guide.parts) {
    const { ink } = part,
      { role } = ink;
    const sample = widthSampler(part, field);
    ink.direct = "c";
    ink.subtle = true;
    part.sweep = (x, y, z, _old, _width, u, v, under) => {
      const coverage = sample(u, v, under);
      const X = abs(x);
      const exposed = ease(0.245, 0.79, coverage);
      let rim = exposed;
      let d = 0.012 + 0.174 * ease(1656, 1448, y) - 0.064 * ease(1329, 1031, y) - 0.122 * bell(y - 1604, 72);
      if (ink.local) {
        d = localTone(d, u, v, under, ink);
        if (role === "braid") rim = max(0.153, exposed);
      } else {
        const root = role === "root";
        const dip = ease(1570, 1430, y);
        const inner = ease(-16, -51, z) * ease(-186, -89, z) * ease(1540, 1393, y) * ease(127, 77, X);
        const home = ink.curtain
          ? 1
          : role === "fall"
            ? ease((ink.start ?? 1460) - 97, (ink.start ?? 1460) + 9, y)
            : role === "fly"
              ? 0
              : 1;
        d += 0.25 * inner + 0.053 * under * dip + pressure(ink, u, v, under, y);
        if (home > 0) d += (chart ??= charts(layout))(x, y, z) * home;
        if (root) {
          if (part.name !== "silk pull") rim *= 0.82;
          if (part.name === "silk pull") rim = max(0.233, exposed);
        } else if (role === "lining") rim = 0;
        else if (role === "fly")
          rim =
            part.name === "part lift"
              ? 0.715 * ease(0.36, 0.86, coverage)
              : max(0.208 * ease(0.47, 0.923, v), 0.73 * exposed);
        else if (role === "bed") rim = 0;
        else if (role === "feed") rim = 0.27 * ease(0.63, 0.94, coverage);
        else if (role === "bang" || role === "curl")
          rim = max(0.28 * ease(0.65, 0.91, v), 0.941 * exposed) * ease(1643, 1570, y);
        else rim = max(0.284 * ease(0.716, 0.968, v), 0.974 * exposed);
        if (role === "cheek") rim *= ease(1590, 1548, y);
      }
      const warmth = (0.187 * ease(4, 85, z) + 0.071 * ease(-74, 18, z)) * lift(y, 1330, 1435, 1511, 1616);
      const base = layout.key === "bun" ? 1362 : 1160;
      if (!Number.isFinite(d + rim)) throw new Error("Invalid shade in " + part.name);
      return [
        154 - 154 * clamp(d, -0.353, 0.865),
        255 * clamp(rim),
        warmth,
        ease(1682, base, y),
        ease(1650, base + 8, y),
      ];
    };
  }
}
