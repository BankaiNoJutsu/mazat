import { path, mix, abs, PI, cos, sin, lift, ease, max, min, bell } from "../shape.js";
import { stroke } from "./brush.js";

// A tied hairline follows the head as it rolls inwards behind the ears.
// Sections are ordered from centre back out to the ear. The final row
// turns inside the scalp. Each arc lands at a different height and depth.
const ridge = path([
  [0, 1516, -150.1],
  [17, 1516, -149.1],
  [35, 1519, -145],
  [52, 1525, -139],
  [67, 1529, -129.5],
  [80, 1533, -118],
  [91, 1541, -103],
  [98.7, 1551, -87],
  [104, 1568, -69],
  [104, 1581, -47],
]);
const occiput = path([
  [0, 1487, -131.6],
  [15, 1488, -130],
  [30, 1490, -126],
  [44, 1495, -121],
  [58, 1500, -113],
  [71, 1506, -103.1],
  [83, 1516, -91.2],
  [93, 1529, -78],
  [101, 1544, -65],
  [105, 1561, -45],
]);
const bevel = path([
  [0, 1461, -103.2],
  [13, 1463, -102],
  [26, 1466, -98],
  [39, 1470, -92],
  [51, 1475, -86],
  [62, 1483, -80],
  [76, 1492, -75],
  [86, 1505, -69],
  [97, 1525, -59],
  [102, 1554, -45],
]);
const rim = path([
  [0, 1441.7, -81],
  [10.7, 1443.5, -80],
  [22, 1446, -77],
  [33, 1450.6, -73],
  [45, 1456, -69],
  [56, 1464, -66.4],
  [68, 1474, -63.4],
  [79.4, 1487, -60.8],
  [91, 1507, -54],
  [96, 1542, -44],
]);
const end = path([
  [0, 1444, -70],
  [10, 1445, -69],
  [21, 1447, -66],
  [32, 1451, -59],
  [42, 1457, -54],
  [53, 1465, -51],
  [64, 1475, -49],
  [76, 1489, -48],
  [86, 1508, -48],
  [90, 1540, -43],
]);
const edgeAt = (t, id) => {
  const s = t < 0 ? -1 : 1;
  return (
    0.64 * sin(24 * t + id) +
    0.47 * sin(49 * t - id * 0.5) -
    3.42 * bell(t + 0.041 * s + 0.087, 0.043) -
    1.63 * bell(t - 0.281, 0.039) -
    1.67 * bell(t + 0.52, 0.052)
  );
};
const ring = new Map();
function section(a) {
  // Bound the cache to a single mesh build using only the stable angular grid.
  const k = (a * 1e6) | 0;
  if (ring.has(k)) return ring.get(k);
  const q = a / 1.44;
  const line = path([ridge(q), occiput(q), bevel(q), rim(q), end(q)]);
  if (ring.size < 128) ring.set(k, line);
  return line;
}
export function closeHairline(p, a, v, o) {
  const phi = PI - abs(a);
  if (v < 0.54 || phi > 1.368) return p;
  const l = ease(0.54, 0.72, v) * ease(1.351, 1.122, phi);
  if (l <= 0) return p;
  const s = a < 0 ? -1 : 1;
  const [x, y, z] = section(phi)(min(1, max(0, (v - 0.61) * 2.174 + ease(0.94, 1, v) * 0.152)));
  const band = lift(v, 0.81, 0.909, 0.98, 1.05);
  const fine = band * edgeAt(phi * s, o.sd);
  const cut = o.close;
  const under = lift(v, 0.746, 0.871, 0.953, 1.013);
  const k = lift(v, 0.616, 0.748, 0.921, 1.03);
  const stripe = sin(10.21 * phi + 0.012 * y + 0.29 * o.sd * s) + 0.44 * cos(21.4 * phi + v * 2.2);
  const panel = bell(x - 41, 16) * ease(1.01, 0.867, v) - 0.54 * bell(x, 19);
  const inset = 6.32 * bell(x - 58, 24) * lift(y, 1446, 1464, 1491, 1515);
  const seam = o.pair ? bell(x, 4.2) * (0.46 + 1.42 * ease(0.95, 0.63, v)) : 0;
  p.x = mix(
    p.x,
    s * x * (1 + (cut.width || 0) * 0.01 * k) + s * (stripe * 0.57 * k + inset * 0.353) * ease(0, 0.5, phi),
    l,
  );
  p.y = mix(p.y, y + fine + (cut.high || 0) * under + panel * under + seam * 0.463, l);
  p.z = mix(
    p.z,
    z +
      0.31 * fine +
      seam +
      0.57 * stripe * k -
      inset +
      (cut.inset || 0) * k -
      1.74 * bell(x - 33, 34) * lift(y, 1444, 1455, 1487, 1514),
    l,
  );
  return p;
}
// Two or three tiny wisps, with roots that pass into the hair above
// the hairline, then a slight lift rather than a thick lip round the neck.
export function neckTips(h, o) {
  const { sd, close } = o;
  const tilt = close.tilt || 0;
  const offs = close.high || 0;
  const make = (name, s, keys, w = 1) => {
    const path = keys.map(([x, y, z, a]) => [
      x + s * tilt,
      y + offs,
      z,
      a * w,
      a * 0.355 * w,
      x * 0.009,
      -0.632,
      -0.795,
    ]);
    stroke(h, "tendril " + name, path, {
      mirror: s,
      m: 5,
      n: 16,
      back: 3,
      shine: 0.0,
      lines: 0.43,
      edges: 0.37,
      ink: {
        static: true,
        skip: true,
        edge: 0.231,
        weight: 0.21,
        shade: 0.126,
        contrast: 0.208,
        root: 0.157,
        end: 0.17,
      },
    });
  };
  const arc = sd % 2 ? 1 : -1;
  const n = sd % 3;
  make(
    "notch",
    arc,
    [
      [4, 1468, -97, 2],
      [5, 1454, -92, 4.86],
      [6, 1446, -86, 4.2],
      [10, 1441, -81, 3.41],
      [12 + n, 1435, -78, 2.42],
      [9 + n, 1429 + n, -74, 0.064],
    ],
    0.52,
  );
  make(
    "inside",
    -arc,
    [
      [1, 1460, -95, 2],
      [1, 1451, -91, 4.3],
      [1, 1446, -85.1, 4.9],
      [4, 1441, -82.1, 4.4],
      [6.4, 1438, -79, 2.54],
      [8, 1433 + n, -74, 0.051],
    ],
    0.53,
  );
  if (sd === 56 || sd === 59)
    make(
      "side",
      -arc,
      [
        [17, 1457, -87, 2],
        [18, 1452, -84, 2.48],
        [20, 1446.3, -81, 2.1],
        [21, 1442, -77, 1.6],
        [20, 1440, -73, 0.063],
      ],
      0.57,
    );
}
