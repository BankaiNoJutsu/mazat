// Stylus paths live in the unrolled face of a lock. A mark can emerge
// from a crease, broaden once into a plane and finish at a blade point.
// It follows a guide edit and remains on the same surface during motion.
import { abs, ease, mix, clamp, lift, sin, PI } from "../salon/comb.mjs";

// Begin an accent as a point instead of a flat change across a whole
// lock. [start, first full width, leading edge, other edge, final width]
const inlays = {
  layers: {
    "part petal": [0.015, 0.553, 0.35, 0.766, 0.89],
    "inner turn -1": [0.121, 0.74, 0.756, 0.45, 0.86],
    "silver lip": [0.021, 0.49, 0.32, 0.52, 1.21],
    ripple: [0.008, 0.409, 0.68, 0.36, 0.636],
    "thread 1": [0.075, 0.616, 0.41, 0.27, 1.1],
  },
  tails: {
    "ribbon stripe 1": [0.015, 0.324, 0.638, 0.42, 0.871],
    "ribbon stripe -1": [0.011, 0.307, 0.624, 0.432, 0.903],
  },
};
export function stripe(cut, p) {
  const setup = inlays[cut]?.[p.name];
  if (!setup) return null;
  const [from, to, start, aim, width] = setup;
  return (r, v) => {
    const q = ease(from, to, v);
    const center = mix(start, 0.5, q) + (aim - 0.5) * sin(PI * q) * 0.46;
    const w = 0.5 * width * (0.6 * q + 0.4 * Math.sqrt(q)) * (1 - 0.18 * ease(0.73, 1, v));
    const alpha = ease(w + 0.032, w - 0.024, abs(r - center)) * ease(0, 0.026, q);
    return mix(0.188, 0.986, alpha);
  };
}
// Start / end down the lock, three signed distances across the face,
// dark-edge width in mm, strength. Reverse the width to flip the shadow.
const strokes = {
  curve: {
    "temple bevel 1": [0.211, 0.766, 0.05, 0.217, 0.205, 1.33, 0.245],
    "temple bevel -1": [0.248, 0.774, 0.039, 0.246, 0.218, 1.55, 0.239],
    "cheek crescent 1": [0.428, 0.928, 0.973, 0.828, 0.944, -1.15, 0.214],
    "cheek crescent -1": [0.435, 0.89, 0.947, 0.763, 0.959, -1.22, 0.209],
    "outer sweep 1": [0.295, 0.829, 0.142, 0.238, 0.163, 2.02, 0.214],
    "outer sweep -1": [0.217, 0.779, 0.118, 0.205, 0.191, 1.86, 0.241],
    "center veil": [0.167, 0.802, 0.923, 0.801, 0.943, -1.62, 0.253],
    "low petal": [0.218, 0.892, 0.221, 0.286, 0.031, 1.64, 0.261],
  },
  shag: {
    "leading sweep": [0.195, 0.809, 0.159, 0.259, 0.28, 1.53, 0.323],
    "upper sweep": [0.215, 0.87, 0.958, 0.819, 0.878, -1.42, 0.271],
    "brow hook": [0.183, 0.581, 0.145, 0.283, 0.223, 1.54, 0.35],
    "open sweep": [0.154, 0.915, 0.318, 0.222, 0.052, 2.26, 0.265],
    "wing -1": [0.312, 0.917, 0.083, 0.255, 0.179, 1.73, 0.298],
    "wing 1": [0.34, 0.816, 0.166, 0.291, 0.21, 1.72, 0.275],
    "outer leaf 1 0": [0.28, 0.899, 0.087, 0.275, 0.121, 1.57, 0.281],
    "outer leaf -1 1": [0.112, 0.788, 0.105, 0.337, 0.117, 1.46, 0.261],
    "outer leaf 1 2": [0.139, 0.699, 0.981, 0.839, 0.932, -1.32, 0.26],
    "rear part": [0.082, 0.635, 0.161, 0.231, 0.204, 1.89, 0.318],
  },
  layers: {
    "left sweep": [0.064, 0.81, 0.109, 0.256, 0.159, 1.54, 0.282],
    "line of part": [0.194, 0.779, 0.895, 0.862, 0.977, -1.27, 0.243],
    "part petal": [0.117, 0.973, 0.206, 0.304, 0.102, 1.09, 0.184],
    "wing near brow": [0.058, 0.765, 0.122, 0.28, 0.103, 1.53, 0.285],
    "silk curl -1": [0.25, 0.874, 0.074, 0.269, 0.212, 1.68, 0.282],
    "silk curl 1": [0.193, 0.947, 0.085, 0.268, 0.185, 1.63, 0.257],
    "temple curl 1": [0.077, 0.709, 0.117, 0.262, 0.24, 1.54, 0.249],
    "temple curl -1": [0.074, 0.767, 0.151, 0.266, 0.226, 1.78, 0.241],
    "mantle -1": [0.129, 0.681, 0.925, 0.845, 0.947, -2.35, 0.239],
    "mantle 1": [0.06, 0.551, 0.94, 0.822, 0.962, -2.15, 0.236],
    ripple: [0.067, 0.838, 0.058, 0.243, 0.154, 2.18, 0.201],
  },
  tails: {
    "left panel": [0.048, 0.867, 0.972, 0.824, 0.879, -1.37, 0.243],
    "center fall": [0.103, 0.826, 0.106, 0.299, 0.175, 1.66, 0.215],
    "cheek wing -1": [0.094, 0.914, 0.086, 0.243, 0.171, 2.64, 0.25],
    "cheek wing 1": [0.083, 0.864, 0.048, 0.275, 0.173, 2.45, 0.254],
    "high petal -1": [0.096, 0.738, 0.895, 0.797, 0.926, -1.48, 0.195],
    "high petal 1": [0.126, 0.762, 0.905, 0.808, 0.961, -1.44, 0.206],
    "ribbon arc 5 1": [0.097, 0.646, 0.956, 0.824, 0.931, -1.98, 0.24],
    "ribbon arc 5 -1": [0.061, 0.74, 0.946, 0.823, 0.944, -2.01, 0.237],
    "ribbon curl 1": [0.103, 0.859, 0.106, 0.23, 0.17, 2.36, 0.215],
    "ribbon curl -1": [0.152, 0.796, 0.141, 0.254, 0.192, 2.11, 0.208],
    "ribbon reprise 1": [0.113, 0.769, 0.083, 0.264, 0.152, 1.87, 0.224],
    "ribbon reprise -1": [0.121, 0.746, 0.124, 0.328, 0.163, 1.68, 0.218],
  },
};
export function validate(cut, parts) {
  const names = new Set(parts.map((p) => p.name));
  for (const k of [...Object.keys(strokes[cut]), ...Object.keys(inlays[cut] || {})]) {
    if (!names.has(k)) throw Error("Unknown finish section " + k);
  }
}
export function flick(cut, p) {
  const spec = strokes[cut]?.[p.name];
  if (!spec) return null;
  const [a, b, r0, r1, r2, width, strength] = spec;
  const taper = abs(width) / p.width;
  const dir = Math.sign(width);
  return (r, v) => {
    const t = clamp((v - a) / (b - a));
    if (t <= 0 || t >= 1) return 0;
    const x = mix(mix(r0, r1, t), mix(r1, r2, t), t);
    const q = sin(PI * t);
    const fade = lift(t, 0.001, 0.189, 0.723, 1);
    const w = 0.009 + taper * q * (1.26 - 0.531 * t);
    const k = dir * (x - r);
    const dark = ease(w + 0.009, 0.002, k < 0 ? -k : k * 0.75);
    const broad = lift(k, -0.45 * w, 0.21 * w, 1.59 * w, 4.27 * w);
    const gleam = lift(k, -2.52 * w, -1.68 * w, -1.25 * w, -0.44 * w);
    return strength * fade * (dark + 0.475 * broad - 0.377 * gleam);
  };
}
