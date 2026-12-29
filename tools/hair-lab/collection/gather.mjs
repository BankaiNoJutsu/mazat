import { ease, bell, clamp, radial } from "../salon/comb.mjs";
// Folds converge at one fastening point. Vary the distance from the
// centre and break the smaller inlays before either end of the pull.
export function tieUp({ y0 = 1440, y1 = 1654, side = 1, pin = 0 } = {}) {
  const ridges = [
    [-1, 23, 0.99, -4, 0.142],
    [-1, 61, 0.88, 2, 0.058],
    [-1, 87, 0.76, -3, 0.157],
    [1, 14, 0.77, 1, 0.084],
    [1, 47, 1, -3, 0.064],
    [1, 76, 0.83, 2, 0.14],
    [1, 96, 0.54, 3, 0.245],
  ];
  function gather(x, y, z) {
    const t = clamp((y - y0) / (y1 - y0));
    const back = ease(-56, -116, z);
    if (!back) return [0, 0];
    const taper = 1 - 0.83 * ease(0.417, 1, t) - 0.525 * ease(0.48, -0.04, t);
    let a = 0,
      b = 0;
    for (const [s, w, str, offset, start] of ridges) {
      const wrap = t * (1 - t) * 4;
      const dx = s * side * (x - pin * ease(0.35, 1, t) - offset * wrap) - w * taper;
      const fade = back * ease(start - 0.087, start + 0.162, t) * ease(1.01, 0.9, t) * str;
      const width = 10 * taper + 1;
      const lip = dx / width;
      const crease = bell(lip, 0.59);
      a +=
        fade *
        (0.091 * crease +
          0.137 * ease(0.4, 0.12, Math.abs(lip + 0.136)) * ease(0.16, 0.43, t) -
          0.048 * bell(lip + 0.857, 0.819));
      b += fade * (-0.93 * crease + 0.987 * bell(lip + 0.92, 0.85));
    }
    return [a, b];
  }
  function warp(pt) {
    const d = gather(...pt.toArray())[1];
    if (d) pt.addScaledVector(radial(pt), d);
    return pt;
  }
  const pigment = (guide) => {
    for (const p of guide.parts)
      if (!p.ink.island && p.ink.region !== "tail" && p.ink.role !== "liner") {
        const under = p.sweep;
        p.sweep = (x, y, z, ...rest) => {
          const rgb = under(x, y, z, ...rest);
          rgb[0] = Math.max(26, rgb[0] - 154 * gather(x, y, z)[0]);
          return rgb;
        };
      }
  };
  return { warp, pigment };
}
