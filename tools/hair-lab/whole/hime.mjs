import { scalp, rad, sin, cos, unit, ease, mix } from "../salon/comb.mjs";
import { face } from "../strands/lock.mjs";
import { tuck } from "../strands/tuck.mjs";
import { sides, rear, sweep } from "./comb.mjs";

// The long fan falls behind the shoulders. Carry every vane, even the
// short inset ones, through the same fitting tool as the forehead.
function waterfall({ lock }) {
  const arc = (a, y, wx, wz, base, wd, d, tilt = 0) => [
    wx * sin(rad(a)),
    y,
    base - wz * cos(rad(a)),
    wd,
    d,
    tilt,
  ];
  for (const [i, [az, mid, end, tip, y, width, dz]] of [
    [-88, -81, -83, -76, 1123, 24, 4],
    [-71, -63, -56, -45, 1092, 25, 8],
    [-53, -45, -43, -38, 1051, 26, 4],
    [-36, -27, -25, -21, 1040, 26, 10],
    [-16, -12, -8, -1, 1026, 22, 4],
    [2, 5, 9, 14, 1042, 24, 9],
    [22, 22, 24, 23, 1032, 24, 3],
    [43, 38, 43, 37, 1058, 25, 7],
    [64, 55, 61, 53, 1083, 27, 3],
    [83, 76, 85, 80, 1102, 24, 8],
  ].entries()) {
    const edge = i % 2 ? 1 : -1,
      w = width;
    const shape = (a, y, wx, wz, base, w, d, turn = 0) => arc(a, y, wx, wz, base, w, d, turn);
    lock(
      "back",
      "silk fall " + i,
      [
        shape(az - 5, 1651, 48, 57, -29, 7, 4),
        shape(az, 1618, 91, 104, -28, w * 0.78, 7),
        shape(az + 3, 1555, 109 + dz * 0.56, 119 + dz, -32, w, 10),
        shape(mid, 1490, 111 + dz * 0.62, 102 + dz, -60, w * 1.075, 11),
        shape(mid + 1, 1414, 113 + dz * 0.63, 75 + dz, -99, w * 1.052, 11),
        shape(mid, 1342, 115 + dz * 0.78, 54 + dz, -126, w, 10),
        shape(end - 1, 1243, 118 + dz * 0.66, 44 + dz, -139, w * 1.031, 10),
        shape(end, 1160, 120 + dz * 0.76, 46 + dz, -137, w * 0.948, 9),
        shape(mix(end, tip, 0.48), mix(1160, y, 0.66), 120 + dz * 0.71, 47 + dz, -136, w * 0.756, 6),
        shape(
          tip,
          y,
          115 + dz * 0.61,
          48 + dz,
          -133,
          w * (i % 3 === 2 ? 0.046 : i % 3 === 1 ? 0.334 : 0.153),
          1.053,
        ),
      ],
      {
        n: 44,
        m: 7,
        edge,
        facing: rear,
        cup: 0.0031,
        balance: 0.13,
        deep: 0.99,
        rate: 0.93,
        shear: edge * 0.064,
        accent: i === 2 || i === 7 ? [0.43, 0.89] : false,
        ink: {
          drape: true,
          start: 1458,
          from: 0.082,
          peak: 0.56,
          to: 1.14,
          face: i % 2 ? 0.208 : 0.182,
          width: 0.19,
          lip: 0.055,
        },
        lead:
          i === 3 || i === 7
            ? sweep([i === 3 ? 0.215 : -0.215, -1, 0.228], [i === 3 ? 1 : -4, -11, 0], {
                start: 0.558,
                body: 1.06,
                point: 0.86,
                enter: 0.35,
                leave: 0.365,
              })
            : null,
      },
    );
  }
  for (const [i, az] of [-79, -55, -35, -16, 2, 21, 43, 66, 84].entries()) {
    const t = az * 0.943,
      y = 1060 + Math.abs(t) * 0.803;
    lock(
      "back",
      "inner fall " + i,
      [
        arc(az, 1559, 89, 105, -30, 12, 7),
        arc(az, 1469, 102, 86, -64, 22, 9),
        arc(t, 1374, 103, 52, -110, 24, 10),
        arc(t, 1292, 107, 42, -125, 25, 10),
        arc(t, 1193, 107, 39, -124, 25, 10),
        arc(t - 4, y + 29, 108, 42, -122, 22, 8),
        arc(t - 3, y, 105, 42, -122, 15, 1.21),
      ],
      {
        n: 30,
        m: 5,
        back: 2,
        balance: 0.072,
        cup: 0.0032,
        low: true,
        facing: rear,
        ink: { drape: true, start: 1456, face: 0.1, bias: 0.036 },
      },
    );
  }
  for (const s of sides) {
    // A fine long outer veil leaves its support by the shoulder and
    // returns toward the middle of the hem.
    lock(
      "back",
      "veil " + s,
      [
        [52, 1631, -60, 5],
        [67, 1602, -108, 19, 7],
        [73, 1566, -129, 25, 10],
        [70, 1512, -148, 28, 11],
        [66, 1443, -173, 28, 11],
        [60, 1378, -188, 28, 11],
        [56, 1318, -197, 27, 10],
        [58, 1235, -201, 24, 8],
        [63, 1160, -205, 18, 6],
        [59, 1092, -202, 10, 4],
        [49, 1079 + s * 12, -200, 0.08],
      ],
      {
        mirror: s,
        edge: 1,
        n: 39,
        cup: 0.0031,
        balance: 0.08,
        rate: 0.91,
        facing: rear,
        ink: { drape: true, start: 1456, from: 0.063, peak: 0.499, face: 0.209, lip: 0.062 },
      },
    );
  }
}

