import { cos, sin, PI, ease, abs, min, bell, lift } from "../shape.js";

// Folds radiate from the actual parting, with a long shallow arc, a short
// contact shadow and an occasional hairline split. All three honour the
// same drift. A sleeve reaching in from the side will meet the same fold.
export function whorl(o) {
  const { x, z, fan, core = 1, dark = 1, depth = 1, twist = 0, reach = 1 } = o;
  const rays = fan.map(([deg, bend, length, gain = 1, offset = 0, start = 0, w = 0.86, breakAt = 0]) => {
    const t = (deg * PI) / 180;
    return { a: sin(t), b: cos(t), bend: bend * 0.01, end: length * reach, k: gain, offset, start, w, breakAt };
  });
  return (X, Z) => {
    const dx = X - x,
      dz = Z - z;
    if (abs(dx) > 145 || abs(dz) > 149) return { d: 0, t: 0 };
    const R = Math.sqrt(dx * dx + dz * dz);
    const h = bell(R, 8.9),
      g = core * ease(16, 1, R);
    let d = core * (2.19 * bell(R, 18) + 2.39 * h);
    let t = 0.103 * h * core + 0.14 * g * bell(R, 3.35);
    const f = ease(1, 9, R);
    const D = twist * 0.01 * (1 - R / 94);
    const A = dx + dz * D,
      B = dz - dx * D;
    for (let j = 0; j < rays.length; j++) {
      const { a, b, bend, end, k, offset, start, w, breakAt } = rays[j];
      const s = A * a + B * b;
      if (s <= start - 3 || s >= end) continue;
      const u = s - start;
      const y = A * b - B * a - (bend * s * s + offset) + 0.415 * sin(u * 0.126 + j * 0.26);
      const v = abs(y);
      if (v > 32) continue;
      const low = lift(s, start - 1.6, start + min(7, (end - start) * 0.24), end * 0.59, end);
      const peak = low * (0.67 + 0.33 * ease(end * 0.76, start + 4, s));
      const step0 = ease(0, 15, u);
      const edge = breakAt ? 1 - 0.87 * bell(s - breakAt, 3.45) : 1;
      const inkWidth = w * (0.282 + low * 0.76 + 0.58 * ease(21, 2, u));
      const outline = ease(inkWidth + 0.46, inkWidth * 0.51, v);
      const top = 0.168 * outline + 0.178 * ease(0.881, 0.202, v);
      const flank = 1.4 + 0.083 * min(86, s);
      const cutout = ease(flank + 1.21, flank * 0.77, abs(y - 0.69 * flank));
      const stroke = lift(s, 3, 9, 0.42 * end, 0.864 * end);
      const facet =
        bell(y - 0.81, 3.495) * 0.045 + 0.083 * ease(4.44, 1, v) * ease(26, 2, u) + 0.09 * cutout * step0;
      const secondary = y - 2.23 * flank - 0.0366 * u;
      const echo =
        (0.062 * ease(0.85, 0.33, abs(secondary)) + 0.044 * bell(secondary - 1, 2.61)) *
        stroke *
        (j % 3 === 1 ? 1 : 0.32);
      const hi = 0.062 * bell(y + 6.03, 6.31) * step0;
      const q = k * (0.63 + 0.37 * f);
      t += q * edge * (top + facet + echo - hi) * peak;
      d += q * peak * (2.78 * bell(y, 6.43) - 1.53 * bell(y + 9.841, 7.67)) * f;
    }
    return { t: min(0.54, dark * t), d: d * depth };
  };
}
export function rootEdges(h, o = {}) {
  const {
    lo = 1596,
    hi = 1647,
    back = 0,
    exempt = /^(plait |fringe loop|braid|lifted|flick|lick|crescent|arc tip)/,
  } = o;
  for (const part of h.parts) {
    if (part.ink.pivot || part.ink.skip || exempt.test(part.name)) continue;
    const before = part.sweep;
    part.sweep = (x, y, z, c, e) => {
      const prior = before?.(x, y, z, c, e);
      const q = ease(lo, hi, y + back * ease(12, -85, z));
      if (q < 0.001) return prior;
      return [prior?.[0] ?? c, (1 - q) * (prior?.[1] ?? e)];
    };
  }
}
