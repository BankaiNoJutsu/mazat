import { surface } from "../../../src/detailed/hair/cuts/shadeGroup.js";
import { clamp, ease, min, max } from "../salon/comb.mjs";

// Unroll the upper head about its pole instead of splitting it into
// front/back/side views. One path can now cross the top, sides and multiple
// separate UV islands. Offsets are in mm along a nominal 116 mm sphere.
// The forehead points toward +v on the paper, the nape toward -v.
export function mapDome(x, y, z) {
  x *= 1.068;
  z = (z + 31) * 0.942;
  const r = Math.hypot(x, z);
  const span = r > 1e-8 ? (116 * Math.atan2(r, y - 1552)) / r : 0;
  return [x * span, z * span];
}

export function dome(design, { span = 266, base = 1484 } = {}) {
  const field = surface([-span, -span, span, span], 2.75);
  for (const [dir, pressure, points] of design) {
    if (![1, -1].includes(dir) || !Number.isFinite(pressure) || points.length < 3)
      throw Error("Invalid crown stroke");
    const path = points.map(([x, y, w = 0, face = w * 3.1]) => {
      if (!Number.isFinite(x + y + w + face) || Math.hypot(x, y) > span - 2 || w < 0 || face < 0)
        throw Error("Invalid crown point");
      return [x, y, w, face];
    });
    field.fold(dir, path, 0.153 * pressure, 0.411 * pressure, 0.46);
  }
  return (x, y, z) => {
    const amount = ease(base, base + 60, y);
    if (!amount || (y < 1552 && x * x + (z + 31) ** 2 < 5500)) return 0;
    const [u, v] = mapDome(x, y, z);
    return amount * clamp(field.get(u, v), -0.4, 0.785);
  };
}

// A picked on-screen pixel can be transferred back into the neutral
// draft without undoing any animation, fit transforms or shape edits.
// Barycentric coordinates are invariant under the UV interpolation.
export function restHit(h, uv, k, x, y) {
  const [a, b, c] = h.faces.slice(3 * k, 3 * k + 3);
  const ox = uv[2 * a],
    oy = uv[2 * a + 1];
  const bx = uv[2 * b] - ox,
    by = uv[2 * b + 1] - oy,
    cx = uv[2 * c] - ox,
    cy = uv[2 * c + 1] - oy;
  const det = bx * cy - by * cx;
  if (Math.abs(det) < 1e-14) return null;
  const u = ((x - ox) * cy - (y - oy) * cx) / det,
    v = ((y - oy) * bx - (x - ox) * by) / det;
  if (min(1 - u - v, u, v) < -0.002 || max(1 - u - v, u, v) > 1.002) return null;
  return [0, 1, 2].map((i) => (1 - u - v) * h.pos[3 * a + i] + u * h.pos[3 * b + i] + v * h.pos[3 * c + i]);
}
