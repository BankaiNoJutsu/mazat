import { ease, lift, max } from "../../shape.js";
import { fold, edge, liftPlane, sidesOf } from "./planes.js";
import { fork } from "./part.js";

// Close scissor cuts. Use a continuous illuminated surface on the short
// undercut. Keep the small lifted tips at the temples and nape distinct.
function finish(n) {
  if (
    /^(back lap|back brush|combed back|between|barber |behind ear|down over ear|hook over ear|low sweep|velvet|back under|undercut|lowest crest|crest toward ear|comb line|ear lift|taper lift|taper round|closer)/.test(
      n,
    )
  )
    return "sheet";
  if (
    /^(short outer|shaped tip|heart|smaller fold|temple arch|drape|break|tight rise|short wedge|crossing ridge|fold toward ear|lower margin|lobe|dry tip|tight side|send|split|contour|flared crest|light edge|fork|brushed back|edge extension|tip inwards|fall|kink|double taper)/.test(
      n,
    )
  )
    return "bang";
}
function group(n) {
  if (/( flute| crest$|^light edge|^comb line)/.test(n)) return "fine";
  if (/^(back under|inset hairline|barber neck|behind ear|hook over ear|between)/.test(n)) return "liner";
  if (/^(back lap|back brush|combed back|barber roll)/.test(n)) return "overlap";
  return { sheet: "fall", bang: "bang" }[finish(n)];
}
function brush(g, p) {
  const n = p.name;
  if (/^fork 1/.test(n))
    return {
      shade: (d, x, y, z, u, v) => d + 0.148 * lift(v, 0.24, 0.34, 0.49, 0.772) * ease(2, -21, x),
      edge: (e, u, v) => max(0.21 * ease(0.56, 0.91, v), 0.92 * ease(0.34, 0.78, e)),
    };
  if (/^(tidy base|short wedge|tight rise|temple low)/.test(n))
    return {
      shade: (d, x, y, z, u, v) => d + lift(y, 1536, 1571, 1594, 1619) * 0.135 + 0.053 * ease(0.54, 0.97, v),
      edge: (e, u, v) => max(0.24 * ease(0.54, 0.91, v), 0.837 * ease(0.41, 0.74, e)),
    };
  if (/^fore \d+$/.test(n))
    return {
      shade: (d, x, y, z, u, v) => d + 0.14 * lift(v, 0.38, 0.68, 0.91, 1.06) * lift(u, 0.41, 0.75, 0.927, 1.09),
      edge: (e, u, v) => max(0.466 * ease(0.606, 0.882, v), 0.97 * ease(0.24, 0.77, e)),
    };
  if (n === "root satin") return { edge: () => 0 };
  if (g === "fine") return { edge: (e, u, v, y) => 0.71 * ease(0.42, 0.91, e) * ease(1646, 1588, y) };
  if (g === "liner" || /^back lap/.test(n))
    return {
      edge: (e, u, v, y) => ease(1546, 1468, y) * max(0.157 * ease(0.84, 0.94, v), 0.88 * ease(0.44, 0.89, e)),
      shade: (d, x, y, z, u, v) => d + 0.094 * lift(v, 0.5, 0.72, 0.91, 1.1) * ease(1526, 1455, y),
    };
  if (/^combed back/.test(n))
    return {
      edge: (e, u, v, y) => max(0.181 * ease(0.84, 0.94, v), 0.88 * ease(0.42, 0.875, e)) * ease(1616, 1555, y),
      shade: (d, x, y, z, u, v) => d + 0.16 * lift(u, 0.43, 0.81, 0.96, 1.1) * lift(v, 0.46, 0.71, 0.91, 1.02),
    };
}
export function shortCut(layout, changes = {}) {
  return { layout, protect: true, bottom: 1450, smooth: finish, role: group, region: brush, ...changes };
}
function arcBrow(h) {
  // The inside of the tight turn doubles back on itself for three rows.
  // Fair that small rim on both the face and underside of the sheet.
  const { start, stride, m, back } = h.parts.find((p) => p.name === "tight rise -1");
  for (let j = 7; j < 14; j++)
    for (let k = 0; k < stride; k += 3) {
      const w = k / 3 <= m ? k / 3 / m : (m + back - k / 3) / back;
      const v = (j - 6) / 8,
        q = start + stride * j + k;
      for (let t = 0; t < 3; t++) {
        const a = h.pos[start + 6 * stride + k + t],
          b = h.pos[start + 14 * stride + k + t];
        const f = a + (b - a) * v + (t === 2 ? 4.33 : t === 1 ? 2.38 : 0) * 4 * v * (1 - v);
        h.pos[q + t] += (f - h.pos[q + t]) * ease(0.48, 0.03, w);
      }
    }
}
export const fades = { 7: shortCut(taper), 9: shortCut(sweep, { adjust: arcBrow }) };
function taper(f, sides, r) {
  // Offset radial crown. Short taper at the brow, shallow V at the back.
  edge(
    r,
    -1,
    [
      [10, 1703],
      [18, 1694, 2.23],
      [58, 1684, 2.4],
      [79, 1669],
    ],
    0.212,
  );
  edge(r, -1, [
    [5, 1708],
    [2, 1742, 2.6],
    [0, 1782, 1.48],
    [-6, 1811],
  ]);
  fold(
    r,
    1,
    [
      [2, 1739],
      [17, 1745, 3.26],
      [39, 1755, 2.34],
      [73, 1759],
    ],
    0.197,
    0.286,
  );
  edge(r, -1, [
    [2, 1733],
    [-19, 1743, 3.35],
    [-37, 1743, 1.63],
    [-81, 1725],
  ]);
  fold(
    r,
    -1,
    [
      [5, 1711],
      [-10, 1695, 2.99],
      [-37, 1664, 2.07],
      [-59, 1611],
    ],
    0.206,
    0.327,
  );
  edge(r, 1, [
    [5, 1711],
    [31, 1681, 2.93],
    [61, 1643],
  ]);
  fold(f, 1, [
    [-10, 1637],
    [-10, 1614, 1.32],
    [-5, 1591, 3.47],
    [24, 1547],
  ]);
  edge(f, 1, [
    [-25, 1630],
    [-44, 1596, 2.81],
    [-42, 1576, 4.09],
    [-31, 1545],
  ]);
  fold(f, 1, [
    [15, 1648],
    [30, 1612, 1.76],
    [41, 1581, 3.87],
    [64, 1546],
  ]);
  edge(f, -1, [
    [-40, 1620],
    [-68, 1595, 2.41],
    [-76, 1541],
  ]);
  edge(f, 1, [
    [-1, 1601],
    [-22, 1572, 2.08],
    [-18, 1541],
  ]);
  edge(
    f,
    -1,
    [
      [42, 1623],
      [65, 1593, 1.54],
      [87, 1547],
    ],
    0.249,
  );
  liftPlane(
    f,
    [
      [-76, 1584],
      [-39, 1600, 9],
      [5, 1605, 12],
      [68, 1592],
    ],
    0.127,
  );
  sidesOf(sides, (b, s) => {
    const a = 5 * s;
    fold(b, 1, [
      [-51, 1632],
      [-54 + a, 1593, 2.02],
      [-41 + a, 1567, 3.49],
      [-12, 1530],
    ]);
    fold(b, 1, [
      [-20, 1646],
      [-19 + a, 1602, 1.97],
      [2 + a, 1568, 4.09],
      [37, 1537],
    ]);
    liftPlane(b, [
      [-32, 1628],
      [-32, 1590, 12],
      [-7 + a, 1550],
    ]);
    edge(b, 1, [
      [26 + a, 1605],
      [40 + a, 1574, 2.89],
      [69 + a, 1544, 3.41],
      [87, 1515],
    ]);
    fold(b, 1, [
      [67, 1614],
      [81 + a, 1574, 1.99],
      [82 + a, 1533, 3.72],
      [68, 1489],
    ]);
  });
  fold(r, -1, [
    [-21, 1648],
    [-54, 1602, 1.57],
    [-66, 1540, 3.67],
    [-32, 1473],
  ]);
  fold(r, 1, [
    [25, 1632],
    [47, 1589, 1.77],
    [50, 1540, 3.04],
    [45, 1512, 3.84],
    [27, 1470],
  ]);
  edge(r, 1, [
    [80, 1595],
    [87, 1546, 1.81],
    [81, 1512, 3.04],
    [59, 1478],
  ]);
  edge(r, 1, [
    [3, 1577],
    [-2, 1533, 3.09],
    [11, 1482],
  ]);
  liftPlane(
    r,
    [
      [10, 1634],
      [12, 1577, 17],
      [19, 1532, 15],
      [11, 1491],
    ],
    0.11,
  );
}
function sweep(f, sides, r) {
  // The brow splits just left of the longer fall. Leave clean pockets
  // of light to either side of the asymmetric sweep across the crown.
  fork(r, -5, -13, 1, 1737, 1.04, -4);
  edge(
    r,
    -1,
    [
      [-6, 1799],
      [-20, 1824, 2.11],
      [-44, 1838, 2.48],
      [-70, 1840],
    ],
    0.257,
  );
  edge(
    r,
    1,
    [
      [-6, 1794],
      [18, 1813, 1.97],
      [61, 1819],
    ],
    0.193,
  );
  edge(f, 1, [
    [-9, 1613],
    [-22, 1601, 2.06],
    [-44, 1590, 2.36],
    [-65, 1561],
  ]);
  fold(f, -1, [
    [-13, 1631],
    [-36, 1618, 1.57],
    [-51, 1594, 3.55],
    [-60, 1544],
  ]);
  edge(f, 1, [
    [-23, 1632],
    [-62, 1615, 1.74],
    [-86, 1590, 3.57],
    [-108, 1575],
  ]);
  fold(f, -1, [
    [-6, 1638],
    [4, 1610, 1.84],
    [15, 1579, 4.29],
    [38, 1532],
  ]);
  fold(f, -1, [
    [7, 1646],
    [37, 1622, 2.17],
    [54, 1588, 3.96],
    [65, 1540],
  ]);
  edge(f, -1, [
    [28, 1643],
    [63, 1622, 2.08],
    [82, 1582, 3.57],
    [96, 1558],
  ]);
  liftPlane(
    f,
    [
      [-10, 1604],
      [14, 1613, 11.3],
      [46, 1611, 13],
      [88, 1590],
    ],
    0.145,
  );
  sidesOf(sides, (b, s) => {
    const i = s > 0 ? 9 : -8;
    fold(b, 1, [
      [-68, 1615],
      [-48 + i, 1582, 1.97],
      [-11 + i, 1566, 4.16],
      [33, 1544],
    ]);
    fold(b, 1, [
      [-14, 1647],
      [-3 + i, 1606, 2.02],
      [39 + i, 1581, 4.39],
      [91, 1586],
    ]);
    edge(
      b,
      -1,
      [
        [-3, 1634],
        [22, 1626, 1.66],
        [56 + i, 1611, 3.0],
        [94, 1591],
      ],
      0.274,
    );
    liftPlane(
      b,
      [
        [-41, 1629],
        [-24 + i, 1600, 16],
        [14, 1583, 10],
        [71, 1563],
      ],
      0.13,
    );
    fold(b, 1, [
      [38, 1552],
      [74, 1539, 2.18],
      [98, 1516, 3.14],
      [111, 1481],
    ]);
  });
  fold(r, -1, [
    [-29, 1649],
    [-66, 1594, 1.66],
    [-73, 1539, 3.27],
    [-56, 1490, 4.44],
    [-32, 1449],
  ]);
  edge(r, 1, [
    [-22, 1608],
    [-35, 1557, 2.17],
    [-29, 1516, 3.5],
    [-10, 1488],
  ]);
  fold(r, -1, [
    [22, 1646],
    [17, 1602, 1.73],
    [26, 1548, 3.55],
    [17, 1499, 4.05],
    [-11, 1454],
  ]);
  fold(r, 1, [
    [62, 1607],
    [73, 1576, 1.84],
    [70, 1541, 3.23],
    [41, 1484],
  ]);
  liftPlane(
    r,
    [
      [-30, 1591],
      [1, 1590, 11],
      [44, 1583, 15],
      [88, 1577],
    ],
    0.137,
  );
}
