import { sin, cos, mix, max } from "../shape.js";
import { seed, stroke, relief } from "./brush.js";
import { face, fringe } from "./head.js";

// Place the top, shoulder, turn and tip independently down a face chart.
// All lengths use the head's local frame. A few linked panels can turn
// through a broad diagonal while still following the round forehead.
// root, mid, half width, approach, end, lower edge, bulk, lean, end width.
export function rake(h, rows, o = {}) {
  const plane = o.plane || face(o),
    r = seed(o.sd ?? 71),
    label = o.label || "fore";
  let i = 0;
  for (const [
    root,
    mid,
    width,
    heel,
    end,
    y,
    depth = 6,
    lean = 0,
    cap = 0.004,
    thickness = 0.32,
    top = 0.062,
    tilt = 0,
  ] of rows) {
    const small = width < 0.113,
      bias = (r() - 0.5) * 0.31,
      name = label + " " + i;
    const a0 = max(0.162, top + 0.017),
      a1 = max(0.32, a0 + 0.05);

    const reach = mix(a1, y, 0.438),
      follow = mix(a1, y, 0.706);
    const thin = cap > 0.08 * width;
    fringe(
      h,
      plane,
      name,
      [
        [root, top, width * 0.46, -8],
        [mix(root, mid, 0.31), a0, width * 0.928, -0.7 + 0.38 * depth, 0.058],
        [mid, a1, width * 1.07, 1.63 + 0.83 * depth, bias, tilt],
        [mix(mid, heel, 0.61) + lean, reach, width, depth + 2.15, bias * 0.64, tilt],
        [heel, follow, width * (thin ? 0.897 : 0.789), depth + 1.45, bias, tilt * 0.68],
        [
          mix(heel, end, 0.477) - lean * 0.318,
          mix(follow, y, 0.553),
          max(cap, width * (thin ? 0.68 : 0.435)),
          0.79 * depth + 1.13,
          bias * 0.89,
          tilt * 0.478,
        ],
        [
          mix(heel, end, 0.835) - lean * 0.135,
          mix(follow, y, 0.846),
          max(cap, width * (thin ? 0.56 : 0.199)),
          0.54 * depth + 1.37,
          bias * 0.5,
          tilt * 0.35,
        ],
        [end, y, max(0.0011, cap), 0.342 * depth + 1.43, bias * 0.28, tilt * 0.25],
      ],
      {
        m: small ? 5 : width > 0.317 ? 10 : 7,
        n: small ? 18 : 23,
        back: small ? 3 : 4,
        limit: 9.7,
        thickness,
        shine: o.shine ?? 0.202 + r() * 0.138,
        edges: 0.78,
        spike: 1.4,
        align: small ? 0.71 : 0.773,
        ink: {
          root: 0.232,
          contrast: 0.303,
          weight: 0.428,
          end: 0.049,
          rate: 1.1,
          edge: 0.446,
          left: 0.063,
          right: 0.08,
        },
      },
    );
    if (o.lace?.includes(i)) {
      const turn = (o.side ?? 1) * (i % 2 ? -1 : 1);
      const off = (x) => (turn > 0 ? x : 1 - x);
      relief(
        h,
        name + " crest",
        name,
        [
          [off(0.323), 0.14, -4.13, 1.94, 1.8],
          [off(0.317), 0.292, 0.32, 2.644, 1.83],
          [off(0.27), 0.447, 2.77, 3.37, 2.06],
          [off(0.212), 0.582, 3.08, 3.15, 1.72],
          [off(0.214), 0.713, 2.12, 1.96, 1.21],
          [off(0.339), 0.837, 1.47, 1.018, 0.552],
          [off(0.579), 0.932, -0.2, 0.087, 0.06],
        ],
        { n: 21, shine: 0.282, ink: { edge: 0.377, weight: 0.232, contrast: 0.247 } },
      );
    }
    i++;
  }
}
export function cheek(h, s, keys, opts = {}) {
  const width = opts.thick ?? 0.57,
    turn = opts.turn ?? 0;
  const name = opts.name ?? "temple" + s;
  const rows = keys.map(([x, y, z, w, tilt, r], i) => {
    const f = tilt ?? max(0.062, Math.atan2(x, max(2, z + 27)) - 0.197 + turn);
    return [x, y, z, w, w * width, sin(f), max(-0.04, (y - 1552) * 0.008), cos(f), r || 0];
  });
  stroke(h, name, rows, {
    mirror: s,
    wide: true,
    back: 4,
    shine: 0.295,
    rate: 1.16,
    edge: 0.632,
    flat: 0.756,
    place: opts.place ?? "head",
    bias: 0.064,
    ...opts,
  });
  if (opts.etch !== false)
    relief(
      h,
      name + " trace",
      name,
      [
        [0.464, 0.16, -5.53, 2.03, 1.21],
        [0.637, 0.344, 1.06, 3.4, 2.12],
        [0.708, 0.495, 3.88, 4.66, 2.86],
        [0.647, 0.658, 3.133, 3.7, 1.89],
        [0.535, 0.799, 2.47, 1.92, 1.31],
        [0.467, 0.944, -0.082, 0.07, 0.039],
      ],
      { n: 19, ink: { contrast: 0.249, edge: 0.393, weight: 0.187 } },
    );
}
export function free(h, s, rows, opts = {}) {
  return cheek(h, s, rows, {
    name: "free" + s,
    wide: false,
    fine: true,
    m: 4,
    n: 18,
    back: 2,
    thick: 0.576,
    etch: false,
    edge: 0.76,
    ink: { edge: 0.514 },
    ...opts,
  });
}
export function aigrette(h, keys, o = {}) {
  return stroke(h, o.name || "spring", keys, {
    m: 5,
    n: 22,
    flat: 0.78,
    shine: 0,
    edge: 0.549,
    ink: { weight: 0.334, root: 0.073, end: 0.025, edge: 0.517 },
    ...o,
  });
}
