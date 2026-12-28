import { ease, mix, lift, clamp, bell } from "../salon/comb.mjs";
// Each row is a starting meridian, three Bezier displacements along it,
// ink, width of the lower shadow in mm and depth of the adjoining face.
// Each side uses its own silhouette at the part. Piecewise cubics
// converge on the elastic, moving from the centre toward the sides.
export const ribs = [
  [
    [-322, 13, 11, -6, 0.356, 3, 0],
    [-268, 32, 34, 31, 0.84, 6, -0.015],
    [-224, 29, 59, 41, 1.21, 5, 0.031],
    [-178, 20, 51, 30, 1.06, 8, 0.015],
    [-111, 49, 40, 24, 0.94, 5, -0.006],
    [-35, -5, -23, -24, 0.81, 4, 0.003],
    [15, 8, -25, -39, 0.86, 3, 0],
    [76, 25, 20, 12, 0.57, 3, 0.006],
    [119, -2, -4, -3, 0.47, 3, 0],
  ],
  [
    [-322, 13, 11, -6, 0.352, 3, 0],
    [-249, 14, 31, 24, 0.82, 6, 0.035],
    [-202, 37, 63, 44, 1.03, 7, 0.013],
    [-143, 19, 42, 42, 1, 5, -0.011],
    [-78, 30, 25, 29, 0.88, 6, 0.009],
    [-42, 12, 15, 15, 0.68, 3, -0.009],
    [23, -3, -23, -24, 0.76, 3, 0.005],
    [64, 6, 16, 21, 0.64, 3, 0],
    [106, -4, 4, 7, 0.59, 4, 0],
  ],
];
// Follow each section's own starting point. Mapping every edge
// from the local tangent of the seam can fold a stroke back on itself.
export const period = 232 * Math.PI;
for (const row of ribs) {
  row.push(
    [149, -19, -10, 5, 0.778, 4, -0.005],
    [211, 24, 41, 38, 0.86, 4, 0.018],
    [274, 39, 49, 41, 0.41, 4, 0.011],
  );
  const [start, ...rest] = row[0];
  row.push([start + period, ...rest]);
}
export function edge(row, x, s, full = false) {
  const [y, a, b, c] = row,
    pivot = pivotMaps[+full].get(y);
  const u = clamp((x - pivot) / (s * 108 - pivot)),
    q = 1 - u;
  return y + 3 * u * q * (q * a + u * b) + c * u * u * u;
}
export const along = [
  // Side, panel, start, full, release, end, height from lower edge at start, middle, end, peak.
  [-1, 10, 0.286, 0.395, 0.56, 0.875, 0.098, 0.416, 0.28, 0.143],
  [1, 10, 0.232, 0.436, 0.586, 0.791, 0.282, 0.513, 0.76, 0.14],
  [-1, 4, 0.1, 0.29, 0.56, 0.895, 0.09, 0.57, 0.46, 0.127],
  [-1, 6, 0.18, 0.362, 0.45, 0.74, 0.91, 0.62, 0.72, 0.109],
  [-1, 3, 0.11, 0.32, 0.42, 0.71, 0.802, 0.616, 0.81, 0.086],
  [1, 3, 0.095, 0.32, 0.67, 0.806, 0.972, 0.585, 0.81, 0.128],
  [1, 5, 0.68, 0.76, 0.81, 0.91, 0.31, 0.41, 0.65, 0.091],
  [1, 6, 0.23, 0.405, 0.61, 0.91, 0.928, 0.749, 0.64, 0.154],
];
// The low edge on one side turns into the high edge on the other.
const elbows = [
  [-348, 0],
  [-274, 0],
  [-247, 0.5],
  [-224, 2.5],
  [-202, -4],
  [-178, 8.05],
  [-143, -6.03],
  [-111, 2.9],
  [-78, -3],
  [-42, -2.8],
  [-35, -1.7],
  [15, 2],
  [23, 1.75],
  [64, 0.8],
  [195, 0],
];
function path(v) {
  let j = 1;
  while (j < elbows.length - 1 && elbows[j][0] < v) j++;
  const [a, x] = elbows[j - 1],
    [b, y] = elbows[j];
  const u = clamp((v - a) / (b - a));
  const s = mix(u, ease(0, 1, u), 0.72);
  return [mix(x, y, s) + Math.sin((v - 45) * 0.107) * 0.64, (y - x) / (b - a), u];
}
// Independent crescents emerge on the surface, crossing some of the
// section lines. Each has exactly one continuous shadow underneath.
export const swept = [
  // side, first, last, base cubic, width, shadow weight
  [-1, 0.323, 0.979, -128, -61, -93, -131, 21, 0.75],
  [1, 0.121, 0.997, -177, -121, -98, -97, 32, 0.86],
  [-1, 0.285, 1.02, 5, 2, -25, -31, 33, 0.839],
  [1, 0.425, 1, 179, 163, 156, 161, 22, 0.691],
];
// Overwrite the lower color in the interior. Only soften the edges
// for antialiasing. At the tie all detail ends in the same shade.
export function drape(ink, u, v, s, d, trace) {
  for (let n = 0; n < swept.length; n++) {
    const [sign, start, end, y0, y1, y2, y3, w, a] = swept[n];
    if (s !== sign || u <= start || u >= end) continue;
    const r = (u - start) / (end - start),
      q = 1 - r;
    const y = y0 * q * q * q + 3 * r * q * (y1 * q + y2 * r) + y3 * r * r * r;
    const h = w * r * 4 * q;
    const f = lift(r, 0, 0.167, 0.76, 1);
    const lower = v - y,
      upper = y + h - v;
    const band = lower / h;
    const k = d * lower,
      dk = d * upper;
    const pen = 0.883 + 0.276 * f;
    const rim = 0.36 * bell(k, pen);
    const width = (1 + Math.cos(14 * r) * 0.3) * 4.7 * f;
    const shade = f * a * Math.max(rim, 0.21 * ease(-width - 0.43, -width + 0.59, k));
    if (lower < 0) {
      const t = ease(-width - 1.85, -width - 0.33, k) * f;
      ink = mix(ink, Math.max(shade, Math.min(0.31, ink)), t);
      continue;
    }
    if (upper < 0) continue;
    const facet = lift(band, 0.43, 0.469, 0.651 + 0.125 * r, 0.683 + 0.125 * r);
    const light = 0.074 * bell(band - 0.577, 0.26) + 0.079 * facet;
    const bottom = 0.162 * ease(0.35, 0.316, band) + 0.014 * ease(0.59, 0.33, band) - 0.013;
    const top = 0.123 * ease(3.7, 0.35, dk);
    const colour = mix(bottom - light, Math.max(rim, top), ease(0.09, 0.151, Math.max(rim, top)));
    const opacity = ease(0, 0.91, dk) * ease(-0.46, 0.23, k) * ease(0, 2.6, h);
    if (trace && opacity > 0.5) trace.fold = n + 1;
    ink = opacity === 1 ? colour : mix(ink, colour, opacity);
  }
  return ink;
}
export function partAt(v, full) {
  return path(v)[0] * (full ? 1 : 0.372) * lift(v, -308, -247, 69, 98);
}
const pivotMaps = [false, true].map(
  (full) => new Map(ribs.flat().map((row) => [row[0], partAt(row[0], full)])),
);
export function ridge(y, v, x, dist, full = false, trace) {
  const mid = lift(v, -292, -210, -45, 81);
  const [off, slope, segment] = path(v);
  const p = off * (full ? 1 : 0.372) * lift(v, -308, -247, 69, 98);
  const s = x < p ? -1 : 1,
    u = clamp((x - p) / (s * 108 - p)),
    side = Math.abs(x - p);
  const rows = ribs[s < 0 ? 0 : 1];
  let j = 1,
    lower = edge(rows[0], x, s, full),
    upper;
  if (v < lower) v += period;
  for (; j < rows.length; j++) {
    upper = edge(rows[j], x, s, full);
    if (v < upper || j === rows.length - 1) break;
    lower = upper;
  }
  const [low, top] = [rows[j - 1], rows[j]];
  const d = clamp(dist, 0.18, 1.13),
    height = (upper - lower) * d;
  const t = clamp((v - lower) / (upper - lower)),
    from = t * height,
    to = (1 - t) * height;
  if (trace) Object.assign(trace, { side: s, row: j, along: u, across: t, fold: null });
  const mass = lift(u, 0.107, 0.34, 0.695, 0.943);
  const offset = 0.5 + 0.5 * Math.cos(low[0] * 0.87 + u * 5.671);
  const weight = top[4] * (0.69 + 0.29 * offset + 0.35 * ease(0.238, 0.008, u) + 0.31 * ease(0.55, 0.84, u));
  const w = Math.min(
    0.35 * height,
    (full ? 1 : 0.67) * top[5] * (0.97 - 0.48 * Math.cos(u * 8.9 + j * 0.84 + s * 8 + 1.5)),
  );
  const ink = Math.max(0.409 * top[4] * bell(to, 1.21), 0.387 * low[4] * bell(from, 0.89));
  const pocket = weight * Math.max(0.102 * bell(to, 12), 0.223 * ease(w + 0.43, w - 0.59, to));
  const notch =
    0.159 * ease(19, 1, side) * lift(v, -308, -226, 79, 129) * ease(0.267, 0.048, Math.min(t, 1 - t));
  // The part changes the side that receives the shadow.
  const bend = lift(segment, 0, 0.37, 0.55, 1);
  const flow = clamp(2.25 * slope, -1, 1) * (full ? 1 : 0.49) * bend;
  const power = (0.75 + 0.215 * Math.abs(flow)) * ((0.68 + 0.32 * mid) * lift(v, -303, -260, 75, 122));
  const width = 1.46 + (1 + s * flow) * (full ? 1 + 3.1 * bend : 0.49 + 1.19 * bend);
  const seam = power * Math.max(0.407 * bell(side, 1.08), 0.181 * ease(width + 0.39, width - 0.54, side));
  const belt = 0.053 * ease(0.25, 0.03, t) + 0.034 * ease(0.641, 0.939, u);
  const glint = 0.111 * lift(t, 0.135, 0.181, 0.36 + 0.117 * offset, 0.38 + 0.136 * offset) * mass;
  const light = glint + 0.09 * bell(t - 0.4, 0.267) * ease(0, 0.21, u);
  let split = 0;
  for (const [sign, n, a, b, c, h, i, k, l, q] of along) {
    if (s !== sign || j !== n || u <= a || u >= h) continue;
    const r = (u - a) / (h - a),
      e = 1 - r;
    const f = lift(u, a, b, c, h);
    const delta = height * (t - (e * e * i + 2 * e * r * k + r * r * l));
    split = Math.max(
      split,
      f * q * (0.671 * bell(delta, 0.81) + 0.51 * lift(delta, -0.95, -0.21, 2.23 * f, 2.23 * f + 0.58)),
    );
  }
  const step = lift(u, 0.041, 0.291, 0.813, 0.956);
  const sideFace =
    lift(t, 0.003, 0.046, 0.102 + step * 0.067, 0.122 + step * 0.067) * (0.072 + 0.068 * offset);
  const band =
    lift(t, 0.677 + 0.088 * offset, 0.72 + 0.088 * offset, 0.91, 0.994) * ease(0.41, 0.97, u) * 0.104;
  // Only the strongest local edge survives at a junction.
  const s0 = Math.max(
    ink,
    pocket,
    notch,
    split * (full ? 1.4 : 0.98),
    seam,
    sideFace * (full ? 1 : 0.53),
    band * (full ? 1 : 0.263),
  );
  const depth = (low[6] + belt - light) * (full ? 1 : 0.714);
  const dye = 0.032 - 0.147 * bell(y - 1604, 87) + 0.121 * ease(1631, 1492, y) + 0.082 * ease(1551, 1446, y);
  const shade = mix(depth, s0 * (full ? 1 : 0.847), ease(0.001, 0.082, s0));
  const result = full ? drape(shade, u, v, s, d, trace) : shade;
  return dye + result * ease(0.973, 0.825, u) + 0.168 * ease(0.694, 0.94, u);
}
