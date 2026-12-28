import { mix, abs, lift, ease, min, sin, vec, unit, bell } from "../shape.js";
import { turn } from "./groom.js";
import { blade } from "./sidelock.js";
import { dome } from "./cropflow.js";

// A carved arch, opening toward the lobe. No long sheet crossing the
// middle of the ear, including when both sliders are at their limits.
function tuck(h, i) {
  for (const { name, ink, start, stride, length } of h.parts) {
    const coat = /^back (brush|lap)/.test(name),
      base = /^(back under|crown ground|roots)/.test(name);
    if (!coat && !base) continue;
    if (coat) {
      ink.stretch = 0.56;
      ink.fitted = true;
    }
    for (let j = start; j < start + stride * length; j += 3) {
      const x = abs(h.pos[j]),
        s = Math.sign(h.pos[j]),
        y = h.pos[j + 1],
        z = h.pos[j + 2];
      if (x < 48 || z > 52 || z < -134 || y > 1670) continue;
      const push = ease(58, 89, x);
      const hang = lift(z, -114, -63, 4, 42) * lift(y, 1425, 1462, 1536, 1602) * push;
      const cheek = lift(z, -55, -28, 0, 29) * ease(1554, 1499, y) * push;
      const corner = lift(z, -112, -83, -39, -19) * lift(y, 1437, 1473, 1519, 1576) * push;
      let X = x,
        Y = y,
        Z = z;
      if (coat) {
        // Part sections which used to face the camera into a forward
        // temple and a falling arc behind the ear.
        const trail = ease(-1, -35, z);
        const contour = ease(1586, 1510, y) * lift(z, -122, -76, -13, 8) * push;
        Z -= trail * 16 * contour + corner * 4;
        X -= corner * 12;
        Y += 6 * hang + 7 * cheek;
        X -= hang * 8.45;
        const drape = ease(-38, -100, Z);
        X *= 1 - 0.057 * contour * drape;
      }
      // The tragus is considerably closer to the face than the rim.
      // Recede only below it, keeping the upper edge covered.
      if (coat || name === "back under") {
        const f = lift(Z, -67, -38, -14, 1) * ease(1518, 1496, Y);
        X -= f * 13.1;
        Y += f * 7;
      }
      const stay = lift(Z, -91, -59, -22, -4) * lift(Y, 1440, 1460, 1529, 1567) * push;
      const rim = 86.32 + 8.17 * ease(1491, 1531, Y);
      X = mix(X, min(X, rim + 0.092 * (X - rim)), stay);
      h.pos[j] = s * X;
      h.pos[j + 2] = Z;
      h.pos[j + 1] = Y;
    }
  }
  for (const s of [-1, 1]) {
    const k = s * (i === 12 ? 5 : 1.4);
    // Tucked layer follows the superior helix. The radially outer
    // locks get their own tips, clear of the outline of the ear.
    h.surface(
      "shadow behind ear " + s,
      29,
      16,
      (u, v, b) => {
        const z = -91 + 103 * u;
        const notch = bell(z + 41, 23.3);
        const y = mix(1479 + 27.4 * notch + ease(-36, -72, z) * 6, 1566 - 5 * notch, v);
        const left = lift(z, -91, -61, -12, 12);
        const x = 89 + ease(1490, 1533, y) * 6 + left * 1.13 + 2 * ease(1525, 1564, y) - ease(-49, -87, z) * 8;
        const press = 7 * (1 - lift(v, 0, 0.2, 0.88, 1)) + (b ? 8.9 * sin(3.14159 * v) : 0);
        return vec(s * (x - press - 7 * (1 - lift(u, 0, 0.12, 0.91, 1))), y, z);
      },
      {
        reverse: s > 0,
        back: 9,
        ink: { static: true, contrast: 0.181, shade: 0.117, weight: 0.091, edge: 0.162 },
        align: (p, u, v, b, N) => N.lerp(unit(s * (b ? -1 : 1), 0, 0.33 * (u - 0.5)), 0.771).normalize(),
      },
    );
    const ink = { static: true, weight: 0.244, edge: 0.267, shade: 0.083, contrast: 0.204 };
    turn(
      h,
      s,
      "root tuck",
      [
        [70, 1578, 33, 4],
        [88, 1560, 29, 15],
        [98, 1534, 3, 19],
        [97, 1517, -4, 15, 3.9],
        [92, 1496, 3, 10, 3.56],
        [86, 1478 + k, 4, 6],
        [77, 1462 + k, 6, 0.091],
      ],
      { sub: true, gloss: 0.095, ink },
    );
    turn(
      h,
      s,
      "ear arch",
      [
        [72, 1577, 41, 5],
        [91, 1556, 20, 16],
        [99, 1549, -9, 16],
        [103, 1546, -35, 15],
        [99, 1541, -60, 14],
        [95, 1525, -78, 11],
        [89, 1503, -86, 8],
        [80, 1485, -92, 0.067],
      ],
      { press: 0.297, gloss: 0.101, ink },
    );
    turn(
      h,
      s,
      "back of ear",
      [
        [82, 1584, -60, 5],
        [97, 1551, -66, 23],
        [96, 1525, -79, 17],
        [91, 1500, -87, 15],
        [80, 1476, -84, 11],
        [69, 1459 + k, -76, 7],
        [60, 1447 + k, -67, 0.096],
      ],
      { press: 0.301, gloss: 0.072, ink },
    );
  }
}
export function feathered(h, i) {
  if (i === 14) {
    rounded(h);
    return;
  }
  tuck(h, i);
  for (let s of [-1, 1]) {
    const side = i === 12,
      split = i === 13,
      g = side ? s * 6 : split ? -s * 3 : s * 2.25;
    const t = split ? -3 : side ? 1 : 0;
    const shade = { fitted: true, stretch: 0.32, edge: 0.37, weight: 0.293 };
    const P = dome(h, s, "side wing", { rx: 108 + t, rz: 123 + 2 * t, top: 123, low: 0.781, back: 1 });
    P(
      "collected",
      [
        [96, 1656, 8, -9],
        [97, 1622, 24, 3.76],
        [104, 1590, 22, 7.8],
        [108, 1562, 20, 8.6],
        [116, 1539, 15, 9.6],
        [120, 1514, 12, 10.49],
        [119, 1496 + g, 9, 9.113],
        [119, 1475 + g, 5, 9.31],
        [119, 1452 + g, 0.03, 6.56],
      ],
      { gloss: 0.191, ink: shade },
    );
    P(
      "return",
      [
        [95, 1636, 4, -5],
        [103, 1595, 14, 8],
        [106, 1563, 12, 9],
        [112, 1540, 10, 11.8],
        [119, 1520, 8, 11.6],
        [127, 1500, 4, 8.7],
        [133, 1488 - g, 0.046, 5.71],
      ],
      { gloss: 0.172, fine: true, ink: shade },
    );
    P(
      "lower point",
      [
        [123, 1582, 4, -3],
        [121, 1545, 12, 7.56],
        [119, 1520, 9, 8],
        [116, 1499, 8, 8.94],
        [113, 1479, 6, 7.81],
        [111, 1457 - g, 0.03, 4.99],
      ],
      { gloss: 0.104, fine: true, ink: { ...shade, weight: 0.238 } },
    );
    if (i === 11) {
      turn(
        h,
        s,
        "collar point",
        [
          [83, 1571, -64, 3],
          [98, 1540, -84, 14],
          [103, 1511, -95, 16],
          [97, 1492, -99, 14],
          [91, 1473, -99, 10],
          [79, 1450 + g, -95, 0.085],
        ],
        { ink: shade, gloss: 0.14 },
      );
      turn(
        h,
        s,
        "pixie ear ledge",
        [
          [72, 1612, 2, 5],
          [91, 1595, 23, 15],
          [109, 1568, 3, 19, 5],
          [115, 1552, -26, 18, 5],
          [110, 1544, -54, 12, 4],
          [105, 1533 + g, -68, 7, 2.14],
          [98, 1519 + g, -85, 0.083],
        ],
        { ink: shade, gloss: 0.238 },
      );
      turn(
        h,
        s,
        "pixie over temple",
        [
          [56, 1646, 35, 5],
          [85, 1626, 45, 21],
          [106, 1591, 34, 23],
          [115, 1562, 14, 21, 6],
          [116, 1546, -8, 17, 5.58],
          [114, 1538, -31, 10, 3.02],
          [110, 1538 - g, -54, 0.088],
        ],
        { combed: true, side: -s, ink: shade, gloss: 0.247 },
      );
      blade(
        h,
        s,
        "pixie inner",
        [
          [84, 1597, 17, 6, 1.23],
          [101, 1578, 21, 14, 1.23],
          [109, 1549, 15, 16, 1.34],
          [105, 1522, 9, 13, 1.44],
          [100, 1502, 10, 8, 1.24],
          [93, 1481 + g, 20, 4, 1.05],
          [86, 1475 + g, 32, 0.065, 0.91],
        ],
        { ink: shade, light: 0.176, stamp: false },
      );
      turn(
        h,
        s,
        "pixie split point",
        [
          [98, 1590, 8, 3],
          [107, 1572, 24, 9],
          [116, 1549, 17, 8.36],
          [116, 1535, 4, 6.28],
          [113, 1527 - g, -14, 2.81],
          [111, 1528 - g, -25, 0.088],
        ],
        { sub: true, ink: shade },
      );
    }
    if (i === 12) {
      turn(
        h,
        s,
        "side inset",
        [
          [70, 1618, 13, 5],
          [95, 1599, 19, 19],
          [106, 1567, 8, 22],
          [110, 1545, -15, 16, 5.12],
          [109, 1536, -42, 9, 3.2],
          [103, 1531, -62, 0.094],
        ],
        { gloss: 0.16, ink: shade },
      );
      blade(
        h,
        s,
        "side drop",
        [
          [81, 1610, 14, 5, 1.17],
          [100, 1587, 24, 17, 1.254],
          [112, 1560, 13, 19, 1.29],
          [110, 1537, 9, 17, 1.39, 5, 3],
          [107, 1511, 12, 13, 1.201],
          [103, 1489 - g, 21, 9, 1.118],
          [97, 1470 - g, 34, 4, 1.107],
          [87, 1461 - g, 45, 0.082, 0.967],
        ],
        { light: 0.242, weight: 0.31, ink: shade, flip: s > 0 },
      );
      turn(
        h,
        s,
        "side swoop",
        [
          [46, 1642, 14, 3],
          [77, 1628, 41, 16],
          [100, 1607, 42, 21],
          [114, 1575, 25, 22, 7],
          [120, 1553, 3, 19, 5.7],
          [123, 1542 - g, -18, 13, 3.3],
          [125, 1537 - g, -33, 6, 2.18],
          [123, 1535 - g, -53, 0.09],
        ],
        { ink: shade, gloss: 0.237, side: s },
      );
      turn(
        h,
        s,
        "side flick",
        [
          [94, 1596, 26, 5],
          [108, 1578, 42, 11],
          [117, 1553, 35, 12, 3.4],
          [118, 1532, 22, 9, 3.5],
          [121, 1515 - g, 12, 5, 1.8],
          [127, 1510 - g, -2, 0.09],
        ],
        { sub: true, gloss: 0.17, ink: shade },
      );
    }
    if (i === 13) {
      P(
        "nested split",
        [
          [121, 1630, 7, -8],
          [129, 1597, 13, 7.45],
          [138, 1562, 15, 11.7],
          [143, 1539, 16, 14.77],
          [145, 1512 + g, 15, 14.16],
          [142, 1484, 12, 15.41],
          [139, 1463 - g, 6, 13.82],
          [138, 1451 - g, 0.068, 11.92],
        ],
        { gloss: 0.224, ink: shade },
      );
      if (s > 0)
        P(
          "high thread",
          [
            [132, 1652, 5, -6],
            [149, 1618, 13, 5.9],
            [155, 1590, 13, 9.551],
            [159, 1557, 10, 13.511],
            [158, 1536, 8, 16.494],
            [154, 1511, 5, 14.82],
            [149, 1499, 0.095, 13.44],
          ],
          { gloss: 0.181, fine: true, ink: shade },
        );
      turn(
        h,
        s,
        "short tuck",
        [
          [79, 1606, 16, 6],
          [98, 1584, 12, 23],
          [108, 1553, -11, 19],
          [107, 1542, -38, 16, 4.76],
          [100, 1534, -61, 8.56],
          [94, 1520, -78, 0.076],
        ],
        { ink: shade, gloss: 0.187 },
      );
      turn(
        h,
        s,
        "split sweep",
        [
          [58, 1641, 18, 6],
          [80, 1619, 31, 16],
          [102, 1591, 25, 22],
          [112, 1568, 4, 22, 6.764],
          [113, 1551, -22, 15, 4.1],
          [111, 1538 + g, -44, 9, 3.5],
          [105, 1531 + g, -63, 0.094],
        ],
        { combed: true, side: s, ink: shade, gloss: 0.232 },
      );
      turn(
        h,
        s,
        "short tooth",
        [
          [95, 1593, 7, 3],
          [110, 1579, -3, 9],
          [115, 1557, -29, 11],
          [111, 1547, -52, 8.1],
          [106, 1532 + g, -69, 4.27],
          [104, 1512 + g, -84, 0.08],
        ],
        { sub: true, ink: shade },
      );
      blade(
        h,
        s,
        "ear dart",
        [
          [82, 1581, 12, 4, 1.36],
          [101, 1561, 18, 13, 1.258],
          [109, 1540, 11, 14, 1.36],
          [105, 1514, 12, 11, 1.09],
          [98, 1497, 15, 8, 1.11],
          [89, 1485 - g, 16, 4, 0.94],
          [83, 1477 - g, 25, 0.096, 0.867],
        ],
        { stamp: false, weight: 0.24, ink: shade },
      );
    }
  }
}
function rounded(h) {
  for (const { name, ink, start, stride, length } of h.parts) {
    if (/^back |^under roll|^lining/.test(name)) {
      ink.fitted = true;
      ink.stretch = 0.593;
    }
    if (!/^back (lap|brush)/.test(name)) continue;
    for (let j = start; j < start + stride * length; j += 3) {
      const k = lift(h.pos[j + 2], -103, -60, 28, 56) * lift(h.pos[j + 1], 1460, 1508, 1597, 1644);
      h.pos[j] *= 1 - 0.078 * k;
    }
  }
  for (const s of [-1, 1]) {
    const g = s * 4;
    const ink = { fitted: true, stretch: 0.671, weight: 0.322 };
    const P = dome(h, s, "pixie curve", { rx: 121, rz: 129, top: 125, low: 0.689, forward: -24, back: 3 });
    P(
      "around ear",
      [
        [85, 1648, 7, -13],
        [88, 1607, 24, 2],
        [91, 1574, 21, 4],
        [93, 1540, 22, 5],
        [94, 1513, 20, 5],
        [93, 1489, 18, 4.1],
        [89, 1467 + g, 13, 2],
        [85, 1456 + g, 5, -1],
        [79, 1448 + g, 0.09, -3.47],
      ],
      { gloss: 0.21, ink: { ...ink, stretch: 0.41 } },
    );
    P(
      "rim",
      [
        [112, 1643, 6, -7],
        [113, 1608, 17, 5],
        [114, 1570, 18, 9.4],
        [114, 1535, 20, 9.4],
        [111, 1498, 17, 8.6],
        [104, 1474, 11, 6],
        [96, 1453 - g, 5, 5],
        [90, 1449 - g, 0.09, 3],
      ],
      { gloss: 0.257, ink },
    );
    P(
      "twist",
      [
        [101, 1605, 6, -6],
        [108, 1563, 12, 9.7],
        [107, 1530, 13, 11.6],
        [103, 1506, 10, 11.14],
        [97, 1483, 6, 9.23],
        [90, 1472 - g, 0.061, 6.13],
      ],
      { fine: true, gloss: 0.203, ink },
    );
    turn(
      h,
      s,
      "curling drop",
      [
        [58, 1643, 24, 4],
        [92, 1612, 29, 20],
        [113, 1583, 15, 24],
        [123, 1553, 4, 23, 6.96],
        [127, 1520, -8, 22, 6],
        [124, 1490, -3, 17, 5.12],
        [116, 1468 + g, 9, 11, 3.33],
        [103, 1452 + g, 26, 0.073],
      ],
      { ink, gloss: 0.261, combed: true, side: s },
    );
    P(
      "temple petal",
      [
        [82, 1653, 5, -8],
        [78, 1621, 19, 8.1],
        [79, 1593, 18, 12.3],
        [80, 1553, 17, 13.94],
        [81 + s * 1.5, 1525, 16, 15.14],
        [79, 1497 + g, 11, 14.21],
        [73, 1477 + g, 6, 12.1],
        [65, 1469 + g, 0.041, 11.12],
      ],
      { gloss: 0.241, ink },
    );
    P(
      "fold back",
      [
        [112, 1657, 4, -8.21],
        [101, 1627, 15, 5.03],
        [95, 1599, 18, 10.245],
        [96 + s * 2, 1556, 15, 13.675],
        [94, 1524, 14, 15.32],
        [96, 1503, 11, 14.594],
        [100, 1487 - g, 6, 13.63],
        [105, 1479 - g, 0.039, 10.95],
      ],
      { gloss: 0.276, ink },
    );
    P(
      "turned tip",
      [
        [90, 1584, 3, -3],
        [86, 1550, 10, 7.22],
        [84, 1509, 9, 15.14],
        [80, 1489, 8, 16.38],
        [73, 1473, 5, 14.31],
        [64, 1463 + g, 0.04, 12.13],
      ],
      { gloss: 0.188, fine: true, ink },
    );
    turn(
      h,
      s,
      "fine arc",
      [
        [106, 1588, 4, 5],
        [116, 1565, 9, 9],
        [123, 1523, 9, 10],
        [122, 1492, 5, 9],
        [119, 1478, 15, 5],
        [109, 1464 + g, 27, 0.08],
      ],
      { ink, sub: true, gloss: 0.204 },
    );
  }
}
