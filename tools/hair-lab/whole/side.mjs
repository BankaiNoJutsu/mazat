import { unit, mix } from "../salon/comb.mjs";
import { sides, sweep } from "./comb.mjs";
import { face } from "../strands/lock.mjs";
import { gatheredCap } from "../strands/gather.mjs";
import { tie } from "../strands/tails.mjs";
import { bundle } from "../strands/bundle.mjs";

// Side Pony is the short paired cut in Mazat. Use the proven gathered
// foundation, with a new compact, forward-turning fan at each temple.
function petals({ lock, h }, s) {
  tie(h, s, 1597);
  // Delegate the frame to bundle, keeping every strand in the same book.
  // "petal <sign>" is how the stock profile finds the left and right tails.
  const tool = {
    cutLock: (name, keys, opt) =>
      lock("tail", name.slice(0, name.lastIndexOf(" ")).replace(" petal ", " panel "), keys, opt),
  };
  const q = s * 3;
  const { stroke } = bundle(
    tool,
    "petal " + s,
    [
      [91, 1594, -80, 10, 10],
      [111, 1601, -91, 14, 12],
      [136, 1601, -95, 20, 21],
      [155, 1588, -94, 27, 29],
      [166, 1560, -87, 34, 36],
      [166, 1523, -75, 40, 42],
      [158, 1482, -57, 36, 38],
      [146, 1451, -32, 26, 29],
      [127, 1427 + q, -12, 15, 18],
      [103, 1412 + q, 0, 3, 5],
    ],
    {
      side: s,
      core: false,
      rate: 0.75,
      aim: () => unit(0.05, 0.31, 1),
      settle: 0.067,
      ink: { place: "back" },
    },
  );
  // Staggered exits on a turning oval. Nothing ends on a horizontal ring.
  const leaves = [
    [-93, -78, -60, -71, 8.12, 15, 1, 12],
    [-35, -32, -21, -17, 8.74, 24, 1, 14],
    [10, 12, 27, 43, 8.82, 25, -1, 19],
    [58, 65, 83, 71, 8.91, 23, 1, 12],
    [106, 119, 126, 139, 8.19, 21, -1, 21],
    [159, 165, 177, 162, 8.48, 22, 1, 11],
    [206, 222, 228, 216, 8.13, 21, -1, 16],
  ];
  for (const [i, [a, b, c, d, end, w, edge, reach]] of leaves.entries()) {
    const e = end + s * (i % 2 ? 0.078 : -0.09);
    const angle = b + s * 2;
    const tip =
      i === 2
        ? sweep([-0.885, -0.335, 0.437], [4, -6, 4], {
            start: 0.545,
            enter: 0.501,
            leave: 0.441,
            body: 1.053,
            point: 0.48,
            turn: -0.117,
          })
        : i === 3
          ? sweep([-0.663, -0.551, 0.606], [6, -9, 1], {
              start: 0.497,
              enter: 0.513,
              leave: 0.412,
              body: 1.037,
              point: 0.562,
            })
          : null;
    stroke(
      "petal " + i,
      [
        [0.12, a, 3.91, 2, -3],
        [1, a, 7.5, 3, -1.8],
        [2, a, 12, 6, 2.13],
        [3, mix(a, angle, 0.5), w * 0.76, 8.9, 3.6],
        [4.1, angle, w * 1.03, 10, 4],
        [5.18, mix(angle, c, 0.39), w * 1.14, 11.32, 4],
        [6, c, w, 10.4, 4.5],
        [e - 1.48, c, w * 0.85, 8.62, 5.1],
        [e - 0.72, mix(c, d, 0.58), w * 0.51, 6, reach * 0.52],
        [e - 0.28, mix(c, d, 0.86), w * 0.226, 3, reach * 0.794],
        [e, d, 0.095, 0.051, reach],
      ],
      {
        n: i === 1 || i === 6 ? 39 : 32,
        m: 7,
        back: 3,
        edge,
        balance: 0.131,
        cup: 0.0062,
        lead: tip,
        accent: i === 3 ? [0.23, 0.67] : false,
        ink: {
          place: "back",
          face: i === 0 ? 0.159 : 0.231,
          width: i === 2 ? 0.251 : 0.181,
          lip: 0.067,
          from: 0.122,
          peak: 0.58,
        },
      },
    );
  }
  // A pair of darker lengths under the fan closes the view through the root.
  for (const e of [-1, 1])
    lock(
      "tail",
      "petal " + s + " lining " + e,
      [
        [94, 1595, -84, 5, 5],
        [120, 1599, -92 + e * 8, 14, 12],
        [148, 1587, -97 + e * 12, 21, 16],
        [158, 1555, -91 + e * 16, 27, 22],
        [160, 1518, -78 + e * 16, 28, 23],
        [155, 1486, -58 + e * 14, 23, 21],
        [143, 1452, -32 + e * 12, 15, 15],
        [118, 1425, -12 + e * 9, 0.1],
      ],
      {
        n: 20,
        mirror: s,
        edge: e,
        balance: 0.025,
        low: true,
        facing: () => unit(0.1, 0.1, e),
        ink: { bias: 0.015 },
      },
    );
  lock(
    "tail",
    "petal " + s + " ribbon",
    [
      [105, 1597, -87, 2],
      [137, 1599, -71, 7, 3],
      [155, 1576, -57, 10, 4],
      [159, 1546, -37, 10, 4],
      [154, 1511, -22, 7, 3],
      [145, 1481, -11, 6, 3],
      [128, 1457, 6, 4],
      [106, 1446, 12, 0.075],
    ],
    {
      mirror: s,
      n: 21,
      edge: -1,
      facing: () => unit(-0.44, 0.21, 1),
      fine: true,
      ink: { bias: -0.019, face: 0.216 },
    },
  );
}
function cheeks({ lock, shadows }, s) {
  const pose = face(0.47);
  lock(
    "nape",
    "silhouette " + s,
    [
      [16, 1511, -115, 5],
      [27, 1491, -127, 10, 5],
      [33, 1468, -120, 9, 4],
      [38, 1452, -110, 6, 3.8],
      [49 + s * 4, 1435 + s * 2, -95, 0.075],
    ],
    { n: 17, m: 6, fixed: true, mirror: s, edge: -1, ink: { bias: 0.019 } },
  );
  lock(
    "cheek",
    "earlap " + s,
    [
      [48, 1627, 21, 7],
      [84, 1600, 25, 21, 11],
      [99, 1564, 28, 26, 12],
      [99, 1513, 26, 23, 11],
      [92, 1491, 28, 14, 7],
      [82, 1479, 34, 0.08],
    ],
    { n: 21, m: 6, mirror: s, edge: 1, balance: 0.14, low: true },
  );
  lock(
    "cheek",
    "return " + s,
    [
      [63, 1623, 13, 7],
      [86, 1598, 26, 25, 9],
      [104, 1568, 20, 24, 10],
      [112, 1536, 21, 24, 11],
      [109, 1504, 25, 18, 8],
      [100, 1482, 34, 11, 6],
      [80, 1470, 48, 0.08],
    ],
    {
      n: 25,
      mirror: s,
      edge: -1,
      accent: [0.44, 0.85],
      ink: { bias: 0.035, face: 0.224 },
      lead: sweep([-0.871, -0.34, 0.464], [-2, 0, 1], {
        start: 0.398,
        enter: 0.51,
        leave: 0.45,
        point: 0.493,
      }),
    },
  );
  lock(
    "cheek",
    "short curl " + s,
    [
      [17, 1654, 15, 5],
      [53, 1633, 37, 16, 7],
      [82, 1610, 52, 23, 11],
      [99, 1574, 55, 27, 12],
      [100, 1533, 53, 23, 11],
      [97, 1504, 54, 17, 9],
      [88, 1481, 54, 9, 4],
      [70, 1464 + s * 3, 61, 0.084],
    ],
    {
      n: 28,
      mirror: s,
      edge: 1,
      facing: pose,
      ink: { face: 0.197, width: 0.195, gleam: 0.067 },
      lead: sweep([-0.894, -0.32, 0.21], [-7, 2, 0], {
        start: 0.465,
        enter: 0.491,
        leave: 0.43,
        body: 1.012,
        point: 0.428,
      }),
    },
  );
  lock(
    "cheek",
    "quill " + s,
    [
      [71, 1617, 33, 3],
      [88, 1587, 57, 8, 3],
      [94, 1558, 61, 9, 4],
      [91, 1527, 65, 8, 4],
      [85, 1495, 65, 6, 3],
      [74, 1470, 63, 0.081],
    ],
    { mirror: s, fine: true, n: 18, edge: 1, facing: pose },
  );
  lock(
    "fringe",
    "frame " + s,
    [
      [37, 1636, 26, 6],
      [59, 1619, 52, 16, 7],
      [79, 1591, 75, 23, 10],
      [87, 1555, 77, 21, 10],
      [85, 1529, 75, 13, 7],
      [74, 1513 + s * 2, 77, 0.078],
    ],
    {
      n: 22,
      facing: pose,
      mirror: s,
      edge: -1,
      ink: { face: 0.212, gleam: 0.07 },
      lead: sweep([-0.763, -0.581, 0.18], [-4, 1, 1], { start: 0.478, point: 0.53 }),
    },
  );
  lock(
    "cheek",
    "thread " + s,
    [
      [75, 1607, 37, 2],
      [93, 1582, 34, 7, 3],
      [108, 1550, 14, 10, 4],
      [110, 1514, 8, 10, 4],
      [106, 1489, 13, 6, 3],
      [91, 1476, 22, 0.07],
    ],
    { mirror: s, n: 22, edge: 1, ink: { face: 0.197, width: 0.223 } },
  );
  shadows.push(["short curl " + s, "return " + s, 52 * s, 4, 3.91, 0.24, 0.27, 0.427, 0.765, 0.97, 34, -1]);
}
function bang({ lock, shadows }) {
  const z = face(0.77);
  lock(
    "fringe",
    "notch",
    [
      [8, 1647, 19, 9],
      [10, 1618, 67, 18, 8],
      [20, 1593, 83, 24, 9],
      [29, 1559, 85, 21, 8],
      [39, 1531, 80, 9, 4],
      [49, 1523, 78, 0.083],
    ],
    { n: 21, facing: z, edge: -1, low: true },
  );
  lock(
    "fringe",
    "above brow",
    [
      [24, 1648, 9, 6],
      [37, 1626, 62, 16, 7],
      [51, 1595, 81, 22, 10],
      [59, 1566, 86, 23, 11],
      [60, 1539, 85, 16, 8],
      [52, 1520, 83, 0.072],
    ],
    {
      n: 23,
      edge: 1,
      facing: z,
      ink: { face: 0.165, gleam: 0.1 },
      lead: sweep([-0.595, -0.78, -0.26], [-2, 1, 1], { start: 0.42, enter: 0.49, point: 0.74 }),
    },
  );
  lock(
    "fringe",
    "little step",
    [
      [58, 1617, 53, 5],
      [63, 1594, 74, 9, 4],
      [70, 1567, 77, 11, 5],
      [74, 1547, 75, 9, 4],
      [73, 1530, 71, 5, 1.31],
    ],
    { n: 18, edge: 1, facing: z, shear: 0.205, ink: { bias: 0.051 } },
  );
  lock(
    "fringe",
    "dusk",
    [
      [1, 1644, 21, 6],
      [-24, 1617, 62, 22, 9],
      [-39, 1586, 77, 23, 9],
      [-44, 1554, 81, 19, 8],
      [-42, 1534, 83, 11, 5],
      [-30, 1519, 82, 0.063],
    ],
    { n: 22, edge: 1, low: true, facing: z },
  );
  lock(
    "fringe",
    "left fork",
    [
      [-11, 1653, 10, 6],
      [-48, 1635, 46, 22, 10],
      [-67, 1604, 62, 21, 9],
      [-75, 1571, 75, 20, 9],
      [-68, 1544, 81, 16, 7],
      [-55, 1523, 86, 0.092],
    ],
    { n: 24, facing: z, edge: 1, ink: { face: 0.183, gleam: 0.086 } },
  );
  lock(
    "fringe",
    "arc",
    [
      [-12, 1666, 5, 6],
      [-39, 1645, 56, 23, 9],
      [-48, 1621, 78, 26, 11],
      [-52, 1593, 92, 25, 10],
      [-49, 1560, 96, 22, 10],
      [-37, 1539, 94, 12, 6],
      [-22, 1522, 89, 0.076],
    ],
    {
      n: 26,
      facing: z,
      edge: -1,
      cup: 0.003,
      ink: { face: 0.203, gleam: 0.109 },
      lead: sweep([0.82, -0.517, -0.244], [2, -4, 0], {
        start: 0.41,
        enter: 0.445,
        leave: 0.435,
        point: 0.55,
      }),
    },
  );
  lock(
    "fringe",
    "ripple",
    [
      [-13, 1648, 41, 5],
      [-28, 1617, 78, 12, 6],
      [-29, 1589, 92, 16, 6],
      [-24, 1551, 97, 12, 5],
      [-14, 1533, 95, 7, 3],
      [-3, 1526, 92, 0.066],
    ],
    { n: 21, edge: 1, facing: z, ink: { face: 0.171 } },
  );
  lock(
    "fringe",
    "heart",
    [
      [-13, 1668, -11, 5],
      [-11, 1658, 39, 19, 9],
      [-11, 1635, 71, 25, 11],
      [-3, 1601, 96, 32, 14],
      [7, 1573, 103, 31, 13],
      [19, 1548, 103, 24, 11],
      [26, 1527, 98, 12, 6],
      [28, 1510, 94, 0.065],
    ],
    {
      n: 29,
      edge: -1,
      facing: z,
      cup: 0.003,
      balance: 0.102,
      ink: { face: 0.194, gleam: 0.117, width: 0.24 },
      lead: sweep([-0.026, -0.931, -0.214], [-1, -2, 1], {
        start: 0.455,
        enter: 0.461,
        leave: 0.391,
        point: 0.592,
        body: 1.084,
      }),
    },
  );
  lock(
    "fringe",
    "silver",
    [
      [-8, 1631, 62, 2],
      [7, 1609, 91, 7, 2],
      [20, 1582, 100, 9, 4],
      [29, 1552, 101, 10, 4],
      [32, 1529, 95, 5, 2],
      [25, 1511, 91, 0.057],
    ],
    { edge: 1, n: 20, facing: z, fine: true, accent: [0.27, 0.76] },
  );
  shadows.push(
    ["heart", "ripple", 3, 5, 3.67, 0.212, 0.21, 0.448, 0.707, 0.923, 34, -1],
    ["arc", "left fork", -26, 5, 3.67, 0.23, 0.22, 0.497, 0.727, 0.957, 40, -1],
  );
}
export function side(plan) {
  const { h, crown } = plan;
  gatheredCap(
    h,
    [97, 1597, -85],
    [
      [35, 0.94, 0.74, -7],
      [11, 1.1, 0.92, -7],
      [-9, 0.74, 0.81, -4],
      [-28, 1.31, 1, 2],
      [-55, 0.94, 1.08, 11],
      [-74, 1.03, 1.15, 2],
      [-103, 0.91, 1.06, 11],
      [-117, 1.19, 0.94, 7],
      [-133, 0.76, 0.91, 14],
    ],
    { n: 31, m: 88, volume: 0.89 },
  );
  for (const s of sides) {
    petals(plan, s);
    cheeks(plan, s);
  }
  bang(plan);
  crown.push(
    [
      1,
      0.542,
      [
        [-10, 1],
        [-9, 21, 1.54, 6],
        [8, 48, 2.48, 8],
        [28, 87, 1.18, 6],
        [31, 119],
      ],
    ],
    [
      -1,
      0.581,
      [
        [-12, 5],
        [-28, 20, 1.87, 5],
        [-46, 54, 2.17, 6],
        [-52, 92],
      ],
    ],
    [
      -1,
      0.56,
      [
        [-13, 5],
        [-38, 11, 1.24, 6],
        [-69, 28, 2.21, 10],
        [-95, 54],
      ],
    ],
    [
      1,
      0.497,
      [
        [-7, 3],
        [22, 10, 1.37, 5],
        [55, 35, 1.91, 7],
        [79, 77],
      ],
    ],
  );
  return { floor: 1410, tucked: true };
}
