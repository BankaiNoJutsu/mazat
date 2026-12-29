import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { ease, vec } from "../salon/comb.mjs";

// Transfer the wardrobe solver's contact to the whole fall. Sampling each
// edge independently can crease a wide lock and let the lining switch
// places with the outer face. One displacement per point in the frontal
// plane keeps depth order; the normal follows the Jacobian of that warp.
export function combFall(rig, guide, pos, norm, filter) {
  const { scale, delta, layer, surface } = scalpFrame(rig);
  if (layer) return; // Keep the hood, mantle and ruck's preset tuck intact.
  const chosen = guide.parts.filter(filter);
  // The short setting on Long Bunches ends near the elbows. Its outer
  // panels deliberately use the head volume slider. Include their nearest
  // garment sample even when the shirt solver only moved the inner core.
  const skirt = guide.recipe.finish === "bunches" ? surface() : null;
  const v = [];
  for (const p of chosen) {
    for (let i = p.start; i < p.start + p.stride * p.length; i += 3) {
      const x = 1000 * guide.pos[i],
        y = 1000 * guide.pos[i + 1],
        z = 1000 * guide.pos[i + 2];
      const dz = z - (1000 * (pos[i + 2] - delta[2])) / scale;
      let need = 0;
      if (skirt && y < 1431) {
        const at = skirt.index(x, y);
        if (at >= 0)
          for (let a = -1; a <= 1; a++)
            for (let b = -1; b <= 1; b++) {
              const d = skirt.aft[at + a + b * skirt.width];
              if (Number.isFinite(d)) need = Math.max(need, z - d + 10 - a * a - b * b);
            }
      }
      if (y < 1600) v.push([i, x, y, z, Math.max(need, dz)]);
    }
  }
  if (v.length === 0) return;
  const lo = Math.floor(Math.min(...v.map((p) => p[2])) / 18) - 8;
  const hi = Math.ceil(1600 / 18) + 8;
  const table = new Map();
  for (const [, x, y, , d] of v) {
    if (d < 1) continue;
    const a = Math.round(Math.abs(x) / 10),
      b = Math.round(y / 14);
    const k = a * 1000 + b;
    const cur = table.get(k);
    if (!cur || d > cur[2]) table.set(k, [Math.abs(x), y, d]);
  }
  if (!table.size) return;
  const cells = [...table.values()];
  const field = Array.from({ length: 23 }, (_, i) =>
    Array.from({ length: hi - lo }, (_, j) => {
      const x = i * 13,
        y = (j + lo) * 18;
      let c = 0;
      for (const [a, b, w] of cells)
        c = Math.max(c, w * Math.exp(-0.5 * ((x - a) ** 2 / 38 ** 2 + (y - b) ** 2 / (y > b ? 59 : 103) ** 2)));
      return c;
    }),
  );
  const kernel = (t) => [(1 - t) ** 3, 4 - 6 * t * t + 3 * t ** 3, 1 + 3 * t + 3 * t * t - 3 * t ** 3, t ** 3];
  function shift(x, y) {
    const a = Math.min(20, Math.abs(x) / 13),
      b = y / 18 - lo;
    const ix = Math.floor(a),
      iy = Math.floor(b);
    const d = kernel(a - ix),
      e = kernel(b - iy);
    let total = 0;
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) total += d[i] * e[j] * field[Math.abs(ix + i - 1)][iy + j - 1];
    return (total / 36) * ease(1594, 1460, y) * 1.042;
  }
  const n = vec();
  for (const [i, x, y, z] of v) {
    const dx = (shift(x + 1, y) - shift(x - 1, y)) * 0.5,
      dy = (shift(x, y + 1) - shift(x, y - 1)) * 0.5;
    pos[i + 2] = delta[2] + scale * (z - shift(x, y)) * 0.001;
    n.fromArray(guide.normal, i);
    n.set(n.x + dx * n.z, n.y + dy * n.z, n.z)
      .normalize()
      .toArray(norm, i);
  }
}
