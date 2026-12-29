// Local shape edits in the stroke frame. A root is immutable, and the
// falloff is measured along the guide rather than by key number. Rotation
// is in degrees and offsets in mm. Width and depth are ratios.
import { clamp, ease, mix, rad } from "../salon/comb.mjs";
export const bounds = {
  width: [0.61, 1.39, 1],
  depth: [0.58, 1.36, 1],
  twist: [-58, 58, 0],
  taper: [-0.43, 0.55, 0],
  trim: [0, 0.22, 0],
  bend: [-18, 18, 0],
  push: [-10, 16, 0],
};
export function checkEdit(opts) {
  if (!opts || typeof opts !== "object" || Array.isArray(opts)) throw Error("Expected lock edit");
  for (const [k, v] of Object.entries(opts)) {
    if (!Object.hasOwn(bounds, k)) throw Error("Unknown lock edit " + k);
    const [lo, hi] = bounds[k];
    if (!Number.isFinite(v) || v < lo || v > hi) throw Error("Use " + k + " between " + lo + " and " + hi);
  }
}
export function sculpt(guide, edits) {
  checkEdit(edits);
  const { width = 1, depth = 1, twist = 0, taper = 0, trim = 0, bend = 0, push = 0 } = edits;
  const size = (v) => mix(1, width, ease(0.135, 0.59, v)) * (1 - taper * ease(0.39, 0.946, v));
  const height = (v) => mix(1, depth, ease(0.11, 0.58, v)) * (1 - 0.52 * taper * ease(0.39, 0.946, v));
  const revised = guide.keys.map(([x, y, z, w, d, r], i) => {
    const v = guide.times[i];
    // Slide the existing tip along its own spline, preserving its sharp
    // cross section and the unsheared length at the root. No amputated lip.
    const { p, across, n } = guide.at(v - trim * ease(0.29, 1, v));
    const swing = ease(0.275, 0.999, v);
    const end = p.addScaledVector(across, swing * bend).addScaledVector(n, swing * push);
    return [...end.toArray(), w * size(v), d * height(v), r + rad(twist) * ease(0.15, 1, v)];
  });
  // Secondary tips retain their position relative to the parent even
  // after a change in thickness. Never pull an embedded root to zero.
  return {
    revised,
    child: (rows) =>
      rows.map(([v, x, y, z, w, d = w * 0.39, r = 0]) => [
        v,
        x * size(v),
        y * height(v),
        z,
        w * clamp(size(v), 0.77, 1.18),
        d * clamp(height(v), 0.77, 1.18),
        r,
      ]),
  };
}
