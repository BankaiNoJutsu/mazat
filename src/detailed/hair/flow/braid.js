import { vec, unit, along, diff, cross, path, sin, cos, PI } from "./shape.js";
import { stroke as S, gleam as G } from "./color.js";
// Three complete ribbons weave in a figure eight along the hairline.
// Each crosses the other two, then folds back under the tie.
export function braid(h) {
  const spine = path(
    [
      [63, 1573, 41, 0.641, 0.25, 1, 0.31],
      [86, 1559, 34, 0.82, 0.181, 0.67, 0.84],
      [100, 1548, 14, 1, 0.085, 0.34, 0.889],
      [108, 1546, -14, 1, 0.04, 0.074, 0.963],
      [109, 1548, -43, 1, 0.053, -0.136, 0.954],
      [106, 1555, -73, 0.96, 0.064, -0.42, 0.932],
      [95, 1569, -102, 0.78, 0.16, -0.68, 0.865],
      [77, 1586, -125, 0.74, 0.3, -0.817, 0.858],
      [60, 1605, -139, 0.56, 0.53, -0.93, 0.801],
      [42, 1620, -139, 0.46, 0.63, -0.931, 0.653],
      [33, 1636, -125, 0.339, 0.71, -0.976, 0.452],
    ],
    { rate: 1 },
  );
  const axis = (v) => vec(...spine(v));
  function comb(t) {
    const p = spine(t),
      T = diff(axis(t + 0.001), axis(t - 0.001)).normalize();
    const w = cross(T, unit(...p.slice(3, 6)));
    const n = cross(w, T);
    const amount = p[6];
    return { p: vec(...p), w, n, T, amount };
  }
  const loops = 2.77;
  for (let j = 0; j < 3; j++) {
    const angle = (v) => 2 * PI * (j / 3 + 0.214 + loops * (0.956 * v + 0.044 * v * v));
    function P(v) {
      let { p, w, n, amount } = comb(v);
      const a = angle(v);
      return p.addScaledVector(w, amount * 7.9 * cos(a)).addScaledVector(n, amount * (3.5 * sin(2 * a) + 4.47));
    }
    const at = (v) => {
      const { n, amount } = comb(v),
        a = angle(v);
      const tg = diff(P(v + 0.0001), P(v - 0.0001)).normalize();
      const dir = cross(tg, n).applyAxisAngle(tg, -0.325 * cos(a));
      return {
        p: P(v),
        w: dir.clone().multiplyScalar(amount * (5.4 - 0.88 * cos(2 * a))),
        n: cross(dir, tg),
        h: amount * 3.4,
        skew: 0.052 * cos(a),
      };
    };
    const accents = [];
    for (let k = -3; k < 6; k++) {
      const v = (0.125 + k / 2 - j / 3 - 0.214) / loops;
      const y = v + 0.044 * v * (1 - v);
      if (y < -0.07 || y > 1.1) continue;
      accents.push(
        G(0.263, [
          [0.11, y + 0.004, 0],
          [0.278, y - 0.001, 0.0047],
          [0.68, y + 0.002, 0.009],
          [0.77, y - 0.009, 0.005],
          [0.9, y - 0.006, 0],
        ]),
      );
      accents.push(
        S(-0.206, [
          [0.3, y - 0.081, 0.118],
          [0.29, y - 0.019, 0.032],
          [0.383, y + 0.033, 0],
        ]),
      );
    }
    h.silk("plait " + j, at, {
      m: 5,
      n: 78,
      back: 3,
      flat: 0.714,
      profile: 0.84,
      edge: 0.54,
      light: (p, u, v, a) => along(a.n, comb(v).n, 0.48).normalize(),
      ink: {
        root: 0.192,
        shade: 0.032,
        end: 0.24,
        left: 0.128,
        right: 0.159,
        contrast: 0.331,
        edge: 0.481,
        weight: 0.522,
        rate: 1.47,
        roll: (u, v) => 0.112 + 0.265 * v,
        strokes: accents,
      },
    });
  }
}
