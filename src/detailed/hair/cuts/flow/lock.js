import { ease, mix, lift } from "../../shape.js";
// Taper across a whole ring. Work around the centre of the actual guide
// so the fine point still follows the direction of the cheek. Inside
// and outside share endpoints. Keep the pre-existing normals at roots.
export function pointLock(h, p, options = {}) {
  const { n, m, stride, start, length } = p;
  const { reach = 4, swing = 0, tip = 0.15, roll = 0.68, accent = 0, slim = 0 } = options;
  const P = h.pos;
  for (let j = 0; j < length; j++) {
    const l = start + stride * j,
      r = l + 3 * m,
      v = j / n;
    const t = ease(roll, 1.033, v),
      f = ease(roll, 1, v);
    const factor = 1 - (1 - tip) * (0.27 * t + 0.73 * f) - slim * lift(v, 0.12, 0.328, 0.581, 0.799);
    const slide = swing * t,
      down = -reach * f;
    const x = (P[l] + P[r]) / 2,
      y = (P[l + 1] + P[r + 1]) / 2,
      z = (P[l + 2] + P[r + 2]) / 2;
    for (let k = l; k < l + stride; k += 3) {
      P[k] = x + (P[k] - x) * factor + slide;
      P[k + 1] = y + (P[k + 1] - y) * factor + down;
      P[k + 2] = z + (P[k + 2] - z) * mix(1, factor, 0.767) + accent * t;
    }
  }
}
