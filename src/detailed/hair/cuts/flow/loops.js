import { fold, edge, liftPlane, sidesOf } from "./planes.js";
import { braidTint, bunTint } from "./woven.js";
import { fasten } from "./tail.js";
import { abs, bell, max, ease, lift, sin, PI, vec, unit } from "../../shape.js";

function smooth(n) {
  if (/^(temple sweep|silk pull|temple tuck|knot feeder|fold into bun|waved temple|clean roll|temple wave)/.test(n))
    return "shell";
  if (
    /^(long angular|temple hair|waved inner|face leaf|temple leaf|edge of fan|wave fringe|temple folding curl|long curl)/.test(
      n,
    )
  )
    return "lock";
  if (/^(second blade|little hook|marcel|rail|hairline rail|root inlay)/.test(n)) return "bang";
}
function role(n) {
  if (/^(edge inlay|rail|hairline rail|root inlay|temple sweep near ear|temple folding curl)/.test(n))
    return "liner";
  if (/^(chignon|spiral)/.test(n)) return "coil";
  if (/^high twist/.test(n)) return "roll";
  if (/^(hair rope|plait over temple|hanging braid|loop braid)/.test(n)) return "braid";
  if (/^(bow tie|lock-?1)/.test(n)) return "band";
  if (/^loop/.test(n)) return "loop";
  if (
    /^(tendril|fine |wave veil|parted tip|thin tips|.*trace|rise at part|second blade|inverted wisp|spring root|wave end|little hook|tag)/.test(
      n,
    )
  )
    return "fine";
  if (/^(temple sweep lift|waved inner|rising strand|curl inner|fold into bun|edge of fan)/.test(n))
    return "overlap";
  if (/^(flip|small curl|descending wave)/.test(n)) return "bang";
  return { bang: "bang", lock: "cheek" }[smooth(n)];
}
function roll(n) {
  // The pin, turned sections and tucked ends are three distinct planes.
  // Do not tile the same highlight per lock or put the scalp part on the bun.
  const core = n.endsWith("tulip"),
    turn = n.includes(" turn"),
    accent = n.includes(" tuck");
  const k = Number(n.slice(-1)) || 0;
  const bind = n.startsWith("chignon");
  const emphasis = (bind ? [1, 4, 6] : [0, 3, 5, 7]).includes(k);
  return {
    layer: () => 0,
    edge: (e) => max(turn ? 0.217 : 0, ease(0.321, 0.794, e) * (accent ? 0.57 : 1)),
    shade: (d, x, y, z, u, v, under) => {
      const inwards = bind ? u : 1 - u;
      const bright = lift(v, 0.061, 0.255, 0.658, 0.927);
      const base = 0.124 + 0.038 * ease(-154, -83, z) + 0.157 * ease(1665, 1612, y) + 0.148 * under;
      if (core) return base + 0.116 + 0.104 * ease(0.181, 0.03, v);
      if (accent) return base - 0.031 * bright;
      if (turn) return base + 0.044 + 0.14 * ease(0.236, 0.458, abs(u - 0.5));
      const seam = abs(inwards - 0.251 - 0.107 * sin(1.85 * PI * v + k * 1.51));
      return (
        base +
        0.204 * ease(0.191, 0.019, v) +
        0.128 * ease(0.225, 0.476, abs(u - 0.5)) +
        bright *
          ((emphasis ? 0.229 : 0.084) * ease(0.158, 0.038, seam) -
            0.131 * bell(u - 0.52, 0.262) * bell(v - 0.368 + 0.069 * sin(k * 2.41), 0.245))
      );
    },
  };
}
function region(g, p, h) {
  const n = p.name,
    id = h.cutIndex;
  if (id === 59 && n.startsWith("silk fringe"))
    return {
      // Let the stepped tips describe the blunt edge. Hide the inner
      // per-lock strokes in the continuous plane above the cut.
      edge: (e, u, v, y) =>
        max(0.265 * ease(0.855, 0.98, v), ease(0.6, 0.938, e)) * (0.28 + 0.72 * ease(1583, 1538, y)),
      shade: (d, x, y, z, u, v) => d - 0.038 * ease(0.533, 0.957, v),
    };
  if (g === "coil") return roll(n);
  if (g === "roll") return bunTint(p, 0.117);
  if (g === "braid") {
    if (id === 55) return braidTint(p, 3.285, 0.178);
    if (id === 56) return braidTint(p, 2.997, 0.155);
    return n.startsWith("hanging") ? braidTint(p, 2.648, 0.246) : braidTint(p, 2.23, 0.184);
  }
  if (g === "band") return fasten;
  if (g === "loop")
    return {
      layer: () => 0,
      edge: (e) => max(0.181, ease(0.24, 0.714, e)),
      shade: (d, x, y, z, u, v, under) => {
        const q = abs(u - 0.425 - 0.142 * sin(2 * PI * v));
        return (
          0.165 +
          0.171 * under +
          0.11 * ease(0.28, 0.46, abs(u - 0.5)) +
          0.173 * ease(0.208, 0.026, v) +
          0.146 * ease(0.697, 0.99, v) +
          0.251 * ease(0.15, 0.042, q) * lift(v, 0.076, 0.2, 0.76, 0.939) -
          0.188 * bell(v - 0.4, 0.17) * bell(u - 0.54, 0.29)
        );
      },
    };
  if (g === "fine") {
    const away = /^(tag|rise at part|inverted wisp|spring root)/.test(n);
    return {
      layer: () => (away ? 0 : 0.436),
      edge: (e, u, v, y) => max(0.162 * ease(0.79, 0.95, v), 0.762 * ease(0.352, 0.858, e)),
      shade: (d, x, y, z, u, v) =>
        away ? (n.startsWith("tag") ? 0.346 - 0.131 * v : 0.123 + 0.037 * v) : d + 0.023,
    };
  }
  if (
    /^(temple sweep|silk pull|temple tuck|knot feeder|rising strand|fold into bun|clean roll|root inlay|edge inlay|rail|hairline rail)/.test(
      n,
    )
  )
    return {
      edge: (e, u, v, y) =>
        max(0.11 * lift(v, 0.091, 0.289, 0.682, 0.907), ease(0.398, 0.834, e)) *
        (0.35 + 0.65 * ease(1667, 1548, y)) *
        (1 - 0.74 * lift(y, 1528, 1547, 1613, 1631) * ease(0.192, 0.076, e)),
      shade: (d, x, y, z, u, v) => d + 0.053 * ease(-68, -137, z) * lift(y, 1472, 1539, 1591, 1648),
    };
  if (g === "cheek" || g === "bang")
    return {
      edge: (e, u, v, y) =>
        max(0.346 * ease(0.718, 0.958, v), ease(0.349, 0.787, e)) *
        (0.391 + 0.609 * max(ease(1653, 1568, y), ease(0.671, 0.901, e))),
      shade: (d, x, y, z, u, v) =>
        d + lift(v, 0.162, 0.467, 0.827, 1) * (0.063 * ease(0.46, 0.131, u) - 0.048 * bell(u - 0.651, 0.213)),
    };
}
// The short turn above the ear passes the boundary between two
// guides. Derive the edge direction from the actual section instead
// of a tiny differential across the boundary. Both vertices at the
// closing seam must share the exact same normal.
function turnRims(h, p) {
  const { start, stride, length, m, back } = p,
    P = h.pos;
  for (let j = 0; j < length; j++) {
    const lo = start + j * stride,
      hi = lo + 3 * m;
    const a = vec().fromArray(P, lo),
      b = vec().fromArray(P, hi);
    const across = b.clone().sub(a).normalize();
    for (const offset of [lo, hi]) {
      const { x, y, z } = offset === lo ? a : b;
      const root = unit(x, 0.84 * (y - 1552), 0.845 * (z + 31));
      root.addScaledVector(across, (offset === lo ? -1 : 1) * 0.36).normalize();
      root.toArray(h.nor, offset);
      if (offset === lo) root.toArray(h.nor, hi + 3 * back);
    }
  }
}
// Keep all three sections of the braid locked together. Sink them
// slightly where they leave the rolled bang, raise them just over the
// temple and tuck them back below the knot at the other end.
function seatBraid(h) {
  const P = h.pos;
  for (const p of h.parts) {
    if (p.name.startsWith("temple sweep near ear")) turnRims(h, p);
    if (!p.name.startsWith("plait over temple")) continue;
    for (let j = 0; j < p.length; j++) {
      const t = (24 * j) / p.n;
      const d =
        -5.55 * lift(t, 1.6, 3.51, 5.5, 8.8) +
        4.37 * lift(t, 8.1, 11.1, 16.7, 19.7) +
        3.96 * lift(t, 17.5, 20.5, 21.2, 23.47);
      const lo = p.start + j * p.stride;
      for (let k = lo; k < lo + p.stride; k += 3) {
        const x = P[k],
          y = P[k + 1] - 1552,
          z = P[k + 2] + 25,
          s = d / Math.hypot(x, y, z);
        P[k] += x * s;
        P[k + 1] += y * s;
        P[k + 2] += z * s;
      }
    }
  }
}
const style = (layout, bottom) => ({ layout, bottom, protect: true, wrapped: true, role, smooth, region });
export const loops = {
  55: style(top, 1365),
  56: { ...style(high, 1372), adjust: seatBraid },
  58: style(coiled, 1377),
  59: style(double, 1348),
};
function top(f, sides, r) {
  // The flyaway marks an off-centre root, with tension up to the pin.
  edge(r, 1, [
    [-11, 1866],
    [-7, 1824, 1.49],
    [-3, 1761, 2.07],
    [-4, 1736, 2.68],
    [-2, 1701],
  ]);
  fold(
    r,
    -1,
    [
      [-6, 1748],
      [-24, 1746, 2.91],
      [-54, 1731, 1.67],
      [-78, 1703],
    ],
    0.169,
    0.283,
  );
  edge(r, 1, [
    [-3, 1758],
    [11, 1761, 3.26],
    [47, 1754, 2.39],
    [84, 1731],
  ]);
  edge(r, -1, [
    [-7, 1798],
    [-22, 1804, 2.31],
    [-47, 1829],
  ]);
  fold(f, -1, [
    [-24, 1641],
    [-29, 1593, 1.69],
    [-25, 1566, 2.98],
    [-9, 1532],
  ]);
  fold(f, 1, [
    [3, 1630],
    [11, 1591, 2.17],
    [31, 1548, 3.78],
    [54, 1524],
  ]);
  edge(f, -1, [
    [-49, 1629],
    [-65, 1580, 2.46],
    [-61, 1540, 3.49],
    [-45, 1509],
  ]);
  fold(f, 1, [
    [39, 1633],
    [59, 1593, 1.74],
    [70, 1548, 3.62],
    [62, 1504],
  ]);
  liftPlane(
    f,
    [
      [-81, 1589],
      [-38, 1598, 13],
      [-1, 1596, 11],
      [55, 1593, 12],
      [83, 1584],
    ],
    0.131,
  );
  sidesOf(sides, (b, s) => {
    const k = 4 * s;
    fold(b, 1, [
      [-56, 1650],
      [-41, 1609, 1.93],
      [-37 + k, 1544, 3.16],
      [-47 + k, 1471, 4.34],
      [-70, 1369],
    ]);
    edge(b, -1, [
      [-38, 1614],
      [-22 + k, 1568, 1.91],
      [-21 + k, 1523, 2.94],
      [-31, 1477],
    ]);
    fold(
      b,
      -1,
      [
        [0, 1611],
        [41, 1616 + k, 2.21],
        [89, 1629 + k, 3.63],
        [147, 1659],
      ],
      0.217,
      0.331,
    );
    fold(b, -1, [
      [-9, 1577],
      [39, 1570 + k, 1.73],
      [92, 1582 + k, 3.96],
      [147, 1623, 2.49],
      [179, 1659],
    ]);
    edge(b, -1, [
      [27, 1546],
      [71, 1549 + k, 2.73],
      [114, 1569 + k, 3.54],
      [157, 1612],
    ]);
    liftPlane(
      b,
      [
        [0, 1597],
        [43, 1596 + k, 13],
        [105, 1611, 15],
        [158, 1648],
      ],
      0.125,
    );
  });
  fold(r, -1, [
    [-13, 1642],
    [-34, 1583, 1.86],
    [-50, 1528, 3.24],
    [-63, 1485],
  ]);
  edge(r, -1, [
    [-4, 1625],
    [-6, 1567, 1.58],
    [-19, 1501, 3.16],
    [-11, 1431],
  ]);
  fold(r, 1, [
    [10, 1640],
    [37, 1571, 2.31],
    [39, 1519, 4.05],
    [22, 1451],
  ]);
  edge(r, 1, [
    [21, 1618],
    [58, 1564, 2.42],
    [76, 1515, 1.97],
    [79, 1496],
  ]);
  liftPlane(
    r,
    [
      [4, 1614],
      [6, 1577, 16],
      [3, 1498, 18],
      [9, 1450],
    ],
    0.136,
  );
}
function high(f, sides, r) {
  // One continuous, very slight part, stopping short of the pin. The wave
  // crosses the left side of the brow once. The other side feeds the plait.
  edge(r, -1, [
    [20, 1888],
    [17, 1859, 1.46],
    [16, 1817, 2.01],
    [12, 1774, 2.34],
    [8, 1713],
  ]);
  fold(
    r,
    -1,
    [
      [14, 1784],
      [-8, 1789, 3.39],
      [-44, 1782, 2.31],
      [-84, 1752],
    ],
    0.191,
    0.315,
  );
  edge(r, 1, [
    [10, 1750],
    [37, 1754, 3.61],
    [72, 1741, 2.29],
    [94, 1706],
  ]);
  fold(
    f,
    -1,
    [
      [13, 1610],
      [5, 1627, 2.21],
      [-26, 1623, 3.42],
      [-59, 1595, 4.61],
      [-84, 1544],
    ],
    0.214,
    0.349,
  );
  edge(
    f,
    -1,
    [
      [5, 1612],
      [-18, 1603, 2.15],
      [-49, 1586, 2.97],
      [-67, 1550],
    ],
    0.304,
  );
  fold(
    f,
    1,
    [
      [20, 1622],
      [39, 1617, 2.08],
      [65, 1599, 3.71],
      [84, 1561],
    ],
    0.211,
    0.345,
  );
  liftPlane(
    f,
    [
      [-75, 1596],
      [-45, 1621, 9],
      [-18, 1635, 12],
      [8, 1633],
    ],
    0.137,
  );
  liftPlane(
    f,
    [
      [22, 1620],
      [52, 1617, 12],
      [84, 1586],
    ],
    0.132,
  );
  const [a, b] = sides;
  fold(a, 1, [
    [-68, 1616],
    [-57, 1578, 2.11],
    [-58, 1538, 4.01],
    [-67, 1492, 2.68],
    [-63, 1429],
  ]);
  edge(b, 1, [
    [-68, 1593],
    [-50, 1554, 2.34],
    [-48, 1506, 2.98],
    [-61, 1410],
  ]);
  fold(a, -1, [
    [-40, 1608],
    [1, 1597, 1.95],
    [54, 1591, 4.01],
    [111, 1603, 3.47],
    [169, 1640],
  ]);
  edge(a, -1, [
    [-12, 1644],
    [33, 1629, 1.79],
    [85, 1625, 2.88],
    [137, 1643],
  ]);
  fold(a, -1, [
    [-19, 1562],
    [31, 1551, 1.79],
    [81, 1561, 3.46],
    [139, 1595],
  ]);
  liftPlane(
    a,
    [
      [-20, 1588],
      [43, 1572, 14],
      [91, 1575, 13],
      [143, 1602],
    ],
    0.136,
  );
  edge(b, -1, [
    [-43, 1641],
    [0, 1624, 1.97],
    [49, 1614, 3.14],
    [113, 1630],
  ]);
  fold(b, -1, [
    [-41, 1575],
    [10, 1560, 1.92],
    [63, 1559, 3.81],
    [111, 1581, 3.73],
    [152, 1626],
  ]);
  liftPlane(
    b,
    [
      [1, 1543],
      [42, 1548, 8.7],
      [91, 1562, 11],
      [119, 1579],
    ],
    0.154,
  );
  fold(r, -1, [
    [-8, 1650],
    [-44, 1594, 1.84],
    [-75, 1540, 3.54],
    [-78, 1472],
  ]);
  edge(r, -1, [
    [-5, 1606],
    [-32, 1551, 2.38],
    [-37, 1498, 3.74],
    [-24, 1449],
  ]);
  fold(r, 1, [
    [14, 1633],
    [24, 1582, 2.05],
    [25, 1517, 4.31],
    [13, 1440],
  ]);
  fold(
    r,
    1,
    [
      [33, 1601],
      [66, 1550, 2.26],
      [74, 1496, 3.69],
      [47, 1441],
    ],
    0.213,
    0.315,
  );
  liftPlane(
    r,
    [
      [-12, 1592],
      [-8, 1568, 14],
      [-8, 1515, 23],
      [-13, 1460],
    ],
    0.134,
  );
}
function coiled(f, sides, r) {
  // The small lock turns away from the larger one. Follow the wave with
  // the shadow, keeping the little skin break above the brow.
  edge(r, -1, [
    [23, 1876],
    [19, 1837, 1.57],
    [16, 1788, 2.52],
    [7, 1744, 2.17],
    [-3, 1705],
  ]);
  edge(r, 1, [
    [16, 1782],
    [39, 1786, 3.24],
    [65, 1780, 1.85],
    [99, 1761],
  ]);
  fold(
    r,
    -1,
    [
      [12, 1762],
      [-11, 1766, 3.41],
      [-46, 1756, 2.2],
      [-86, 1729],
    ],
    0.207,
    0.317,
  );
  fold(f, -1, [
    [16, 1611],
    [-3, 1619, 2.02],
    [-37, 1606, 3.51],
    [-66, 1573, 4.44],
    [-93, 1522],
  ]);
  edge(f, -1, [
    [2, 1642],
    [-30, 1632, 1.74],
    [-71, 1602, 3.18],
    [-89, 1568],
  ]);
  fold(f, 1, [
    [19, 1636],
    [47, 1623, 1.85],
    [77, 1597, 4.18],
    [102, 1585],
  ]);
  edge(f, 1, [
    [24, 1616],
    [54, 1591, 2.12],
    [63, 1556, 2.78],
    [81, 1529],
  ]);
  liftPlane(
    f,
    [
      [-80, 1577],
      [-52, 1611, 9],
      [-18, 1628, 13],
      [15, 1624],
    ],
    0.144,
  );
  liftPlane(
    f,
    [
      [16, 1644],
      [49, 1637, 11],
      [88, 1615],
    ],
    0.136,
  );
  const [a, b] = sides;
  fold(a, 1, [
    [-62, 1618],
    [-57, 1569, 1.69],
    [-64, 1514, 3.87],
    [-79, 1450, 2.37],
    [-63, 1377],
  ]);
  edge(a, 1, [
    [-36, 1559],
    [-24, 1516, 2.51],
    [-32, 1460, 2.76],
    [-53, 1397],
  ]);
  fold(a, -1, [
    [-22, 1627],
    [23, 1606, 1.98],
    [82, 1606, 3.29],
    [129, 1623, 2.41],
    [160, 1645],
  ]);
  fold(a, -1, [
    [-33, 1584],
    [21, 1566, 1.67],
    [79, 1576, 4.29],
    [135, 1604, 2.77],
    [179, 1652],
  ]);
  edge(a, -1, [
    [49, 1541],
    [86, 1553, 1.92],
    [131, 1581, 3.41],
    [157, 1619],
  ]);
  liftPlane(
    a,
    [
      [-27, 1602],
      [24, 1588, 13],
      [104, 1595, 16],
      [148, 1622],
    ],
    0.141,
  );
  fold(b, 1, [
    [-46, 1596],
    [-23, 1558, 2.12],
    [-17, 1504, 3.44],
    [-34, 1451, 3.62],
    [-54, 1372],
  ]);
  fold(b, -1, [
    [-56, 1621],
    [-5, 1598, 1.8],
    [64, 1589, 3.98],
    [114, 1603, 3.16],
    [161, 1631],
  ]);
  edge(b, -1, [
    [-33, 1638],
    [33, 1622, 2.21],
    [79, 1628, 3.15],
    [130, 1647],
  ]);
  fold(b, -1, [
    [1, 1548],
    [47, 1541, 1.92],
    [91, 1556, 3.64],
    [154, 1611],
  ]);
  liftPlane(
    b,
    [
      [-34, 1618],
      [2, 1612, 12],
      [55, 1603, 14],
      [104, 1605],
    ],
    0.147,
  );
  edge(r, -1, [
    [-21, 1611],
    [-64, 1559, 2.14],
    [-78, 1505, 3.42],
    [-72, 1479],
  ]);
  fold(r, -1, [
    [-11, 1618],
    [-35, 1570, 2.36],
    [-40, 1514, 4.34],
    [-18, 1438],
  ]);
  edge(r, 1, [
    [-10, 1642],
    [6, 1583, 1.87],
    [10, 1527, 3.21],
    [4, 1470],
  ]);
  fold(r, 1, [
    [9, 1627],
    [42, 1582, 2.06],
    [62, 1519, 4.31],
    [49, 1456],
  ]);
  liftPlane(
    r,
    [
      [14, 1591],
      [24, 1552, 15],
      [35, 1506, 18],
      [31, 1451],
    ],
    0.134,
  );
}
function double(f, sides, r) {
  // A true centre split. Send the rear folds up and OUT toward the two
  // ties. A low central shadow would suggest a third, nonexistent tie.
  edge(r, 1, [
    [0, 1850],
    [3, 1811, 1.63],
    [0, 1768, 2.29],
    [1, 1705, 1.61],
    [-1, 1640, 1.38],
    [1, 1589, 2.04],
    [0, 1511, 1.76],
    [0, 1441],
  ]);
  // Two tapering separations, lower on the fringe than the side locks.
  edge(
    f,
    -1,
    [
      [-30, 1596],
      [-35, 1560, 1.13],
      [-34, 1539, 2.06],
      [-32, 1520],
    ],
    0.252,
  );
  fold(
    f,
    1,
    [
      [18, 1582],
      [22, 1558, 0.73],
      [26, 1537, 1.51],
      [27, 1523],
    ],
    0.159,
    0.294,
    2.15,
  );
  liftPlane(
    f,
    [
      [-87, 1586],
      [-44, 1596, 13],
      [1, 1599, 15],
      [41, 1596, 12],
      [86, 1589],
    ],
    0.092,
  );
  sidesOf(sides, (b, s) => {
    const q = 3 * s;
    fold(b, 1, [
      [-67, 1638],
      [-51 + q, 1582, 2.18],
      [-51 + q, 1530, 3.57],
      [-71, 1461],
    ]);
    edge(b, -1, [
      [-33, 1627],
      [-19 + q, 1563, 2.26],
      [-23 + q, 1517, 3.25],
      [-56, 1455],
    ]);
    edge(b, -1, [
      [0, 1622 + q],
      [42, 1627 + q, 1.92],
      [75, 1627 + q, 3.64],
      [104, 1618],
    ]);
    fold(b, -1, [
      [-3, 1576],
      [38, 1571 + q, 1.98],
      [81, 1585, 3.89],
      [108, 1619],
    ]);
    edge(b, -1, [
      [26, 1543],
      [59, 1546 + q, 2.12],
      [87, 1567, 3.69],
      [107, 1601],
    ]);
    liftPlane(
      b,
      [
        [6, 1603],
        [38, 1598, 13],
        [68, 1604, 11],
        [94, 1618],
      ],
      0.124,
    );
    fold(
      r,
      s,
      [
        [0, 1784 + q],
        [24 * s, 1787 + q, 2.81],
        [59 * s, 1772 + q, 2.21],
        [97 * s, 1727],
      ],
      0.192,
      0.301,
    );
    if (s > 0)
      edge(
        r,
        s,
        [
          [s, 1737 + q],
          [36 * s, 1738, 2.89],
          [74 * s, 1720, 1.65],
          [104 * s, 1692],
        ],
        0.286,
      );
    fold(
      r,
      s,
      [
        [s, 1674 + q],
        [33 * s, 1687, 1.96],
        [64 * s, 1682, 2.97],
        [116 * s, 1651],
      ],
      0.191,
      0.294,
    );
    if (s < 0)
      edge(r, s, [
        [0, 1592],
        [41 * s, 1631 + q, 2.17],
        [84 * s, 1645, 3.09],
        [112 * s, 1644],
      ]);
    fold(
      r,
      -s,
      [
        [7 * s, 1505 + 2 * q],
        [38 * s, 1568 + q, 1.67],
        [71 * s, 1611 + q, 3.84],
        [111 * s, 1634],
      ],
      0.209,
      0.317,
    );
    fold(
      r,
      -s,
      [
        [s, 1443 + q],
        [27 * s, 1498 + q, 1.49],
        [69 * s, 1560, 3.14],
        [121 * s, 1614],
      ],
      0.182,
      0.309,
    );
    edge(
      r,
      -s,
      [
        [54 * s, 1466],
        [78 * s, 1503, 1.74],
        [106 * s, 1545, 2.83],
        [133 * s, 1589],
      ],
      0.267,
    );
    liftPlane(
      r,
      [
        [12 * s, 1492],
        [47 * s, 1547 + q, 14],
        [84 * s, 1588 + q, 17],
        [111 * s, 1614],
      ],
      0.13,
    );
  });
}
