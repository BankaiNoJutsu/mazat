import { fold, edge, liftPlane, sidesOf } from "./planes.js";
import { braidTint, bunTint } from "./woven.js";
import { fasten } from "./tail.js";
import { abs, bell, lift, max, ease } from "../../shape.js";

function smooth(n) {
  if (/^(pinch |sweep$|temple -?1|temple tuck|nape -?1|silk pull|knot feeder|swept wing|temple sweep)/.test(n))
    return "shell";
  if (
    /^(temple ribbon|outside ribbon|frame |graduated side|temple fringe|second flute|echo |lower lip|edge of fall|wave fringe|outer fall|crest swoop)/.test(
      n,
    )
  )
    return "lock";
  if (/^(waved fringe|forelock|part curl|part accent|lift$)/.test(n)) return "bang";
  if (/^(fall |nape underlayer|sweep away|gathered fall)/.test(n)) return "sheet";
}
function role(n) {
  if (/^(plait |cross weave|ring )/.test(n)) return "woven";
  if (/^(rosette|roll$|outer roll|return$|soft pleat|reverse fold|loose wrap)/.test(n)) return "roll";
  if (
    /^(under pen|inside graduation|fall bed|fall underrun|nape underlayer|nape -?1|low twist|temple sweep ear turn)/.test(
      n,
    )
  )
    return "liner";
  if (
    /^(plume pen|loose side|.* tendril|left ribbon|right edge|part accent|upturn|loose end|.*crest|inner blade|lower lip)/.test(
      n,
    )
  )
    return "fine";
  if (/^(fall inlay|fall outside gliss|second flute|echo |edge of fall|pinch |temple sweep lift)/.test(n))
    return "overlap";
  return { bang: "bang", sheet: "fall", lock: "cheek" }[smooth(n)];
}
function tint(group, p, h) {
  const n = p.name,
    i = h.cutIndex;
  if (group === "woven") {
    if (i === 57) return braidTint(p, 2.77, 0.156, 0.214, 0.044);
    if (i === 30) return braidTint(p, 3.333, 0.239);
    return braidTint(p, 2.61, 0.143);
  }
  if (group === "roll") return bunTint(p, i === 30 ? 0.154 : 0.119);
  if (n === "clasp") return fasten;
  if (n === "gathered fall")
    return {
      layer: () => 0,
      edge: (e, u, v) => max(0.327 * ease(0.753, 0.94, v), ease(0.271, 0.737, e)),
      shade: (d, x, y, z, u, v, under) => {
        const bend = u - 0.28 - 0.109 * bell(v - 0.525, 0.25);
        return (
          0.17 +
          0.243 * ease(0.29, 0.015, v) +
          under * 0.105 +
          lift(v, 0.053, 0.231, 0.862, 1) *
            (0.124 * ease(0.317, 0.475, abs(u - 0.5)) +
              max(0.325 * ease(0.061, 0.026, abs(bend)), 0.173 * ease(0.194, 0.117, abs(bend))) -
              0.121 * bell(u - 0.675, 0.19))
        );
      },
    };
  if (n.startsWith("under pen")) return { edge: (e) => 0.54 * ease(0.249, 0.887, e) };
  if (/^(silk pull|temple sweep|sweep$|pinch |temple -?1|knot feeder|swept wing|temple tuck)/.test(n))
    return {
      edge: (e, u, v, y) =>
        max(0.11 * lift(v, 0.091, 0.289, 0.682, 0.907), ease(0.398, 0.834, e)) *
        (0.38 + 0.62 * ease(1667, 1548, y)) *
        (1 - 0.74 * lift(y, 1528, 1547, 1613, 1631) * ease(0.192, 0.076, e)),
      shade: (d, x, y, z, u, v, under) => d + 0.024 * ease(-92, -129, z) * lift(y, 1451, 1511, 1590, 1627),
    };
  if (group === "fine")
    return {
      layer: () => (n === "lick" ? 0 : 0.434),
      edge: (e, u, v) => max(0.218 * ease(0.61, 0.932, v), 0.731 * ease(0.347, 0.842, e)),
      shade: (d, x, y, z, u, v) => (n === "lick" ? 0.109 + 0.071 * v : d + 0.058 * ease(0.51, 0.94, v)),
    };
  if (i === 39 || i === 38) {
    const liner = group === "liner",
      lock = group === "cheek",
      short = i === 39;
    return {
      edge: (e, u, v, y) =>
        max((group === "overlap" || liner ? 0.154 : 0.326) * ease(0.79, 0.955, v), ease(0.324, 0.764, e)) *
        (0.44 + 0.56 * max(ease(1668, 1573, y), ease(0.73, 0.91, e))),
      shade: (d, x, y, z, u, v, under) => {
        // Keep the soft nape transition of Long Layers. Deepen just the
        // points where the braid rests on the loose fabric of the hair.
        const pocket = lift(y, short ? 1206 : 1176, 1315, 1467, 1526) * ease(134, 90, abs(x)) * ease(-18, -75, z);
        let level = d - (0.084 * liner + 0.061 * under + 0.059) * pocket;
        if (short) level += 0.113 * bell(y - (1528 + abs(x) * 0.25), 17) * ease(-44, -129, z);
        if (lock)
          level += lift(v, 0.38, 0.61, 0.893, 1) * (0.105 * ease(0.285, 0.092, u) - 0.072 * bell(u - 0.691, 0.183));
        return level;
      },
    };
  }
}

