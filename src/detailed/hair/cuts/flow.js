import { radial, path, ease, PI, sin, cos, mix, max, atan2 } from "../shape.js";
import { furl, relief, seed } from "./brush.js";

// The comb is described on the same section lines as the scalp. Lapping
// two or three tapered ribbons above the ear gives each layer its own
// shadow. The meridians run into the actual tie and change pitch with it.
export function comb(h, resolve, o = {}) {
  const { sd = 0, pair = false, goal = [0, 1574, -161], lean = 0, tidy = 0.5 } = o;
  const r = seed(sd + 831),
    ty = goal[1],
    off = Math.abs(goal[0]);
  const bearing = atan2(off, -goal[2] - 30);
  const high = ease(1560, 1653, ty),
    low = ease(1569, 1450, ty);
  const b = ty < 1510 ? 10.13 : 6.62 - (ty - 1552) / 27.1 - high * 0.49;
  for (const s of [-1, 1]) {
    const near = pair || s * goal[0] > 0,
      along = near ? PI - bearing : PI + bearing * 0.433;
    const far = !pair && off > 55 && !near;
    const width = near ? ease(0.12, 1.2, bearing) : 0;
    const peak = far ? b - 0.17 : b;
    const run = (label, rows, o = {}) => {
      const line = path(rows);
      function domain(q, t) {
        const [a, b] = line(t);
        const lo = line(t - 0.0001),
          hi = line(t + 0.0001);
        const radius = 108 - 4.6 * max(0, 5 - b) - 6 * max(0, b - 8.3);
        const rot = atan2((hi[1] - lo[1]) * 27, (hi[0] - lo[0]) * radius);
        const A = (a - (sin(rot) * q) / radius) * s,
          B = b + (cos(rot) * q) / 27;
        const p = resolve(A, B);
        const n = radial(p);
        return { p, n };
      }
      const nm = "temple sweep " + label + s;
      const q = rows.map((a, i) => [0, i / (rows.length - 1), a[2], a[3], a[4] || 0, a[5] || 0]);
      furl(h, nm, q, domain, {
        reverse: s < 0,
        m: 8,
        n: 23,
        back: 3,
        align: 0.765,
        limit: 4.96,
        thickness: 0.212,
        edge: 0.71,
        soft: 0.907,
        full: true,
        lines: 1.16,
        shine: 0.167,
        band: 1576,
        ink: {
          fitted: true,
          edge: 0.415,
          shade: 0.062,
          weight: 0.301,
          contrast: 0.296,
          root: 0.106,
          end: 0.168,
          left: 0.032,
          right: 0.055,
        },
        ...o,
      });
      return nm;
    };
    const L = 0.124 * lean * s + 0.042 * s + (r() - 0.54) * 0.18;
    const H = 4.73 + 1.74 * r() - 1.58 * tidy;
    if (ty < 1510) {
      const term = pair ? 2.595 : 3.156;
      const a = pair ? 0.265 : 0.018;
      if (pair) {
        // Trace a shallow S from near the centre seam. A low bunch pulls
        // diagonally out towards the tie, not straight down from the crown.
        const side = s > 0 ? 0.051 : -0.01;
        const stem = run(
          "looped inner",
          [
            [3.012, 2.83, 4, -6],
            [3.067, 4.269, 8, -1.8],
            [3.019, 5.67, 13, 1.463],
            [2.862, 7.229, 20.73, 4.823, -0.158],
            [2.693 + side, 8.66, 19, 6.26, 0.037],
            [2.592 + side, 9.811, 11.73, 3.79],
            [2.536, 10.283, 4, -1.68],
          ],
          { lines: 1.05, edge: 0.52, limit: 4.1 },
        );
        relief(
          h,
          "brushed edge" + s,
          stem,
          [
            [0.143, 0.27, -2.2, 1.11, 0.73],
            [0.179, 0.44, 1.21, 3.74, 1.37],
            [0.19, 0.609, 2.62, 4.54, 2.16],
            [0.26, 0.797, 1.243, 2.35, 1.73],
            [0.502, 0.93, -2.31, 0.074, 0.06],
          ],
          { n: 17, ink: { fitted: true, edge: 0.316, weight: 0.26, contrast: 0.248 } },
        );
        run(
          "twist",
          [
            [3.088, 6.13, 2.7, -3],
            [3.099, 7.777, 7, 1.29],
            [2.973, 8.9, 12.87, 3.46],
            [2.768, 9.76, 11.4, 4.39],
            [2.562, 10.34, 4.43, -2.02],
          ],
          { shine: 0.051, lines: 0.836, limit: 3.21 },
        );
      }
      run("brushed over", [
        [1.38, 1.55, 8, -8],
        [1.653, 2.86, 16, -0.17],
        [1.951, 3.69, 20, H * 0.691],
        [2.332 - a * 0.425, 4.956, 26, H * 1.145, -0.061],
        [2.682 - a * 0.71, 6.656, 21, H + 0.7],
        [term - (pair ? 0.044 : 0.218), 8.79, 18, 6.174],
        [term, 10.113, 5, -5],
      ]);
      const l = run("curl", [
        [0.758, 6.188, 7.43, -7.46],
        [1.125, 5.57 + L, 18, -0.3],
        [1.584, 5.386 + L, 24.4, H * 1.631, 0.07],
        [1.966, 5.81, 23, H * 1.676, -0.061],
        [2.372 - 0.41 * a, 7.144, 25, H * 1.66, -0.152],
        [2.797 - a * 1.293, 9.112, 16.225, H * 1.285],
        [term, 10.144, 3, -5.13],
      ]);
      relief(
        h,
        "under pen" + s,
        l,
        [
          [0.684, 0.072, -6, 2.53, 2],
          [0.747, 0.228, 1.862, 4.682, 1.67],
          [0.801, 0.457, 3.223, 3.258, 2.337],
          [0.743, 0.641, 2.09, 1.51, 0.943],
          [0.541, 0.836, -0.84, 0.144, 0.084],
        ],
        { n: 16, ink: { fitted: true, edge: 0.346, weight: 0.249, contrast: 0.23 } },
      );
      run("ear turn", [
        [1.162, 6.745, 4, -5],
        [1.51, 6.56 + L * 0.48, 12.5, 1.891],
        [1.818, 6.823, 16.7, H * 1.44, -0.12],
        [2.081, 7.816, 17.838, H * 1.726],
        [2.335 - 0.31 * a, 8.918, 20, 7.31],
        [2.714 - a, 9.843, 15, 4.1],
        [term, 10.517, 2, -5],
      ]);
      if (!pair)
        run(
          "lift",
          [
            [2.21, 9.719, 4, -6],
            [2.289, 9.242, 11, 1.56],
            [2.445, 9.51, 14, H * 1.229, 0.094],
            [2.719, 10.151, 13.486, H * 0.941],
            [3.114, 10.578, 2, -5],
          ],
          { shine: 0 },
        );
      continue;
    }
    const dir = mix(1.547, 1.357, width);
    const t = (k) => mix(dir, along, k);
    const curl = sd === 52 || sd === 21 ? 1 : 0;
    const bow = 0.098 + 0.021 * s + 0.077 * curl;
    const top = 4.57 + L - 0.25 * low - 0.57 * high + 0.104 * curl;
    const f = 5.96 + L - 0.26 * low - 0.47 * high - 0.016 * curl;
    const e = 6.776 + 0.61 * L - 0.198 * high;
    run("upper", [
      [0.74, 3.72, 7, -8],
      [1.09, top - 0.254 - 0.41 * curl, 19, -1.3],
      [dir - 0.038, top - 0.012 * curl, 24, H * (0.94 - 0.276 * curl), 0.086],
      [t(0.268), mix(top, peak - 0.871, 0.228) + 0.224 + 0.13 * curl, 24, H + 0.134],
      [t(0.622), mix(top, peak - 0.84, 0.58) + 0.116 + 0.228 * curl, 18.3, H * (0.83 - 0.285 * curl), -0.11],
      [t(0.903), peak - 0.59, 8, 2],
      [t(1.01), peak - 0.198, 2.4, -3],
    ]);
    const r2 = run("main", [
      [0.814, f - 0.431 - 0.362 * curl, 6, -9],
      [1.136, f - 0.211 - 0.193 * curl, 15, -0.3],
      [dir, f, 20.9, H * 1.32, 0.074],
      [t(0.29), mix(f, peak - 0.093, 0.22) + 0.213 + bow, 21.7, H * (1.283 + 0.13 * curl), -0.04],
      [t(0.637), mix(f, peak - 0.228, 0.62) + 0.234 + 0.12 * curl, 15, H * (1.07 + 0.14 * curl), -0.19],
      [t(0.887), peak - 0.108, 8.7, H * 0.493],
      [t(1.021), peak, 2, -3.42],
    ]);
    if (!far)
      relief(
        h,
        "edge inlay " + s,
        r2,
        [
          [0.202, 0.026, -5.13, 1, 0.7],
          [0.209, 0.293, 0.872, 2.65, 1.56],
          [0.123, 0.489, 2.31, 3.21, 1.91],
          [0.092, 0.719, 1.274, 1.95, 1.25],
          [0.317, 0.883, -0.5, 0.034, 0.02],
        ],
        { n: 17, ink: { fitted: true, edge: 0.378, root: 0.097, weight: 0.236, contrast: 0.27 } },
      );
    run(
      "near ear",
      [
        [1.17, e - 0.172, 6, -8.63],
        [1.393, e - 0.087, 10.62, 1.16],
        [mix(1.782, 1.666, width), e + 0.092, 14, H - 0.59, 0.092],
        [
          t(0.444) + 0.139 * width,
          mix(e + 0.327, peak + 0.561, 0.328) + 0.197 * curl,
          18,
          H * (1.26 - 0.11 * curl),
          0.041,
        ],
        [t(0.73) + 0.169 * width, mix(e + 0.233, peak + 0.413, 0.721), 13, H * 0.89, -0.079],
        [t(0.911) + 0.122 * width, peak + 0.464, 6.72, 2.75],
        [along + 0.046 * width, peak + 0.048, 3, -4],
      ],
      { m: 7 },
    );
    if (!low || pair) {
      const mid = 2.165 + 0.085 * r();
      run(
        "lift",
        [
          [2.005, 9.38, 6, -7],
          [2.07, 8.901, 13, 1.52],
          [mid, 8.425, 22, 6.803, 0.071],
          [mix(mid, along, 0.394) + 0.167 * width, mix(8.416, peak, 0.243), 24, H * 1.024],
          [mix(mid, along, 0.714) + 0.192 * width, mix(8.41, peak, 0.628), 15, H * 0.912],
          [mix(mid, along, 0.944) + 0.097 * width, peak + 0.648, 10, 3.749],
          [along + 0.041 * width, peak + 0.198, 3, -4],
        ],
        { shine: 0 },
      );
      if (o.close) continue;
      run(
        "nape",
        [
          [2.448, 10.37, 5, -5.5],
          [2.452, 9.895, 13, 1.953],
          [2.593, 9.652, 20, H * 0.965],
          [mix(2.625, along, 0.226) + width * 0.135, mix(9.64, peak, 0.196), 22.62, H * 1.075, -0.086],
          [mix(2.66, along, 0.688) + 0.189 * width, mix(9.327, peak, 0.5), 14, H * 0.853, 0.027],
          [mix(2.66, along, 0.859) + 0.17 * width, peak + 1.049, 9, 2.32],
          [along + 0.132 * width, peak + 0.282, 1.2, -4],
        ],
        { shine: 0 },
      );
      // Fine lower sweep rising out of the skin. Let the other half of
      // the centre remain relatively quiet, avoiding a symmetrical grid.
      if (s === (sd % 2 ? 1 : -1) || pair) {
        const n = pair ? 2.443 : 3.075;
        run(
          "turnover",
          [
            [2.812, 11.304, 5, -7],
            [2.856, 10.612, 13, 0.527],
            [2.913, 10.021, 16.1, 3.09],
            [mix(2.976, n, 0.305), mix(10.036, peak, 0.224), 17.476, 4.45, -0.031],
            [mix(3.005, n, 0.708), mix(10.068, peak, 0.58), 13.6, 3.638, -0.082],
            [mix(n, along, 0.45), peak + 1.124, 6, 1.9],
            [along + 0.083 * width, peak + 0.392, 1, -5],
          ],
          {
            shine: 0,
            ink: {
              fitted: true,
              edge: 0.299,
              shade: 0.041,
              weight: 0.244,
              contrast: 0.273,
              root: 0.077,
              end: 0.139,
              left: 0.026,
              right: 0.036,
            },
          },
        );
      }
    }
  }
}
