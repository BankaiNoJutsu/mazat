import { rootEdges } from "./whorl.js";
import { abs, clamp, sin, cos, PI, atan2, max, min, mix, lift, ease, bell, path } from "../shape.js";

// A single family of sweeps over the joins in the gathered hair.
// Long lines follow the fall, then rise into the tie. Each key is a
// height, width of the shadow and pressure at one station around the
// temple. The stations are angular, so the strokes wrap behind the head
// without shearing across a surface seam or tapering to an accidental dot.
function stroke(a, b, rows, options = {}) {
  const { strength = 1, lip = 1, thickness = 0.73, spark = 0.0, shade = 0.1, soft = 0.77, parallel = 0 } = options;
  const spline = path(rows),
    N = 250;
  const points = Array.from({ length: N + 1 }, (_, i) => spline(i / N));
  return (t, y) => {
    if (t <= a || t >= b) return 0;
    const u = ((t - a) / (b - a)) * N,
      k = Math.min(N - 1, u | 0),
      v = u - k;
    const p = points[k],
      q = points[k + 1];
    const d = (y - mix(p[0], q[0], v)) * lip;
    const w = mix(p[1], q[1], v);
    const f = mix(p[2], q[2], v);
    if (d < -w - 10 || d > 12 || f < 0.001) return 0;
    const line = ease(thickness * f + 0.481, thickness * f - 0.41, abs(d));
    const land = ease(-w - soft, -w + soft, d) * ease(0.52, -0.51, d);
    const B = bell(d + 0.79, 2.01);
    const rim = ease(1.8 + 1.26 * f, 1.13, max(0.0, abs(d - 2.81))) * ease(0.41, 2, d);
    const twin = parallel ? ease(0.96, 0.28, abs(d + 3.34 + w * 0.91)) * lift(f, 0.25, 0.74, 0.86, 1.37) : 0;
    return f * strength * (0.392 * line + 1.135 * shade * land + 0.087 * B - spark * rim + parallel * twin);
  };
}
function comb(bun, side, id) {
  const s = side;
  // All marks use the same angular chart. A shadow across a wider lock
  // ends in a short fork closer to the ear.
  const low = id === 46;
  const arches = low
    ? [
        stroke(
          -0.51,
          1.472,
          [
            [1603, 0, 0],
            [1602, 0.87, 0.318],
            [1590, 3.74, 0.529],
            [1566, 6.116, 0.656],
            [1530, 7.26, 0.951],
            [1489, 4.26, 0.38],
            [1463, 0, 0],
          ],
          { strength: 0.862, shade: 0.122, spark: 0.048, parallel: 0.112 },
        ),
        stroke(
          -0.475,
          1.116,
          [
            [1562, 0, 0],
            [1569, 3.14, 0.767],
            [1565, 6.813, 0.812],
            [1553, 6.361, 0.415],
            [1529, 3.81, 0.34],
            [1487, 1.61, 0.734],
            [1467, 0, 0],
          ],
          { strength: 0.91, spark: 0.052, shade: 0.144 },
        ),
        stroke(
          -0.441,
          1.213,
          [
            [1548, 0, 0],
            [1552, 0.96, 0.612],
            [1543, 3.681, 0.834],
            [1522, 6.302, 0.539],
            [1492, 4.811, 0.817],
            [1461, 6.415, 0.88],
            [1436, 0, 0],
          ],
          { strength: 0.775, shade: 0.154, parallel: 0.141, spark: 0.032 },
        ),
        stroke(
          0.036,
          1.376,
          [
            [1648, 0, 0],
            [1624, 2, 0.421],
            [1588, 4.181, 0.369],
            [1557, 4.71, 0.26],
            [1513, 3.683, 0.419],
            [1477, 0, 0],
          ],
          { strength: 0.874, spark: 0.025 },
        ),
      ]
    : bun
      ? [
          stroke(
            -0.84,
            0.578,
            [
              [1611, 0, 0],
              [1607, 2.046, 0.342],
              [1597, 2.278, 0.529],
              [1588.23, 1.26, 0.321],
              [1585.85, 0.53, 0.18],
              [1588, 0, 0],
            ],
            { strength: 0.782, shade: 0.119, spark: 0.042 },
          ),
          stroke(
            -0.542,
            0.76,
            [
              [1646, 0, 0],
              [1640, 1.142, 0.269],
              [1631, 1.43, 0.478],
              [1624.38, 1.136, 0.19],
              [1620, 0.461, 0.06],
              [1620, 0, 0],
            ],
            { strength: 0.69, shade: 0.128, spark: 0.023 },
          ),
          stroke(
            0.09,
            1.495,
            [
              [1498, 0, 0],
              [1496, 1.173, 0.15],
              [1492.421, 2.81, 0.611],
              [1502, 5.78, 0.699],
              [1524, 6.89, 0.501],
              [1551, 4.73, 0.617],
              [1579, 0, 0],
            ],
            { strength: 0.829, shade: 0.18, spark: 0.058 },
          ),
          stroke(
            -0.58,
            1.369,
            [
              [1587, 0.4, 0],
              [1586, 1.4, 0.441],
              [1585.3, 1.5, 0.07],
              [1586, 0.2, 0.02],
              [1592.7, 2.3, 0.56],
              [1608, 4.3, 0.961],
              [1627, 3.7, 0.86],
              [1645, 0, 0],
            ],
            { shade: 0.121, spark: 0.048, parallel: 0.138 },
          ),
          stroke(
            -0.551,
            1.164,
            [
              [1572, 0, 0],
              [1561, 4.3, 0.41],
              [1558, 8.6, 0.862],
              [1559.6, 8.9, 0.66],
              [1567.1, 6.6, 0.366],
              [1582.4, 5.411, 0.798],
              [1603, 3.41, 0.83],
              [1622, 0, 0],
            ],
            { thickness: 0.79, shade: 0.166, spark: 0.069, parallel: 0.121 },
          ),
          stroke(
            -0.556,
            0.874,
            [
              [1574, 0.7, 0],
              [1564.3, 0.63, 0.21],
              [1561.78, 1.71, 0.348],
              [1565, 0.323, 0.081],
              [1572, 0, 0],
            ],
            { thickness: 0.52, shade: 0.108 },
          ),
          stroke(
            -0.451,
            1.105,
            [
              [1547, 0, 0],
              [1542, 1.3, 0.53],
              [1538.7, 2.93, 0.327],
              [1541.7, 3.612, 0.46],
              [1554, 3.4, 0.73],
              [1571.2, 1.346, 0.93],
              [1593, 0, 0],
            ],
            { strength: 0.834, shade: 0.127, spark: 0.023 },
          ),
          stroke(
            -0.29,
            1.44,
            [
              [1621, 0.07, 0],
              [1613.24, 1.123, 0.315],
              [1611.126, 2.472, 0.561],
              [1617, 6.714, 0.85],
              [1625, 6.15, 0.536],
              [1635, 2.741, 0.274],
              [1654, 0, 0],
            ],
            { thickness: 0.58, shade: 0.104, spark: 0.047 },
          ),
          stroke(
            -0.17,
            0.956,
            [
              [1637, 0.03, 0],
              [1636, 1.94, 0.19],
              [1635, 4.8, 0.313],
              [1637.13, 3.4, 0.236],
              [1646, 0, 0],
            ],
            { thickness: 0.67, shade: 0.068 },
          ),
          stroke(
            0.126,
            1.394,
            [
              [1529, 0, 0],
              [1523, 4.3, 0.6],
              [1527, 4.17, 0.421],
              [1541, 6.57, 0.793],
              [1565, 2.416, 0.428],
              [1581, 0, 0],
            ],
            { strength: 0.91, shade: 0.128, lip: 1, spark: 0.025 },
          ),
        ]
      : [
          stroke(
            -0.225,
            1.661,
            [
              [1599, 0, 0],
              [1591, 4.68, 0.55],
              [1582, 6.78, 0.69],
              [1579, 4.017, 0.51],
              [1578.476, 1.6, 0.212],
              [1581.433, 3.719, 0.72],
              [1586, 3.93, 0.851],
              [1585, 0, 0],
            ],
            { thickness: 0.66, shade: 0.137, spark: 0.057, parallel: 0.146 },
          ),
          stroke(
            -0.389,
            1.295,
            [
              [1605, 0, 0],
              [1594, 1.43, 0.264],
              [1584, 1.831, 0.479],
              [1581.21, 0.03, 0.13],
              [1585.47, 1.463, 0.33],
              [1590, 0, 0],
            ],
            { strength: 0.764, thickness: 0.47, spark: 0.012 },
          ),
          stroke(
            -0.225,
            1.381,
            [
              [1569, 0, 0],
              [1557, 3.61, 0.724],
              [1548, 8.219, 0.739],
              [1544.65, 10.197, 0.571],
              [1548, 7.666, 0.34],
              [1556, 3.7, 0.633],
              [1570, 1.82, 0.76],
              [1581, 0, 0],
            ],
            { shade: 0.138, spark: 0.041, parallel: 0.117 },
          ),
          stroke(
            -0.227,
            1.5,
            [
              [1635, 0, 0],
              [1627, 3.8, 0.173],
              [1614, 1.66, 0.249],
              [1600, 2.83, 0.367],
              [1591.86, 5.9, 0.702],
              [1589.33, 5.349, 0.811],
              [1589.21, 0, 0],
            ],
            { strength: 0.841, shade: 0.118, spark: 0.042 },
          ),
          stroke(
            0.138,
            1.287,
            [
              [1533, 0.1, 0],
              [1521, 4.83, 0.416],
              [1516, 7.69, 0.584],
              [1528, 6.762, 0.327],
              [1546, 5.12, 0.841],
              [1564, 0, 0],
            ],
            { strength: 0.717, shade: 0.115, spark: 0.023 },
          ),
          stroke(
            0.438,
            1.454,
            [
              [1656, 0, 0],
              [1630, 1.118, 0.29],
              [1612, 1.47, 0.444],
              [1600, 2.66, 0.83],
              [1593, 2.116, 0.554],
              [1587, 0, 0],
            ],
            { strength: 0.794, thickness: 0.54, shade: 0.116 },
          ),
        ];
  return (x, y, z, prev, edge) => {
    const side = abs(x);
    const a = atan2(-(z + 30) * 0.88, side);
    const theta = a + 0.017 * sin(0.03 * y - 0.023 * z) + 0.019 * s;
    const fast = id === 43 || (id === 32 && s > 0) || id === 59 || id === 51;
    const close = id === 51 ? 2.285 : 1.658;
    const angle = fast ? theta * (1 + (close - 1) * ease(-0.22, 0.59, theta)) : theta;
    const wide = id === 58 && s > 0;
    const g = lift(angle, wide ? -0.91 : -0.47, wide ? -0.45 : -0.136, 1.194, 1.571);
    const h = low
      ? lift(y, 1456, 1499, 1621, 1666)
      : lift(y, (bun ? 1447 : 1478) + 23 * ease(1, 0.147, angle), bun ? 1503 : 1530, 1634, 1668);
    const area = g * h * ease(19, 52, side);
    if (area <= 0.001) return null;
    const offset =
      id === 21 ? -9 : id === 47 ? -19 : id === 42 ? -9 : id === 43 ? 7 : id === 59 ? 16 : id === 51 ? -7 : 0;
    const Y =
      y - offset * ease(-0.21, 1.31, angle) - s * (2.38 + 0.91 * sin(5.48 * a + 0.85)) - 0.41 * sin(0.062 * z);
    let st = 0.018 + 0.117 * ease(1583, 1518, Y) + 0.04 * ease(1510, 1474, Y) + 0.055 * ease(0.826, 1.34, angle);
    for (const f of arches) st += f(angle, Y);
    // A broad shaded underside behind the ear and a lifted, broken
    // glint on the exposed outer arc. Leave the top plane quieter.
    const back = Y - (1529 + 14 * angle * angle + 11 * angle);
    st += 0.149 * ease(10, -1, back) * ease(-0.41, 0.5, angle) * (low ? 0.49 : 1);
    const spark = Y - (1571 - 6.75 * cos(angle * 4.19 + 0.83) + 1.42 * sin(angle * 31));
    const h1 = lift(angle, -0.537, -0.432, -0.069, 0.12) * (0.78 + 0.24 * cos(angle * 87));
    const h2 = lift(angle, 0.216, 0.309, 0.437, 0.536) * (0.39 + 0.23 * cos(angle * 89));
    st -= 0.162 * ease(2.289 + 0.62 * sin(127 * angle), 0.688, abs(spark)) * max(h1, h2);
    const w = area * 0.914 * (0.75 + 0.25 * ease(1478, 1511, y));
    return [mix(prev, 152 - 154 * st, w), edge * max(0.0, 1 - 1.71 * area)];
  };
}
// In a brushed cut the upper arc should turn down, not up. Use the
// height along the cranium for the parameter, and a different set of
// narrowing arcs below each ear. Only bound roots take this paint.
function cropped(h, i) {
  const b = i === 7;
  const cut = [0, 6, 10, 17].includes(i);
  const sides = [-1, 1].map((s) => {
    const slant = 0.05 * s * (i === 1 ? -1 : 1);
    const brushed = i === 0 || i === 1 || (i === 9 && s < 0);
    const side = brushed
      ? [
          stroke(
            -0.57,
            0.697,
            [
              [1650, 0, 0],
              [1642, 1.23, 0.327],
              [1614, 3.25, 0.683],
              [1598, 3.736, 0.76],
              [1592, 1.36, 0.227],
              [1581, 0, 0],
            ],
            { strength: 0.853, spark: 0.045, shade: 0.146 },
          ),
          stroke(
            -0.72,
            0.562,
            [
              [1613, 0, 0],
              [1610, 3.71, 0.433],
              [1593, 4.647, 0.752],
              [1578, 3.672, 0.857],
              [1569, 3.61, 0.467],
              [1552, 0, 0],
            ],
            { strength: 0.86, spark: 0.036, shade: 0.111 },
          ),
          stroke(
            -0.69,
            0.569,
            [
              [1584, 0, 0],
              [1582, 2.73, 0.556],
              [1561, 3.753, 0.765],
              [1553, 3.316, 0.421],
              [1541, 1.678, 0.422],
              [1517, 0, 0],
            ],
            { strength: 0.753, spark: 0.052 },
          ),
          stroke(
            -0.21,
            0.882,
            [
              [1636, 0, 0],
              [1617, 1, 0.175],
              [1602, 2.78, 0.516],
              [1584, 3.915, 0.794],
              [1560, 1.437, 0.353],
              [1517, 0, 0],
            ],
            { strength: 0.824, spark: 0.054 },
          ),
        ]
      : [];
    const stripes = b
      ? [
          stroke(
            0.11,
            0.95,
            [
              [91, 0, 0],
              [110, 3, 0.48],
              [116, 5, 0.71],
              [114, 3.1, 0.32],
              [108, 0, 0],
            ],
            { strength: 0.802, spark: 0.057 },
          ),
          stroke(
            0.21,
            0.99,
            [
              [53, 0, 0],
              [68, 1.76, 0.54],
              [78, 4.76, 0.825],
              [79, 3.2, 0.47],
              [72, 0, 0],
            ],
            { strength: 0.7, spark: 0.058 },
          ),
          stroke(
            0.16,
            0.865,
            [
              [35, 0, 0],
              [39, 1.69, 0.6],
              [44, 2.26, 0.72],
              [42, 1, 0.35],
              [36, 0, 0],
            ],
            { strength: 0.56 },
          ),
          stroke(
            0.22,
            0.78,
            [
              [2, 0, 0],
              [9, 1.61, 0.57],
              [13, 2.13, 0.61],
              [12, 0, 0],
            ],
            { strength: 0.63 },
          ),
        ]
      : [
          stroke(
            0.095,
            cut ? 0.97 : 0.92,
            [
              [82, 0, 0],
              [121, 3, 0.41],
              [133, 4.74, 0.63],
              [122, 4.21, 0.521],
              [98, 0, 0],
            ],
            { strength: 0.794, shade: 0.149, spark: 0.061 },
          ),
          stroke(
            0.125,
            1,
            [
              [53, 0, 0],
              [82, 2.196, 0.481],
              [100, 3.986, 0.643],
              [106, 4.36, 0.963],
              [104, 3.68, 0.32],
              [81, 0, 0],
            ],
            { strength: 0.762, shade: 0.132, spark: 0.058 },
          ),
          stroke(
            0.139,
            0.824,
            [
              [59, 0, 0],
              [66, 1.34, 0.241],
              [76, 1.86, 0.43],
              [83, 1.17, 0.235],
              [76, 0, 0],
            ],
            { strength: 0.762 },
          ),
          stroke(
            0.221,
            1.07,
            [
              [31, 0, 0],
              [56, 2.146, 0.581],
              [61, 3.687, 0.843],
              [65, 2.93, 0.446],
              [62, 1.167, 0.31],
              [47, 0, 0],
            ],
            { strength: 0.694, spark: 0.066 },
          ),
          stroke(
            0.16,
            0.794,
            [
              [12, 0, 0],
              [23, 1.19, 0.547],
              [27, 2.3, 0.49],
              [25, 2, 0.74],
              [12, 0, 0],
            ],
            { strength: 0.672, shade: 0.117 },
          ),
        ];
    return (X, Y, Z, c, e) => {
      const x = abs(X),
        angle = atan2(x, (-Z - 28) * 0.889);
      const band = lift(Y, 1491, 1541, 1625, 1662) * ease(-34, -98, Z);
      const q = 1.570796 - angle;
      const veil = brushed
        ? lift(Y, 1515, 1558, 1606, 1641) * lift(q, -0.69, -0.284, 0.416, 0.842) * ease(70, 101, x)
        : 0;
      if (band + veil < 0.001) return null;
      const t = (1655 - Y) / 160,
        a = angle * 100 + s * 5.33 * cos(4.1 * t + i) + 5 * slant;
      let w = 0.035 + 0.055 * ease(1555, 1504, Y) + 0.017 * sin(13 * angle + 0.1 * t);
      for (const o of stripes) w += o(t, a);
      const G = Y - 1574 + 3 * sin(angle * 7.2) + 1.14 * sin(angle * 83.1);
      w -= 0.075 * lift(angle, 0.18, 0.272, 0.626, 0.721) * ease(3.41, 1.09, abs(G));
      let prev = mix(c, 151 - 150 * w, (cut ? 0.781 : 0.684) * band);
      if (veil > 0) {
        let soft = 0.014 + 0.083 * ease(1564, 1529, Y);
        const ht = Y + 3 * sin(s * 1.7 + 2.38 * q) + s * (i === 1 ? 0 : -5);
        for (const o of side) soft += o(q, ht);
        prev = mix(prev, 151 - 150 * soft, 0.58 * veil);
      }
      return [prev, e * (1 - 0.837 * band) * (1 - 0.61 * veil)];
    };
  });
  for (const part of h.parts)
    if (
      /^(back |root satin|crown ground|closer|lowest crest|tip over rear|rear overhang|rear turn|lobe|taper lift|taper round|low sweep|ear lift|dry brush|temple satin|taper |ridge |behind |high point|reverse|rear dart|rear kick|rear point|rear lip|spring|weight |under |quarter turn|outer ridge|ear roll|leaf|over ear|outer spear|parted ridge|parted up|under roll|early roll|undercut|comb line|tight side|brushed back)/.test(
        part.name,
      )
    )
      part.sweep = (...a) => sides[+(a[0] > 0)](...a);
}
export function sweep(h) {
  const i = h.cutIndex;
  if ([0, 1, 6, 7, 9, 10, 17].includes(i)) {
    cropped(h, i);
    if (i === 1 || i === 9) rollEdge(h, i);
    if ([6, 10, 17].includes(i)) templeComb(h, i);
    if ([0, 6, 10, 17].includes(i)) rootEdges(h, { lo: 1592, hi: 1639, back: 13 });
    return;
  }
  if (![21, 32, 42, 43, 46, 47, 51, 52, 55, 56, 58, 59].includes(i)) return;
  const bun = [42, 47, 55, 56, 58].includes(i);
  const L = comb(bun, -1, i),
    R = comb(bun, 1, i);
  const base = (x, y, z, prev, edge) => (x < 0 ? L : R)(x, y, z, prev, edge);
  if (i === 56) openPart(h);
  if (i === 59 || i === 55) {
    for (const p of h.parts)
      if (/^(fore |silk fringe |temple leaf |face leaf |temple sweep upper)/.test(p.name)) {
        for (let j = p.start; j < p.start + p.length * p.stride; j += 3) {
          const [x, y, z] = [h.pos[j], h.pos[j + 1], h.pos[j + 2]];
          const k = ease(1615, 1652, y) * ease(59, 9, z);
          h.pos[j] -= k * x * 0.024;
          h.pos[j + 1] -= k * 3.656;
        }
      }
  }
  const shape = [55, 56, 58, 59].includes(i) ? boundFlow(i, base) : base;
  for (const part of h.parts) {
    const { name } = part;
    if (
      /^(crown ground|silk pull|temple sweep |edge inlay |roots catch|knot feeder|temple tuck|fold into bun)/.test(
        name,
      )
    )
      part.sweep = part.sweep ? stack(shape, part.sweep) : shape;
    if ((i === 55 || i === 56 || i === 59) && !part.ink?.pivot && !/^(plait|inverted wisp|spring root)/.test(name))
      part.sweep = part.sweep ? stack(part.sweep, softJoin) : softJoin;
  }
}
// A physical outline is useful at the outer tips, but at the roots the
// silhouette of one panel can cut broken lines into the one beneath.
function softJoin(x, y, z, prev, edge) {
  const k = ease(1597, 1633, y) * ease(-24, 10, z) * ease(111, 75, abs(x));
  if (k > 0) return [prev, edge * (1 - k)];
}

