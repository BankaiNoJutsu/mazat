import { smooth } from "./warp.js";

// Small changes on the dressed mesh, after body shape and layer clearance.
// Width and length are normalized separately on the broader rig.
function cuffs(p, female, hood) {
  for (let k = 0; k < p.length; k += 3) {
    const x = Math.abs(p[k]) / (female ? 1 : 1.25),
      y = p[k + 1] / (female ? 1 : 1.17);
    if (x <= 0.36 || x >= 0.568 || y <= 1.18) continue;
    const t = smooth(0.36, 0.48, x) * smooth(0.568, 0.503, x) * smooth(1.18, 1.257, y);
    p[k + 1] += t * (female ? (hood ? 0.0125 : 0.0088) : 0.004);
    if (female) p[k + 2] += (p[k + 2] + 0.027) * 0.039 * t;
  }
}

// The two sides of the sleeve seam have different UVs. Matching each
// UV island to the body independently can give a shared point two
// different shoulder weights. Average across the seam, never across a
// cuff, a layer of trim, or a different garment.
function closeArmholes({ POSITION: p, JOINTS_0: bones, WEIGHTS_0: weights }) {
  const seams = new Map();
  for (let i = 0; i < p.length; i += 3) {
    if (p[i + 1] < 1.083 || Math.abs(p[i]) < 0.062 || Math.abs(p[i]) > 0.301) continue;
    const key = [p[i], p[i + 1], p[i + 2]].map(v => Math.round(v * 1e5)).join();
    if (!seams.has(key)) seams.set(key, []);
    seams.get(key).push((i / 3) * 4);
  }
  for (const group of seams.values()) {
    if (group.length < 2) continue;
    const sums = new Map();
    for (const start of group)
      for (let k = start; k < start + 4; k++)
        if (weights[k]) sums.set(bones[k], (sums.get(bones[k]) || 0) + weights[k]);
    const influences = [...sums].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = influences.reduce((v, [, w]) => v + w, 0);
    if (!total) continue;
    for (const start of group)
      for (let k = 0; k < 4; k++) {
        bones[start + k] = influences[k]?.[0] ?? 0;
        weights[start + k] = (influences[k]?.[1] ?? 0) / total;
      }
  }
}

// The fitted tee was cut from a body shell. Bridge the centre of the
// chest and roll its shading across the fabric instead of tracing muscles.
function jersey(p, n, female) {
  const scale = female ? 1 : 7 / 6;
  for (let k = 0; k < p.length; k += 3) {
    const x = p[k] / scale,
      y = p[k + 1] / scale,
      z = p[k + 2] / scale,
      side = Math.abs(x);
    if (z <= 0.006 || side >= 0.175 || y <= 0.895 || y >= 1.235) continue;
    const span = smooth(0.171, 0.092, side) * smooth(0.014, 0.075, z) *
      smooth(0.895, 1.046, y) * smooth(1.235, 1.135, y);
    const depth = (female ? 0.133 : 0.113) - 1.63 * x * x + 0.1 * (y - 1.106);
    p[k + 2] += scale * span * Math.max(0, Math.min(0.021, depth - z));
    const blend = 0.75 * smooth(0.175, 0.105, side) * smooth(0.006, 0.056, z) *
      smooth(0.937, 1.044, y) * smooth(1.213, 1.129, y);
    n[k] += blend * (-3.8 * x - n[k]);
    n[k + 1] += blend * (0.014 - n[k + 1]);
    n[k + 2] += blend * (-1 - n[k + 2]);
    const len = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1;
    for (let j = k; j < k + 3; j++) n[j] /= len;
  }
}

function toe(p, female) {
  for (let k = 0; k < p.length; k += 3) {
    const x = p[k],
      t = 0.003 * smooth(0.061, 0.036, p[k + 1]) * smooth(-0.02, 0.043, p[k + 2]);
    p[k] += Math.sign(x) * t * smooth(female ? 0.079 : 0.104, female ? 0.101 : 0.136, Math.abs(x));
    p[k + 1] -= t;
  }
}

export function finishCut(sex, id, g) {
  const female = sex === "F";
  switch (id) {
    case "Tops-Initial_1001":
      closeArmholes(g);
      return jersey(g.POSITION, g.NORMAL, female);
    case "Tops-030":
    case "Tops-009":
      return cuffs(g.POSITION, female, id === "Tops-009");
    case "Socks-Initial_1001":
      return toe(g.POSITION, female);
  }
}
