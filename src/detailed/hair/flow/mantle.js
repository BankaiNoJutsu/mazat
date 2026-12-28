import { vec, unit, path, ease, PI, sin, cos, abs, bell, lift, mix, min } from "./shape.js";
import { stroke as S, shine } from "./color.js";

// A continuous half-shell around the occiput. The centre, shoulder
// and underside each get their own trajectory. Rows are at comb distance
// and drawn from centre-back out to the temple, in local millimetres.
//  centre Y Z ; quarter X Y Z ; half X Y Z ; outer X Y Z ; turn X Y Z.
const courses = [
  [1650, -52, 7, 1654, -49, 13, 1653, -46, 16, 1651, -40, 21, 1648, -35],
  [1664, -75, 19, 1667, -68, 37, 1662, -53, 49, 1655, -32, 51, 1650, -10],
  [1637, -125, 34, 1639, -117, 63, 1636, -93, 82, 1628, -56, 84, 1620, -7],
  [1597, -148, 42, 1597, -140, 75, 1595, -117, 96, 1587, -78, 103, 1581, -14],
  [1554, -157, 43, 1554, -147, 80, 1555, -128, 101, 1552, -85, 108, 1544, -18],
  [1514, -157, 43, 1514, -151, 81, 1514, -131, 105, 1511, -91, 108, 1507, -28],
  [1474, -154, 44, 1473, -151, 82, 1473, -135, 106, 1470, -101, 112, 1467, -54],
  [1439, -157, 47, 1439, -157, 88, 1439, -143, 116, 1437, -114, 126, 1434, -86],
  [1401, -175, 52, 1402, -174, 99, 1406, -162, 129, 1409, -141, 144, 1404, -112],
  [1363, -185, 59, 1366, -181, 109, 1370, -171, 142, 1376, -148, 154, 1379, -125],
  [1326, -182, 57, 1329, -179, 104, 1332, -172, 136, 1343, -151, 145, 1356, -139],
  [1296, -166, 47, 1298, -163, 85, 1306, -149, 111, 1318, -141, 124, 1341, -136],
  [1274, -151, 29, 1272, -147, 59, 1289, -133, 87, 1311, -132, 103, 1332, -134],
];
const reach = path(courses);
const line = path([
  [1.5, 0, 0],
  [2.7, 0, 0],
  [1, 0, 0],
  [-0.3, 0, 0],
  [-1.6, 0.1, 0],
  [-1.4, -1, 0.1],
  [3, -1, -0.5],
  [6, 1, 1],
  [6, 2, 0],
  [-2, 1, 0],
  [-8, -2, 0],
  [-6, -6, -0.7],
  [1, 1, -1],
]);
const sweep = (t, v) => {
  // Use a common tangent across the centre seam.
  const c = reach(v);
  const rails = [
    [-c[5], c[6], c[7]],
    [-c[2], c[3], c[4]],
    [0, c[0], c[1]],
    c.slice(2, 5),
    c.slice(5, 8),
    c.slice(8, 11),
    c.slice(11),
  ];
  const s = t < 0 ? -1 : 1,
    x = abs(t),
    p = vec(...path(rails)((2 + 4 * x) / 6));
  const [bend, slant, depth] = line(v);
  p.x = p.x * s + bend * (1 - 0.32 * x);
  p.y += slant * t;
  p.z += depth * t;
  return p;
};
function oval(t, v) {
  const r = sweep(t, v);
  const n = unit(r.x * 1.08, (r.y - 1551) * 0.8, r.z + 29);
  const back = unit(
    sin(t * 1.42) * mix(1, 0.55, ease(0.48, 0.685, v)),
    0,
    -cos(t * 1.42) * 0.96 - 1.3 * ease(0.48, 0.685, v),
  );
  return n.lerp(back, ease(0.27, 0.441, v)).normalize();
}
function section(t, v, height = 0) {
  const normal = oval(t, v);
  const x = t + 0.027 * sin(9 * v + 3 * t) * lift(v, 0.18, 0.45, 0.9, 1) * (1 - t * t);
  const p = sweep(x, v);
  const r =
    lift(v, 0.12, 0.34, 0.79, 0.993) * (1.31 * cos((x + 0.017 * v) * PI * 7) + 0.95 * cos((x - 0.28 * v) * PI * 3));
  return p.addScaledVector(normal, r + height);
}
const shadow = [
  [
    -0.206,
    [
      [0.021, 0.006, 0.018],
      [0.061, 0.163, 0.043],
      [0.091, 0.253, 0.011],
      [0.106, 0.376, 0.0],
    ],
  ],
  [
    -0.22,
    [
      [0.219, 0, 0.075],
      [0.182, 0.157, 0.029],
      [0.182, 0.36, 0.005],
      [0.15, 0.58, 0.0],
    ],
  ],
  [
    -0.178,
    [
      [0.324, 0.029, 0.045],
      [0.365, 0.141, 0.022],
      [0.349, 0.286, 0.007],
      [0.331, 0.396, 0],
    ],
  ],
  [
    -0.258,
    [
      [0.535, 0.011, 0.044],
      [0.527, 0.11, 0.024],
      [0.523, 0.257, 0],
    ],
  ],
  [
    -0.125,
    [
      [0.622, 0.062, 0.027],
      [0.595, 0.141, 0.025],
      [0.563, 0.299, 0.017],
      [0.539, 0.476, 0],
    ],
  ],
  [
    -0.214,
    [
      [0.673, 0.056, 0.034],
      [0.713, 0.216, 0.014],
      [0.706, 0.462, 0],
    ],
  ],
  [
    -0.246,
    [
      [0.882, 0.031, 0.074],
      [0.843, 0.097, 0.043],
      [0.821, 0.206, 0.014],
      [0.861, 0.392, 0],
    ],
  ],
  [
    -0.17,
    [
      [0.331, 0.359, 0],
      [0.324, 0.508, 0.011],
      [0.31, 0.706, 0.036],
      [0.261, 0.947, 0.063],
    ],
  ],
  [
    -0.196,
    [
      [0.628, 0.368, 0.0],
      [0.658, 0.514, 0.008],
      [0.683, 0.706, 0.016],
      [0.643, 0.916, 0.052],
    ],
  ],
  [
    -0.129,
    [
      [0.505, 0.386, 0],
      [0.466, 0.546, 0.006],
      [0.45, 0.73, 0.028],
      [0.409, 0.961, 0.047],
    ],
  ],
];
function baseInk() {
  return {
    edge: (v) => 0.47 + 0.14 * ease(0.366, 0.714, v),
    left: 0.126,
    right: 0.108,
    root: 0.198,
    end: 0.16,
    weight: 0.44,
    rate: 0.907,
    back: 0.65,
    under: 0.34,
    cast: (u, v) =>
      0.021 * bell(v - 0.56, 0.1) +
      0.047 * sin(v * 6 + u * 15) * lift(v, 0.3, 0.5, 0.84, 0.91) +
      0.121 * ease(0.46, 0.86, v),
    strokes: [
      ...shadow.map(([a, row]) => S(a, row)),
      ...shine(0.35, 0.771, 0.209, 0.019, 0.196, 0.01),
      ...shine(0.354, 0.274, 0.233, 0.014, 0.24, 0.009, -1),
      ...shine(0.362, 0.507, 0.262, 0.016, 0.217, 0.009, 1),
    ],
  };
}
export function mantle(h) {
  // Lift the whole rear veil as one cloth over the shoulder. Below that
  // line, scalloped inner tresses peek through the separate outer loops.
  function base(u, v, b) {
    const t = u * 2 - 1;
    const cut = 0.785 - 0.01 * cos(14 * PI * u + 0.57) - 0.014 * cos(PI * u * 7 + 0.1);
    const y = v * cut;
    const x = 2 * u - 1;
    const lip = (1 - min(1, x * x) ** 6) ** 0.5;
    const wall = lift(v, 0.004, 0.23, 0.9, 1);
    const depth = 1.1 + 22 * wall;
    const cap = -6.4 - 15 * ease(0.29, 0.716, y);
    const q = section(t * (1 - 0.176 * ease(0.453, 0.75, y)), y, cap + (b ? -depth * lip : 0));
    return q;
  }
  h.surface("back fall", 40, 25, base, {
    back: 24,
    cap: false,
    align: (p, u, v, b, N) => N.lerp(oval(u * 2 - 1, v * 0.86).multiplyScalar(b ? -1 : 1), 0.79).normalize(),
    ink: baseInk(),
    tension: 0.27,
  });
}
export { section, oval };
