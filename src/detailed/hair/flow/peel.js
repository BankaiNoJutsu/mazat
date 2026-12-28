import { diff, ease } from "./shape.js";
// A secondary section starts as a wedge drawn into an existing surface.
// Author its first row(s) directly in flow UV. Keep the buried end thin
// and borrow the parent's normal, then turn it free at the first bend.
export function peel(h, name, parent, seam, end, options) {
  const surface = h.data[parent];
  const keys = seam
    .map(([u, v, d, width, depth, turn = 0]) => {
      const p = surface.at(u, v, d),
        n = diff(surface.at(u, v, 1), surface.at(u, v)).normalize();
      return [...p.toArray(), width, depth, ...n.toArray(), turn];
    })
    .concat(end.map((a) => [...a.slice(0, 8), a[8] ?? 0]));
  const { ink } = options;
  const reach = options.reach ?? 0.41;
  const tuning = (v) => ease(0.085, reach, v);
  const metric = (k, v) => (typeof k === "function" ? k(v) : k);
  const brightening = ink.light;
  h.silk(name, keys, {
    ...options,
    flat: (v) => 1 - tuning(v) * (1 - (options.flat ?? 0.74)),
    edge: 0.61,
    ink: {
      ...ink,
      edge: (v) => tuning(v) * metric(ink.edge ?? 0.56, v),
      weight: (v) => tuning(v) * metric(ink.weight ?? 0.48, v),
      root: 0.046,
      contrast: 0.229,
      light: (u, v, h) => (brightening ? brightening(u, v, h) : 0) + 0.061 * (1 - tuning(v)),
    },
  });
}