// Short tapered strokes leave the edge of the hairline, broaden and
// soften as they meet the broad sweeps above the ear. Shared coordinates
// keep every overlap on the same lock, even behind the ears.
function boundFlow(id, existing) {
  const pair = id === 59;
  const sides = [-1, 1].map((s) => {
    const options = { shade: 0.137, thickness: 0.544, strength: pair ? 0.743 : 0.674, spark: 0.044 };
    const left = s < 0 !== (id === 56);
    const paths = pair
      ? [
          stroke(
            0.008,
            0.955,
            [
              [2, 0, 0],
              [11, 2.8, 0.44],
              [32, 3.53, 0.718],
              [49, 3.21, 0.61],
              [66, 1.61, 0.43],
              [82, 0, 0],
            ],
            options,
          ),
          stroke(
            0.088,
            0.631,
            [
              [24, 0, 0],
              [29, 1.47, 0.7],
              [42, 2.76, 0.48],
              [62, 1.11, 0.268],
              [71, 0, 0],
            ],
            { ...options, strength: 0.613 },
          ),
          stroke(
            0.102,
            0.82,
            [
              [36, 0, 0],
              [46, 1.96, 0.48],
              [62, 4.49, 0.821],
              [81, 3.65, 0.753],
              [96, 0, 0],
            ],
            { ...options, strength: 0.845 },
          ),
          stroke(
            0.147,
            0.78,
            [
              [4, 0, 0],
              [11, 1.95, 0.55],
              [26, 2.81, 0.56],
              [47, 1.39, 0.37],
              [54, 0, 0],
            ],
            { ...options, strength: 0.58 },
          ),
        ]
      : [
          stroke(
            left ? 0.075 : 0.002,
            left ? 0.831 : 1.146,
            left
              ? [
                  [16, 0, 0],
                  [18, 1.156, 0.46],
                  [19, 2.29, 0.441],
                  [14, 1.6, 0.64],
                  [7, 1.4, 0.376],
                  [3, 0, 0],
                ]
              : [
                  [22, 0, 0],
                  [31, 2.16, 0.472],
                  [36, 4.16, 0.68],
                  [34, 3.78, 0.67],
                  [26, 2.63, 0.478],
                  [12, 0, 0],
                ],
            options,
          ),
          stroke(
            0.031,
            left ? 1.145 : 0.539,
            left
              ? [
                  [29, 0, 0],
                  [38, 3.8, 0.644],
                  [44, 4.97, 0.753],
                  [37, 3.87, 0.531],
                  [19, 0, 0],
                ]
              : [
                  [12, 0, 0],
                  [13, 2.147, 0.57],
                  [17, 3.737, 0.633],
                  [20, 1.9, 0.291],
                  [22, 0, 0],
                ],
            { ...options, strength: left ? 0.706 : 0.597 },
          ),
          stroke(
            0.217,
            left ? 0.92 : 0.886,
            [
              [53, 0, 0],
              [62, 3.166, 0.682],
              [63, 3.84, 0.879],
              [56, 3.97, 0.597],
              [41, 1.47, 0.355],
              [29, 0, 0],
            ],
            options,
          ),
          stroke(
            left ? 0.138 : 0.263,
            left ? 0.558 : 0.781,
            left
              ? [
                  [31, 0, 0],
                  [32, 1.37, 0.38],
                  [34, 1.94, 0.588],
                  [34, 1.31, 0.392],
                  [33, 0, 0],
                ]
              : [
                  [59, 0, 0],
                  [68, 2.71, 0.514],
                  [69, 2.47, 0.468],
                  [66, 1.44, 0.37],
                  [53, 0, 0],
                ],
            { ...options, strength: 0.618 },
          ),
          stroke(
            0.043,
            0.299,
            [
              [44, 0, 0],
              [47, 2.46, 0.477],
              [49, 2.91, 0.491],
              [47, 0, 0],
            ],
            { ...options, strength: 0.543 },
          ),
        ];
    return (x, y, z, init, c) => {
      const X = abs(x),
        d = (y - 1436) * 0.84 + (-z - 72) * 0.33;
      const t = d / 156;
      const g = atan2(X, -z - 29);
      const side = lift(y, 1432, 1443, 1531, 1592) * ease(-43, -83, z) * ease(1.293, 0.832, g);
      if (side <= 0.001) return [init, c];
      const q = X * 0.698 + g * 26 + (3.81 * sin(id * 1.691 + t * 3.13 + s * 1.21) + s * 2.29) * ease(0, 26, X);
      let tone = 0.024 + 0.097 * ease(0.817, 0.219, t) + 0.049 * ease(0.229, 0.046, t);
      for (const a of paths) tone += a(t, q);
      const end = 1441 + 0.208 * X + 0.0064 * X * X - y;
      const notch = 2.35 * sin(0.34 * x + 1.5) + 5.23 * cos(0.156 * x + id);
      tone += 0.062 * ease(-14, -4, end + notch) + 0.046 * ease(-7, -1, end + 0.31 * notch);
      tone += 0.07 * bell(end + notch + 14, 6.22) * ease(1467, 1440, y);
      if (pair)
        tone +=
          (0.235 * ease(1.629, 0.54, abs(x - 1.89 * sin(0.051 * y))) + 0.09 * bell(x, 4)) * ease(1434, 1500, y);
      const w = 0.956 * side;
      return [mix(init, 151 - 152 * tone, w), c * (1 - w)];
    };
  });
  return (x, y, z, prev, edge) => {
    const a = existing(x, y, z, prev, edge);
    if (z > -43 || y > 1592) return a;
    return sides[+(x >= 0)](x, y, z, a?.[0] ?? prev, a?.[1] ?? edge);
  };
}

