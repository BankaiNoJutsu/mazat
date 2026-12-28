import { sin, cos, rad } from "../salon/comb.mjs";
// Angles are measured around the nape. Authoring a stroke in this
// frame keeps the underside a consistent distance from the head.
export function orbit(rows, { x = 0, z = -30, depth = 1.115 } = {}) {
  return rows.map(([a, y, r, w, d = 0.427 * w, roll = 0]) => [
    x + r * sin(rad(a)),
    y,
    z - r * cos(rad(a)) * depth,
    w,
    d,
    roll,
  ]);
}
