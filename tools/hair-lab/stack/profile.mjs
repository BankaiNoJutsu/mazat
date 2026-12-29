import { ease, mix, clamp, lift } from "../salon/comb.mjs";
import { position } from "./project.mjs";

// Keep the region connected to a buried edge. A projected tip on its
// own would leave a spot on the lower lock when seen from the side.
// Follow the edge across successive cross-sections, easing off to a
// point when the overhang turns away from its support.
export function trace(guide, p, field, info, side = -1) {
  const { width, tint, from, hold, turn, to, reach } = info;
  const m = Math.max(48, p.m * 9),
    n = Math.max(56, p.n * 4);
  const hit = {},
    path = new Float32Array(n + 1),
    weights = new Float32Array(n + 1);
  for (let j = 0; j <= n; j++) {
    const v = j / n;
    if (v <= from || v >= to) continue;
    const pressure = lift(v, from, hold, turn, to);
    let widest = 0,
      first = 1,
      power = 0,
      limit = 0;
    for (let i = 0; i <= m; i++) {
      const q = i / m,
        r = side < 0 ? q : 1 - q;
      const u = p.ink.side < 0 ? 1 - r : r;
      const [x, y, z] = position(guide, p, u, v);
      if (!field(x, y, z, v, hit)) continue;
      const { e, gap } = hit;
      const contact = ease(-0.57, 1.21, gap) * ease(reach, 0.71 * reach, gap);
      const lip = width * Math.sqrt(contact * pressure);
      const value = contact * ease(lip + 0.82, lip - 0.82, e);
      if (value < 0.01) continue;
      first = Math.min(first, q);
      power = Math.max(power, value);
      // Stop if the projected lock breaks and reappears over a second area.
      if (q - widest > 0.097 && widest > 0) break;
      widest = q;
      limit = Math.max(limit, q * ease(0, 0.53, value));
    }
    const strength = ease(0.17, 0.028, first);
    path[j] = limit * strength;
    weights[j] = power * strength;
  }
  const passes = Math.max(3, Math.round(n * 0.017) ** 2);
  for (const a of [path, weights])
    for (let j = 0; j < passes; j++) {
      let last = a[0];
      for (let k = 1; k < n; k++) {
        const old = a[k];
        a[k] = 0.25 * (last + 2 * old + a[k + 1]);
        last = old;
      }
    }
  const soft = clamp(0.78 / p.width, 0.011, 0.076);
  return (u, v, out) => {
    if (v <= from || v >= to) return false;
    const j = Math.min(n - 1, Math.floor(v * n)),
      s = v * n - j,
      press = lift(v, from, hold, turn, to);
    const width = mix(path[j], path[j + 1], s);
    if (width < 0.001) return false;
    const r = p.ink.side < 0 ? 1 - u : u,
      q = side < 0 ? r : 1 - r;
    const gate = mix(weights[j], weights[j + 1], s);
    const mass = press * gate;
    const dist = q - width;
    const mask = ease(soft, -soft, dist);
    const clear = ease(soft * 3.7, -soft * 0.21, dist);
    const density = ease(0, 0.5, mass) * ease(0, 0.038, width);
    const lip = lift(dist, -soft * 3.5, -soft * 1.36, -soft * 0.71, soft * 0.8);
    out.mask = clear * density;
    out.shade = tint * (0.925 * mask + 0.127 * lip) * density;
    return out.mask > 0.0001;
  };
}
