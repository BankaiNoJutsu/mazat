import { earJoin } from "./earJoin.js";
import { crownGuide } from "./roots.js";
import { mix, atan2, abs, max, bell, ease, vec, unit } from "../shape.js";

// Read the comb in the rolling direction. At the forehead the roots
// lift in little opposing arcs. The bands closest to the knot start to
// straighten and fall behind the braid. No cross-hatching at the part.
export function partedRoll(h) {
  earJoin(h);
  const rows = [
    [
      [12, 138, 15, 114, 16, 95, 14, 78, 15, 66, 16, 48, 14, 27, 12, 16, 13, 5, 10, -12, 6, -23, 4, -37],
      0.982,
      1.13,
      1.36,
      1.02,
      0.04,
      0.643,
      0.993,
      0.761,
    ],
    [[15, 107, 12, 102, 4, 99, -16, 98, -48, 106, -67, 110], 0.852, 0.873, 1.21, 0.73, 0.12, 0.43, 0.936],
    [[15, 88, 7, 83, -6, 81, -28, 84, -54, 88, -80, 84], 0.512, 0.871, -1.09, 0.65, 0.227, 0.416, 0.61],
    [[14, 78, 1, 65, -20, 61, -49, 61, -71, 54, -91, 39], 0.809, 0.947, 1.21, 1, 0.296, 0.398],
    [[14, 77, -9, 69, -35, 67], 0.692, 0.584, -1.32, 0.734, 0.04, 0.23, 0.773],
    [[12, 46, -4, 32, -28, 28, -45, 28, -62, 26, -78, 21, -96, 5], 0.68, 0.831, -1.54, 0.73, 0.04, 0.39, 0.876],
    [[13, 26, 0, 14, -29, -3, -47, -9, -66, -18, -85, -36], 0.815, 0.968, -1.18, 0.826, 0.38, 0.492, 0.968],
    [[3, 14, -9, 6, -25, -1], 0.492, 0.679, 1.02, 0, 0, 0.43, 0.871],
    [[12, 4, 3, -11, -21, -32, -40, -51], 0.609, 0.875, 1.363, 0.71, 0.062, 0.323, 0.71],
    [[6, -21, -1, -31, -4, -46], 0.745, 0.75, 1.1, 0.691, 0.34, 0.274, 0.961],
    [[14, 117, 19, 112, 29, 111, 50, 120, 68, 123], 0.689, 0.774, -1.36, 0.651, 0.069, 0.367, 0.872],
    [[17, 96, 25, 90, 37, 90, 53, 95, 68, 96], 0.847, 0.885, -1.198, 0.823, 0.32, 0.326, 0.911],
    [[15, 76, 27, 63, 39, 61, 63, 63, 86, 52], 0.84, 0.967, -1.311, 1, 0.29, 0.385, 0.937],
    [[21, 52, 34, 41, 56, 39, 75, 34, 93, 23], 0.643, 0.86, 1.32, 0.796, 0.326, 0.38, 0.85],
    [[27, 46, 45, 34, 66, 31], 0.482, 0.73, -1.31, 0.07, 0, 0.43, 0.854],
    [[14, 33, 31, 18, 50, 15, 65, 10, 85, -1], 0.819, 0.981, -1.43, 0.964, 0.251, 0.461, 0.97],
    [[11, -5, 24, -17, 43, -23, 70, -37], 0.507, 0.75, 1.136, 0.76, 0.15, 0.41, 0.774],
  ];
  for (const p of h.parts) if (p.name === "silk pull") p.ink.disk = true;
  const chart = crownGuide(rows, { ink: 0.929, indent: 0.618, extent: 165 });
  const coord = (x, y, z) => [
    (x * 121) / Math.max(107, Math.hypot(x, y - 1552, z + 28)),
    112 * atan2(z + 28, y - 1552),
  ];
  h.crown.flow = (x, z) =>
    chart(...coord(x, 1552 + 123 * Math.sqrt(max(0, 1 - (x / 119) ** 2 - ((z + 28) / 133) ** 2)), z));
  // Blend into the local shading below the front wave. The hooks,
  // curl tips and the rope do not receive the shadow of the part.
  h.finishFlow = () => {
    for (const p of h.parts) {
      const { ink, name, start, stride, length, sweep } = p;
      if (
        ink.pivot ||
        /^(plait|high twist|inverted wisp|spring root|fine curl|little hook|long curl|curl inner|temple folding curl)/.test(
          name,
        )
      )
        continue;
      const weight = (x, y, z) => ease(1598, 1624, y) * ease(-112, -60, z) * ease(98, 67, abs(x));
      p.sweep = (x, y, z, val, edge) => {
        const [prev, line] = sweep?.(x, y, z, val, edge) ?? [val, edge];
        const q = weight(x, y, z);
        if (q < 0.002) return [prev, line];
        const [u, t] = coord(x, y, z);
        const pigment = chart(u, t).t;
        const v = 153 - 153 * (pigment + 0.029 * bell(u - 14, 8.4) + 0.017 * ease(60, 103, t));
        return [mix(prev, v, q), line * (1 - q)];
      };
      const P = h.pos,
        N = h.nor;
      for (let j = start; j < start + length * stride; j += 3) {
        const x = P[j],
          y = P[j + 1],
          z = P[j + 2],
          k = weight(x, y, z);
        if (!k) continue;
        const a = unit(x * 0.01, (y - 1554) * 0.0083, (z + 27) * 0.0082),
          n = vec(N[j], N[j + 1], N[j + 2]);
        n.lerp(a, k * 0.677 * ease(-0.53, 0.11, n.dot(a))).normalize();
        N[j] = n.x;
        N[j + 1] = n.y;
        N[j + 2] = n.z;
      }
    }
  };
}
