import { abs, PI, sin, cos, vec, ease, bell, lift, path, max } from "./shape.js";
import { stroke as S } from "./color.js";

// The inside of the hair leaves the neck on a different curve from
// the visible long folds. Begin inside the base of the head and turn
// smoothly into the reverse of the outer layer. A slight scallop follows
// the roots rather than drawing a horizontal band across the hairline.
const rails = [
  [1460, -75, 26, 1463, -69, 44, 1469, -53, 60, 1477, -37, 73, 1485, -26],
  [1441, -71, 24, 1443, -65, 41, 1449, -48, 55, 1457, -33, 77, 1469, -24],
  [1428, -75, 25, 1432, -69, 47, 1436, -55, 65, 1445, -38, 86, 1458, -29],
  [1420, -84, 25, 1421, -80, 50, 1427, -66, 72, 1435, -48, 94, 1450, -36],
  [1413, -96, 26, 1414, -94, 54, 1417, -81, 78, 1423, -65, 100, 1438, -52],
  [1406, -111, 27, 1407, -109, 55, 1408, -103, 81, 1411, -86, 105, 1422, -75],
  [1396, -121, 29, 1397, -120, 59, 1397, -117, 85, 1400, -110, 109, 1409, -100],
  [1383, -129, 31, 1383, -128, 62, 1384, -127, 88, 1386, -124, 112, 1394, -117],
];
const comb = path(rails);
function napePoint(u, v, b) {
  const s = 2 * u - 1,
    k = abs(s);
  const line = comb(v);
  const rows = [
    line.slice(2, 5).map((x, i) => (i === 0 ? -x : x)),
    [0, line[0], line[1]],
    line.slice(2, 5),
    line.slice(5, 8),
    line.slice(8, 11),
    line.slice(11),
  ];
  const p = vec(...path(rows)((1 + 4 * k) / 5));
  const weight = lift(v, 0.05, 0.31, 0.8, 1);
  const flow = sin(7 * s + v * 2);
  const x = s + 0.043 * flow - 0.016 * sin(12 * s - v * 3);
  const lip = 1.7 * cos(PI * 6 * x) + 0.9 * sin(10 * PI * x) + 0.42 * cos(13 * PI * x);
  const contact = lift(v, 0.08, 0.24, 0.53, 0.68);
  const behindEar = bell(k - 0.81, 0.28);
  const shell = (10 - 3 * v + (32 + 21 * behindEar) * ease(0.7, 0.14, v)) * Math.sqrt(max(0, 1 - k ** 7));
  const d = b ? -shell : lip * weight * (1 - k ** 4);
  p.z += ease(0.28, 0.83, k) * lift(v, 0.03, 0.22, 0.48, 0.81) * 5.4;
  p.x += ease(0.45, 1, k) * (6 + 2 * ease(0.75, 0.2, v));
  p.y -= ease(0.23, 0.93, k) * lift(v, 0.08, 0.29, 0.53, 0.72) * 3;
  p.z += contact * (3 + 6 * ease(0.75, 0.25, k));
  p.y -= contact * (7 - 5 * k);
  p.y -= 9 * lift(v, 0.16, 0.48, 0.87, 1.185) * ease(0.52, 0.87, s);
  p.x = p.x * (s > 0 ? 1 : -1) + 1.2 * weight * (1 - k) * flow;
  p.y -= d * ((b ? 0.265 : 0.48) + 0.48 * ease(0.16, 0.52, v)) * (1 - k * 0.5);
  p.z += d * ((b ? 1.01 : 0.9) - 0.69 * ease(0.12, 0.64, v)) + 1.1 * s;
  return p;
}
export function nape(h) {
  const ink = {
    left: 0.068,
    right: 0.071,
    root: 0.22,
    end: 0.08,
    shade: 0.16,
    weight: 0.08,
    contrast: 0.29,
    rate: 0.69,
    edge: 0.24,
    back: 0.47,
    under: 0.03,
    cast: (u, v) => -0.043 * cos(u * 42.3 + v * 3 + 0.21 * sin(u * 23)),
    roll: (u, v) => 0.14 + 0.37 * v,
    strokes: [
      S(-0.18, [
        [0.04, 0.08, 0.055],
        [0.063, 0.44, 0.025],
        [0.094, 0.72, 0],
      ]),
      S(-0.28, [
        [0.152, 0.06, 0.05],
        [0.143, 0.39, 0.021],
        [0.18, 0.81, 0],
      ]),
      S(-0.14, [
        [0.227, 0.02, 0.051],
        [0.23, 0.21, 0.013],
        [0.211, 0.49, 0],
      ]),
      S(-0.23, [
        [0.393, 0.11, 0.043],
        [0.376, 0.32, 0.014],
        [0.368, 0.68, 0],
      ]),
      S(-0.15, [
        [0.53, 0.08, 0.038],
        [0.5, 0.38, 0.02],
        [0.497, 0.721, 0.003],
      ]),
      S(-0.18, [
        [0.635, 0.04, 0.05],
        [0.654, 0.47, 0.026],
        [0.638, 0.9, 0],
      ]),
      S(-0.19, [
        [0.711, 0.0, 0.043],
        [0.742, 0.5, 0.02],
        [0.74, 0.73, 0],
      ]),
      S(-0.23, [
        [0.782, 0.18, 0.035],
        [0.848, 0.48, 0.017],
        [0.868, 0.85, 0],
      ]),
      S(-0.15, [
        [0.953, 0.1, 0.049],
        [0.912, 0.42, 0.018],
        [0.932, 0.7, 0],
      ]),
    ],
  };
  h.surface("nape underlayer", 38, 15, napePoint, {
    back: 26,
    reverse: true,
    cap: false,
    ink,
    tension: 0.33,
    align(p, u, v, b, N, i) {
      if (i === 0 || i === 38 || i === 64) {
        const tangent = napePoint(u + 0.001, v, false).sub(napePoint(u - 0.001, v, false));
        const along = napePoint(u, v + 0.001, false).sub(napePoint(u, v - 0.001, false));
        N.crossVectors(along, tangent).normalize();
      }
      return N;
    },
  });
}
