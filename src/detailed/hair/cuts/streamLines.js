// Paint across locks, never on every strip. The curves below are in mm
// on four shared charts. Width is full width. Keep a crisp leading edge
// on each turn. Broader, offset fills go on its recessed side only.
import { field } from "./planes.js";
import { abs, max, min, ease, mix, atan2 } from "../shape.js";

export function brush(bounds, scale) {
  const f = field(bounds, scale),
    g = field(bounds, scale);
  function wash(a, points, s = 5) {
    (a < 0 ? g : f).line(a, points, s);
  }
  function line(a, points, s = 0.394) {
    wash(a, points, s);
  }
  // A blade that leaves the cheek of the next clump completely unmarked.
  // Growth to one side is normal to the path, not the sheet's UVs.
  function blade(d, points, edge = 0.205, body = 0.076) {
    const bed = points.map(([x, y, w, q = 1], i) => {
      const l = points[max(0, i - 1)],
        r = points[min(points.length - 1, i + 1)];
      const a = r[1] - l[1],
        b = l[0] - r[0],
        k = (d * w) / Math.max(1, Math.hypot(a, b));
      return [x + a * k * 0.4, y + b * k * 0.4, w * (abs(d) * 0.8 + 1.2), q];
    });
    wash(body, bed, 2.12);
    line(edge, points);
  }
  return { wash, line, blade, get: (x, y) => f.get(x, y) + g.get(x, y) };
}
function crown(ink) {
  // The part is displaced toward the flyaway. A single rolling chart
  // goes over the dome and down the back. One arc can cross the entire
  // crown without a second stroke starting on a differently oriented mesh.
  const { line, blade, wash } = ink;
  const v = 0.354;
  blade(
    1.64,
    [
      [23, 1774, 0],
      [21, 1764, 3.4],
      [16, 1745, 2.26],
      [10, 1726, 1.81],
      [7, 1708, 1.36],
      [6, 1684, 0],
    ],
    v,
    0.104,
  );
  // The compressed notch beneath the flyaway. The two sides of a
  // part are seldom divided in exactly the same place.
  blade(
    -2.2,
    [
      [21, 1762, 4.5],
      [10, 1769, 4.3],
      [-7, 1773, 2.38],
      [-38, 1775, 0],
    ],
    v,
    0.122,
  );
  blade(
    1.6,
    [
      [21, 1760, 3.39],
      [32, 1762, 4.5],
      [51, 1766, 2.16],
      [86, 1781, 0],
    ],
    v,
    0.12,
  );
  line(0.185, [
    [21, 1761, 3.9],
    [22, 1772, 3.24],
    [24, 1787, 0],
  ]);
  line(v * 0.88, [
    [15, 1747, 1.71],
    [7, 1752, 3.88],
    [-8, 1756, 1.89],
    [-36, 1758, 0],
  ]);
  line(v * 0.82, [
    [13, 1733, 2.26],
    [22, 1731, 2.71],
    [49, 1718, 0],
  ]);
  blade(
    -1.7,
    [
      [20, 1764, 5.42],
      [10, 1785, 2.57],
      [-15, 1816, 1.21],
      [-44, 1839, 0],
    ],
    v * 0.91,
    0.102,
  );
  blade(
    -2.2,
    [
      [9, 1712, 1.86],
      [-9, 1701, 4.73],
      [-36, 1678, 1.76],
      [-58, 1646, 0],
    ],
    0.314,
    0.12,
  );
  wash(
    0.176,
    [
      [18, 1745, 0],
      [1, 1754, 3.7],
      [-21, 1759, 7.4],
      [-66, 1767, 0],
    ],
    1.99,
  );
  wash(
    -0.154,
    [
      [3, 1740, 0],
      [-22, 1730, 13],
      [-55, 1720, 16],
      [-84, 1709, 0],
    ],
    7,
  );
}
function fringe(ink) {
  const { blade, line, wash } = ink;
  // A slow roll over the brow. Use the actual notches as the point
  // of maximum weight. Avoid tracing each little strip in the fringe.
  const d = 0.35;
  blade(
    -1.9,
    [
      [8, 1631, 0],
      [5, 1602, 1.1],
      [-3, 1573, 2.42],
      [-18, 1549, 3.85],
      [-31, 1532, 5.2],
      [-39, 1519, 0],
    ],
    d,
    0.103,
  );
  blade(
    1.62,
    [
      [41, 1634, 0],
      [49, 1607, 1.45],
      [51, 1581, 2.35],
      [48, 1556, 4.55],
      [44, 1539, 7.11],
      [38, 1524, 1.1],
    ],
    d + 0.02,
    0.111,
  );
  blade(
    1.88,
    [
      [-34, 1594, 0],
      [-48, 1559, 2.15],
      [-63, 1537, 4.57],
      [-79, 1525, 0],
    ],
    d * 0.97,
    0.097,
  );
  line(d * 0.89, [
    [45, 1535, 4.8],
    [53, 1543, 3.4],
    [67, 1558, 0],
  ]);
  line(d * 0.72, [
    [-14, 1556, 2.75],
    [-23, 1547, 3.28],
    [-40, 1537, 0],
  ]);
  // Cast two joined, tapered planes into the existing bang notches.
  wash(
    0.255,
    [
      [47, 1612, 0],
      [55, 1575, 7.15],
      [55, 1549, 16.1],
      [43, 1530, 0],
    ],
    0.54,
  );
  wash(
    0.289,
    [
      [55, 1555, 0],
      [57, 1547, 7],
      [69, 1559, 0],
    ],
    0.746,
  );
  wash(
    0.253,
    [
      [3, 1593, 0],
      [-1, 1570, 7.1],
      [-9, 1552, 13],
      [-24, 1531, 9.67],
      [-36, 1524, 0],
    ],
    0.44,
  );
  wash(
    0.262,
    [
      [-47, 1569, 0],
      [-52, 1550, 9.6],
      [-75, 1525, 0],
    ],
    0.542,
  );
  wash(
    -0.218,
    [
      [-49, 1591, 0],
      [-31, 1594, 8],
      [-12, 1597, 13],
      [1, 1598, 0],
    ],
    3.45,
  );
  wash(
    -0.183,
    [
      [9, 1597, 0],
      [20, 1597, 7],
      [40, 1594, 0],
    ],
    3.4,
  );
}
function temple(ink) {
  const { blade, line, wash } = ink;
  // Arc length measured around the temple. Follow the cheek panel
  // down, but let the inner side sweep back well above the shoulder.
  // The cheek turns forward over the recessed sweep. A single
  // concave silhouette is cut into the tuck behind it.
  blade(
    -1.8,
    [
      [-43, 1623, 0],
      [-32, 1585, 1.39],
      [-28, 1531, 3.2],
      [-33, 1489, 5.21],
      [-52, 1444, 4.59],
      [-68, 1423, 0],
    ],
    0.379,
    0.129,
  );
  wash(
    0.202,
    [
      [-9, 1558, 0],
      [-10, 1522, 7.61],
      [-9, 1502, 13.15],
      [-13, 1482, 15.65],
      [-29, 1452, 9.55],
      [-53, 1425, 0],
    ],
    0.566,
  );
  line(0.373, [
    [-12, 1534, 0],
    [-16, 1502, 3.09],
    [-22, 1477, 5.83],
    [-35, 1450, 3.65],
    [-48, 1431, 0],
  ]);
  // Run a broader dark wedge into the lowest crease, ending exactly
  // at the bottom of the exposed flap, without a stroke across the lock.
  wash(
    0.246,
    [
      [-14, 1502, 0],
      [-6, 1488, 13],
      [5, 1473, 24],
      [19, 1450, 18],
      [49, 1418, 0],
    ],
    0.64,
  );
  wash(
    0.332,
    [
      [-11, 1499, 0],
      [-2, 1484, 5.64],
      [20, 1462, 4.11],
      [62, 1420, 0],
    ],
    0.55,
  );
  wash(
    -0.159,
    [
      [-21, 1508, 0],
      [-27, 1481, 5.1],
      [-36, 1458, 2.8],
      [-50, 1432, 0],
    ],
    2.6,
  );
  // A long triangular fold grows slowly, then resolves in a point near
  // the bottom. The two planes meet, with one narrow light-facing edge.
  wash(
    0.203,
    [
      [5, 1620, 0],
      [28, 1571, 6.94],
      [53, 1528, 14.4],
      [72, 1483, 18],
      [85, 1448, 10.2],
      [96, 1409, 0],
    ],
    0.689,
  );
  line(0.367, [
    [5, 1620, 0],
    [24, 1571, 2.46],
    [44, 1528, 4.79],
    [62, 1483, 4.5],
    [79, 1448, 2.31],
    [96, 1409, 0],
  ]);
  wash(
    -0.129,
    [
      [-1, 1595, 0],
      [10, 1554, 12.5],
      [40, 1500, 16],
      [82, 1433, 0],
    ],
    4,
  );
  wash(
    -0.127,
    [
      [-43, 1562, 0],
      [-44, 1534, 9.5],
      [-46, 1504, 11],
      [-49, 1483, 0],
    ],
    5,
  );
}
function cascade(ink) {
  const { wash, line, blade } = ink;
  // Each statement is a single tapered shape. Leave unbroken planes
  // between them, even across the separate strips in the lower skirt.
  // The light side is nearly untouched. Group the shadow into one
  // elongated fold and two scoops where the tail turns back under.
  blade(
    -1.33,
    [
      [8, 1712, 2.45],
      [24, 1688, 4.85],
      [38, 1648, 2.58],
      [44, 1589, 1.39],
      [41, 1506, 3.35],
      [20, 1414, 5.1],
      [-32, 1301, 0],
    ],
    0.334,
    0.122,
  );
  wash(
    0.204,
    [
      [44, 1590, 0],
      [48, 1526, 10],
      [39, 1450, 17],
      [13, 1374, 15],
      [-31, 1302, 0],
    ],
    0.796,
  );
  wash(
    -0.123,
    [
      [18, 1617, 0],
      [26, 1568, 17],
      [17, 1477, 28],
      [-8, 1403, 19],
      [-42, 1322, 0],
    ],
    14,
  );
  wash(
    0.209,
    [
      [-30, 1614, 0],
      [-47, 1562, 1.54],
      [-61, 1477, 9.4],
      [-78, 1392, 16.66],
      [-106, 1325, 8.02],
      [-128, 1286, 0],
    ],
    0.716,
  );
  line(0.348, [
    [-30, 1614, 0],
    [-47, 1562, 1.42],
    [-56, 1477, 3.11],
    [-69, 1392, 4.91],
    [-101, 1325, 2.5],
    [-128, 1286, 0],
  ]);
  line(0.304, [
    [68, 1517, 0],
    [75, 1442, 1.97],
    [95, 1376, 4.18],
    [122, 1325, 3.3],
    [153, 1279, 0],
  ]);
  wash(
    0.184,
    [
      [68, 1517, 0],
      [80, 1442, 9.56],
      [103, 1376, 15.01],
      [127, 1325, 8.2],
      [153, 1279, 0],
    ],
    1.01,
  );
  wash(
    0.253,
    [
      [-2, 1405, 0],
      [-48, 1287, 18],
      [-54, 1211, 20.46],
      [-26, 1157, 0],
    ],
    0.84,
  );
  line(0.373, [
    [-2, 1405, 0],
    [-38, 1287, 4.27],
    [-44, 1211, 5.74],
    [-22, 1156, 2.15],
    [-3, 1110, 0],
  ]);
  blade(
    2.14,
    [
      [44, 1303, 0],
      [66, 1216, 4.82],
      [54, 1130, 8.14],
      [16, 1026, 0],
    ],
    0.367,
    0.123,
  );
  wash(
    0.277,
    [
      [66, 1234, 0],
      [49, 1176, 12.6],
      [24, 1101, 21.1],
      [16, 1025, 0],
    ],
    0.77,
  );
  blade(
    2.51,
    [
      [-136, 1304, 0],
      [-151, 1220, 5.2],
      [-140, 1174, 8.6],
      [-101, 1129, 4.13],
      [-74, 1092, 0],
    ],
    0.319,
    0.134,
  );
  blade(
    -2.88,
    [
      [145, 1247, 0],
      [137, 1180, 5.8],
      [90, 1119, 8.6],
      [51, 1068, 0],
    ],
    0.339,
    0.12,
  );
  wash(
    0.219,
    [
      [143, 1226, 0],
      [131, 1173, 15],
      [85, 1125, 31],
      [61, 1086, 0],
    ],
    0.934,
  );
}
export function paintFields() {
  const bangs = brush([-112, 1491, 112, 1656], 2.9);
  const side = brush([-96, 1280, 188, 1653], 2.45);
  const back = brush([-221, 990, 221, 1852], 2.44);
  crown(back);
  fringe(bangs);
  temple(side);
  cascade(back);
  return (x, y, z) => {
    let value = 0;
    const X = abs(x);
    if (z > 23 && y > 1494 && y < 1640) value += ease(23, 68, z) * bangs.get(x, y);
    if (X > 39 && y > 1280 && y < 1650) {
      const k = 24 + atan2(-z - 24, X) * 116;
      value += side.get(k + (x > 0 ? -1 : 1) * ease(1384, 1570, y) * 4, y) * ease(39, 79, X);
    }
    if (z < -53 || y > 1567) {
      const r = 133 + 43 * ease(1448, 1190, y);
      const arc = atan2(x, -z - 24) * r;
      const h = mix(arc, x, max(ease(1257, 1090, y), ease(1393, 1563, y) * ease(105, 60, X), ease(1529, 1657, y)));
      const dial = y > 1552 ? 1552 + 124 * atan2(y - 1552, -z - 28) : y;
      const cover = mix(ease(-53, -132, z), ease(112, 78, X), ease(1567, 1639, y));
      value += back.get(h, dial) * cover;
    }
    return value;
  };
}
