import { scalp, cascade, mix, ease, sin } from "../salon/comb.mjs";
import { face } from "./lock.mjs";
import { outer, ribbon } from "./pigment.mjs";

// A bell seen from behind, an inward crescent in profile. The perimeter
// is long beside the neck and turns up at the center. A layer of narrow
// colored pieces lies between, rather than a gradient over the whole bob.
export function curve(h, { length: len, scallop: b, tuck }) {
  scalp(h, { width: 104, depth: 121, top: 119, dip: 1.4, part: 2, temple: 0.14, m: 60, n: 21 });
  const { layer } = cascade(
    h,
    [
      [1668, 22, 25, -27, 2],
      [1661, 58, 66, -27, 1],
      [1638, 90, 99, -27, 1],
      [1601, 111, 119, -31, 0],
      [1554, 120, 126, -35, 0],
      [1507 - len * 0.28, 124, 122, -36, 0],
      [1458 - len * 0.56, 132, 116, -40, 0],
      [1427 - len * 0.88, 135, 111, -42, 0],
      [1402 - len, 112, 91, -45, 0],
    ],
    { span: 123, bed: 0.712, ink: { place: "head", dye: outer } },
  );
  for (const s of [-1, 1]) {
    const left = s < 0,
      k = left ? 1 : -1;
    for (const [i, [a, t, u, w, end, fall]] of [
      [17, 19, 8, 19, 0.916, 2],
      [37, 40, 32, 13, 0.981, 4],
      [69, 67, 47, 22, 0.967, 6],
      [94, 94, 74, 22, 0.936, 4],
      [118, 120, 112, 17, 0.885, 1],
    ].entries()) {
      const q = a === 17;
      const tip = end + (i === 2 ? -0.012 : 0.009) * k;
      layer(
        "lining " + s + " " + i,
        [
          [a, 0.408, w * 0.49, -23],
          [a, 0.59, w, -14],
          [t, 0.74, w, -7],
          [mix(t, u, 0.19), tip - 0.083, w * 0.73, -4],
          [mix(t, u, 0.62), tip - 0.027, w * 0.4, -2],
          [u, tip, 0.038, fall],
        ],
        {
          m: 6,
          n: 15,
          mirror: s,
          thick: 0.247,
          kind: "piece",
          ink: {
            bias: q ? 0.174 : 0.122,
            face: 0.212,
            gloss: 0,
            cover: 0.18,
            dye: i === 1 ? ribbon(0.876, 0.59, 0.892) : outer,
            point: 0.125,
          },
        },
      );
    }
    for (const [i, [a, t, u, w, end, r, l]] of [
      [11, 15, 3, 17, 0.845, 2, 5],
      [27, 34, 15, 18, 0.929, 5, 7],
      [54, 56, 36, 20, 0.981, 4, 9],
      [71, 77, 59, 20, 0.969, 7, 11],
      [97, 101, 84, 21, 0.946, 4, 5],
      [111, 113, 110, 16, 0.846, 1, 0],
    ].entries()) {
      const r0 = t + 1.55 * k;
      const v = end + (0.009 * i - 0.013) * k * 0.45;
      const p = layer(
        "bob flank " + s + " " + i,
        [
          [a, 0.012, w * 0.5, -7],
          [a, 0.189, w * 1.07, -2],
          [a, 0.315, w * 1.1, 2],
          [mix(a, t, 0.48), 0.423, w * 1.05, r],
          [t - 1, 0.525, w * 0.94, r + 2],
          [r0 + 1, v - 0.209, w * 0.78, r + 3],
          [t, v - 0.131, w * 0.57, l],
          [mix(t, u, 0.51), v - 0.051, w * 0.244, l + 1],
          [u, v, 0.037, l - 1],
        ],
        {
          mirror: s,
          m: i < 4 ? 7 : 6,
          n: 24,
          edge: i % 2 ? -1 : 1,
          thick: 0.235,
          ink: {
            face: i === 2 ? 0.261 : 0.177,
            gloss: 0,
            peak: 0.785,
            from: 0.341,
            point: 0.17,
            bias: i % 2 ? 0.01 : -0.011,
            flute: i === 3 ? [0.71, 0.48, 0.896, 0.22, 0.15] : null,
            dye:
              i === 1 || i === 2
                ? (u, t, b, y, z, f) => {
                    const edge = i === 1 ? (s < 0 ? u : 1 - u) : s < 0 ? 1 - u : u;
                    const start = i === 1 ? 0.471 : 0.384;
                    const e = (i === 1 ? 0.24 : 0.077) * ease(start, 0.98, t);
                    return b
                      ? f * 0.47
                      : Math.max(0.35 * f, ease(0.001, 0.018, e) * ease(e + 0.012, e - 0.011, edge));
                  }
                : outer,
            width: i === 3 ? 0.197 : 0.148,
          },
        },
      );
      if ((left && i === 3) || (!left && i === 1)) {
        h.trace(
          "fine kick " + s,
          p,
          [
            [0.47, 0.58, -5, 2],
            [0.51, 0.704, -1.7, 6],
            [0.61, 0.795, 1.5, 6.6],
            [0.77, 0.89, 3.2, 4.6],
            [0.93, 0.935, 6, 1.9],
            [1, 0.973, 9, 0.045],
          ],
          { ink: { gloss: 0, face: 0.137, dye: outer } },
        );
      }
    }
    h.lock(
      "temple cushion " + s,
      [
        [70, 1614, 12, 17, 6],
        [97, 1578, 14, 32, 13],
        [103, 1535, 14, 43, 16],
        [99, 1488, 13, 39, 15],
        [90, 1459 - len * 0.4, 18, 24, 10],
        [83, 1451 - len * 0.47, 18, 1],
      ],
      { kind: "liner", static: true, mirror: s, n: 16, ink: { dye: outer } },
    );
    h.cutLock(
      "turned lining " + s,
      [
        [83, 1549, 4, 10],
        [104, 1519, 19, 22, 11],
        [114, 1486, 13, 24, 13],
        [112, 1459 - len * 0.33, 22, 18, 9],
        [100, 1435 - len * 0.59, 31, 8, 5],
        [90, 1426 - len * 0.88, 45, 0.06],
      ],
      { n: 18, m: 6, edge: 1, mirror: s, ink: { face: 0.23, from: 0.15, gloss: 0, bias: 0.118, dye: outer } },
    );
    const q = left ? 3 : -1;
    const cheekY = 1446 + q - len * 0.38;
    // An open gap between the two lower tips is cut in 3D. The relief
    // of the upper crescent makes the narrow meeting edge disappear.
    h.cutLock(
      "short return " + s,
      [
        [67, 1627, 42, 6],
        [91, 1598, 56, 20, 11],
        [111, 1552, 43, 24, 11],
        [116, 1506, 36, 30, 14],
        [111, 1471 - len * 0.19, 39, 27, 11],
        [96, cheekY - 5, 48, 17, 8],
        [77, cheekY - 12, 55, 10, 5],
        [64 - 8 * tuck, cheekY - 7 + q, 56, 0.07],
      ],
      { mirror: s, edge: -1, n: 25, ink: { face: 0.242, bias: 0.039, cover: 0.16, dye: outer } },
    );
    const c = h.cutLock(
      "cheek crescent " + s,
      [
        [7, 1663, 3, 6, 3],
        [39, 1649, 40, 18, 9],
        [77, 1620, 63, 27, 14],
        [97, 1581, 68, 26, 14],
        [103, 1536, 65, 30, 15],
        [104, 1504, 61, 29, 15],
        [96, 1474 - len * 0.18, 65, 23, 12],
        [85 - 6 * tuck, cheekY + 10, 71, 15, 8, 0.09],
        [72 - 10 * tuck, cheekY + 4, 76, 7.6, 3.7, 0.17],
        [69 - 21 * tuck - 3 * ease(0.41, 0, tuck), cheekY + 2 + q, 76 + 2 * tuck, 0.038, 0.02, 0.18],
      ],
      {
        mirror: s,
        edge: 1,
        n: 32,
        m: 9,
        facing: face(0.38),
        shear: (v) => -0.18 * ease(0.47, 0.79, v),
        balance: (v) => 0.42 - 0.16 * ease(0.38, 1, v),
        ink: {
          face: 0.215,
          rim: 0.91,
          from: 0.25,
          gloss: 0.42,
          glint: [1585, -4],
          lip: 0.134,
          cover: 0.125,
          dye: outer,
        },
      },
    );
    h.release(
      "cheek quill " + s,
      c,
      [
        [0.421, -5, -4, 0, 0.11],
        [0.536, -8, -1.6, 0, 5, 1.9],
        [0.653, -11, 1.4, 0, 6.8, 2.93],
        [0.778, -10, 2.7, 0, 5.2, 2],
        [0.865, -8, 2.7, 3, 2.91, 1.26],
        [0.937, -9, 2.7, 7, 0.042],
      ],
      { n: 18, ink: { bias: -0.015, face: 0.142, gloss: 0, dye: outer, point: 0.085 } },
    );
    // A lighter crest just behind the cheek follows the opposite curve.
    const wing = h.cutLock(
      "outer sweep " + s,
      [
        [16, 1650, 1, 8],
        [64, 1631, 12, 20, 12],
        [102, 1599, 24, 27, 10],
        [119, 1558, 10, 31, 14],
        [124, 1514, -4, 30, 12],
        [131, 1475 - len * 0.31, -21, 26, 12],
        [137, 1437 - len * 0.63 + q, -35, 16, 8],
        [131, 1419 - len * 0.83 + q, -58, 7, 3],
        [117, 1411 - len + q, -72, 0.065],
      ],
      {
        mirror: s,
        edge: -1,
        n: 27,
        ink: {
          face: 0.204,
          from: 0.35,
          peak: 0.74,
          gloss: 0.36,
          glint: [1584, 3],
          dye: outer,
          split: left ? [0.58, 0.355, 0.91, 0.28, 0.117, 0.025] : null,
        },
      },
    );
    if (!left)
      h.release(
        "aftertip",
        wing,
        [
          [0.566, 2, -5, 0, 0.08],
          [0.67, 11, 0, 1, 6],
          [0.774, 14, 3, 3, 6],
          [0.87, 13, 4, 2, 3],
          [0.958, 10, 4, 1, 0.041],
        ],
        { ink: { face: 0.147, dye: outer } },
      );
    h.cutLock(
      "temple bevel " + s,
      [
        [20, 1650, 31, 5],
        [54, 1620, 66, 16],
        [79, 1580, 81, 23, 10],
        [88, 1539, 77, 20, 9],
        [83, 1502, 72, 16, 7],
        [70, 1479 + q, 76, 9, 4],
        [59 - 6 * tuck, 1469 + q, 74, 0.05],
      ],
      {
        edge: -1,
        mirror: s,
        n: 21,
        facing: face(0.45),
        ink: { face: 0.19, cover: 0.24, point: 0.125, dye: outer, gloss: 0.32 },
      },
    );
  }

  // An off-axis petal over the part, two tapered ends growing out from under it.
  h.cutLock(
    "center veil",
    [
      [4, 1651, -87, 9, 4],
      [7, 1616, -142, 23, 6],
      [11, 1574, -163, 31, 9],
      [12, 1521, -171, 31, 8],
      [10, 1478 - len * 0.32, -173, 22, 7],
      [3, 1451 - len * 0.54, -170, 13, 4],
      [-6, 1431 - len * 0.7, -161, 6, 2],
      [-16, 1423 - len * 0.73, -154, 0.056],
    ],
    { n: 24, edge: 1, ink: { from: 0.37, face: 0.182, gloss: 0, dye: outer } },
  );
  h.cutLock(
    "low petal",
    [
      [-13, 1552, -147, 6],
      [-16, 1516, -158, 18, 7],
      [-14, 1470 - len * 0.32, -160, 26, 9],
      [-3, 1438 - len * 0.62, -152, 19, 8],
      [17, 1416 - len * 0.8, -139, 10, 5],
      [39, 1404 - len, -122, 0.046],
    ],
    { n: 18, edge: -1, ink: { from: 0.1, bias: 0.061, face: 0.217, dye: outer } },
  );
  // Bangs are cut across an arc. Narrow openings at two different
  // heights keep the root unbroken and separate the points at the brow.
  const fringe = h.shears(
    [
      [1662, 20, 38, -30],
      [1654, 46, 66, -28],
      [1634, 79, 99, -29],
      [1596, 97, 121, -26],
      [1568, 102, 123, -27],
      [1543, 104, 121, -27],
      [1528, 106, 116, -27],
    ],
    { part: 2 },
  );
  for (const s of [-1, 1]) {
    const right = s > 0;
    const diff = right ? 1 : -1;
    for (const [i, [lo, hi, fall, slope, bow]] of [
      [-0.17, 9.8, 1.8, 0.58, 0.6],
      [10.3, 20.9, 1.28, -0.71, 0.25],
      [22.1, 31.9, -0.4, -1.69, 1.2],
      [32.97, 44, -4.1, -2.73, 0.5],
      [43.19, 52.1, -9.8, -2, 0.3],
    ].entries()) {
      fringe("edge " + s + " " + i, lo, hi, {
        mirror: s,
        n: 21,
        m: 5,
        stagger: fall + diff * (i % 2 ? 1 : -0.8),
        slope,
        bend: bow + 0.68 * diff,
        offset: 1.6 + 1.5 * sin(i * 1.52),
        thick: i === 2 ? 5 : 4,
        gap: 1.68,
        soft: 0.74,
        edge: i === 1 ? -1 : 1,
        ink: { face: 0.14, width: 0.14, bias: 0, gloss: 0.09, point: 0.117, tip: 0.13, dye: outer },
      });
    }
    h.cutLock(
      "center point " + s,
      [
        [6, 1646, 51, 3],
        [17, 1625, 81, 8],
        [21 + 2 * diff, 1584, 97.5, 9, 3.8],
        [22, 1546, 95.4, 5.75, 2.1],
        [21.6, 1531, 93.4, 3.48, 1.42],
        [19, 1523 - 4 * b, 92.1, 2.36, 1.18],
        [12 + diff * 1.18, 1523 - (19 + diff) * b, 90, 0.05],
      ],
      {
        mirror: s,
        facing: face(0.9),
        edge: 1,
        n: 21,
        m: 6,
        ink: { from: 0.281, face: 0.165, gloss: 0.56, glint: [1584, 2], dye: outer },
      },
    );
    h.cutLock(
      "corner " + s,
      [
        [34, 1635, 55, 4],
        [53, 1605, 85, 12],
        [64, 1569, 87, 13, 7],
        [66, 1536, 85, 10, 5],
        [65, 1518, 83, 5, 3],
        [60, 1519 - 14 * b + diff, 83, 0.05],
      ],
      { mirror: s, edge: -1, n: 19, facing: face(0.73), ink: { face: 0.149, gloss: 0.35, dye: outer } },
    );
  }
  return ({ top }) => {
    top.fold(
      -1,
      [
        [1, -93],
        [2, -70, 0.72],
        [4, -48, 1.94],
        [2, -29, 1.1],
        [3, -16, 1.58],
        [2, 5, 1.38],
        [1, 25, 1.81],
        [3, 35, 0.54],
      ],
      0.14,
      0.216,
      2.5,
    );
    for (const s of [-1, 1]) {
      top.fold(
        -s,
        [
          [2, 32, 0.4],
          [s * 12, 39, 2.6],
          [s * 27, 53, 3.1],
          [s * 43, 65, 2.52],
          [s * 62, 75, 1.48],
          [s * 78, 76],
        ],
        0.175,
        0.221,
        2.76,
      );
      const crease = (start, drift, len, w) => {
        const z = start + s * 1.83;
        top.fold(
          s,
          [
            [1, z],
            [3 + s * 5, z + 5, w],
            [s * 14, z + 9 + drift * 0.17, w * 0.65],
            [s * len * 0.7, z + 10 + drift * 0.61, w * 0.31],
            [s * len, z + 11 + drift, 0],
          ],
          0.119,
          0.185,
          2.27,
        );
      };
      crease(-62, -23, 57, 1.6);
      crease(s < 0 ? -38 : -29, -4, 74, 2.14);
      crease(s < 0 ? 2 : 11, 23, 66, 1.68);
    }
  };
}
