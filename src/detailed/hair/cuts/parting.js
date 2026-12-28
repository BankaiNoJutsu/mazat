import { shadeGroup } from "./shadeGroup.js";
import { longPaint } from "./streamInk.js";
import { ease, lift } from "../shape.js";

// The lower edge of the crown lining lives inside the fringe. The open
// window on the wearer's left exposes its old rectangular lower corner.
function tuck(h) {
  const P = h.pos;
  for (const { name, start, stride, length } of h.parts) {
    if (name !== "root satin") continue;
    for (let j = start; j < start + stride * length; j += 3) {
      const x = P[j],
        y = P[j + 1],
        z = P[j + 2];
      const w = lift(x, -8, 19, 58, 98) * ease(23, 51, z) * ease(1641, 1601, y);
      if (w <= 0) continue;
      P[j + 2] -= 39 * w;
      P[j + 1] += 2 * w;
      P[j] -= 7 * w;
    }
  }
}
export const partedCuts = new Set([12, 27, 37, 40]);
export function preparePart(h) {
  // Avoid a second part left by the earlier carved strands.
  if (h.cutIndex === 27)
    h.crown.loft = {
      gain: -0.54,
      side: 2.131,
      front: 1.03,
      rear: 1.07,
      low: 1584,
      high: 1645,
      bend: 0.986,
      fringe: true,
    };
  if (h.crown?.flow) h.crown.flow = () => ({ d: 0, t: 0 });
}
export function paintPart(h) {
  if (h.cutIndex === 12) tuck(h);
  if (h.cutIndex !== 40) return shadeGroup(h);
  longPaint(h);
}
