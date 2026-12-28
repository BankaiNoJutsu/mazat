import { lift, ease } from "../shape.js";

// Tuck the lowest corner into the helix, behind the ear. This closes
// the sliver between the vertical temple lock and the swept strip.
export function earJoin(h, scale = 1) {
  const P = h.pos;
  for (const { start, length, stride, name } of h.parts) {
    if (!/^roots (bridge|catch|turn)/.test(name)) continue;
    for (let j = start; j < start + length * stride; j += 3) {
      const y = P[j + 1],
        z = P[j + 2];
      const under = lift(y, 1490, 1508, 1530, 1544) * scale;
      if (name.includes("bridge")) {
        const q = under * ease(-6, -18, z);
        P[j] -= Math.sign(P[j]) * q * 1.94;
        P[j + 2] -= q * 8.6;
      } else if (name.includes("catch")) {
        const q = under * lift(z, -60, -48, -26, 0);
        P[j] += Math.sign(P[j]) * q * 0.45;
        P[j + 1] -= q * 6.74;
      } else {
        const q = under * ease(-68, -46, z);
        P[j + 2] += q * 2.47;
      }
    }
  }
}
