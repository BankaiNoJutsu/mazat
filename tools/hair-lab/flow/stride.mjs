import { ease } from "../salon/comb.mjs";
import assert from "node:assert/strict";

// Clearance around a swinging elbow. Warp the bundle together so that
// paint, inner surfaces and buried roots follow the same deformation.
// Parameters and control points in mm on the two fixed Yvette study rigs.
const arcs = {
  tails: { back: 46, wrap: 45, tuck: 31, shoulder: 0 },
  layers: { back: 23, wrap: 29, tuck: 24, shoulder: 14 },
};
export function stride(m, config = arcs[m.name]) {
  const pos = m.pos.slice();
  assert.ok(config && arcs[m.name], "Unsupported drape");
  const { back, wrap, tuck, shoulder = 0 } = config;
  for (const p of m.parts)
    for (let i = p.start; i < p.start + p.length * p.stride; i += 3) {
      const x = pos[i] * 1000,
        y = pos[i + 1] * 1000,
        z = pos[i + 2] * 1000;
      const outer =
        ease(1390, 1110, y) *
        ease(840, 980, y) *
        (m.name === "tails" ? ease(-8, 144, Math.abs(x)) : ease(36, 158, Math.abs(x)));
      const near = ease(-226, -22, z);
      pos[i + 2] -= 0.001 * outer * (back + wrap * near);
      pos[i] -= Math.sign(x) * 0.001 * outer * (0.26 + 0.74 * near) * tuck;
      // Leave space for a raised shoulder on the face-framing locks.
      if (shoulder && p.name.startsWith("outer fall "))
        pos[i + 2] -= 0.001 * shoulder * ease(1442, 1364, y) * ease(1247, 1351, y);
    }
  return { ...m, pos };
}
