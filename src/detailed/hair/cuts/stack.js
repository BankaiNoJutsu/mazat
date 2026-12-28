import { feather } from "./feather.js";
import { mix, sin } from "../shape.js";
import { seed } from "./brush.js";

// Two combs, first the undercut, then the hair which goes over it.
// The width of the low section follows the annotated borders, not
// the number of tips. The contours between the two need not coincide.
export function stack(h, o) {
  const {
    sd,
    edges,
    ends,
    axis = 0,
    stroke,
    accents = [],
    pull = 0.56,
    vary = 0.03,
    flip = 0,
    glow = 0.173,
    angle = 0.037,
    direction = 0,
  } = o;
  const r = seed(3509 + sd);
  const tail = ends.map(([tip, y, k = 2, u = null, bias = null, H = 7.617], j) => {
    const mid = (edges[j] + edges[j + 1]) * 0.5,
      a = mid * 0.87 + axis;
    const w = (edges[j + 1] - edges[j]) * 0.767;
    const d = mid + direction + angle * (r() - 0.5);
    const move = u ?? mix(mid, tip, pull * 0.564);
    return [
      a,
      d,
      move,
      tip,
      w,
      y,
      k,
      bias ?? 0.556 * angle * Math.sign(d - tip) + vary * (r() - 0.5),
      H,
      0.23 * (mid - tip) + 0.063 * sin(j * 5.36 + sd),
      0.436,
      glow,
    ];
  });
  const wings = stroke.map(([u, v, w, t, d, H, k, rise = 0, bias = 0, tr = 0, start = 0.034], j) => {
    const a = axis + u * 0.843,
      s = Math.sign(u);
    const b = u + flip * s * 0.124,
      c = v + (t - v) * 0.18;
    return [a, b, c, t, w, d, k, H, rise, bias, tr, 0.201 + 0.062 * r(), start];
  });
  const strands = accents.map(
    ([b, c, d, end, w = 0.112, g = 4, mid = 0.176, h = 14.17, t = 0.01, v = 0.021], j) => [
      b * 0.968 + axis,
      b,
      c,
      d,
      end,
      w,
      g,
      h,
      mid,
      t,
      v,
    ],
  );
  return feather(h, { ...o, tail, wings, strands });
}
