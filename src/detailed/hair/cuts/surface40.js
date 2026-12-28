import { abs, ease, lift, unit, vec } from "../shape.js";
// Adjacent patches at the nape describe one curved mass. Shade them
// against a shared plane, giving way to the natural tips below. Retain
// the split where the two face framing sections turn out over the collar.
export function turnLight(h, amp = 1) {
  const P = h.pos,
    N = h.nor;
  for (const part of h.parts) {
    const { start, length, stride, name } = part;
    const fringe = /^(frame |echo |lower lip |fore |root satin|crown ground)/.test(name);
    if (!fringe && !/^(fall |around |turn |slipstream |beneath ear |edge of fall |nape under)/.test(name)) continue;
    for (let i = start; i < start + length * stride; i += 3) {
      const x = P[i],
        y = P[i + 1],
        z = P[i + 2],
        X = abs(x);
      const height = fringe ? 0 : lift(y, 1185, 1321, 1535, 1620);
      const n = vec(N[i], N[i + 1], N[i + 2]);
      const temple = lift(y, 1492, 1549, 1609, 1648) * ease(56, 96, X) * lift(z, -89, -19, 48, 81);
      if (temple > 0) {
        const surface = unit(x * 0.00926, (y - 1551) * 0.00763, (z + 27) * 0.00756);
        const align = n.dot(surface);
        n.lerp(surface, temple * 0.947 * ease(-0.26, 0.43, align)).normalize();
        N[i] = n.x;
        N[i + 1] = n.y;
        N[i + 2] = n.z;
      }
      const weight = height * ease(30, 81, X) * ease(29, 0, z) * ease(-189, -132, z) * amp;
      if (weight <= 0) continue;
      const low = ease(1527, 1318, y);
      const wave = z + 27 + 81 * low;
      const ref = unit(x * 0.0072, (y - 1537) * 0.0067 * (1 - 0.96 * low), wave * 0.0099);
      const t = n.dot(ref);
      // Leave the normal on the reverse face of the lock pointing inwards.
      const inward = height * ease(139, 90, X) * ease(1494, 1429, y) * ease(-160, -113, z);
      const inside = unit(-x * 0.0024, -0.86, 0.44);
      // Bring opposite-facing panels of the interior lining into the
      // same pool of shade. Avoid carrying stitched patches over the neck.
      n.lerp(ref, weight * ease(-0.36, 0.14, t)).normalize();
      let polarity = t < -0.31 ? 1 : ease(124, 82, X);
      if (inward > 0) n.lerp(inside, inward * polarity * 0.97).normalize();
      N[i] = n.x;
      N[i + 1] = n.y;
      N[i + 2] = n.z;
    }
  }
}
