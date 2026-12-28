import { scalp, cascade, mix, ease, sin } from "./comb.mjs";
// The square edge and the long fall use the same tapered crown. The face is
// cut on a shared guide so the side panels can be recut without widening
// the spaces in the fringe.
export function fringe(h, r) {
  scalp(h, { width: 105, depth: 122, top: 120, part: 5, dip: 1.6, temple: 0.17, m: 64, n: 24 });
  const q = r.length,
    w = r.width,
    step = r.step;
  const { layer } = cascade(
    h,
    [
      [1669, 14, 19, -26, 5],
      [1652, 59, 68, -28, 2],
      [1612, 94, 106, -30, 0],
      [1550, 107, 121, -32, 0],
      [1496, 110, 115, -39, 0],
      [1444, 116, 102, -59, -1],
      [1380, 130, 80, -80, -2],
      [1313, 139, 72, -95, -1],
      [1242, 139, 70, -94, 0],
      [1179 - q * 0.27, 134, 70, -91, 3],
      [1118 - q * 0.62, 132, 66, -86, 4],
      [1060 - q * 0.85, 123, 60, -84, 4],
      [1014 - q, 112, 50, -86, 2],
    ],
    {
      span: 94,
      bed: 0.868,
      arc: (t) => 1.23 - 0.52 * ease(0.213, 0.534, t),
      ink: { place: "back", drape: true, start: 1459 },
    },
  );
  // The inner fall shows through at the hem between the longer blades.
  for (const s of [-1, 1]) {
    for (const [i, [a, b, c, end, wd, point]] of [
      [11, 12, 18, 0.962, 26, 30],
      [51, 44, 43, 0.907, 23, 58],
      [79, 82, 77, 0.923, 20, 68],
      [95, 92, 93, 0.9, 16, 88],
    ].entries()) {
      const t = end + (s < 0 ? 0.022 : 0) * sin(i * 3 + 0.9);
      layer(
        "inner fall " + s + " " + i,
        [
          [a, 0.23, 12, -19],
          [a, 0.375, wd, -10],
          [b, 0.55, wd, -7],
          [b, 0.73, wd * 0.96, -6],
          [c, 0.849, wd * 0.86, -7],
          [mix(c, point, 0.59), mix(0.849, t, 0.68), wd * 0.41, -8],
          [point, t, 0.08, -11],
        ],
        { mirror: s, kind: "liner", n: 12, m: 5, thick: 0.32, ink: { bias: 0.158 } },
      );
    }
  }
  // A narrow strip slopes across the straight cut. One broad mass between
  // fine ends keeps a clear direction even at a low texture resolution.
  const ribbons = [
    [-92, -94, -95, -99, -91, 0.883, 16, 5, 1],
    [-75, -78, -77, -67, -57, 0.946, 18, 7, -1],
    [-54, -62, -58, -60, -67, 0.918, 22, 2, 1],
    [-38, -39, -34, -39, -34, 0.991, 23, 4, -1],
    [-21, -16, -11, -1, 6, 0.966, 20, 7, 1],
    [9, 8, 12, 25, 36, 0.989, 24, 3, -1],
    [28, 38, 34, 40, 53, 0.936, 21, 8, 1],
    [57, 57, 55, 65, 59, 0.955, 22, 4, -1],
    [78, 76, 76, 83, 75, 0.928, 19, 7, 1],
    [91, 95, 97, 100, 90, 0.907, 15, 5, -1],
  ];
  for (const [i, [a, b, c, d, t, end, W, g, side]] of ribbons.entries()) {
    const hero = i === 4 || i === 6 || i === 1;
    const p = layer(
      "ribbon " + i,
      [
        [a, 0.01, 7, -11],
        [a, 0.104, W * 0.95, -3],
        [a, 0.18, W * 1.06, 0.76 * g],
        [mix(a, b, 0.62), 0.276, W * 1.03, g + 1],
        [b, 0.382, W * 0.95, g + 3],
        [mix(b, c, 0.73), 0.51, W * 0.93, g + 3],
        [c, 0.637, W * 0.967, g + 1],
        [mix(c, d, 0.3), 0.738, W * 0.951, g + 2.5],
        [d, end - 0.075, W * 0.823, g + 1.7],
        [mix(d, t, 0.5), end - 0.021, W * 0.506, g + 4],
        [t, end, W * 0.232, g + 5],
      ],
      {
        n: 34,
        m: 7,
        edge: side,
        tip: (x, v) => 0.009 * x * side - 0.0018 * (1 - x * x),
        ink: {
          seed: i,
          from: 0.082 + (i % 3) * 0.116,
          to: 1.12,
          peak: 0.485,
          face: hero ? 0.224 : 0.178,
          width: hero ? 0.235 : 0.177,
          gloss: hero ? 0.4 : 0.15,
          point: 0.075,
          flute: hero ? [0.65, 0.44, 0.994, -0.3, 0.163] : null,
        },
      },
    );
    if (i === 0 || i === 3 || i === 5 || i === 8)
      h.trace(
        "tail slip " + i,
        p,
        [
          [0.5, 0.494, -6, 1],
          [0.42, 0.637, -2, 5, 2],
          [0.35, 0.771, 1, 4.8, 1.6],
          [0.23, 0.91, 3.05, 3],
          [0, 1, 7, 0.04],
        ],
        { n: 23, ink: { drape: true, start: 1459 } },
      );
  }
  // A restrained half-up tucked fold. Both sides flow back with the grain
  // rather than echoing the same shadow around the entire head.
  for (const s of [-1, 1]) {
    const mirror = s,
      offset = s === -1 ? 4 : 0;
    h.lock(
      "temple lap " + s,
      [
        [59, 1634, 32, 2],
        [87, 1605, 27, 17, 6],
        [101, 1575, 21, 24, 7],
        [111.7, 1544, 7, 27, 9],
        [114, 1522, -11, 20, 9],
        [115, 1505, -31, 13, 6],
        [112, 1499, -52, 0.08],
      ],
      { static: true, mirror, n: 22, m: 6, edge: 1, ink: { gloss: 0.03, face: 0.155, bias: 0.011 } },
    );
    h.lock(
      "ear guard " + s,
      [
        [75, 1611, 24, 5],
        [93, 1586, 14, 23, 12],
        [104, 1553, 9, 32, 14],
        [106, 1511, -2, 36, 13],
        [103, 1472, -29, 30, 13],
        [97, 1438, -51, 18, 7],
        [90, 1418, -63, 0.1],
      ],
      { kind: "piece", mirror, static: true, ink: { bias: 0.055, gloss: 0 } },
    );
    h.lock(
      "under tuck " + s,
      [
        [72, 1612, 37, 6],
        [97, 1580, 19, 26, 11],
        [110, 1551, 0, 32, 11],
        [116, 1523, -28, 28, 10],
        [108, 1504, -74, 22, 10],
        [84, 1494, -121, 18, 8],
        [48, 1493, -151, 16, 7],
        [23, 1497, -163, 12, 5],
        [1, 1499, -158, 0.05],
      ],
      { mirror, static: true, n: 26, edge: -1, ink: { bias: 0.1, face: 0.195, gloss: 0 } },
    );
    const tuck = h.lock(
      "silk tuck " + s,
      [
        [54, 1626, 32, 5],
        [86, 1605, 26, 22, 10],
        [109, 1569, 7, 31, 13],
        [117, 1541, -34, 28, 14],
        [110, 1531, -83, 26, 13],
        [87, 1525, -125, 23, 12],
        [57, 1514 + offset, -151, 18, 8],
        [31, 1502 + offset, -164, 14, 6],
        [5, 1500 + offset, -164, 0.059],
      ],
      {
        mirror,
        static: true,
        n: 32,
        edge: -1,
        ink: { face: 0.223, from: 0.238, width: 0.183, gloss: 0.2, flute: [0.62, 0.31, 0.965, 0.28, 0.177] },
      },
    );
    h.trace(
      "raised pleat " + s,
      tuck,
      [
        [0.51, 0.08, -12, 5],
        [0.547, 0.24, 0.4, 10, 4],
        [0.59, 0.45, 2, 11, 4],
        [0.58, 0.617, 0.8, 6, 2],
        [0.57, 0.72, -2, 0.1],
      ],
      { m: 6, n: 21, back: 3, ink: { static: true, bias: 0.007, face: 0.176 } },
    );
    // Broad overlapping petals travel in towards the join. Their lower
    // edges turn back under the next section instead of ending on a seam.
    h.lock(
      "tied fold " + s,
      [
        [111, 1546, -45, 1],
        [108, 1520, -84, 11, 5],
        [89, 1507, -126, 16, 7],
        [69, 1500, -151, 15, 7],
        [48, 1498, -165, 11, 5],
        [31, 1504, -167, 6],
        [21, 1515, -146, 0.05],
      ],
      {
        static: true,
        mirror,
        edge: 1,
        kind: "band",
        m: 7,
        n: 21,
        ink: {
          face: 0.228,
          bias: -0.026,
          width: 0.167,
          cover: 0.219,
          flute: [0.37, 0.231, 0.947, 0.24, 0.149],
        },
      },
    );
    h.lock(
      "turn under " + s,
      [
        [83, 1560, -97, 2],
        [70, 1536, -135, 12, 6],
        [57, 1521, -154, 14, 7],
        [45, 1509, -167, 14, 7],
        [26, 1502, -177, 13, 6],
        [7, 1498, -169, 6],
        [-5, 1498, -153, 1],
      ],
      {
        static: true,
        mirror,
        edge: -1,
        kind: "band",
        n: 20,
        m: 7,
        ink: { face: 0.256, bias: 0.009, gloss: 0.22, flute: [0.74, 0.349, 0.824, -0.217, 0.144] },
      },
    );
  }
  // Small self-wrapped join. It stays attached to the head while the
  // curtain below it is free to move.
  h.lock(
    "knot",
    [
      [23, 1538, -138, 4],
      [22, 1526, -163, 12, 6],
      [16, 1516, -176, 17, 9],
      [7, 1508, -182, 18, 8],
      [-5, 1500, -181, 16, 7],
      [-15, 1492, -172, 10, 4],
      [-19, 1485, -147, 1],
    ],
    {
      edge: -1,
      static: true,
      kind: "band",
      ink: { face: 0.26, gloss: 0.1, bias: -0.024, flute: [0.5, 0.28, 0.84, -0.16, 0.166] },
    },
  );
  h.lock(
    "tie return",
    [
      [-22, 1531, -138, 4],
      [-22, 1522, -168, 12, 6],
      [-17, 1514, -179, 14, 7],
      [-9, 1505, -179, 14, 6],
      [9, 1493, -176, 9, 4],
      [24, 1491, -152, 0.06],
    ],
    { edge: 1, static: true, n: 16, m: 6, kind: "band", ink: { face: 0.29, gloss: 0.1 } },
  );
  // Cheek panels stagger and narrow towards their inner corners.
  const jaw = h.shears(
    [
      [1661, 24, 24, -29],
      [1649, 61, 76, -30],
      [1620, 92, 109, -27],
      [1582, 108, 125, -24],
      [1541, 112, 124, -24],
      [1507, 111, 122, -25],
      [1483, 110, 121, -26],
      [1484 - step * 25, 109, 119, -24],
      [1484 - step * 45, 106, 116, -21],
    ],
    { part: 5 },
  );
  const lip = h.shears(
    [
      [1663, 21, 33, -28],
      [1655, 48, 61, -29],
      [1639, 75, 89, -28],
      [1614, 96, 113, -27],
      [1586, 106, 126, -26],
      [1558, 110, 130, -27],
      [1536, 111, 129, -27],
      [1525.5, 112, 126, -26],
    ],
    { part: 5 },
  );
  for (const s of [-1, 1]) {
    const a = 40.8 + (1 - w) * 6;
    const shift = s < 0 ? 1.3 : 0;
    for (const [i, [b, c, low, slope, g, bow]] of [
      [a, 46.25, -4, 1.7, 1, -1.23],
      [47.06, 57.3, 5, 4.63, 2, -0.5],
      [57.45, 68.6, 18, 6, 0.76, 1],
      [67.9, 79.2, 34, 9, -1, 3],
    ].entries()) {
      jaw("cheek panel " + s + " " + i, b, c, {
        mirror: s,
        n: 25,
        m: i === 0 ? 5 : 7,
        gap: 3,
        soft: 0.79,
        edge: i > 0 ? -1 : 1,
        thick: i === 0 ? 3 : 6,
        offset: g,
        stagger: low * step + shift,
        slope: slope * step,
        turn: 2.3,
        bend: bow,
        ink: {
          face: i === 1 ? 0.221 : 0.158,
          gloss: 0.33,
          tip: 0.34,
          width: i === 1 ? 0.24 : 0.136,
          point: 0.15,
          flute: i === 1 ? [0.53, 0.33, 0.998, 0.15, 0.101] : null,
        },
      });
    }
    // A separate fine taper softens the inside of the hime line.
    h.lock(
      "silk edge " + s,
      [
        [58, 1594, 68, 1],
        [72, 1556, 70, 3.4, 1.5],
        [73, 1514, 69, 3.51, 1.5],
        [72, 1484, 68, 2.6, 1.1],
        [70, 1484 - 34 * step, 70, 1.35],
        [66, 1484 - 52 * step, 69, 0.04],
      ],
      { mirror: s, sweep: 0.49, kind: "slip", ink: { tip: 0.45 } },
    );
  }
  const bangs = [
    [-44, -35.7, 2, 1, 1.62, -2.6],
    [-34.3, -21.6, 1, 0.8, 1.6, -3.3],
    [-19.5, -13, 0.23, -0.67, -1.48, -3],
    [-12.6, -10.7, 0.15, -0.35, 1.5, -2.1],
    [-10.35, 1.9, 0.18, -0.41, 2.04, -2.2],
    [2.76, 6.34, 0, -0.33, 1.7, -1],
    [8.2, 20.65, 0.2, 0.21, 1.3, 1.1],
    [21.64, 33.38, 0.92, -0.7, -1.17, 1.33],
    [35.2, 45, 1.35, 1.71, 0.7, 2],
  ];
  for (const [i, [a, b, z, s, g, d]] of bangs.entries()) {
    const fine = b - a < 6;
    lip("straight edge " + i, a, b, {
      soft: 0.878,
      gap: fine ? 1.45 : 3.12,
      n: 22,
      m: fine ? 4 : 6,
      thick: fine ? 1.3 : 4.2,
      bend: d,
      stagger: z,
      slope: s,
      offset: g,
      turn: d * 0.6,
      edge: i < 4 ? 1 : -1,
      ink: {
        face: fine ? 0.131 : 0.174,
        from: 0.16,
        point: 0.032,
        tip: 0.28,
        gloss: fine ? 0 : i % 2 ? 0.43 : 0.96,
        width: fine ? 0.25 : 0.16,
      },
    });
  }
  return ({ top, plane }) => {
    top.fold(
      1,
      [
        [4, 62],
        [4, 33, 1.35],
        [5, -21, 2.5],
        [4, -58, 2.25],
        [4, -94, 1.7],
        [2, -119],
      ],
      0.143,
      0.245,
    );
    for (const s of [-1, 1]) {
      const dx = s === 1 ? 0 : -7;
      const a = (x, z, w = 0) => [4 + s * x, z + dx, w];
      top.cut(-s, [a(1, -45), a(12, -56, 2.26), a(31, -65, 3.1), a(69, -78)], 0.223);
      top.cut(-s, [a(1, -72), a(13, -83, 2.22), a(37, -99, 1.83), a(54, -116)], 0.192);
      top.cut(s, [a(0, -26), a(12, -31, 1.07), a(48, -26)], 0.164);
      top.cut(-s, [a(0, 8), a(17, 1, 1.67), a(46, 7)], 0.154);
      plane.cut(
        -s,
        [
          [s * 103, 1635],
          [s * 123, 1616, 2.77],
          [s * 138, 1584, 2.17],
          [s * 138, 1557],
        ],
        0.222,
      );
    }
  };
}