function seatTemple(h) {
  // The narrow accent turns into the root of the hime section.
  // Tuck this part in above the eye and leave its loose end untouched.
  const v = h.pos;
  for (const p of h.parts)
    if (p.name.startsWith("second flute")) {
      for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
        const t = lift(v[i + 1], 1528, 1576, 1598, 1618);
        v[i] *= 1 - 0.049 * t;
        v[i + 2] -= 2.25 * t;
      }
    }
}
export const ribbons = {
  30: { layout: rosette, wrapped: true, protect: true, role, region: tint, smooth, bottom: 1416 },
  38: { layout: princess, floor: 942, adjust: seatTemple, role, region: tint, smooth, bottom: 1032 },
  39: { layout: garland, protect: true, floor: 1148, role, region: tint, smooth, bottom: 1243 },
  57: { layout: twist, wrapped: true, protect: true, role, region: tint, smooth, bottom: 1398 },
};
function rosette(f, sides, r) {
  // Cheek panels hang separately from the upswept lengths. Feather
  // the join above the ear. From there the arcs all lead to the low tie.
  edge(r, 1, [
    [-7, 1804],
    [-5, 1780, 1.96],
    [-2, 1759, 2.06],
    [-5, 1739, 1.61],
    [-7, 1713],
  ]);
  fold(
    r,
    -1,
    [
      [-5, 1774],
      [-23, 1776, 2.98],
      [-44, 1785, 1.96],
      [-69, 1806],
    ],
    0.189,
    0.319,
  );
  edge(r, 1, [
    [-2, 1758],
    [19, 1757, 2.87],
    [44, 1763, 2.16],
    [75, 1781],
  ]);
  fold(f, -1, [
    [-14, 1642],
    [-27, 1601, 1.74],
    [-33, 1559, 3.79],
    [-31, 1523],
  ]);
  fold(f, 1, [
    [4, 1630],
    [17, 1591, 1.57],
    [19, 1558, 3.83],
    [14, 1516],
  ]);
  edge(f, -1, [
    [-45, 1635],
    [-56, 1597, 1.75],
    [-65, 1556, 3.02],
    [-70, 1520],
  ]);
  fold(f, 1, [
    [33, 1629],
    [51, 1592, 2.24],
    [56, 1549, 3.18],
    [53, 1524],
  ]);
  liftPlane(
    f,
    [
      [-73, 1587],
      [-29, 1594, 12],
      [17, 1598, 11],
      [77, 1586],
    ],
    0.137,
  );
  sidesOf(sides, (b, s) => {
    const q = 4 * s;
    fold(b, 1, [
      [-72, 1629],
      [-52 + q, 1582, 1.76],
      [-37 + q, 1520, 2.96],
      [-43 + q, 1478, 4.44],
      [-69, 1434],
    ]);
    edge(b, 1, [
      [-33, 1621],
      [-18 + q, 1579, 1.82],
      [-12, 1537, 3.04],
      [-32, 1483],
    ]);
    fold(b, 1, [
      [-8, 1571],
      [29, 1584 + q, 2.12],
      [71, 1581 + q, 3.92],
      [112, 1555, 2.76],
      [149, 1517],
    ]);
    edge(
      b,
      -1,
      [
        [16, 1618],
        [59, 1612 + q, 1.76],
        [105, 1592 + q, 2.98],
        [136, 1552],
      ],
      0.279,
    );
    fold(
      b,
      -1,
      [
        [32, 1548],
        [63, 1542 + q, 1.72],
        [96, 1524, 3.07],
        [128, 1491],
      ],
      0.194,
      0.308,
    );
    liftPlane(
      b,
      [
        [7, 1588],
        [63, 1596 + q, 13],
        [105, 1574 + q, 15],
        [147, 1539],
      ],
      0.127,
    );
  });
  fold(r, -1, [
    [-5, 1747],
    [-39, 1719, 2.72],
    [-59, 1666, 1.68],
    [-48, 1604, 3.61],
    [-19, 1497],
  ]);
  fold(r, 1, [
    [3, 1713],
    [21, 1675, 1.71],
    [27, 1621, 2.74],
    [22, 1560, 4.17],
    [9, 1490],
  ]);
  edge(r, 1, [
    [68, 1650],
    [85, 1591, 2.39],
    [75, 1543, 3.41],
    [50, 1499],
  ]);
  edge(r, -1, [
    [-102, 1630],
    [-84, 1582, 1.97],
    [-60, 1524, 3.28],
    [-47, 1488],
  ]);
  liftPlane(
    r,
    [
      [-7, 1679],
      [11, 1623, 24],
      [6, 1558, 17],
      [1, 1500],
    ],
    0.122,
  );
}
function princess(f, sides, r) {
  // A small V at the part leads into the broad straight fringe. Stagger
  // the long return shadows so the nape stays very close to the base tone.
  edge(r, -1, [
    [5, 1793],
    [4, 1768, 1.88],
    [5, 1745, 2.21],
    [1, 1692],
  ]);
  edge(r, -1, [
    [5, 1753],
    [-13, 1758, 3.18],
    [-39, 1769, 1.8],
    [-60, 1795],
  ]);
  fold(
    r,
    1,
    [
      [3, 1731],
      [25, 1741, 3.02],
      [47, 1755, 2.14],
      [78, 1786],
    ],
    0.19,
    0.324,
  );
  fold(f, -1, [
    [-22, 1641],
    [-33, 1590, 1.96],
    [-41, 1552, 3.21],
    [-46, 1525],
  ]);
  edge(f, -1, [
    [-3, 1618],
    [-10, 1576, 2.41],
    [-15, 1541, 2.92],
    [-16, 1523],
  ]);
  fold(f, 1, [
    [19, 1632],
    [29, 1593, 1.61],
    [40, 1553, 3.97],
    [40, 1529],
  ]);
  edge(f, 1, [
    [44, 1620],
    [63, 1579, 2.12],
    [65, 1551, 3.11],
    [60, 1520],
  ]);
  liftPlane(
    f,
    [
      [-85, 1587],
      [-43, 1594, 10],
      [-4, 1597, 12],
      [53, 1595, 11],
      [83, 1589],
    ],
    0.131,
  );
  sidesOf(sides, (b, s) => {
    const k = 4 * s;
    fold(b, 1, [
      [-74, 1633],
      [-55, 1573, 1.62],
      [-51 + k, 1511, 2.91],
      [-67 + k, 1453, 4.11],
      [-72 + k, 1396, 4.87],
      [-56, 1334],
    ]);
    edge(b, 1, [
      [-44, 1620],
      [-29 + k, 1569, 1.81],
      [-30 + k, 1514, 2.52],
      [-39 + k, 1453, 3.11],
      [-36, 1373],
    ]);
    fold(b, 1, [
      [-26, 1643],
      [-2 + k, 1596, 1.89],
      [24 + k, 1521, 3.16],
      [67 + k, 1456, 4.71],
      [88, 1369, 3.25],
      [82, 1243],
    ]);
    edge(b, -1, [
      [36, 1611],
      [54, 1547, 2.01],
      [89 + k, 1484, 3.72],
      [112, 1414, 3.42],
      [106, 1324],
    ]);
    liftPlane(
      b,
      [
        [-14, 1581],
        [1, 1523, 14],
        [20 + k, 1463, 19],
        [62, 1408],
      ],
      0.147,
    );
  });
  fold(r, -1, [
    [0, 1721],
    [-29, 1703, 3.25],
    [-51, 1666, 2.44],
    [-76, 1595, 1.8],
    [-86, 1512],
  ]);
  edge(r, 1, [
    [3, 1710],
    [23, 1692, 3.19],
    [58, 1633, 1.81],
    [70, 1552],
  ]);
  fold(
    r,
    -1,
    [
      [-68, 1630],
      [-97, 1577, 1.87],
      [-117, 1474, 2.94],
      [-112, 1373, 3.71],
      [-127, 1248, 4.68],
      [-130, 1121, 3.76],
      [-126, 1039],
    ],
    0.216,
    0.342,
  );
  edge(r, -1, [
    [-31, 1622],
    [-49, 1550, 2.17],
    [-58, 1466, 3.54],
    [-42, 1394, 2.77],
    [-47, 1327],
  ]);
  fold(r, -1, [
    [-57, 1452],
    [-70, 1369, 2.17],
    [-83, 1244, 3.94],
    [-71, 1148, 5.93],
    [-67, 1027],
  ]);
  fold(r, 1, [
    [3, 1660],
    [14, 1604, 1.92],
    [16, 1523, 3.11],
    [5, 1434, 2.07],
    [9, 1343],
  ]);
  edge(r, 1, [
    [-6, 1318],
    [-17, 1247, 2.08],
    [-14, 1129, 3.57],
    [-3, 1018],
  ]);
  fold(r, 1, [
    [72, 1662],
    [97, 1598, 1.74],
    [116, 1512, 2.9],
    [108, 1423, 4.37],
    [116, 1336, 2.89],
    [133, 1262],
  ]);
  fold(r, 1, [
    [59, 1552],
    [51, 1475, 1.68],
    [57, 1377, 2.66],
    [66, 1242, 4.97],
    [51, 1140, 5.88],
    [60, 1023],
  ]);
  edge(r, 1, [
    [97, 1351],
    [111, 1262, 2.42],
    [106, 1158, 4.83],
    [103, 1032],
  ]);
  liftPlane(
    r,
    [
      [36, 1603],
      [49, 1534, 24],
      [27, 1431, 25],
      [34, 1358],
    ],
    0.13,
  );
  liftPlane(
    r,
    [
      [-44, 1324],
      [-40, 1236, 27],
      [-49, 1154, 21],
      [-31, 1061],
    ],
    0.124,
  );
}
function garland(f, sides, r) {
  // Keep the glint and part off axis with the long asymmetric fringe.
  edge(r, 1, [
    [-25, 1804],
    [-21, 1774, 1.89],
    [-17, 1756, 2.18],
    [-13, 1736, 1.84],
    [-7, 1700],
  ]);
  edge(r, -1, [
    [-21, 1770],
    [-37, 1774, 3.63],
    [-58, 1773, 1.96],
    [-87, 1755],
  ]);
  fold(
    r,
    1,
    [
      [-14, 1747],
      [11, 1756, 3.69],
      [43, 1751, 2.17],
      [78, 1728],
    ],
    0.221,
    0.31,
  );
  fold(r, 1, [
    [-10, 1716],
    [16, 1711, 3.48],
    [56, 1678, 1.83],
    [87, 1612],
  ]);
  edge(r, -1, [
    [-9, 1717],
    [-34, 1704, 3.11],
    [-58, 1680, 1.92],
    [-87, 1632],
  ]);
  fold(f, -1, [
    [-35, 1630],
    [-55, 1592, 1.84],
    [-61, 1557, 3.44],
    [-52, 1527],
  ]);
  edge(f, -1, [
    [-22, 1629],
    [-37, 1593, 1.88],
    [-34, 1556, 2.69],
    [-7, 1527],
  ]);
  fold(f, 1, [
    [-6, 1635],
    [-11, 1592, 1.76],
    [0, 1557, 3.45],
    [32, 1520],
  ]);
  edge(f, 1, [
    [9, 1618],
    [24, 1571, 2.53],
    [57, 1527],
  ]);
  fold(f, 1, [
    [32, 1638],
    [47, 1591, 1.74],
    [68, 1558, 3.46],
    [73, 1515],
  ]);
  liftPlane(
    f,
    [
      [-83, 1589],
      [-44, 1596, 12],
      [-1, 1599, 10],
      [48, 1597, 13],
      [74, 1584],
    ],
    0.125,
  );
  sidesOf(sides, (b, s) => {
    const t = 6 * s;
    fold(b, 1, [
      [-71, 1640],
      [-53, 1577, 1.69],
      [-42 + t, 1516, 3.42],
      [-59 + t, 1454, 4.88],
      [-79, 1408],
    ]);
    edge(b, 1, [
      [-33, 1584],
      [-20 + t, 1536, 2.71],
      [-18 + t, 1474, 3.54],
      [-28, 1406],
    ]);
    fold(b, 1, [
      [-23, 1644],
      [18, 1624 + t, 2.16],
      [73, 1595 + t, 3.18],
      [125, 1555],
    ]);
    edge(b, 1, [
      [46, 1649],
      [90, 1625 + t, 1.93],
      [124, 1593, 3.28],
      [156, 1554],
    ]);
    fold(b, 1, [
      [-1, 1557],
      [27 + t, 1513, 2.27],
      [59 + t, 1461, 3.96],
      [65 + t, 1387, 3.01],
      [51, 1310],
    ]);
    edge(b, 1, [
      [69, 1548],
      [83 + t, 1487, 1.97],
      [106 + t, 1423, 3.64],
      [100 + t, 1358, 2.77],
      [117, 1279],
    ]);
    liftPlane(
      b,
      [
        [16, 1541],
        [47, 1498, 14],
        [76, 1452, 16],
        [87, 1388],
      ],
      0.126,
    );
  });
  fold(r, -1, [
    [-59, 1688],
    [-43, 1647, 1.56],
    [-21, 1607, 3.57],
    [25, 1522],
  ]);
  edge(r, 1, [
    [26, 1655],
    [45, 1617, 1.75],
    [54, 1577, 3.44],
    [70, 1530],
  ]);
  fold(r, -1, [
    [-90, 1558],
    [-99, 1489, 1.74],
    [-90, 1416, 3.37],
    [-102, 1336, 4.64],
    [-119, 1264],
  ]);
  fold(r, -1, [
    [-43, 1548],
    [-31, 1489, 2.08],
    [-48, 1412, 3.69],
    [-53, 1334, 5.61],
    [-29, 1254],
  ]);
  edge(r, 1, [
    [38, 1511],
    [59, 1452, 2.87],
    [40, 1376, 4.13],
    [49, 1303, 3.49],
    [79, 1248],
  ]);
  fold(r, 1, [
    [114, 1580],
    [96, 1503, 2.08],
    [103, 1449, 2.99],
    [93, 1382, 4.76],
    [114, 1282],
  ]);
  liftPlane(
    r,
    [
      [81, 1513],
      [74, 1451, 18],
      [57, 1376, 23],
      [86, 1293],
    ],
    0.143,
  );
}
function twist(f, sides, r) {
  // The topknot sits above the chart, painted in local coordinates.
  // Separate the two temple sweeps at the actual part above the left brow.
  edge(r, -1, [
    [21, 1862],
    [14, 1815, 2.42],
    [9, 1772, 2.83],
    [2, 1720],
  ]);
  fold(
    r,
    -1,
    [
      [17, 1799],
      [-7, 1803, 3.36],
      [-40, 1797, 2.24],
      [-88, 1764],
    ],
    0.19,
    0.315,
  );
  edge(r, 1, [
    [11, 1782],
    [34, 1784, 3.74],
    [63, 1778, 2.49],
    [96, 1759],
  ]);
  fold(f, -1, [
    [19, 1628],
    [-6, 1614, 1.85],
    [-41, 1592, 3.28],
    [-74, 1554, 4.36],
    [-89, 1484],
  ]);
  edge(f, -1, [
    [13, 1600],
    [-11, 1581, 1.97],
    [-43, 1563, 3.21],
    [-69, 1514],
  ]);
  edge(f, -1, [
    [12, 1657],
    [-39, 1632, 2.26],
    [-73, 1597, 3.11],
    [-92, 1531],
  ]);
  fold(f, 1, [
    [24, 1638],
    [52, 1619, 1.89],
    [74, 1595, 3.61],
    [106, 1576],
  ]);
  edge(f, 1, [
    [24, 1617],
    [47, 1589, 2.18],
    [60, 1558, 2.52],
    [70, 1523],
  ]);
  liftPlane(
    f,
    [
      [-91, 1552],
      [-68, 1587, 11],
      [-37, 1613, 13],
      [10, 1632],
    ],
    0.145,
  );
  const [left, right] = sides;
  fold(left, 1, [
    [-54, 1597],
    [-51, 1544, 1.86],
    [-71, 1482, 3.98],
    [-74, 1439, 3.84],
    [-62, 1371],
  ]);
  edge(left, 1, [
    [-31, 1586],
    [-35, 1537, 1.74],
    [-48, 1485, 3.56],
    [-64, 1419],
  ]);
  fold(left, 1, [
    [-16, 1649],
    [16, 1621, 2.46],
    [65, 1610, 4.22],
    [149, 1627],
  ]);
  fold(left, -1, [
    [-24, 1543],
    [13, 1533, 2.12],
    [72, 1538, 3.63],
    [135, 1579, 2.49],
    [177, 1621],
  ]);
  liftPlane(
    left,
    [
      [-7, 1590],
      [41, 1573, 17],
      [95, 1579, 16],
      [156, 1614],
    ],
    0.144,
  );
  fold(right, 1, [
    [-59, 1636],
    [-15, 1604, 2.11],
    [35, 1588, 3.79],
    [97, 1592, 3.11],
    [163, 1622],
  ]);
  edge(right, 1, [
    [-32, 1644],
    [20, 1626, 2.42],
    [76, 1623, 3.43],
    [125, 1631],
  ]);
  fold(right, -1, [
    [-33, 1558],
    [17, 1537, 1.81],
    [67, 1537, 2.92],
    [129, 1574],
  ]);
  edge(right, 1, [
    [-39, 1532],
    [-27, 1486, 2.23],
    [-21, 1444, 2.79],
    [-35, 1387],
  ]);
  liftPlane(
    right,
    [
      [-53, 1601],
      [-10, 1574, 14],
      [59, 1567, 19],
      [123, 1593],
    ],
    0.13,
  );
  fold(r, -1, [
    [-17, 1691],
    [-56, 1612, 2.26],
    [-76, 1557, 4.02],
    [-80, 1503, 3.61],
    [-70, 1439],
  ]);
  edge(r, -1, [
    [-25, 1611],
    [-38, 1547, 2.01],
    [-46, 1487, 3.36],
    [-39, 1439],
  ]);
  fold(r, 1, [
    [5, 1643],
    [24, 1579, 2.12],
    [23, 1522, 4.64],
    [7, 1459, 3.11],
    [-17, 1430],
  ]);
  fold(r, 1, [
    [22, 1657],
    [70, 1599, 2.39],
    [83, 1547, 4.31],
    [66, 1474, 3.85],
    [51, 1440],
  ]);
  liftPlane(
    r,
    [
      [1, 1628],
      [-10, 1559, 19],
      [-17, 1494, 21],
      [-6, 1441],
    ],
    0.155,
  );
}
