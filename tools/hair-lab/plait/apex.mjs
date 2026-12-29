// The first loop of the gathered cap is ~0.014 mm across. Its hem
// offsets used to run all the way to that loop, making a small spike
// under grazing light. Ease onto the crown ellipsoid and its normal.
// Keep the attachment, UVs, vertices and outline setting of each lock.
import assert from "node:assert/strict";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { capPoint } from "../strands/gather.mjs";
import { ease, mix } from "../salon/comb.mjs";
export function roundCrown(model, part, position, normal) {
  assert.equal(part.name, "crown ground");
  const { scale, delta } = scalpFrame(model);
  const size = 1000 / scale;
  let peak = 0,
    hits = 0;
  for (let i = part.start; i < part.start + part.stride * part.length; i += 3) {
    const x = (position[i] - delta[0]) * size,
      y = (position[i + 1] - delta[1]) * size,
      z = (position[i + 2] - delta[2]) * size + 30;
    const col = ((i - part.start) % part.stride) / 3,
      row = Math.floor((i - part.start) / part.stride);
    const { t: arc, X: sx, Y: sy, Z: sz } = capPoint(col / part.m, row / part.n);
    if (arc >= 1.53) continue;
    // Fade out near the fastening and below the temple.
    const t = ease(1.53, 0.694, arc) * ease(0.919, 0.74, Math.abs(sx) * 0.802 + sy * 0.347 - sz * 0.411);
    if (!t) continue;
    const dx = t * (sx * 107 - x),
      dy = t * (1552 + 119 * sy - y),
      dz = t * (sz * 121 - z);
    const deltaLen = (Math.hypot(dx, dy, dz) * 1000) / size;
    if (deltaLen > peak) {
      peak = deltaLen;
    }
    hits++;
    position[i] += dx / size;
    position[i + 1] += dy / size;
    position[i + 2] += dz / size;
    const nx = sx / 107,
      ny = sy / 119,
      nz = sz / 121;
    const mag = Math.hypot(nx, ny, nz);
    const a0 = mix(normal[i], nx / mag, t),
      b = mix(normal[i + 1], ny / mag, t),
      c = mix(normal[i + 2], nz / mag, t);
    const m = Math.hypot(a0, b, c);
    normal[i] = a0 / m;
    normal[i + 1] = b / m;
    normal[i + 2] = c / m;
  }
  // Validate the convergence in the same neutral-head coordinates as
  // capPoint. The original 6.6 mm threshold was measured on a head
  // scaled to 0.89403. An identical part on a bigger rig was rejected.
  const neutralPeak = peak / scale;
  assert.ok(hits && neutralPeak < 6.6 / 0.89403, "Unexpected convergence at the part " + neutralPeak);
  return { hits, peak };
}