function stack(a, b) {
  return (x, y, z, u, v) => {
    const q = a(x, y, z, u, v);
    return b(x, y, z, q?.[0] ?? u, q?.[1] ?? v) || q;
  };
}
function openPart(h) {
  const stem = path([
    [16, 0],
    [16.26, 0.461],
    [16.67, 0.81],
    [15.7, 0.924],
    [13, 1.06],
    [11, 0.19],
    [9, 0],
  ]);
  const left = [
    stroke(
      0,
      87,
      [
        [19, 0, 0],
        [20, 3.16, 0.92],
        [24, 4.45, 0.75],
        [25, 1.27, 0.45],
        [22, 0, 0],
      ],
      { strength: 0.887, shade: 0.179 },
    ),
    stroke(
      0,
      82,
      [
        [65, 0, 0],
        [56, 4.33, 0.953],
        [45, 4.42, 0.79],
        [42, 1.78, 0.47],
        [40, 0, 0],
      ],
      { strength: 0.942, shade: 0.145 },
    ),
    stroke(
      4,
      83,
      [
        [86, 0, 0],
        [81, 2.36, 0.735],
        [80, 3, 0.61],
        [86, 2.451, 0.28],
        [99, 0, 0],
      ],
      { strength: 0.87 },
    ),
    stroke(
      0,
      77,
      [
        [97, 0, 0],
        [99, 3.241, 0.78],
        [102, 3.58, 0.871],
        [108, 3.12, 0.497],
        [123, 0, 0],
      ],
      { strength: 0.823, spark: 0.076 },
    ),
  ];
  const right = [
    stroke(
      0.0,
      69,
      [
        [50, 0, 0],
        [49, 2.71, 0.827],
        [40, 2.31, 0.674],
        [32, 1.31, 0.383],
        [23, 0, 0],
      ],
      { strength: 0.741 },
    ),
    stroke(
      0,
      53,
      [
        [71, 0, 0],
        [76, 2.42, 0.882],
        [82, 2.166, 0.731],
        [81, 1.2, 0.43],
        [69, 0, 0],
      ],
      { strength: 0.838 },
    ),
    stroke(
      0.0,
      62,
      [
        [89, 0, 0],
        [96, 3.9, 0.889],
        [101, 3.71, 0.639],
        [101, 1.4, 0.561],
        [98, 0, 0],
      ],
      { strength: 0.933, shade: 0.167 },
    ),
  ];
  // Roll the two roots off the part into the waves above the brow.
  for (const p of h.parts)
    if (!/^(plait|inverted wisp|spring root)/.test(p.name)) {
      for (let j = p.start; j < p.start + p.length * p.stride; j += 3) {
        const [x, y, z] = [h.pos[j], h.pos[j + 1], h.pos[j + 2]];
        const t = (z + 6) * 0.888 + (1671 - y) * 0.493,
          [center] = stem(clamp((t - 1) / 145));
        const u = abs(x - center),
          a = lift(t, 5, 38, 83, 119) * ease(1589, 1623, y) * ease(-9, 13, z);
        if (a < 0.002) continue;
        const d = a * (4.9 * bell(u - 19, 16) - 3.46 * bell(u, 5.7));
        h.pos[j + 1] += (d * (y - 1552)) / 123;
        h.pos[j + 2] += (d * (z + 28)) / 134;
      }
    }
  const paint = (x, y, z, prev, edge) => {
    if (y < 1583 || z < -7 || x > 86 || x < -81) return null;
    const t = (z + 6) * 0.888 + (1671 - y) * 0.493;
    const [part, k] = stem(clamp((t - 1) / 145));
    const dx = x - part - 0.43 * sin(t * 0.163),
      X = abs(dx);
    const a = lift(t, 5, 35, 102, 124) * lift(y, 1587, 1621, 1692, 1698) * ease(dx > 0 ? 51 : 78, 13, X);
    if (a < 0.004) return null;
    let w = k * (0.264 * ease(1.13, 0.117, X) + 0.111 * bell(X, 2.13) + 0.078 * bell(X, 6));
    for (const fn of dx < 0 ? left : right) w += fn(X, t);
    const b = ease(28, 0, X) * a;
    return [mix(prev, 153, 0.563 * b) - 155 * w * a, edge * (1 - 0.78 * b)];
  };
  for (const p of h.parts) if (!/^(plait|inverted wisp|spring root)/.test(p.name)) p.sweep = paint;
}

