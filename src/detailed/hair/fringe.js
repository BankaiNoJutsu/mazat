import { ease, mix } from "./shape.js";
import { geometric, liftNormals } from "../fit/warp.js";

// Author in millimetres on the fitted guide. A row sets the final tip
// offset (x, y, z), lateral bow, width multiplier and bevel at the end.
// The last group in each cut splits a second blade off an existing root.
// It borrows the donor's UV island, so custom dyes and ink still align.
const cuts = {
  "AllHair-246": {
    shape: {
      "shelter": [7, 2, 7, -6, 1.35, 0.16],
      "part petal": [8, -6, 7, -16, 1.59, -0.15],
      "line of part": [42, -17, 15, 0, 1.48, 0.27, [-21, -14, 4]],
      "under sweep": [8, -8, 4, 2, 1.04, -0.15],
      "left sweep": [9, -7, 4, -11, 0.94, -0.18],
      "silver lip": [9, -25, 4, 2, 0.88],
      "wing near brow": [8, -22, 4, 5, 0.92],
      "temple curl -1": [12, -9, 7, 1, 1.2],
      "temple curl 1": [-9, -20, 9, -2, 1.21],
    },
    split: {
      "part petal": [19, -10, 9, 0, 0.43, 0.25],
      "line of part": [58, 0, 13, 0, 1.01, 0.22, [-4, 3, 17]],
      "left sweep": [34, 2, 5, 8, 0.38, -0.32],
    },
  },
  "AllHair-244": {
    shape: {
      "fore 1": [9, -24, 9, 4, 1.18],
      "fore 2": [-16, -22, 1, -7, 0.86],
      "fore 3": [-23, 21, -3, 4, 1.02, -0.18],
      "fore 4": [-21, -12, 11, 6, 1.39, 0.32],
      "fore 5": [10, -13, 9, 6, 1.13, 0.31],
      "fore 6": [-4, -4, 6, 11, 1.18, 0.14],
      "fore 7": [-11, -18, 14, -8, 1.23, -0.15],
      "fore 8": [-18, -31, 19, 4, 1.4],
      "crescent -1": [20, 5, 19, 4, 1.35],
      "crescent 1": [-16, -2, 18, -5, 1.25],
    },
    split: {
      "fore 3": [-6, 3, 5, -6, 0.57, 0.4],
      "fore 4": [-10, -9, 18, 7, 0.47, -0.07],
      "fore 7": [-27, 1, 24, -9, 0.41, -0.29],
    },
  },
  "AllHair-229": {
    shape: {
      "fore 1": [-7, -29, 3, 3, 0.83],
      "fore 2": [-25, -21, 2, -5, 0.89, 0.37],
      "fore 3": [3, -12, 6, 10, 1.14, -0.48],
      "fore 4": [-12, -6, 10, -4, 1.16, 0.3],
      "fore 5": [-10, -10, 11, 2, 1.03, -0.25],
      "fore 8": [-15, -1, 12, -6, 1.41],
      "frame -1": [22, 1, 11, 11, 1.25],
      "frame 1": [-26, -31, 9, -8, 1.26],
      "lower lip -1": [19, -7, 20, 8, 1.2],
      "lower lip 1": [-14, -24, 16, -5, 1.3],
    },
    split: {
      "fore 3": [-16, 0, 5, -7, 0.42, 0.38],
      "fore 4": [-7, -10, 11, 7, 0.41, -0.19],
      "frame -1": [28, 25, 16, 14, 0.57, 0.28],
    },
  },
};

export const hasBangs = cut => Object.hasOwn(cuts, cut);

