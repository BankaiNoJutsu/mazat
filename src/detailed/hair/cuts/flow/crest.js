import { shortCut } from "./barber.js";
import { fold, edge, liftPlane, sidesOf } from "./planes.js";
import { ease, lift, max, abs, unit, vec } from "../../shape.js";

// A short circular part. It grows into the forelock instead of splitting
// all the way along the head. Pull the brush toward the longest barb.
export function spiral(r, x, y, spin = 1, shade = 0.95) {
  const trace = (s, rows, a = 0.332) =>
    edge(
      r,
      s * spin,
      rows.map(([i, j, w]) => [x + spin * i, y + j, w]),
      a * shade,
    );
  trace(1, [
    [27, 43],
    [10, 25, 1.91],
    [1, 11, 3.16],
    [0, -5],
  ]);
  trace(-1, [
    [-70, 0],
    [-30, 11, 1.87],
    [-8, 6, 3.52],
    [4, 0],
  ]);
  trace(1, [
    [5, 3],
    [-10, -15, 2.95],
    [-22, -47, 1.87],
    [-24, -94],
  ]);
  trace(
    -1,
    [
      [-1, -1],
      [28, -7, 3.62],
      [60, -2, 1.58],
      [83, 13],
    ],
    0.35,
  );
  trace(
    -1,
    [
      [-3, 3],
      [14, -15, 3.26],
      [43, -42, 1.77],
      [75, -93],
    ],
    0.291,
  );
  trace(
    -1,
    [
      [1, 0],
      [-28, -12, 1.82],
      [-62, -44],
    ],
    0.226,
  );
  trace(
    1,
    [
      [0, 1],
      [-10, 24, 1.97],
      [-47, 57],
    ],
    0.213,
  );
}
function scissored(name) {
  if (
    /^(temple coat|afterwind|temple satin|rear dart|bevel|high layer|comet |under |reverse |wind |high wind|near ear|pointed side)/.test(
      name,
    )
  )
    return "sheet";
  if (
    /^(parted up|brushed quiff|under roll|parted ridge|detached curl|dry brush|question |rear overhang|crossover|cross left|inner needle|gap key|sprig |chisel|diagonal fringe|widow |taper |peak |weight|spring|overlap |cut high)/.test(
      name,
    )
  )
    return "bang";
}
function directed(layout, extra = {}) {
  const base = shortCut(layout);
  return {
    ...base,
    smooth: (n) => scissored(n) || base.smooth(n),
    role: (n) => {
      if (/(accent| fine|lick|needle|nick|flute|flick|sprig)/.test(n)) return "fine";
      if (/^(temple coat lining|under roll|brushed quiff bed|gap key|under |afterwind nape)/.test(n))
        return "liner";
      if (/^(afterwind|wind |high layer|temple coat)/.test(n)) return "overlap";
      return { sheet: "fall", bang: "bang" }[scissored(n)] || base.role(n);
    },
    region: (g, p, h) => {
      if (
        /^(parted up|parted ridge|rear overhang|rear turn|lift follow|tip over rear|low aloft|brushed quiff bed)/.test(
          p.name,
        )
      )
        return {
          edge: (e, u, v, y) => 0.77 * ease(0.72, 0.95, e) * ease(1596, 1548, y),
          shade: (d, x, y, z, u, v) =>
            d +
            lift(v, 0.15, 0.49, 0.79, 1.035) *
              (0.076 * lift(u, 0.46, 0.74, 0.91, 1.14) - 0.05 * lift(u, 0.04, 0.19, 0.26, 0.52)),
        };
      if (
        h.cutIndex === 17 &&
        /^(spring|afterwind left flick|afterwind ear flick|under |weight |high wind|pointed side |wind |overlap |afterwind tail)/.test(
          p.name,
        )
      )
        return {
          edge: (e, u, v, y) =>
            max(0.94 * ease(0.39, 0.88, e), 0.25 * ease(0.81, 0.973, v)) *
            (0.08 + 0.92 * max(ease(0.771, 0.975, v), ease(1540, 1491, y))),
          shade: (d, x, y, z, u, v) =>
            d +
            (0.235 + 0.69 * ease(68, -56, z)) *
              lift(v, 0.1, 0.4, 0.72, 1) *
              (0.153 * lift(u, 0.57, 0.81, 0.96, 1.15) - 0.071 * lift(u, 0.02, 0.224, 0.32, 0.48)),
        };
      if (/^brushed quiff/.test(p.name))
        return {
          layer: (x, y, z, u, v) => 0.078 + 0.922 * ease(1648, 1621, y) * ease(49, 80, z),
          edge: (e, u, v, y) => max(0.86 * ease(0.41, 0.87, e), 0.26 * ease(0.82, 0.924, v)),
          shade: (d, x, y, z, u, v, back) =>
            d +
            ease(1606, 1646, y) *
              (lift(v, 0.06, 0.36, 0.82, 1.072) *
                (0.233 * lift(u, 0.36, 0.777, 0.95, 1.2) - 0.108 * lift(u, -0.03, 0.12, 0.24, 0.49)) +
                (back ? 0.061 : 0)),
        };
      if (/^(afterwind (swing down|sweep|over crown|rise)|temple coat (main|curve|spear))/.test(p.name))
        return {
          edge: (e, u, v) => max(0.92 * ease(0.427, 0.913, e), 0.243 * ease(0.72, 0.939, v)),
          shade: (d, x, y, z, u, v) =>
            d +
            lift(v, 0.14, 0.4, 0.77, 0.973) *
              (0.165 * lift(u, 0.48, 0.825, 0.98, 1.12) - 0.074 * lift(u, -0.02, 0.198, 0.36, 0.58)),
        };
      return base.region(g, p, h);
    },
    ...extra,
  };
}
// The high barb crossed two upright folds at the temple. Bend the
// tip into the gap between them, following the main sweep down.
function layBarb(h) {
  for (const p of h.parts)
    if (/^temple coat barb /.test(p.name)) {
      for (let j = 0; j <= p.n; j++) {
        const v = j / p.n,
          f = ease(0.32, 1, v),
          row = p.start + j * p.stride;
        const a = f * 0.283,
          s = Math.sin(a),
          c = Math.cos(a);
        for (let t = 0; t < p.stride; t += 3) {
          const k = row + t,
            x = abs(h.pos[k]),
            z = h.pos[k + 2] + 27;
          const amp = 1 - 0.106 * f;
          h.pos[k] = Math.sign(h.pos[k]) * (c * x - s * z) * amp;
          h.pos[k + 1] -= 13 * f;
          h.pos[k + 2] = (s * x + c * z) * amp - 27;
        }
      }
    }
}
export const crests = {
  0: directed(caesar),
  1: directed(quiff, { adjust: brushOffBrow }),
  6: directed(spiked, { adjust: layBarb }),
  17: directed(wind),
};
function caesar(f, sides, r) {
  spiral(r, -15, 1742, 1, 0.92);
  // The short, asymmetric diagonal fringe breaks just over the eye.
  fold(f, 1, [
    [-1, 1642],
    [-6, 1608, 1.83],
    [-31, 1575, 3.41],
    [-66, 1540],
  ]);
  fold(f, 1, [
    [29, 1631],
    [24, 1599, 1.94],
    [12, 1573, 3.55],
    [1, 1543],
  ]);
  edge(f, 1, [
    [-29, 1630],
    [-59, 1590, 2.56],
    [-95, 1548],
  ]);
  edge(f, -1, [
    [43, 1620],
    [59, 1585, 2.27],
    [59, 1564, 2.85],
    [73, 1543],
  ]);
  liftPlane(
    f,
    [
      [-84, 1571],
      [-41, 1591, 12],
      [8, 1598, 9],
      [70, 1592],
    ],
    0.158,
  );
  sidesOf(sides, (b, s) => {
    const t = s * 5;
    fold(b, 1, [
      [-63, 1616],
      [-47 + t, 1576, 2.08],
      [-14 + t, 1559, 3.48],
      [18, 1545],
    ]);
    fold(b, 1, [
      [-42, 1648],
      [-17 + t, 1606, 1.81],
      [19 + t, 1591, 3.7],
      [79, 1593],
    ]);
    edge(
      b,
      -1,
      [
        [21, 1557],
        [51, 1542, 2.48],
        [80, 1522, 3.53],
        [96, 1485],
      ],
      0.285,
    );
    liftPlane(
      b,
      [
        [-18, 1629],
        [11 + t, 1605, 14],
        [60, 1601, 11],
        [87, 1608],
      ],
      0.157,
    );
  });
  fold(r, -1, [
    [-38, 1646],
    [-64, 1602, 2.17],
    [-73, 1554, 3.73],
    [-50, 1481],
  ]);
  fold(r, 1, [
    [8, 1636],
    [26, 1595, 2.06],
    [20, 1546, 4.35],
    [-11, 1500, 4.06],
    [-19, 1453],
  ]);
  edge(r, 1, [
    [58, 1621],
    [72, 1578, 2.47],
    [65, 1522, 3.19],
    [47, 1491],
  ]);
  edge(r, -1, [
    [-28, 1575],
    [-33, 1527, 2.42],
    [-24, 1492],
  ]);
  liftPlane(r, [
    [-14, 1647],
    [-6, 1581, 18],
    [-18, 1526, 11],
    [-33, 1486],
  ]);
}
function brushOffBrow(h) {
  // Light the common hairline as one mass before letting the raised
  // locks turn away. Their original surfaces overlap at shallow angles.
  for (let j = 0; j < h.pos.length; j += 3) {
    const x = h.pos[j],
      y = h.pos[j + 1],
      z = h.pos[j + 2];
    const w = ease(55, 76, z) * ease(75, 42, abs(x)) * ease(1640, 1609, y);
    if (w < 0.003) continue;
    const v = vec().fromArray(h.nor, j);
    const t = unit(x / 121, (y - 1561) / 147, (z + 21) / 111);
    v.lerp(t, 0.96 * w * ease(-0.19, 0.46, v.dot(t)))
      .normalize()
      .toArray(h.nor, j);
  }
}
function quiff(f, sides, r) {
  // Underfold at the lifted roots. Individual curls carry their own
  // curved shadows, so no strokes run straight through the high ridge.
  edge(r, -1, [
    [-40, 1855],
    [-35, 1774, 2.52],
    [-23, 1714, 1.87],
    [-16, 1688],
  ]);
  fold(
    r,
    1,
    [
      [-30, 1746],
      [-9, 1758, 2.58],
      [24, 1762, 1.52],
      [65, 1752],
    ],
    0.177,
    0.313,
  );
  edge(
    r,
    -1,
    [
      [-25, 1721],
      [-49, 1738, 2.79],
      [-85, 1742],
    ],
    0.254,
  );
  edge(
    r,
    1,
    [
      [-23, 1720],
      [9, 1716, 1.89],
      [37, 1702, 2.62],
      [65, 1669],
    ],
    0.277,
  );
  fold(f, -1, [
    [-35, 1636],
    [-71, 1614, 2.89],
    [-94, 1591, 2.08],
    [-96, 1562],
  ]);
  edge(f, -1, [
    [-45, 1630],
    [-46, 1608, 2.76],
    [-53, 1578],
  ]);
  fold(
    f,
    1,
    [
      [-23, 1572],
      [-19, 1597, 3.84],
      [-5, 1622, 3.06],
      [12, 1638, 1.77],
      [49, 1641],
    ],
    0.215,
    0.345,
  );
  fold(
    f,
    1,
    [
      [-4, 1578],
      [5, 1599, 2.74],
      [31, 1617, 3.68],
      [73, 1611],
    ],
    0.196,
    0.331,
  );
  edge(f, 1, [
    [30, 1582],
    [43, 1594, 2.31],
    [66, 1599, 2.63],
    [88, 1594],
  ]);
  liftPlane(f, [
    [-16, 1598],
    [1, 1620, 8],
    [30, 1629, 7],
    [69, 1625],
  ]);
  sidesOf(sides, (b, s) => {
    const t = s * 9;
    if (s < 0)
      fold(
        b,
        1,
        [
          [-60, 1645],
          [-26, 1636, 1.73],
          [11, 1627, 3.62],
          [47, 1623, 2.09],
          [70, 1609],
        ],
        0.183,
        0.291,
      );
    fold(b, 1, [
      [-85, 1580],
      [-44 + t, 1578, 2.05],
      [-9 + t, 1559, 3.86],
      [42, 1553],
    ]);
    edge(b, -1, [
      [-42, 1571],
      [-22, 1555, 2.16],
      [2, 1541],
    ]);
    fold(b, 1, [
      [-52, 1616],
      [-4, 1608, 1.92],
      [37 + t, 1588, 3.47],
      [78, 1565, 2.75],
      [99, 1534],
    ]);
    edge(b, -1, [
      [23, 1563],
      [67, 1531, 2.99],
      [101, 1484],
    ]);
    liftPlane(
      b,
      [
        [-83, 1596],
        [-37 + t, 1593, 12],
        [8, 1584, 11],
        [31, 1573],
      ],
      0.112,
    );
  });
  fold(r, -1, [
    [-20, 1654],
    [-50, 1590, 2.72],
    [-55, 1546, 3.88],
    [-38, 1485],
  ]);
  edge(r, -1, [
    [-58, 1652],
    [-74, 1609, 1.59],
    [-92, 1582],
  ]);
  edge(r, 1, [
    [3, 1592],
    [18, 1544, 2.07],
    [8, 1493, 2.98],
    [-12, 1460],
  ]);
  fold(r, 1, [
    [10, 1662],
    [53, 1609, 1.73],
    [69, 1553, 4.34],
    [45, 1485],
  ]);
  liftPlane(r, [
    [-15, 1652],
    [-3, 1590, 16],
    [4, 1541, 14],
    [-14, 1489],
  ]);
}
function spiked(f, sides, r) {
  spiral(r, -13, 1744, 1);
  fold(f, -1, [
    [-26, 1642],
    [-26, 1603, 1.85],
    [-50, 1560, 4.28],
    [-76, 1501],
  ]);
  edge(f, 1, [
    [-40, 1629],
    [-65, 1590, 2.44],
    [-78, 1548, 3.44],
    [-75, 1508],
  ]);
  fold(f, -1, [
    [-12, 1642],
    [0, 1600, 1.72],
    [25, 1562, 4.29],
    [60, 1519],
  ]);
  fold(f, -1, [
    [25, 1629],
    [39, 1598, 2.47],
    [69, 1560, 3.72],
    [94, 1501],
  ]);
  edge(f, 1, [
    [-15, 1619],
    [-11, 1592, 1.61],
    [-21, 1563, 2.54],
    [-48, 1530],
  ]);
  liftPlane(
    f,
    [
      [-73, 1590],
      [-26, 1604, 11],
      [10, 1601, 8],
      [83, 1573],
    ],
    0.145,
  );
  sidesOf(sides, (b, s) => {
    const a = 6 * s;
    fold(b, 1, [
      [-67, 1629],
      [-61, 1591, 2.08],
      [-35 + a, 1545, 4.01],
      [-6, 1519, 3.37],
      [5, 1468],
    ]);
    fold(b, 1, [
      [-17, 1639],
      [-3 + a, 1593, 2.12],
      [24 + a, 1555, 3.88],
      [35 + a, 1519, 2.89],
      [22, 1466],
    ]);
    fold(b, 1, [
      [32, 1622],
      [57 + a, 1584, 2.13],
      [76, 1533, 3.96],
      [56, 1476],
    ]);
    liftPlane(
      b,
      [
        [-36, 1619],
        [-26 + a, 1575, 16],
        [2, 1533, 12],
        [21, 1487],
      ],
      0.125,
    );
  });
  fold(r, 1, [
    [17, 1632],
    [19, 1588, 1.81],
    [5, 1547, 3.6],
    [-24, 1501, 4.07],
    [-43, 1455],
  ]);
  edge(r, -1, [
    [-27, 1618],
    [-42, 1564, 1.94],
    [-36, 1526, 3.19],
    [-38, 1486],
  ]);
  fold(r, 1, [
    [58, 1610],
    [66, 1563, 1.96],
    [58, 1526, 3.88],
    [9, 1454],
  ]);
  edge(r, -1, [
    [-42, 1695],
    [-63, 1665, 1.36],
    [-80, 1628],
  ]);
  edge(r, -1, [
    [-76, 1575],
    [-80, 1526, 2.19],
    [-61, 1480],
  ]);
  liftPlane(r, [
    [46, 1633],
    [45, 1580, 19],
    [28, 1522, 13],
    [12, 1493],
  ]);
}
function wind(f, sides, r) {
  // The nape is swept in the opposite direction to the leading flame.
  spiral(r, 3, 1747, -1, 1.08);
  edge(f, 1, [
    [-27, 1621],
    [-39, 1587, 2.21],
    [-34, 1563, 3.55],
    [-11, 1538],
  ]);
  fold(f, -1, [
    [-3, 1640],
    [-9, 1601, 1.69],
    [3, 1562, 4.93],
    [20, 1524],
  ]);
  fold(f, -1, [
    [15, 1634],
    [31, 1593, 2.29],
    [56, 1566, 4.36],
    [79, 1549],
  ]);
  edge(
    f,
    1,
    [
      [20, 1638],
      [44, 1616, 2.36],
      [83, 1602],
    ],
    0.287,
  );
  liftPlane(
    f,
    [
      [-75, 1608],
      [-34, 1600, 11],
      [1, 1598, 9],
      [65, 1590],
    ],
    0.159,
  );
  sidesOf(sides, (b, s) => {
    const i = s * 8;
    // The front sheet crosses two stepped tips above the temple.
    // Paint around the head there so the accent stays continuous.
    if (s < 0)
      fold(
        b,
        1,
        [
          [-105, 1632],
          [-81, 1611, 1.52],
          [-62, 1596, 2.76],
          [-33, 1588],
        ],
        0.183,
        0.292,
        2.29,
      );
    fold(b, 1, [
      [-58, 1582],
      [-55 + i * 0.58, 1557, 1.92],
      [-45 + i * 0.59, 1529, 3.41],
      [-44, 1483],
    ]);
    fold(b, 1, [
      [-22, 1619],
      [-4 + i, 1591, 1.69],
      [25 + i, 1570, 4.26],
      [77, 1562],
    ]);
    edge(
      b,
      -1,
      [
        [-6, 1547],
        [20 + i, 1520, 2.41],
        [51, 1500],
      ],
      0.27,
    );
    edge(b, 1, [
      [3, 1642],
      [27 + i, 1618, 1.83],
      [51, 1602, 3.01],
      [96, 1594],
    ]);
    // Arc around the auricle. The forward flick on the right
    // comes up higher, so it needs a shallower, rearward sweep.
    if (s < 0)
      fold(
        b,
        -1,
        [
          [38, 1554],
          [74, 1540, 1.97],
          [96, 1516, 3.24],
          [102, 1488],
        ],
        0.19,
        0.294,
      );
    else
      fold(b, -1, [
        [57, 1550],
        [74 + i, 1514, 3.1],
        [64, 1475],
      ]);
    liftPlane(
      b,
      [
        [-53, 1612],
        [-17, 1602, 11],
        [34 + i, 1586, 10],
        [71, 1583],
      ],
      0.138,
    );
  });
  fold(r, -1, [
    [-54, 1654],
    [-62, 1613, 2.06],
    [-43, 1577, 3.93],
    [11, 1551],
  ]);
  fold(r, -1, [
    [22, 1646],
    [53, 1594, 2.23],
    [77, 1563, 3.86],
    [103, 1551],
  ]);
  edge(r, 1, [
    [-58, 1597],
    [-80, 1557, 2.19],
    [-77, 1518, 3.37],
    [-47, 1492],
  ]);
  edge(r, -1, [
    [-11, 1652],
    [5, 1617, 1.53],
    [30, 1594, 2.97],
    [60, 1583],
  ]);
  fold(
    r,
    -1,
    [
      [-2, 1544],
      [4, 1522, 1.96],
      [29, 1505, 3.23],
      [55, 1499],
    ],
    0.181,
    0.284,
  );
  edge(r, -1, [
    [-46, 1545],
    [-42, 1508, 2.61],
    [-8, 1460],
  ]);
  liftPlane(
    r,
    [
      [-9, 1621],
      [6, 1584, 22],
      [42, 1567, 13],
      [72, 1568],
    ],
    0.118,
  );
}
