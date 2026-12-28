import { face } from "./head.js";
import { mix, sin, cos, max, min, ease, lift, PI } from "../shape.js";
import { marks } from "./brush.js";
import { stroke as S } from "../color.js";

// Draw a precise cut edge. All panels share the same comb lines down to
// the last few mm, where an occasional opening exposes the skin behind.
// edge specification = [angle, part drift, opening half-width, split depth]
export function bluntEdge(h, options = {}) {
  const {
    part = 0,
    base = 0.691,
    fore = -4,
    edges,
    hem = [],
    depths = [],
    label = "pressed fringe",
    height = 0,
    bow = 0,
    shine = 0.25,
  } = options;
  const plane = face({ part, fore, height });
  const q = (a, t, sgn = 1) => {
    const [X, D = 0, gap = 0, split = 0.055] = a;
    const drift = D * lift(t, 0.015, 0.343, 0.476, 0.709);
    const open = gap * ease(base - split, base, t) ** 1.5;
    return X * (1 - 0.15 * ease(0.564, 0.071, t)) + drift + sgn * (open - 0.0093 * ease(base, base - 0.04, t));
  };
  for (let j = 0; j < edges.length - 1; j++) {
    const A = edges[j],
      B = edges[j + 1],
      x = (A[0] + B[0]) * 0.5,
      w = (B[0] - A[0]) * 0.5;
    const W = max(5, Math.ceil(72 * w)),
      L = 27;
    const z = depths[j] ?? 0.473 * cos(j * 3.3);
    const ink = marks(label + " " + j, {
      shine: (j % 3 === 1 ? 0.8 : 1) * shine,
      lines: 0.647,
      band: 1571 + 6 * x,
      ink: {
        place: "head",
        edge: 0.317,
        rate: 1.283,
        weight: 0.237,
        end: 0.044,
        root: 0.16,
        contrast: 0.217,
        left: 0.027,
        right: 0.043,
      },
    });
    if (w > 0.076) {
      const b = j % 2 ? 0.269 : 0.739,
        t = j % 2 ? 1 : -1;
      ink.strokes.push(
        S(-0.164, [
          [b + 0.053 * t, 0.783, 0.001],
          [b - 0.034 * t, 0.937, 0.007],
          [b - 0.078 * t, 0.984, 0.019],
          [b - 0.106 * t, 0.999, 0.046],
        ]),
      );
    }
    const [s = 0, d = 0, k = 0.0] = hem[j] || [];
    const point = (u, v, inside) => {
      const end = base + bow * x * x + s + (u - 0.5) * d + k * 4 * u * (1 - u);
      const t = mix(0.088, end, v);
      const a = mix(q(A, t), q(B, t, -1), u);
      const { p, n } = plane(a, t);
      const turn = ease(0.81, 1, v);
      const profile = lift(v, 0.0, 0.462, 0.691, 1.19);
      const mound = sin(u * PI) ** 0.633;
      const width = 1.3 + min(w * 9, 1.22);
      const behind = inside ? width * 2.34 * mound : 0;
      const ext = -7.862 * ease(0.46, 0.073, v) + 2.71 * profile + 1.163 * ease(0.33, 0.82, v);
      p.addScaledVector(n, ext + (z + width * 0.756 * mound) * ease(0.138, 0.453, v) - 0.97 * turn - behind);
      p.y += 0.54 * turn * (1 - mound) + (inside ? 0.594 * mound * turn : 0);
      return p;
    };
    h.surface(label + " " + j, W, L, point, {
      back: Math.max(4, Math.ceil(W * 0.65)),
      reverse: true,
      ink,
      tension: 0.24,
      align: (p, u, v, b, N) =>
        N.lerp(plane(mix(A[0], B[0], u), mix(0.088, base, v)).n.multiplyScalar(b ? -1 : 1), 0.864).normalize(),
    });
  }
}
