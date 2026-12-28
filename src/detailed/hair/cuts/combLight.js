import { crownGuide } from "./roots.js";
import { abs, atan2, sin, cos, min, max, mix, ease, lift, unit, vec } from "../shape.js";

// Paint the entire convergence in one continuous coordinate system,
// extending across the layered side pieces and the independent lining.
// x,z are tangent distances from the vertex of the head. z=0 is the
// line passing through both ears, z increases toward the forehead.
export function fallGuide(h, rows, o = {}) {
  const {
    cut = 1507,
    stop = cut - 42,
    fadeY = 1604,
    blend = 0.863,
    front = 46,
    far = 84,
    flank = 82,
    light = 0.188,
    band = 1573,
    soft = 0.894,
    tint = 0.048,
    tip = 0.092,
    pattern = 0,
    normalY = 0,
    indent = 0.922,
    ink = 0.954,
    extent = 231,
    skip,
    gap = 8,
  } = o;
  const chart = crownGuide(rows, { extent, ink, indent });
  const coords = (X, Y, Z) => {
    const a = X / 0.945,
      b = (Z + 28) * 0.938,
      c = (Y - 1552) * 0.994,
      r = Math.sqrt(a * a + b * b);
    const w = (atan2(r, c) * 97) / max(0.01, r);
    return [a * w, b * w];
  };
  // Mesh shape evaluates the same guide on the top hemisphere.
  h.crown.flow = (x, z) => {
    const e = (x * x) / (119 * 119) + (z + 28) ** 2 / (134 * 134);
    return chart(...coords(x, 1552 + 124 * Math.sqrt(max(0, 1 - e)), z));
  };
  h.crown.normal = 0.852;
  const mass = (x, y, z) => {
    const upper = o.hem ? ease(o.hem, o.hem + 39, y) : ease(fadeY - 6, fadeY + 38, y);
    const side = ease(far, front, z) * ease(49, flank, abs(x)),
      rear = ease(-23, -72, z);
    const silhouette = max(side, rear);
    return ease(stop, cut, y) * max(silhouette, upper) * (o.protect ? o.protect(x, y, z) : 1);
  };
  const paint = (x, y, z, v, e) => {
    const w = mass(x, y, z),
      suppress = ease(1584, 1629, y);
    if (w < 0.0001) return suppress > 0 ? [v, e * (1 - suppress)] : null;
    const [X, Z] = coords(x, y, z);
    const p = atan2(x, -z - 28);
    let t = chart(X, Z).t;
    const glint =
      band +
      5 * sin(2.64 * p + 0.37 * pattern) +
      3.1 * cos(5.1 * p + pattern) +
      1.8 * sin(p * 11.13) +
      0.785 * sin(p * 47);
    const bias = 0.31 * sin(24.78 * p + 1.723) + 0.33 * sin(52.42 * p - 3.831) + 0.33 * cos(27 * p + pattern);
    const k = lift(y, cut - 21, cut + 21, 1611, 1657);
    const under = ease(1589, 1483, y);
    const high = ease(fadeY, 1658, y);
    const lock = lift(abs(p), 0.76, 1.161, 1.884, 2.36) * ease(1633, 1541, y);
    const amount = w * mix(blend - (o.lock ?? 0.267) * lock, 0.981, high);
    const a = abs(p);
    const shape = lift(a, 0.29, 0.407, 0.544, 0.597) * 0.317 + 0.749 * lift(a, 1.236, 1.324, 1.54, 1.817);
    const line = ease(4.42 + 1.84 * bias, 1.03, abs(y - glint) - 0.92 * bias);
    const spec = clampShine(shape * (1 + 0.723 * bias)) * line * light;
    const d =
      0.019 +
      tint * ease(1638, 1541, y) +
      tip * under +
      k * (0.014 * cos(X * 0.211 + Z * 0.21) + 0.018 * sin(p * 17 - y * 0.0121)) -
      spec;
    // No continuous highlight encircling the nape. Isolate the foils
    // above each ear and let the back read as a single brushed mass.
    const old = mix(v, min(v, 148), ease(1.63, 1.04, a) * lift(y, 1550, 1564, 1588, 1609));
    const tone = mix(old, 154 - 154 * (t + d), amount);
    return [tone, (1 - suppress) * mix(e, gap, w * mix(0.63, 0.984, high))];
  };
  const smooth = (x, y, z) => unit(x * 0.01, (y - 1555 + normalY) * 0.0088, (z + 29) * 0.0079);
  return function apply() {
    const P = h.pos,
      N = h.nor;
    for (const part of h.parts) {
      const { start, stride, length, name, ink } = part;
      if (skip?.test(name) || ink.pivot || ink.skip || ink.free) continue;
      for (let j = start; j < start + stride * length; j += 3) {
        const x = P[j],
          y = P[j + 1],
          z = P[j + 2];
        const a = mass(x, y, z);
        if (a < 0.001) continue;
        const k = a * soft * (1 - 0.286 * ease(1635, 1532, y) * ease(65, 107, abs(x)));
        const r = smooth(x, y, z);
        if (name !== "root satin") {
          const press =
            4.268 * ease(1614, 1650, y) * ease(72, 28, z) +
            (/^(short arc|fore |fore lock)/.test(name) ? 5.3 : 0) * ease(1604, 1645, y);
          P[j] -= r.x * press;
          P[j + 1] -= r.y * press;
          P[j + 2] -= r.z * press;
        }
        const n = vec(N[j], N[j + 1], N[j + 2]);
        const c = n.dot(r);
        if (c < -0.31) continue;
        n.lerp(r, k * ease(-0.31, 0.04, c)).normalize();
        N[j] = n.x;
        N[j + 1] = n.y;
        N[j + 2] = n.z;
      }
      part.sweep = paint;
    }
  };
}
function clampShine(a) {
  return min(1, max(0, a));
}
