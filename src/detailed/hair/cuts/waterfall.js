import { abs, atan2 } from "../shape.js";
import { thread } from "./accents.js";
// Shrink-wrap the ink to the shape above the ears, across separate
// surfaces. A dark tapered value break sits beneath the thin line.
// Angles are measured at fixed heights, in radians times 100.
export function waterfall(h, i) {
  const tie = i === 38,
    twist = i === 39;
  const c = { strength: tie ? 0.65 : 0.676, shade: 0.132, thickness: 0.704, spark: 0.042 };
  const seams = [-1, 1].map((s) => {
    const a = s * (i === 40 ? -12 : i === 37 ? 6 : 3);
    return [
      // upper front and upper back travel independently at the temple
      thread(
        twist ? 1558 : 1506,
        1657,
        [
          [107, 0, 0],
          [107 + s * 2, 2.41, 0.73],
          [112, 3.51, 0.856],
          [114 + a * 0.39, 2.64, 0.692],
          [107 + a, 0, 0],
        ],
        { ...c, strength: tie ? 0.84 : 0.656 },
      ),
      thread(
        twist ? 1554 : 1398,
        1653,
        [
          [217, 0, 0],
          [184, 1.56, 0.635],
          [155, 3.19, 0.891],
          [148, 1.848, 0.79],
          [147 + a, 0, 0],
        ],
        c,
      ),
      thread(
        twist ? 1564 : 1482,
        1644,
        [
          [134, 0, 0],
          [130, 1.62, 0.739],
          [132, 1.71, 0.572],
          [139, 0, 0],
        ],
        { ...c, strength: 0.413 },
      ),
      thread(
        1356,
        twist ? 1551 : 1596,
        [
          [222, 0, 0],
          [204, 1.74, 0.571],
          [179, 2.41, 0.613],
          [171, 1.98, 0.661],
          [168, 0, 0],
        ],
        { ...c, strength: 0.48 },
      ),
      thread(
        twist ? 1541 : 1517,
        1667,
        [
          [197, 0, 0],
          [192, 1.77, 0.524],
          [185 + a * 0.3, 4.91, 0.814],
          [177 + a * 0.84, 2.376, 0.674],
          [173 + a, 0, 0],
        ],
        { ...c, strength: twist ? 0.88 : 0.672 },
      ),
      thread(
        twist ? 1536 : 1440,
        1652,
        [
          [229, 0, 0],
          [223, 1.37, 0.541],
          [218, 3.53, 0.57],
          [217 + a, 0, 0],
        ],
        { ...c, strength: 0.58 },
      ),
      thread(
        twist ? 1529 : 1413,
        1665,
        [
          [298, 0, 0],
          [273 + a * 0.17, 2.54, 0.681],
          [263 + a * 0.5, 4.63, 0.8],
          [260 + a * 0.84, 2.331, 0.711],
          [268 + a, 0, 0],
        ],
        { ...c, strength: 0.727 },
      ),
      thread(
        twist ? 1526 : 1492,
        1653,
        [
          [272, 0, 0],
          [261 + a * 0.5, 1.07, 0.567],
          [252 + a * 0.83, 0.976, 0.456],
          [247 + a, 0, 0],
        ],
        { ...c, strength: 0.534 },
      ),
      ...(tie
        ? [
            thread(
              1489,
              1617,
              [
                [83.5, 0, 0],
                [81.7, 1.72, 0.989],
                [83.6, 1.167, 0.711],
                [84.1, 0, 0],
              ],
              { ...c, strength: 0.635 },
            ),
            thread(
              1490,
              1537,
              [
                [87.7, 0, 0],
                [92.3, 1.4, 0.74],
                [95, 0, 0],
              ],
              { ...c, strength: 0.713 },
            ),
          ]
        : []),
      ...(twist
        ? [
            thread(
              1533,
              1614,
              [
                [301, 0, 0],
                [293, 1.82, 0.918],
                [284, 3.46, 0.693],
                [283, 0, 0],
              ],
              { ...c, strength: 0.91 },
            ),
          ]
        : []),
    ];
  });
  const ink = (x, y, z, u, v) => {
    if (y < 1356 || y > 1667) return;
    const az = atan2(abs(x), z + 30) * 100;
    if (az < 68) return;
    let delta = 0;
    for (const seam of seams[x > 0 ? 1 : 0]) delta += seam(y, az);
    return [u - 154 * delta, v];
  };
  for (const p of h.parts) {
    if (
      p.ink.skip ||
      /^(plait|fan |lacquer|frame|lower lip|light edge|silk fringe|fore |lifted|slick|crown ground|lick|clasp|gathered|sweep away|edge of fan|roots )/.test(
        p.name,
      )
    )
      continue;
    p.sweep = ink;
  }
}
