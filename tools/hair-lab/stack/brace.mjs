import { ease, lift } from "../salon/comb.mjs";
import { keepFour } from "../flow/anchor.mjs";

// The fall should stay on the skull around the ear and follow the
// shoulders below it. Ease between the two across several rows on
// Yvette's two panels. Use the existing spacing lower down the back.
export function settle(m) {
  const head = m.bones.indexOf("J_Bip_C_Head"),
    w = new Float64Array(m.bones.length);
  const joints = m.joints.slice(),
    weights = m.weights.slice(),
    pos = m.pos.slice();
  for (const p of m.parts)
    for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
      const x = 1000 * Math.abs(m.pos[i]),
        y = 1000 * m.pos[i + 1],
        z = m.pos[i + 2] * 1000;
      // Follow the back of the ear to stay clear of a raised upper arm.
      if (p.name.startsWith("outer fall ")) pos[i + 2] -= 0.0049 * lift(y, 1321, 1387, 1415, 1460);
      const amount =
        0.982 * lift(y, 1315, 1390, 1430, 1490) * ease(39, 97, x) * ease(-168, -68, z) * ease(71, -5, z);
      if (amount < 0.0001) continue;
      const k = (4 * i) / 3;
      w.fill(0);
      for (let a = k; a < k + 4; a++) w[m.joints[a]] += m.weights[a] * (1 - amount);
      w[head] += amount;
      keepFour(w, joints, weights, k);
    }
  return { ...m, pos, joints, weights };
}