export { stroke as thread };

// Finish the transition from crown to temple in one continuous chart.
// The chart is angular, so two surfaces which feather into one another
// get the same drawing. Keep the tips free to carry their own ink.
function templeComb(h, i) {
  const c = i === 6,
    s = i === 10,
    w = i === 17;
  const A = (hi, lo, arr, strength = 1, k = 0.15) => {
    const alt = [0, 0.55, 0.86, 0.71, 0.39, 0];
    return stroke(
      lo,
      hi,
      arr
        .map((u, j) => [
          u * 1.95,
          j === 0 || j === arr.length - 1 ? 0 : 1 + Math.sin((j / (arr.length - 1)) * PI) * 2.878,
          alt[j],
        ])
        .reverse(),
      { thickness: 0.712, strength, spark: 0.054, shade: k, parallel: 0.08 },
    );
  };
  const lines = c
    ? [
        A(1654, 1556, [41, 43, 45, 47, 47, 45], 0.83),
        A(1634, 1520, [53, 55, 56, 56, 57, 58], 0.63),
        A(1650, 1532, [60, 64, 67, 72, 78, 88], 0.847),
        A(1628, 1560, [73, 75, 78, 82, 87, 93], 0.52),
        A(1656, 1515, [78, 83, 92, 99, 105, 103], 0.88),
        A(1640, 1510, [103, 107, 112, 118, 122, 122], 0.669),
      ]
    : s
      ? [
          A(1651, 1556, [40, 48, 51, 51, 49, 46], 0.76),
          A(1640, 1515, [54, 60, 63, 63, 61, 56], 0.737),
          A(1654, 1536, [63, 71, 75, 74, 71, 72], 0.69),
          A(1632, 1555, [77, 79, 81, 81, 79, 73], 0.396),
          A(1657, 1524, [85, 91, 97, 100, 99, 95], 0.806),
          A(1632, 1510, [99, 106, 111, 118, 117, 111], 0.563),
        ]
      : [
          A(1657, 1562, [32, 38, 43, 47, 53, 62], 0.78),
          A(1632, 1536, [41, 52, 59, 65, 71, 79], 0.694),
          A(1653, 1553, [51, 61, 67, 79, 95, 108], 0.81),
          A(1642, 1545, [75, 86, 94, 98, 102, 105], 0.54),
          A(1651, 1543, [92, 100, 109, 120, 131, 141], 0.781),
          A(1633, 1530, [119, 120, 123, 125, 130, 139], 0.709),
        ];
  const gate = (x, y, z, a) =>
    lift(y, w ? 1546 : 1532, 1583, 1636, 1666) * lift(a, 26, 53, 107, 133) * ease(48, 86, abs(x));
  const coat = (x, y, z, b, e) => {
    if (y < 1531 || y > 1666 || abs(x) < 48) return;
    const a = (atan2(abs(x), 0.892 * (z + 29)) * 180) / PI,
      amount = gate(x, y, z, a);
    if (amount < 0.001) return;
    let k = 0.007;
    const t = a * 1.95 + Math.sign(x) * 3.67 * sin((y - 1610) * 0.042 + 0.327 * i);
    for (const line of lines) k += line(y, t);
    return [mix(b, 150.7 - 153 * k, 0.705 * amount), e * (1 - 0.753 * amount)];
  };
  for (const p of h.parts) {
    const { name, stride, start, length, ink } = p;
    if (ink?.skip || ink?.pivot || ink?.free || /^(outside|spring|overlap|bevel|ear point)/.test(name)) continue;
    p.sweep = p.sweep ? stack(p.sweep, coat) : coat;
    for (let j = start; j < start + length * stride; j += 3) {
      const x = h.pos[j],
        y = h.pos[j + 1],
        z = h.pos[j + 2];
      if (y < 1531 || y > 1666 || abs(x) < 48) continue;
      const a = (atan2(abs(x), 0.892 * (z + 29)) * 180) / PI;
      let X = x / 120,
        Y = (y - 1552) / 125,
        Z = (z + 29) / 134,
        R = Math.hypot(X, Y, Z);
      const f = gate(x, y, z, a) * ease(0.94, 0.986, R) * ease(1.143, 1.047, R);
      if (f === 0) continue;
      X /= R;
      Y /= R;
      Z /= R;
      if (X * h.nor[j] + Y * h.nor[j + 1] + Z * h.nor[j + 2] < -0.23) continue;
      X = mix(h.nor[j], X, f * 0.838);
      Y = mix(h.nor[j + 1], Y, f * 0.838);
      Z = mix(h.nor[j + 2], Z, f * 0.838);
      const l = 1 / Math.hypot(X, Y, Z);
      h.nor[j] = X * l;
      h.nor[j + 1] = Y * l;
      h.nor[j + 2] = Z * l;
    }
  }
}

