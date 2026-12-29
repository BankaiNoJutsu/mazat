// Measure distance toward each elastic and an unwrapped meridian in
// the neutral head. Every surface position has one owner. Neither
// texture borders nor the point behind the tie need an alpha crossfade.
import { clamp } from "../salon/comb.mjs";
import { ridge } from "./ridge.mjs";
export function fan(x, y, z) {
  const u = Math.abs(x) / 97,
    a = (y - 1552 - 45 * u) / 119,
    b = (z + 30 + 55 * u) / 121;
  const dist = Math.hypot(a, b);
  return [(108 * Math.sign(x) * u) / (u + dist), 116 * Math.atan2(b, a), dist];
}
export function apply(guide, version) {
  const cap = guide.parts.find((p) => p.name === "crown ground");
  const under = cap.sweep;
  cap.sweep = (x, y, z, t, w, u, v, back) => {
    const color = under(x, y, z, t, w, u, v, back);
    if (!back) {
      const [h, arc, d] = fan(x, y, z);
      const value = ridge(y, arc, h, d, version === "crest");
      if (!Number.isFinite(value)) throw Error("Crown paint out of range");
      color[0] = 154 * (1 - clamp(value, -0.407, 0.852));
    }
    return color;
  };
}