// Hime fringe. Work on a common shallow arc. Adjacent pieces have a
// shared lower level, with a forward corner and a sliver of negative space.
function fringe({ lock, shadows }) {
  // Two recesses under the level cut stop a split between strokes
  // reading as a stripe of skin when seen from three quarters.
  for (const s of sides) {
    lock(
      "fringe",
      "lined arc " + s,
      [
        [24, 1640, 22, 9],
        [25, 1614, 51, 22, 9],
        [28, 1578, 70, 34, 8],
        [30, 1549, 76, 32, 6],
        [31, 1530, 76, 31, 1.34],
      ],
      { mirror: s, n: 21, m: 9, facing: face(0.4), low: true, cup: 0.003, ink: { bias: 0.051 } },
    );
  }
  const cuts = [
    // left, right, height, lift, lean, depth
    [-45, -33, 1525, 0.4, 0.31, -0.4],
    [-34.9, -22.45, 1523, -0.1, 0.05, 0.6],
    [-23.17, -14.8, 1523, 0.4, 0.08, -1],
    [-15, -4.3, 1522.5, 0.5, -0.43, 0.84],
    [-5, 4.1, 1523, -0.16, -0.11, 0.1],
    [4.45, 20.8, 1522.55, -0.5, 0.43, 1.4],
    [20, 28.2, 1523, 0.26, 0.26, 0],
    [28.6, 38.3, 1523.5, 0.2, 0.48, 0.78],
    [37, 46, 1526, 1, 0.25, -0.33],
  ];
  for (const [i, [left, right, end, rise, drift, raise]] of cuts.entries()) {
    const a = (left + right) * 0.5,
      b = rad(a),
      w = rad(right - left) * 56;
    const edge = i < 4 ? -1 : 1;
    const row = (u, y, x, z, g, t, stem = 1) => {
      const angle = b + rad(u);
      return [x * sin(angle) + 3.3 * (1 - stem), y, -25 + z * cos(angle) + raise * stem, g, t];
    };
    const lead = {
      1: [-0.05, -1, -0.06],
      3: [-0.018, -1, -0.11],
      5: [0.02, -1, -0.164],
      7: [0.022, -1, -0.098],
    }[i];
    lock(
      "fringe",
      "fringe " + i,
      [
        row(-8, 1654, 34, 46, 4, 2.1, 0.13),
        row(-4, 1641, 71, 84, w * 0.741, 3.44, 0.41),
        row(-3, 1614, 94, 107, w * 0.992, 5.75, 0.76),
        row(-0.8, 1577, 109, 120, w * 1.094, 6),
        row(0, 1546, 111, 119, w * 1.033, 4.65),
        row(drift * 0.53, end + 6, 111, 117.5, w * 0.99, 2.42),
        row(drift, end, 111, 116, w * (i === 2 || i === 6 ? 0.828 : 0.952), 0.81),
      ],
      {
        edge,
        n: 24,
        m: 7,
        back: 3,
        balance: 0.022,
        cup: 0.004,
        shear: rise / Math.max(6, w),
        bevel: 0.63,
        ink: { gleam: i % 2 ? 0.092 : 0.071, face: 0.158, lip: 0.065, width: 0.17, peak: 0.738 },
        lead:
          lead &&
          sweep(lead, [0, 0, -0.26], {
            start: 0.432,
            body: 1.066,
            point: 0.911,
            enter: 0.55,
            leave: 0.311,
            radius: 0.039,
          }),
      },
    );
  }
  // Fine inset applied before the two long sidelocks.
  for (const s of sides) {
    lock(
      "fringe",
      "brow slip " + s,
      [
        [23, 1634, 38, 2],
        [40, 1616, 66, 3.6, 2],
        [51, 1570, 83, 4.2, 2.2],
        [54, 1548, 84, 3.5, 2],
        [54 + s, 1525, 80, 1.96, 1.1],
        [52 + s, 1518, 79, 0.095],
      ],
      { mirror: s, fine: true, n: 20, facing: face(0.5), ink: { bias: -0.01 } },
    );
  }
}
export function hime(plan) {
  const { h, lock, crown, shadows } = plan;
  scalp(h, { part: 4, width: 105, depth: 120, top: 119, dip: 1.6, temple: 0.104, m: 62, n: 23 });
  waterfall(plan);
  for (const s of sides) {
    lock(
      "crest",
      "comb over " + s,
      [
        [28, 1661, -30, 6],
        [67, 1641, -24, 22, 8],
        [96, 1611, -26, 32, 11],
        [109, 1574, -42, 36, 12],
        [122, 1519, -61, 38, 14],
        [124, 1478, -81, 33, 13],
        [127, 1429, -109, 24, 10],
        [130, 1384, -129, 18, 8],
        [132, 1342, -144, 11, 5],
        [132, 1290, -150, 0.089],
      ],
      {
        mirror: s,
        n: 35,
        cup: 0.0041,
        balance: 0.1,
        zone: "back",
        fixed: false,
        ink: { drape: true, start: 1456, face: 0.163, lip: 0.068 },
        lead: sweep([0.035, -0.996, 0.048], [-4, 7, 5], {
          start: 0.44,
          point: 0.5,
          enter: 0.512,
          leave: 0.51,
        }),
      },
    );
    lock(
      "back",
      "behind ear " + s,
      [
        [52, 1630, 13, 4],
        [92, 1609, 5, 22, 9],
        [108, 1569, 1, 29, 10],
        [113, 1499, -22, 33, 12],
        [112, 1435, -56, 36, 11],
        [112, 1372, -91, 29, 12],
        [115, 1308, -117, 20, 8],
        [121, 1254, -130, 0.15],
      ],
      {
        mirror: s,
        edge: -1,
        n: 31,
        cup: 0.0041,
        balance: 0.14,
        ink: { drape: true, start: 1456, bias: 0.036 },
      },
    );
    lock(
      "crest",
      "long pleat " + s,
      [
        [25, 1654, -15, 8],
        [67, 1639, 4, 16, 7],
        [98, 1600, 12, 23, 9],
        [113, 1548, 10, 23, 9],
        [116, 1491, -6, 29, 11],
        [118, 1452, -25, 25, 9],
        [119, 1416, -48, 17, 7],
        [124, 1372, -83, 11, 5],
        [122, 1326, -117, 0.125],
      ],
      {
        mirror: s,
        edge: -1,
        n: 29,
        zone: "back",
        fixed: false,
        ink: { drape: true, start: 1456, face: 0.19, from: 0.14, peak: 0.61 },
      },
    );
  }
  fringe(plan);
  for (const s of sides) {
    lock(
      "cheek",
      "silk lining " + s,
      [
        [40, 1637, 17, 8],
        [86, 1601, 31, 21, 10],
        [99, 1561, 28, 27, 11],
        [97, 1504, 19, 29, 12],
        [93, 1473, 16, 29, 11],
        [90, 1454, 19, 26, 8],
        [91, 1432, 34, 11, 1.2],
      ],
      { mirror: s, n: 27, low: true, edge: -1 },
    );
    const offset = s < 0 ? 5 : 0;
    lock(
      "cheek",
      "stair " + s,
      [
        [45, 1643, 12, 5],
        [82, 1611, 36, 14, 7],
        [101, 1570, 40, 22, 8],
        [105, 1520, 40, 22, 8],
        [100, 1492, 39, 23, 8],
        [97, 1465, 41, 22, 8],
        [88, 1437 + offset, 44, 17, 1.27],
      ],
      {
        mirror: s,
        edge: 1,
        n: 26,
        balance: 0.057,
        shear: 0.033,
        cup: 0.0031,
        accent: true,
        ink: { face: 0.199, peak: 0.605 },
      },
    );
    lock(
      "cheek",
      "porcelain " + s,
      [
        [14, 1657, 9, 4],
        [45, 1636, 47, 13, 6],
        [77, 1596, 63, 17, 6],
        [90, 1549, 60, 20, 9],
        [91, 1511, 60, 19, 7],
        [89, 1468, 59, 19, 7.4],
        [83, 1434, 59, 17, 6],
        [78, 1419 + offset, 59, 14.75, 1.52],
      ],
      {
        mirror: s,
        n: 33,
        edge: 1,
        balance: 0.032,
        shear: 0.18,
        cup: 0.0038,
        ink: { face: 0.206, lip: 0.078, gleam: 0.065, width: 0.206 },
        lead: sweep([-0.314, -0.922, 0.206], [-2, 0, 1], {
          start: 0.534,
          enter: 0.494,
          leave: 0.328,
          body: 1.025,
          point: 0.882,
          turn: -0.14,
        }),
      },
    );
    lock(
      "cheek",
      "feather " + s,
      [
        [29, 1636, 34, 2],
        [64, 1596, 71, 5, 2],
        [78, 1540, 75, 5, 2.7],
        [78, 1496, 70, 4.7, 2],
        [75, 1466, 70, 4.3, 2],
        [66, 1433, 68, 2.8],
        [57, 1415 + offset, 70, 0.061],
      ],
      {
        mirror: s,
        edge: 1,
        n: 25,
        fine: true,
        ink: { bias: -0.02 },
        lead: sweep([-0.67, -0.766, 0.031], [0, 0, 0], { start: 0.556, point: 0.51 }),
      },
    );
    shadows.push(["porcelain " + s, "stair " + s, 53 * s, 4, 3.4, 0.227, 0.24, 0.44, 0.76, 0.975, 32, -1]);
  }
  crown.push(
    [
      1,
      0.724,
      [
        [4, -26],
        [4, -10, 3.1],
        [6, 7, 1.38],
        [12, 47],
      ],
    ],
    [
      -1,
      0.578,
      [
        [3, -24],
        [-4, -6, 2.2],
        [-35, 24, 1.05],
        [-66, 88],
      ],
    ],
    [
      1,
      0.54,
      [
        [6, -26],
        [35, -21, 2.37],
        [75, -4, 1.89],
        [118, 4],
      ],
    ],
    [
      -1,
      0.471,
      [
        [3, -23],
        [-23, -16, 1.79],
        [-67, -4, 0.93],
        [-125, -20],
      ],
    ],
    [
      1,
      0.59,
      [
        [7, -23],
        [27, -36, 2.3],
        [42, -65, 1.7],
        [51, -102],
      ],
    ],
    [
      -1,
      0.534,
      [
        [5, -23],
        [-21, -39, 1.87],
        [-36, -66, 1.49],
        [-48, -115],
      ],
    ],
    [
      1,
      0.514,
      [
        [-5, -79],
        [-11, -134, 1.52, 3],
        [-11, -181, 2.13, 9],
        [-4, -229],
      ],
    ],
    [
      1,
      0.634,
      [
        [53, -63],
        [64, -98, 1.42, 6],
        [72, -141, 2.41, 12],
        [77, -186, 1.66, 9],
        [86, -233],
      ],
    ],
    [
      -1,
      0.617,
      [
        [-52, -71],
        [-69, -116, 1.71, 6],
        [-74, -148, 2.67, 11],
        [-82, -192, 1.66, 10],
        [-93, -226],
      ],
    ],
    [
      1,
      0.612,
      [
        [69, -32],
        [105, -61, 1.76, 6],
        [130, -97, 2.74, 12],
        [151, -134, 1.24, 10],
        [166, -172],
      ],
    ],
    [
      -1,
      0.643,
      [
        [-58, -27],
        [-104, -59, 1.88, 7],
        [-126, -92, 2.42, 11],
        [-149, -126, 1.44, 9],
        [-163, -168],
      ],
    ],
    [
      1,
      0.534,
      [
        [84, 8],
        [137, -7, 1.46, 7],
        [173, -32, 2.43, 11],
        [218, -88],
      ],
    ],
    [
      -1,
      0.548,
      [
        [-90, -1],
        [-135, -13, 1.59, 7],
        [-181, -37, 2.46, 11],
        [-213, -82],
      ],
    ],
    [
      1,
      0.659,
      [
        [39, 28],
        [67, 53, 1.59, 6],
        [114, 64, 2.06, 9],
        [167, 63],
      ],
    ],
    [
      -1,
      0.633,
      [
        [-32, 38],
        [-69, 51, 1.26, 6],
        [-117, 65, 2.31, 11],
        [-159, 64],
      ],
    ],
  );
  tuck(h, {
    under: (n) => /^silk fall [0189]$/.test(n),
    over: (n) => /^(long pleat|comb over|behind ear) /.test(n),
    clearance: 3.4,
    maxMove: 9,
    full: 0.072,
    release: 0.313,
    free: 0.488,
  });
  tuck(h, {
    under: (n) => /^silk fall [2376]$/.test(n),
    over: (n) => n.startsWith("veil "),
    clearance: 3.35,
    maxMove: 10,
    full: 0.13,
    release: 0.417,
    free: 0.606,
  });
  return { floor: 1022, long: true };
}