// The inlaid roots are tightly spaced. Give the inner turn a painted
// shadow and reserve the silhouette width for the locks above it.
function rollEdge(h, i) {
  const curl = i === 1,
    X = curl ? 24 : -18;
  const shade = (x, y, z, c, e) => {
    if (z < 40 || y < 1564 || y > 1653 || abs(x - X) > 73) return null;
    const r = x - X;
    const lo = lift(y, 1565, 1583, 1617, 1652) * ease(76, 48, abs(r)) * ease(46, 72, z);
    const b = ease(1642, 1617, y) * ease(31, 14, abs(r)) * ease(63, 82, z);
    const a = ease(88, 81, z);
    const d = r * (curl ? 0.63 : -0.74) + 0.0012 * r * r;
    const h = 1589 + 13.88 * bell(r, 23.7) + 0.246 * d;
    const side = ease(1.647, -0.163, y - h);
    const k = 0.209 + 0.091 * side + 0.046 * sin((r - 0.084 * y) * 0.338) + 0.024 * sin((x - 0.013 * y) * 0.79);
    const v = (0.599 + 0.238 * side) * lo * a;
    return [mix(c, 151 - 152 * k, v), e * (1 - min(1, lo * (0.401 + 0.55 * a) + b * 0.986))];
  };
  for (const p of h.parts) p.sweep = p.sweep ? stack(p.sweep, shade) : shade;
}
