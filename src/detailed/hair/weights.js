import { Vector3 } from "three";

export function keepFour(w, joints, weights, off) {
  const used = [];
  for (let k = 0; k < w.length; k++) if (w[k] > 0.00001) used.push(k);
  used.sort((a, b) => w[b] - w[a]);
  const sum = used.slice(0, 4).reduce((s, i) => s + w[i], 0);
  if (!(sum > 0)) throw Error("No weight on hair vertex " + off / 4);
  for (let i = 0; i < 4; i++) {
    const k = used[i];
    joints[off + i] = k ?? 0;
    weights[off + i] = k == null ? 0 : w[k] / sum;
  }
}

// Reuse the authored VRM chains. A spatial weight transfer alone can
// cross the front/temple boundary halfway along a bang. Keep a single
// continuous blend along the length and across the width of each ring.

const ramp = (t) => {
  t = Math.max(0, Math.min(t, 1));
  return t * t * (3 - 2 * t);
};
export function rings(p, pos) {
  const centers = [],
    distance = [0],
    v = new Vector3();
  for (let k = 0; k < p.length; k++) {
    const q = new Vector3(),
      start = p.start + p.stride * k;
    for (let i = start; i < start + p.stride; i += 3) q.add(v.fromArray(pos, i));
    q.multiplyScalar(3000 / p.stride);
    if (k) distance.push(distance[k - 1] + q.distanceTo(centers[k - 1]));
    centers.push(q);
  }
  if (!(distance.at(-1) > 0)) throw Error("Empty hair section " + p.name);
  return { centers, along: distance.map((x) => x / distance.at(-1)) };
}

// For layered straight hair, align the bends by height across both the
// outside panels and the lining. A uniform cubic B-spline is C2 at every
// bone handoff and uses at most four weights even over the shoulders.
export function longBlend(y, chain) {
  const d = (1495 - y) / 111;
  const u = Math.min(chain.length - 1, Math.max(0, d + 0.037 * Math.max(0, d - 1.7) ** 2));
  const k = Math.floor(u),
    t = u - k;
  const influence = [(1 - t) ** 3, 4 - 6 * t * t + 3 * t ** 3, 1 + 3 * t + 3 * t * t - 3 * t ** 3, t ** 3];
  const weights = new Map();
  for (const [i, f] of influence.entries()) {
    const id = chain[Math.max(0, Math.min(chain.length - 1, k + i - 1))];
    weights.set(id, (weights.get(id) ?? 0) + f / 6);
  }
  return [...weights];
}
export function setWeights(joints, weights, p, row, mix) {
  if (mix.length > 4 || !(Math.abs(mix.reduce((n, r) => n + r[1], 0) - 1) < 1e-6))
    throw Error("Invalid hair weights for " + p.name);
  for (const [idx, weight] of mix)
    if (!(weight >= 0 && (!weight || idx >= 0))) throw Error(p.name + " has an invalid influence");
  const start = (p.start + p.stride * row) / 3;
  for (let v = start; v < start + p.stride / 3; v++)
    for (let i = 0; i < 4; i++) {
      const pair = mix[i];
      joints[v * 4 + i] = pair?.[1] > 0 ? pair[0] : 0;
      weights[v * 4 + i] = pair?.[1] ?? 0;
    }
}
export function dress(key, rig, parts, pos) {
  const { doc, skinIndex: joints, skinWeight: weights } = rig;
  const skin = doc.skins[rig.frame.node.skin];
  const names = skin.joints.map((i) => doc.nodes[i].name);
  const bone = (name) => names.indexOf("Mazat_Hair_" + name);
  const head = names.indexOf("J_Bip_C_Head"),
    neck = names.indexOf("J_Bip_C_Neck");
  const chest = names.indexOf("J_Bip_C_UpperChest");
  const fall = [head, head, neck, chest, bone("Fall2_0"), bone("Fall3_0"), bone("Fall4_0")];
  const front = bone("Front_0"),
    nape = bone("Nape_0");
  for (const p of parts) {
    const zone = p.ink.tailCore ? "tail" : p.ink.region;
    if (!zone) continue;
    const { centers, along } = rings(p, pos);
    const prefix = centers[Math.round(p.n * 0.72)].x < 0 ? "R_" : "L_";
    const side = [bone(prefix + "Side_0"), bone(prefix + "Side_1")];
    // When a pony crosses the centre line the entire tail must still
    // use the central chain, regardless of the sign of the last ring.
    const strand = bone(prefix + "Tail0_0") >= 0 ? prefix : "";
    const tail = [bone(strand + "Tail0_0"), bone(strand + "Tail0_1")];
    for (const [i, t] of along.entries()) {
      let mix;
      if (key === "hime" && (zone === "back" || zone === "crest")) {
        // The three fall anchors were authored on the female starter.
        // Map back to that head frame so the end still reaches the last
        // anchor on taller rigs or after a head-size change.
        const { scale, delta } = rig.frame;
        const referenceY = (centers[i].y - 1000 * delta[1]) * (0.8940302866678704 / scale) + 49.97131566475388;
        mix = longBlend(referenceY, fall);
      } else if (zone === "tail") {
        const f = 0.81 * ramp(t / 0.8),
          g = tail[1] < 0 ? 0 : 0.45 * ramp((t - 0.31) / 0.69);
        mix = [
          [head, 1 - f],
          [tail[0], f - g],
          [tail[1], g],
        ];
      } else if (zone === "fringe") {
        const f = 0.44 * ramp((t - 0.06) / 0.94);
        mix = [
          [head, 1 - f],
          [front, f],
        ];
      } else if (zone === "cheek") {
        const f = 0.52 * ramp((t - 0.13) / 0.87),
          g = side[1] >= 0 ? 0.16 * ramp((t - 0.43) / 0.57) : 0;
        mix = [
          [head, 1 - f],
          [side[0], f - g],
          [side[1], g],
        ];
      } else if ((zone === "back" || zone === "nape") && nape >= 0) {
        const f = 0.55 * ramp((t - 0.1) / 0.9);
        mix = [
          [head, 1 - f],
          [nape, f],
        ];
      } else mix = [[head, 1]];
      setWeights(joints, weights, p, i, mix);
    }
  }
  // Keep secondary motion during small turns. At high accelerations the
  // default spatial rig can throw adjacent tips past one another.
  const springs = doc.extensions.VRMC_springBone.springs;
  for (const s of springs) {
    if (!s.name?.startsWith("Mazat_Hair_")) continue;
    const family = s.name.slice("Mazat_Hair_".length);
    for (const joint of s.joints) {
      joint.stiffness = family.includes("Fall")
        ? 1.95
        : family.includes("Tail")
          ? 2.4
          : family === "Nape"
            ? 2.6
            : 2.5;
      joint.dragForce = 0.59;
    }
  }
}
