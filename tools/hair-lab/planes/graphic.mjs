import { dome } from "../strands/dome.mjs";
import { combs, charts } from "./combs.mjs";
import { ease, lift, bell, clamp, mix, sin, PI } from "../salon/comb.mjs";
import { ambient } from "../../../src/detailed/hair/base/visibility.js";
import { widthSampler } from "../../../src/detailed/hair/cuts/contourMap.js";
// Mark one narrow facet on a broad lock. The five dimensions correspond
// to onset, longest point, release, maximum width and pigment pressure.
// Negative width puts the fold on the opposite lip of that lock.
const tied = {
  "left panel": [0.22, 0.58, 0.886, -0.205, 0.76],
  "center fall": [0.14, 0.466, 0.943, 0.277, 0.81],
  "inside right": [0.301, 0.566, 0.874, 0.266, 0.99],
};
for (const s of [-1, 1]) {
  for (const [name, path] of Object.entries({
    "cheek wing": [0.19, 0.625, 0.952, 0.258, 0.987],
    "high petal": [0.173, 0.526, 0.868, -0.286, 0.94],
    "side bend": [0.294, 0.694, 0.926, -0.316, 0.834],
    "ribbon curl": [0.234, 0.491, 0.761, 0.24, 0.92],
    "ribbon reprise": [0.112, 0.576, 0.873, -0.274, 0.94],
    "ribbon arc 1": [0.187, 0.49, 0.91, 0.243, 0.913],
    "ribbon arc 2": [0.32, 0.654, 0.924, -0.256, 0.88],
    "ribbon arc 3": [0.116, 0.532, 0.819, 0.22, 0.986],
    "ribbon arc 5": [0.12, 0.344, 0.683, 0.278, 0.92],
  }))
    tied[name + " " + s] = path;
}
const design = {
  tails: tied,
  layers: {
    "part petal": [0.154, 0.509, 0.95, -0.219, 0.78],
    "under sweep": [0.247, 0.64, 0.942, 0.234, 0.84],
    "left sweep": [0.18, 0.511, 0.94, 0.245, 0.96],
    "silk curl 1": [0.282, 0.552, 0.865, 0.296, 0.98],
    "silk curl -1": [0.26, 0.506, 0.847, 0.29, 1],
    "temple curl 1": [0.317, 0.681, 0.891, -0.216, 0.97],
    "temple curl -1": [0.197, 0.618, 0.933, -0.214, 0.91],
    "spill 1": [0.132, 0.616, 0.854, 0.34, 0.79],
    "spill -1": [0.142, 0.586, 0.855, 0.312, 0.81],
    "mantle 1": [0.078, 0.531, 0.871, 0.303, 0.76],
    "mantle -1": [0.147, 0.422, 0.916, 0.238, 0.76],
    "train 1": [0.25, 0.428, 0.861, -0.254, 0.99],
    "train 3": [0.357, 0.632, 0.85, 0.315, 0.89],
    "train 4": [0.32, 0.486, 0.773, 0.331, 0.719],
    "train 6": [0.12, 0.445, 0.724, -0.245, 0.91],
    "train 8": [0.196, 0.424, 0.872, 0.264, 1],
  },
  curve: {
    "center veil": [0.18, 0.486, 0.91, -0.261, 0.69],
    "low petal": [0.11, 0.631, 0.94, 0.31, 0.81],
    "cheek crescent 1": [0.47, 0.665, 0.952, 0.292, 1.06],
    "cheek crescent -1": [0.39, 0.624, 0.927, 0.295, 0.96],
    "outer sweep 1": [0.126, 0.596, 0.95, -0.225, 0.77],
    "outer sweep -1": [0.27, 0.517, 0.862, -0.239, 0.84],
    "short return 1": [0.38, 0.577, 0.98, 0.321, 0.96],
    "short return -1": [0.46, 0.636, 0.92, 0.36, 0.83],
    "temple bevel 1": [0.22, 0.49, 0.88, 0.201, 0.86],
    "temple bevel -1": [0.27, 0.62, 0.932, 0.253, 0.76],
    "bob flank 1 1": [0.233, 0.478, 0.849, -0.27, 0.89],
    "bob flank -1 1": [0.275, 0.484, 0.927, -0.284, 0.93],
    "bob flank 1 3": [0.297, 0.541, 0.867, 0.211, 0.82],
    "bob flank -1 3": [0.33, 0.525, 0.81, 0.257, 0.81],
  },

  shag: {
    "leading sweep": [0.093, 0.476, 0.862, 0.274, 0.95],
    "upper sweep": [0.138, 0.554, 0.918, -0.208, 0.71],
    "brow hook": [0.177, 0.495, 0.881, 0.334, 1],
    "open sweep": [0.169, 0.476, 0.887, 0.264, 0.89],
    "brow shelf": [0.301, 0.596, 0.864, 0.3, 0.74],
    "inside arc": [0.29, 0.534, 0.871, -0.214, 0.79],
    "wing 1": [0.148, 0.417, 0.943, 0.28, 0.82],
    "wing -1": [0.148, 0.489, 0.928, 0.268, 0.97],
    "lower wing 1": [0.21, 0.632, 0.897, -0.34, 0.67],
    "scissor 1": [0.243, 0.501, 0.875, 0.256, 0.78],
    "scissor -1": [0.223, 0.509, 0.924, 0.256, 0.78],
    "outer leaf 1 0": [0.16, 0.572, 0.897, 0.332, 0.93],
    "outer leaf -1 1": [0.18, 0.545, 0.98, 0.391, 0.84],
    "outer leaf 1 2": [0.128, 0.414, 0.886, -0.275, 0.9],
    "outer leaf -1 2": [0.156, 0.515, 0.941, -0.24, 0.76],
    "nape diagonal": [0.229, 0.615, 0.858, 0.24, 0.72],
    "rear part": [0.042, 0.31, 0.804, 0.218, 0.96],
    "low keel": [0.12, 0.567, 0.98, 0.277, 0.79],
  },
};
function shape([a, b, c, width, pressure], w) {
  const flip = width < 0;
  const feather = clamp(0.54 / w, 0.008, 0.036);
  return (r, v) => {
    if (v <= a || v >= c) return 0;
    const f = v <= b ? (v - a) / (b - a) : (c - v) / (c - b);
    const k = f * (1.74 - 0.74 * f);
    const bend = lift(v, a, a + 0.14 * (b - a), c - 0.24 * (c - b), c);
    const at = flip ? 1 - r : r,
      t = (v - a) / (c - a);
    const lip = Math.abs(width) * (0.52 + 0.38 * k) - 0.034 * sin((2 * PI * (v - a)) / (c - a));
    const span = Math.abs(width) * (0.36 + 0.19 * t) * k * k;
    const x = at - lip;
    const taper = ease(-span - feather * 0.6, -span + feather * 0.9, x);

    const band = feather * (1.07 + 1.22 * k);
    const stroke = ease(-band * 1.1, -band * 0.47, x) * ease(band * 0.74, 0.166 * band, x);
    const plane = ease(feather, -feather, x);
    const glint = lift(x, 0.34 * band, band, 1.6 * band, 3.6 * band);
    return pressure * bend * Math.sqrt(k) * (0.192 * plane * taper + 0.324 * stroke - 0.057 * glint);
  };
}
export function graphic(guide, chart, strength = 1) {
  const key = guide.recipe.finish;
  const marks = design[key] || {};
  const field = combs[key] && dome(combs[key], charts[key]);
  const vis = ambient(guide, 35).blocked;
  for (const id of Object.keys(marks))
    if (!guide.parts.some((p) => p.name === id)) throw Error("No such face " + id);
  for (const p of guide.parts) {
    const { sweep, ink } = p;
    if (ink.island) continue;
    const cover = widthSampler(p, vis);
    const mark = marks[p.name] ? shape(marks[p.name], p.width) : null;
    const shock = key === "shag";
    const cap = ink.role === "root";
    const ground = ink.role === "liner";
    const lining = key === "curve" && /^bob flank .* [12]$/.test(p.name) ? Number(p.name.at(-1)) : 0;
    const narrow = ink.thin;
    const heavy = ink.facets && !narrow;
    const fall = ink.place === "back";
    const knot = key === "tails";
    const nape = knot && p.name.startsWith("nape wisp ");
    const gathered = knot && /^(ribbon|windward|pinstripe|collar)/.test(p.name);
    p.sweep = (x, y, z, t, w, u, v, under) => {
      const out = sweep(x, y, z, t, w, u, v, under);
      const r = ink.side < 0 ? 1 - u : u,
        occlusion = cover(u, v, under);
      const closed = ease(0.062, 0.361, occlusion);
      const crown = ease(1570, 1644, y);
      const root = ease(1571, 1645, y);
      const mid = ease(1634, 1518, y);
      const low = ease(1534, 1430, y);
      const tip = ease(0.74, 0.984, v);
      let depth = 0.06 - 0.097 * bell(y - 1600, 74) + 0.137 * mid + 0.081 * low;
      if (knot && cap) depth += 0.049 * ease(1524, 1448, y);
      if (knot) depth -= 0.109 * low + 0.149 * ease(1326, 1076, y);
      if (key === "layers") depth -= 0.097 * low + 0.177 * ease(1311, 1047, y);
      if (shock) depth -= 0.28 * ease(1613, 1485, y);
      if (lining && !under) {
        const exposed = lining === 1 ? 0.416 * ease(0.361, 0.817, v) : 0.116 * ease(0.513, 0.905, v);
        out[4] = Math.max(
          out[4],
          0.993 * ease(0.003, 0.038, exposed) * ease(exposed + 0.019, exposed - 0.017, r),
        );
      }
      const flow = chart(x, y, z);
      if ((!fall || key === "layers") && !gathered) {
        depth += flow * (field ? 0 : 1.64 + 0.4 * crown);
        if (field && !under && !narrow && p.name !== "tip at crown" && p.name !== "loop")
          depth += 1.23 * field(x, y, z) * (knot && cap ? ease(1432, 1476, y) : ease(1501, 1573, y));
      }
      const plain = depth;
      if (ground) depth += 0.199 * ease(1590, 1465, y);
      else if (!cap) {
        const pressure = (1 - root) * mix(0.38, 1, mid);
        const weight = (1 - root) * (0.52 + 0.48 * mid);
        depth += (0.068 * closed + 0.126 * ease(0.128, 0.451, occlusion)) * weight;
        if (under) depth += 0.241 * weight;
        else {
          if (mark)
            depth +=
              mark(r, v) *
              (0.808 + 0.192 * mid) *
              (0.86 + 0.14 * (1 - closed)) *
              (field && !fall && !gathered ? ease(1600, 1496, y) : 1);
          const v0 = mark ? 0.431 : narrow ? 0.33 : 0.209;
          const envelope = lift(v, v0, 0.62, 0.734, 0.99);
          const lip = mark ? 0.102 : 0.179;
          const k = ink.ridge || 0.24;
          depth +=
            pressure *
            (0.21 * ease(k * envelope + 0.029, k * envelope - 0.017, r) + 0.183 * ease(0.9, 0.999, r)) *
            envelope;
          depth += pressure * lip * (0.53 * ease(0.78, 0.985, r) + 0.53 * ease(0.21, 0.03, r));
          depth -=
            pressure *
            (heavy ? 0.077 : 0.022) *
            ease(k, k + 0.102, r) *
            ease(0.85, 0.681, r) *
            (1 - 0.5 * closed);
        }
        depth += tip * weight * 0.045;
      }
      if (nape) depth = mix(plain - 0.018, depth, ease(0.36, 0.72, v));
      const q = 1 - out[0] / 154;
      out[0] = 154 * (1 - clamp(mix(q, depth, mix(strength, 1, root)), -0.392, 0.89));
      return out;
    };
  }
}
