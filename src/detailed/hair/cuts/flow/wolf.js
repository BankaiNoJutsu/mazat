import { shortFork } from "./part.js";
import { pointLock } from "./lock.js";
import { fold, edge, liftPlane, sidesOf } from "./planes.js";
import { scissorSmooth, scissorRole, scissorRegion } from "./shag.js";
import { ease, max, lift } from "../../shape.js";

function flowing(h) {
  const wolf = h.cutIndex === 24;
  for (const p of h.parts) {
    const s = h.pos[p.start] < 0 ? -1 : 1;
    if (wolf) {
      if (p.name === "fore 1")
        pointLock(h, p, { reach: -4.6, roll: 0.481, swing: -9.7, tip: 0.032, slim: 0.18, accent: -1.6 });
      // Carry the overlapping temple lock across the part at a shallow
      // angle. Keep the head clear below it, even when length is raised.
      if (p.name === "brow sweep 0" || p.name === "fore 2" || p.name === "fore 2 crest") {
        const lead = p.name === "brow sweep 0";
        if (lead) pointLock(h, p, { reach: 2.5, roll: 0.54, swing: -6, accent: -2, tip: 0.28 });
        for (let j = p.start; j < p.start + p.stride * p.length; j += 3) {
          let x = h.pos[j],
            y = h.pos[j + 1],
            z = h.pos[j + 2];
          const f = lift(y, 1538, 1576, 1624, 1659) * ease(-99, -71, x) * ease(35, 55, z) * ease(-24, -54, x);
          h.pos[j] += f * (lead ? 12.2 : -6);
          h.pos[j + 2] += f * (lead ? 7.1 : 0.88);
        }
      }
      if (p.name === "fore 0") pointLock(h, p, { reach: 1.4, roll: 0.665, tip: 0.089, swing: 3 });
      if (/^turn/.test(p.name))
        pointLock(h, p, { reach: s < 0 ? 7 : 4, swing: -s * 4, slim: 0.11, roll: 0.57, tip: 0.52, accent: 1.2 });
      // Open the layers up as they descend rather than ending both steps
      // at the same horizontal line. Loosen just the last bend.
      if (/^frill/.test(p.name))
        pointLock(h, p, { reach: s === 1 ? 9 : -2, swing: s * 6, tip: 0.42, roll: 0.54, accent: 2.5 });
      if (/^(face step|tap)/.test(p.name))
        pointLock(h, p, {
          reach: /^tap/.test(p.name) ? -5 : 6,
          swing: s * -4.1,
          tip: 0.48,
          slim: 0.085,
          roll: 0.5,
        });
      if (/^fore [234]/.test(p.name))
        pointLock(h, p, { roll: 0.52, tip: 0.22, swing: -5, reach: /^fore 3/.test(p.name) ? 6 : 2 });
      if (/^(outward curl|tip hook)/.test(p.name)) {
        pointLock(h, p, { roll: 0.58, tip: 0.51, slim: 0.108, swing: -s * 6, reach: s < 0 ? -4 : 3 });
      }
    } else if (/^fore [45]/.test(p.name))
      pointLock(h, p, { roll: 0.618, swing: -6, reach: 3, tip: 0.14, accent: 2.03 });
    else if (/^outer jaw/.test(p.name)) pointLock(h, p, { reach: 3, swing: -s * 3, tip: 0.56, slim: 0.04 });
  }
}
function surface(group, p, h) {
  if (h.cutIndex === 24) {
    if (/^scissor (wisp|glint)|^tip hook/.test(p.name))
      return {
        edge: (e, u, v, y) => ease(1564, 1490, y) * 0.83 * ease(0.72, 0.963, e),
      };
    if (/^(fore [012]|brow sweep 0|tap-1|face step -)/.test(p.name))
      return {
        edge: (e, u, v, y) => max(0.206 * ease(0.87, 0.951, v), ease(0.64, 0.918, e)) * ease(1603, 1540, y),
        layer: (x, y, z, u, v) => 1 - 0.73 * ease(-40, -73, x) * ease(0.38, 0.75, v),
      };
  }
  if (/^turn/.test(p.name))
    return {
      layer: (x, y, z, u, v) => ease(0.48, 0.23, v),
      shade: (d, x, y, z, u, v) =>
        d +
        lift(v, 0.21, 0.42, 0.78, 1.02) *
          (0.237 * lift(u, 0.53, 0.79, 0.92, 1.28) - 0.111 * lift(u, 0.02, 0.24, 0.39, 0.61)),
    };
  if (/^(angled crest|cup|lick|fore \d crest)/.test(p.name))
    return { edge: (e, u, v, y) => 0.77 * ease(0.56, 0.946, e) * ease(0.23, 0.68, v) };
  if (/^(trailing corner|fold |silver hair)/.test(p.name))
    return {
      edge: (e, u, v) => max(0.263 * ease(0.8, 0.93, v), 0.945 * ease(0.29, 0.824, e)),
      layer: (x, y, z, u, v) => ease(0.94, 0.2, v),
      shade: (d, x, y, z, u, v) =>
        d +
        0.263 * lift(u, 0.48, 0.77, 0.96, 1.15) * lift(v, 0.24, 0.38, 0.81, 0.998) -
        0.134 * lift(u, 0.046, 0.24, 0.38, 0.49) * lift(v, 0.18, 0.35, 0.63, 0.87),
    };
  return scissorRegion(group, p);
}
function design(layout, protect = false) {
  return {
    layout,
    protect,
    adjust: protect ? null : flowing,
    smooth: scissorSmooth,
    role: scissorRole,
    region: surface,
    bob: true,
    hem: 1408,
    bottom: 1367,
  };
}
export const wolves = { 23: design(spiky, true), 24: design(wolf), 25: design(wispy, true), 26: design(sleek) };
function spiky(f, sides, r) {
  // Short blades against the face, broad facets between the outward
  // hooks. The long single lock on the right has its own edge and lift.
  shortFork(r, -11, 1, -1, 1742, 0.88, 6);
  fold(f, -1, [
    [-5, 1631],
    [-15, 1598, 1.86],
    [-9, 1554, 4.13],
    [3, 1496],
  ]);
  fold(f, 1, [
    [18, 1626],
    [29, 1597, 2.34],
    [36, 1552, 4.23],
    [25, 1515],
  ]);
  edge(f, -1, [
    [-35, 1610],
    [-52, 1581, 2.62],
    [-44, 1546, 3.51],
    [-28, 1512],
  ]);
  edge(f, 1, [
    [36, 1620],
    [61, 1599, 2.15],
    [65, 1555, 3.75],
    [55, 1517],
  ]);
  liftPlane(f, [
    [-78, 1603],
    [-33, 1601, 12],
    [3, 1607, 7],
    [38, 1603, 10],
    [85, 1594],
  ]);
  sidesOf(sides, (b, s) => {
    const k = s * 5;
    fold(b, 1, [
      [-55, 1619],
      [-33 + k, 1578, 2.22],
      [-29 + k, 1535, 4.34],
      [-53 + k, 1492, 4.04],
      [-90, 1458],
    ]);
    fold(b, -1, [
      [-9, 1624],
      [5, 1583, 2.12],
      [30, 1547 + k, 4.31],
      [67, 1520 + k, 3.95],
      [114, 1523 + k],
    ]);
    edge(b, -1, [
      [22, 1612],
      [48, 1573 + k, 2.44],
      [83, 1545 + k, 3.42],
      [113, 1548 + k],
    ]);
    liftPlane(b, [
      [20, 1596],
      [39, 1564 + k, 16],
      [77, 1536 + k, 15],
      [112, 1532],
    ]);
    fold(b, -1, [
      [0, 1551],
      [10, 1513, 2.31],
      [24, 1479 + k, 4.23],
      [68, 1435 + k],
      [89, 1433 + k],
    ]);
    edge(b, -1, [
      [35, 1508],
      [49, 1481, 2.62],
      [80, 1463, 4.23],
      [117, 1468 + k],
    ]);
    fold(b, 1, [
      [92, 1501],
      [107, 1468, 2.41],
      [104, 1438, 3.11],
      [81, 1409],
    ]);
  });
  fold(r, 1, [
    [-45, 1644],
    [-17, 1602, 1.72],
    [-23, 1566, 3.73],
    [-50, 1536, 3.08],
    [-66, 1493],
  ]);
  fold(r, -1, [
    [62, 1663],
    [57, 1615, 1.64],
    [31, 1563, 3.99],
    [-7, 1511, 4.16],
    [-12, 1478, 2.7],
    [13, 1428],
  ]);
  fold(r, 1, [
    [-106, 1556],
    [-92, 1518, 2.19],
    [-93, 1476, 4.13],
    [-75, 1411],
  ]);
  edge(r, 1, [
    [-23, 1502],
    [-44, 1463, 2.86],
    [-48, 1424, 3.25],
    [-28, 1396],
  ]);
  fold(r, 1, [
    [103, 1586],
    [75, 1538, 2.31],
    [68, 1507, 4.32],
    [87, 1451, 3.31],
    [126, 1423],
  ]);
  edge(r, -1, [
    [82, 1475],
    [78, 1441, 3.1],
    [47, 1396],
  ]);
  liftPlane(r, [
    [7, 1638],
    [22, 1610, 27],
    [11, 1573, 15],
    [-11, 1550],
  ]);
}
function wolf(f, sides, r) {
  // The short face steps nest beneath the longer cheek pieces. Draw
  // the side arch toward the outside hook rather than through the ear.
  shortFork(r, 15, 2, 1, 1757, 0.94, 7);
  fold(f, -1, [
    [27, 1642],
    [25, 1608, 2.14],
    [12, 1573, 4.62],
    [-35, 1535],
  ]);
  fold(f, -1, [
    [-1, 1640],
    [-10, 1601, 2.32],
    [-34, 1561, 4.43],
    [-82, 1530],
  ]);
  edge(f, -1, [
    [-40, 1617],
    [-54, 1588, 2.06],
    [-81, 1556, 3.67],
    [-93, 1528],
  ]);
  fold(f, 1, [
    [52, 1624],
    [59, 1592, 2.46],
    [48, 1556, 3.54],
    [22, 1533],
  ]);
  edge(f, -1, [
    [72, 1592],
    [74, 1554, 2.42],
    [86, 1526, 3.17],
    [104, 1503],
  ]);
  liftPlane(f, [
    [-79, 1581],
    [-40, 1593, 13],
    [0, 1605, 10],
    [27, 1611],
  ]);
  sidesOf(sides, (b, s) => {
    const k = s * 5;
    fold(b, 1, [
      [-47, 1633],
      [-35, 1588, 1.91],
      [-40 + k, 1545, 4.42],
      [-62, 1494 + k, 3.66],
      [-66, 1437 + k],
    ]);
    edge(b, 1, [
      [-64, 1587],
      [-61, 1550, 2.41],
      [-78, 1502, 3.97],
      [-79, 1461],
    ]);
    fold(b, -1, [
      [-18, 1631],
      [-4 + k, 1595, 1.89],
      [24, 1560 + k, 4.01],
      [57, 1542 + k, 3.35],
      [86, 1547 + k],
    ]);
    liftPlane(b, [
      [2, 1621],
      [22, 1582, 14],
      [57, 1562, 17],
      [94, 1564],
    ]);
    fold(b, -1, [
      [8, 1558],
      [14, 1521, 2.56],
      [31, 1485 + k, 4.87],
      [66, 1456 + k, 3.76],
      [101, 1454 + k],
    ]);
    // The large wave comes forward from the back. Leave a clear space
    // underneath it rather than crossing its thickness with a second line.
    edge(
      b,
      -1,
      [
        [94, 1540],
        [85, 1513, 1.86],
        [77, 1496, 2.81],
        [51, 1481 + k],
      ],
      0.273,
    );
    edge(b, -1, [
      [51, 1484],
      [60, 1452, 2.28],
      [69, 1416, 3.42],
      [51, 1382],
    ]);
  });
  fold(r, -1, [
    [44, 1636],
    [29, 1588, 2.08],
    [-16, 1538, 4.08],
    [-42, 1492, 4.92],
    [-44, 1452, 2.67],
    [-30, 1418],
  ]);
  fold(r, -1, [
    [-42, 1639],
    [-51, 1606, 1.86],
    [-73, 1555, 3.91],
    [-94, 1512, 5.04],
    [-91, 1475, 2.96],
    [-74, 1432],
  ]);
  edge(r, 1, [
    [-102, 1502],
    [-80, 1456, 2.45],
    [-89, 1417, 3.7],
    [-106, 1386],
  ]);
  fold(r, 1, [
    [96, 1597],
    [68, 1551, 2.63],
    [38, 1503, 4.81],
    [35, 1466, 3.78],
    [71, 1403],
  ]);
  edge(r, -1, [
    [16, 1537],
    [5, 1498, 2.1],
    [0, 1443, 4.22],
    [-24, 1392],
  ]);
  edge(r, 1, [
    [105, 1532],
    [99, 1492, 3.19],
    [123, 1448],
  ]);
  liftPlane(r, [
    [-17, 1620],
    [-23, 1585, 20],
    [-51, 1542, 21],
    [-65, 1501],
  ]);
}
function wispy(f, sides, r) {
  // Shade the short round cap as it turns, break the strokes into
  // shorter curves below so the lifted ends stay visually separate.
  shortFork(r, -16, -10, -1, 1751, 0.93, 7);
  fold(f, 1, [
    [-22, 1633],
    [-31, 1593, 2.18],
    [-19, 1555, 4.53],
    [3, 1506],
  ]);
  fold(f, 1, [
    [-6, 1623],
    [6, 1591, 2.34],
    [26, 1569, 3.1],
    [46, 1517],
  ]);
  edge(f, -1, [
    [-48, 1615],
    [-63, 1576, 2.71],
    [-61, 1544, 3.83],
    [-39, 1516],
  ]);
  edge(f, 1, [
    [38, 1625],
    [62, 1588, 1.83],
    [74, 1555, 3.92],
    [61, 1503],
  ]);
  liftPlane(f, [
    [-80, 1592],
    [-50, 1596, 9],
    [-16, 1598, 8],
    [23, 1599, 13],
    [66, 1590],
  ]);
  sidesOf(sides, (b, s) => {
    const q = s * 4;
    fold(b, 1, [
      [-73, 1612],
      [-54 + q, 1579, 2.33],
      [-49 + q, 1534, 4.19],
      [-75, 1482],
    ]);
    edge(b, 1, [
      [-41, 1584],
      [-33, 1550, 2.07],
      [-42, 1507, 3.79],
      [-63, 1467],
    ]);
    fold(b, 1, [
      [-25, 1647],
      [-6, 1595, 2.34],
      [5 + q, 1541, 4.25],
      [2 + q, 1487, 4.92],
      [-36, 1431],
    ]);
    liftPlane(b, [
      [-32, 1581],
      [-19, 1537, 14],
      [-21, 1492, 13],
      [-49, 1443],
    ]);
    fold(b, 1, [
      [44, 1628],
      [58 + q, 1588, 1.63],
      [64, 1531, 3.44],
      [49, 1487, 5.23],
      [34, 1433, 3.18],
      [60, 1378],
    ]);
    edge(b, -1, [
      [88, 1570],
      [92, 1531, 1.93],
      [80, 1481, 3.56],
      [67, 1452, 2.82],
      [82, 1405],
    ]);
  });
  fold(r, 1, [
    [-52, 1649],
    [-69, 1594, 1.9],
    [-67, 1541, 3.16],
    [-44, 1482, 4.76],
    [-60, 1425],
  ]);
  fold(r, -1, [
    [33, 1656],
    [25, 1601, 2.06],
    [8, 1546, 3.96],
    [14, 1504, 4.56],
    [35, 1451, 3.08],
    [22, 1387],
  ]);
  edge(r, 1, [
    [-23, 1556],
    [-34, 1516, 2.13],
    [-29, 1473, 3.42],
    [-5, 1424],
  ]);
  fold(r, 1, [
    [92, 1612],
    [71, 1568, 1.94],
    [64, 1513, 4.03],
    [84, 1469, 4.92],
    [91, 1419, 2.81],
    [70, 1377],
  ]);
  edge(r, -1, [
    [-91, 1568],
    [-107, 1515, 2.37],
    [-97, 1465, 3.88],
    [-101, 1413],
  ]);
  liftPlane(r, [
    [52, 1616],
    [48, 1572, 22],
    [38, 1525, 24],
    [53, 1478],
  ]);
}
function sleek(f, sides, r) {
  // The brow opens opposite the long asymmetric length. Keep one
  // large field of light from the far temple into the diagonal comb.
  shortFork(r, 15, 23, -1, 1742, 0.92, 5);
  fold(f, -1, [
    [29, 1636],
    [21, 1599, 1.9],
    [4, 1568, 4.32],
    [-57, 1513],
  ]);
  edge(f, 1, [
    [-12, 1628],
    [-28, 1592, 2.46],
    [-62, 1556, 3.6],
    [-81, 1515],
  ]);
  fold(f, -1, [
    [58, 1617],
    [49, 1589, 2.02],
    [23, 1552, 3.91],
    [-15, 1521],
  ]);
  edge(f, 1, [
    [66, 1619],
    [78, 1581, 2.02],
    [74, 1548, 3.46],
    [54, 1513],
  ]);
  liftPlane(f, [
    [-78, 1578],
    [-38, 1593, 12],
    [0, 1604, 14],
    [57, 1610],
  ]);
  sidesOf(sides, (b, s) => {
    const k = s * 7;
    fold(b, 1, [
      [-63, 1632],
      [-37 + k, 1584, 2.01],
      [-36 + k, 1528, 4.13],
      [-59 + k, 1488, 3.76],
      [-79, 1454],
    ]);
    fold(b, 1, [
      [-28, 1631],
      [3 + k, 1588, 1.93],
      [17 + k, 1539, 3.71],
      [9 + k, 1489, 5.13],
      [-29, 1430],
    ]);
    liftPlane(b, [
      [-27, 1619],
      [-9, 1567, 19],
      [-12 + k, 1519, 15],
      [-34, 1468],
    ]);
    edge(b, 1, [
      [32, 1583],
      [44 + k, 1530, 2.07],
      [32 + k, 1487, 4.46],
      [18, 1446],
    ]);
    fold(b, 1, [
      [69, 1612],
      [85, 1567, 1.92],
      [78 + k, 1510, 3.79],
      [55 + k, 1462, 4.68],
      [61, 1413],
    ]);
  });
  fold(r, -1, [
    [-47, 1645],
    [-72, 1593, 1.88],
    [-82, 1548, 3.17],
    [-62, 1500, 4.21],
    [-47, 1438],
  ]);
  fold(r, 1, [
    [49, 1648],
    [50, 1605, 1.82],
    [37, 1551, 3.67],
    [-4, 1493, 4.92],
    [-21, 1442, 3.83],
    [-1, 1391],
  ]);
  edge(r, 1, [
    [17, 1587],
    [4, 1543, 2.09],
    [-29, 1496, 4.06],
    [-39, 1452],
  ]);
  fold(r, 1, [
    [103, 1586],
    [93, 1533, 2.37],
    [51, 1481, 4.82],
    [30, 1430, 4.09],
    [31, 1403],
  ]);
  edge(r, -1, [
    [-135, 1508],
    [-111, 1461, 3.96],
    [-113, 1423],
  ]);
  liftPlane(r, [
    [-15, 1645],
    [-22, 1584, 24],
    [-45, 1530, 18],
    [-30, 1492],
  ]);
}
