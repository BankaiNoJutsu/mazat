import { vec, unit, along, path, ease, PI, sin, cos, lift, max, cross } from "../shape.js";
import { stroke, relief, furl, seed } from "./brush.js";

// A tucked loop. The spiralling locks travel over a flattened torus,
// from the small hollow of the pin right down to the binding.
// Depth and the twist vary along it so the part is never a starburst.
export function wound(h, name, c, axis, R, H, opts = {}) {
  const { sd = 63, rad = 0.92, turn = -1.91, tilt = 0.45, thickness = 1 } = opts;
  const r = seed(sd),
    Q = vec(...c),
    Y = unit(...axis);
  const U = unit(1, 0, 0);
  U.addScaledVector(Y, -Y.x).normalize();
  const V = cross(Y, U);
  const section = path([
    [0.023, 0.047],
    [0.129, 0.671],
    [0.279, 0.938],
    [0.553, 1.012],
    [0.786, 0.888],
    [0.945, 0.612],
    [1, 0.157],
    [0.939, -0.33],
    [0.777, -0.681],
    [0.539, -0.892],
    [0.139, -0.733],
  ]);
  const ring = (u, v) => {
    const [a, b] = section(v);
    const f = 2 * PI * u + tilt + turn * (0.77 * v + 0.23 * ease(0, 0.46, v));
    const A = U.clone()
      .multiplyScalar(cos(f))
      .addScaledVector(V, sin(f) * rad);
    const w = 1 + 0.019 * sin(f * 6 + v * 4.21) + 0.035 * cos(f * 2 + v * 1.25);
    const p = Q.clone()
      .addScaledVector(A, R * a * w)
      .addScaledVector(Y, (b + 0.062 * sin(2 * f) * a) * H);
    const normal = along(A, Y, 0);
    const g = (v - 0.609) * PI * 1.701;
    normal.multiplyScalar(cos(g)).addScaledVector(Y, -sin(g)).normalize();
    return { p, n: normal };
  };
  const label = name + " tulip",
    ink = {
      pivot: c,
      place: "head",
      skip: true,
      shade: 0.051,
      contrast: 0.279,
      weight: 0.29,
      left: 0.004,
      right: 0.004,
      mass: 0,
      edge: 0.2,
      root: 0.232,
      end: 0.266,
    };
  h.surface(label, 40, 17, (u, v) => ring(u, v).p, {
    closed: true,
    reverse: true,
    tension: 0.26,
    ink: {
      ...ink,
      cast: (u, v) => 0.275 * ease(0.417, 0, v) + 0.219 * ease(0.652, 0.916, v) + 0.041 * cos(u * 52 + v),
    },
  });
  const slots = opts.slots ?? [-0.037, 0.097, 0.189, 0.334, 0.486, 0.646, 0.708, 0.844, 0.963];
  for (let j = 0; j < slots.length - 1; j++) {
    const a = slots[j],
      b = slots[j + 1],
      u = (a + b) * 0.5,
      w = (b - a) * 0.5;
    const d = 0.023 * sin(4.29 * j + 1.1),
      k = (r() - 0.375) * 0.116;
    const bulk = R * (0.066 + 0.08 * r()) * thickness;
    const l = label + j;
    furl(
      h,
      l,
      [
        [u + k * 0.46, 0.022, w * 0.22, -1.47],
        [u + k * 0.39, 0.148, w * 0.941, bulk * 0.394],
        [u + k * 0.181, 0.29, w * 1.251, bulk * 0.896],
        [u + d, 0.476, w * 1.192, bulk * 1.025, k * 3],
        [u + d * 1.3, 0.645, w * 1.238, bulk, k * 2],
        [u + d, 0.831, w * 1.192, bulk * 0.752],
        [u - 0.017, 0.945, w * 0.712, bulk * 0.273],
        [u - 0.013, 0.99, w * 0.22, -1.1],
      ],
      ring,
      {
        reverse: true,
        m: w > 0.072 ? 8 : 6,
        n: 23,
        back: 3,
        limit: 6.38,
        thickness: 0.31,
        roll: 0.08,
        shine: 0,
        edges: 0.664,
        glint: [0.448 + d * 3, 0.5, 0.716, 0.019, 0.248, 0.053],
        ink: {
          ...ink,
          weight: 0.301,
          mass: 0.79,
          left: 0.058,
          right: 0.078,
          shade: 0.009,
          contrast: 0.297,
          edge: 0.346,
        },
      },
    );
    if (j === 1 || j === 4 || j === 6) {
      relief(
        h,
        name + " tuck" + j,
        l,
        [
          [0.417, 0.098, -2, 0.81, 0.47],
          [0.338, 0.239, 1.07, 2.4, 1.6],
          [0.259, 0.481, 2.55, 3.14, 1.84],
          [0.36, 0.713, 2.31, 3.05, 1.72],
          [0.436, 0.864, 0.13, 1.9, 0.96],
          [0.573, 0.94, -2.16, 0.09, 0.064],
        ],
        { n: 17, ink: { ...ink, edge: 0.287, weight: 0.213, left: 0.071, right: 0.081, mass: 0.78 } },
      );
    }
  }
  // Finishing ribbon encircles the underside of the bun.
  for (let j = 0; j < 2; j++) {
    const keys = [];
    for (let i = 0; i <= 11; i++) {
      const v = i / 11,
        a = (v * 0.717 + 0.5 * j) * 2 * PI + tilt;
      const A = U.clone()
        .multiplyScalar(cos(a))
        .addScaledVector(V, sin(a) * rad);
      const k = 0.727 + 0.061 * sin(2 * a + 1) - 0.313 * ease(0.788, 1, v);
      const D = Q.clone()
        .addScaledVector(A, R * k)
        .addScaledVector(Y, -H * (0.657 + v * 0.237 + 0.122 * cos(a * 1.65)));
      const n = A.clone().addScaledVector(Y, -0.374).normalize();
      const w = R * (0.137 + 0.026 * sin(a + 1)) * lift(v, -0.052, 0.186, 0.81, 1.011);
      keys.push([...D.toArray(), max(0.1, w), max(0.067, 0.51 * w), ...n.toArray()]);
    }
    stroke(h, name + " turn" + j, keys, {
      n: 31,
      m: 6,
      shine: 0,
      ink: { skip: true, pivot: c, shade: 0.034, contrast: 0.293, weight: 0.26 },
    });
  }
}
