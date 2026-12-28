// Authoring-only depth pass. Lay a strand on the existing haircut,
// then leave the authored tip free. Sample the triangles before outfit
// fitting and export. No raycasts or runtime constraints on the avatar.
import { clamp, vec, ease, path } from "../salon/comb.mjs";

// Signed distance from p to the *outermost* hit along n, limited to the
// local bundle. Möller–Trumbore is two-sided here, including seam edges.
export function cast(p, n, positions, indices, limit) {
  let best = -Infinity;
  const { x: dx, y: dy, z: dz } = n;
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i],
      b = 3 * indices[i + 1],
      c = 3 * indices[i + 2];
    const x = positions[a],
      y = positions[a + 1],
      z = positions[a + 2];
    const sx = p.x - x,
      sy = p.y - y,
      sz = p.z - z;
    const ax = positions[b] - x,
      ay = positions[b + 1] - y,
      az = positions[b + 2] - z;
    const bx = positions[c] - x,
      by = positions[c + 1] - y,
      bz = positions[c + 2] - z;
    const hx = dy * bz - dz * by,
      hy = dz * bx - dx * bz,
      hz = dx * by - dy * bx;
    const det = ax * hx + ay * hy + az * hz;
    if (Math.abs(det) < 1e-9) continue;
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < -0.00001 || u > 1.00001) continue;
    const qx = sy * az - sz * ay,
      qy = sz * ax - sx * az,
      qz = sx * ay - sy * ax;
    const v = (dx * qx + dy * qy + dz * qz) / det;
    if (v < -0.00001 || u + v > 1.00001) continue;
    const t = (bx * qx + by * qy + bz * qz) / det;
    if (t > best && Math.abs(t) <= limit) best = t;
  }
  return best;
}

export function seatedKeys(h, original, { mirror = 1, n, rate, seat }) {
  const {
    axis,
    limit = 36,
    clearance = 0.74,
    amount = 1,
    start = 0,
    full = 0.105,
    release = 0.872,
    free = 1,
  } = seat;
  const count = Math.max(n, original.keys.length);
  const samples = [];
  const spline = path(original.keys, { rate });
  for (let i = 0; i <= count; i++) {
    const v = i / count;
    const { p, n: normal, height, width, across } = original.at(v);
    const direction = (axis ? vec(...axis) : normal.clone()).normalize();
    const view = direction.clone();
    view.x *= mirror;
    let hit = -Infinity;
    for (const side of [0, -0.438, 0.438]) {
      const q = p.clone().addScaledVector(across, width * side);
      q.x *= mirror;
      hit = Math.max(hit, cast(q, view, h.pos, h.faces, limit) - height * Math.abs(side) * 0.29);
    }
    const offset = Number.isFinite(hit) ? hit + height * clearance : 0;
    samples.push({ p, v, width, height, direction, offset });
  }
  // A light maximum filter avoids dipping sharply at a seam between two
  // underlying locks. Smooth the displacement only, never the master curl.
  const smooth = samples.map(({ offset }, i) =>
    Math.max(offset, 0.5 * (samples[Math.max(0, i - 1)].offset + samples[Math.min(i + 1, count)].offset)),
  );
  return samples.map(({ p, v, width, height, direction }, i) => {
    const w = ease(start, full, v) * ease(free, release, v);
    const slide = (smooth[Math.max(0, i - 1)] + smooth[Math.min(count, i + 1)] + 2 * smooth[i]) * 0.25;
    p.addScaledVector(direction, w * amount * clamp(slide, -limit, limit));
    return [...p.toArray(), width, height, spline(v)[5]];
  });
}