function shape(pos, part, [dx, dy, dz, arc, width, bevel = 0, rail], amount, split) {
  for (let j = 0; j < part.length; j++) {
    const t = j / part.n;
    const free = ease(0.28, 1, t), curl = 4 * free * (1 - free);
    const a = part.start + j * part.stride, b = a + part.stride;
    const center = (pos[a] + pos[a + part.m * 3]) / 2;
    const front = (pos[a + 2] + pos[a + part.m * 3 + 2]) / 2;
    const scale = split ? width : mix(1, width, amount * ease(0.34, 0.82, t));
    const tip = amount * free;
    let shift = (dx * tip + arc * amount * curl) / 1000;
    let drop = dy * tip / 1000;
    if (rail) {
      // Unroll the hook at the end of a swept fringe. A cubic spine
      // replaces its centre while the original cross-section twists.
      const u = ease(0.37, 1.07, t), v = 1 - u;
      const end = part.start + part.n * part.stride;
      const cx = (pos[end] + pos[end + part.m * 3]) / 2 + dx / 1000;
      const cy = (pos[end + 1] + pos[end + part.m * 3 + 1]) / 2 + dy / 1000;
      const mid = (pos[a + 1] + pos[a + part.m * 3 + 1]) / 2;
      const blend = amount * ease(0.32, 0.72, t);
      const path = (v ** 3 * rail[0] + 3 * v * v * u * rail[1] + 3 * v * u * u * rail[2]) / 1000 + u ** 3 * cx;
      shift = (path - center) * blend;
      drop = (mix(1.606, cy, (t - 0.35) / 0.65) - mid) * blend;
    }
    const rowHeight = (pos[a + 1] + pos[a + part.m * 3 + 1]) / 2;
    for (let k = a; k < b; k += 3) {
      const across = pos[k] - center;
      // Tuck the root of a new blade beneath its parent. Lift its ridge
      // over the parting before turning the very tip back toward the face.
      const lift = split ? 5 * curl - 6 * (1 - free) : 1.6 * curl;
      pos[k] = center + across * scale + shift;
      // Reorient the sections that used to turn sideways at the hook.
      // Keeping their old slope would fold the tip over its own ridge.
      if (rail) pos[k + 1] = mix(pos[k + 1], rowHeight, tip);
      pos[k + 1] += drop + bevel * across * tip;
      pos[k + 2] += (dz * tip + lift * amount - (split ? 7 * (1 - amount) : 0)) / 1000 +
        (pos[k + 2] - front) * (scale - 1) * 0.65;
    }
  }
}

// The caller supplies a private, resized instance. Never edit the cached
// guide or its shared UV and triangle streams in place. Fit, cover, shadow
// and spring binding all run on the new geometry, including its new tips.
export function sculptFringe(mesh, amount) {
  if (!amount || !hasBangs(mesh.id)) return false;
  const cut = cuts[mesh.id];
  const extra = mesh.parts.filter(p => Object.hasOwn(cut.split, p.name));
  const size = extra.reduce((sum, p) => sum + p.length * p.stride, mesh.pos.length);
  // The centre parting already ends in two fine points. Treat both
  // as slips to keep the strand pass from placing a flyaway across them.
  const groom = p => cut.shape[p.name]?.[6] ? { ...p, ink: { ...p.ink, role: "slip" } } : p;
  const index = Array.from(mesh.index), parts = mesh.parts.map(groom);
  const pos = new Float32Array(size), normal = new Float32Array(size), uv = new Float32Array(size / 3 * 2);
  pos.set(mesh.pos);
  normal.set(mesh.normal);
  uv.set(mesh.uv);
  let start = mesh.pos.length;
  for (const p of extra) {
    const end = p.start + p.stride * p.length;
    parts.push({ ...groom(p), name: p.name + " split", start });
    pos.set(mesh.pos.subarray(p.start, end), start);
    normal.set(mesh.normal.subarray(p.start, end), start);
    uv.set(mesh.uv.subarray(p.start / 3 * 2, end / 3 * 2), start / 3 * 2);
    const delta = (start - p.start) / 3;
    for (let k = 0; k < mesh.index.length; k += 3) {
      const v = mesh.index[k] * 3;
      if (v >= p.start && v < end)
        index.push(mesh.index[k] + delta, mesh.index[k + 1] + delta, mesh.index[k + 2] + delta);
    }
    start += end - p.start;
  }
  const before = geometric(pos, index);
  for (const p of mesh.parts) {
    if (Object.hasOwn(cut.shape, p.name)) shape(pos, p, cut.shape[p.name], amount, false);
  }
  for (const [i, p] of extra.entries())
    shape(pos, parts[mesh.parts.length + i], cut.split[p.name], amount, true);
  liftNormals(normal, normal, before, geometric(pos, index));
  Object.assign(mesh, { parts, pos, normal, uv, index: new Uint16Array(index) });
  return true;
}
