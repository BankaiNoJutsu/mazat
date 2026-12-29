// Hide the root of an underlayer beneath specific outer locks. All units are
// millimetres on the unscaled draft. Move the whole cross-section as one,
// including its lining, so the open tips and bevels are undisturbed.
import { vec, radial, clamp, ease } from "../salon/comb.mjs";
import { cast } from "./seat.mjs";
import { Quaternion } from "three";

export function tuck(
  h,
  {
    under,
    over,
    start = 0,
    full = 0.13,
    release = 0.404,
    free = 0.607,
    clearance = 1.45,
    maxMove = 8,
    blend = 1,
    reach = 16,
    direction = radial,
  },
) {
  const lower = h.parts.filter((p) => under(p.name)),
    upper = h.parts.filter((p) => over(p.name));
  if (!upper.length || !lower.length || lower.some((p) => upper.includes(p)))
    throw Error("Select two disjoint layers");
  if (!(
    0 <= start &&
    start < full &&
    full <= release &&
    release < free &&
    free <= 1 &&
    maxMove > 0 &&
    clearance >= 0 &&
    reach > 0 &&
    blend >= 0 &&
    blend <= 1
  ))
    throw Error("Invalid tuck envelope");
  const mask = new Uint8Array(h.pos.length / 3);
  for (const { start, stride, length } of upper) mask.fill(1, start / 3, (start + stride * length) / 3);
  const surface = h.faces.filter((i) => mask[i]);
  const rotation = new Quaternion(),
    n = vec();
  return lower.map((p) => {
    const { m, n: count, start: at, stride } = p;
    const vertex = (i, j) => vec().fromArray(h.pos, at + stride * j + i * 3);
    const mid = (j) => vertex(Math.floor(m * 0.5), j).lerp(vertex(Math.ceil(m * 0.5), j), 0.5);
    function row(j, shift) {
      const v = j / count,
        center = mid(j),
        axis = direction(center.clone()).normalize();
      const weight = ease(start, full, v) * ease(free, release, v);
      let depth = 0,
        breaches = 0;
      if (weight > 0)
        for (let i = 1; i < m; i++) {
          const a = vertex(i, j);
          if (shift) a.add(shift);
          const d = cast(a, direction(a.clone()).normalize(), h.pos, surface, reach);
          if (!Number.isFinite(d)) continue;
          const target = clamp(clearance - d, 0, maxMove);
          depth = Math.max(depth, target);
          if (d < 0 && weight > 0.999) breaches++;
        }
      return { axis, center, weight, depth, breaches };
    }
    const rows = Array.from({ length: count + 1 }, (_, j) => row(j));
    // Bridge a narrow opening where no ray hits the cover. Smooth out
    // the shape over five rings and preserve clearance at contact.
    const d = (i) => rows[clamp(i, 0, count)].depth;
    const moves = rows.map(({ axis, depth, weight }, j) => {
      const smooth = (d(j - 2) + 4 * d(j - 1) + 6 * depth + 4 * d(j + 1) + d(j + 2)) / 16;
      const press = clamp(Math.max(0.52 * depth + 0.48 * smooth, 1.18 * smooth), 0, maxMove);
      return axis.clone().multiplyScalar(-press * weight * blend);
    });
    // A shared ring translation can change the hit at a sloping edge.
    // Re-probe in place before committing. Correct only residual crossings
    // and blend them into adjacent rings, with a hard bound on the sum.
    for (let pass = 0; pass < 3; pass++) {
      const extra = moves.map((move, j) => {
        const next = row(j, move);
        return next.breaches ? next.depth : 0;
      });
      if (!extra.some(Boolean)) break;
      for (let j = 0; j <= count; j++) {
        const delta = Math.max(
          extra[j],
          (extra[j - 1] || 0) * 0.69,
          (extra[j + 1] || 0) * 0.69,
          (extra[j - 2] || 0) * 0.21,
          (extra[j + 2] || 0) * 0.21,
        );
        const { axis, weight } = rows[j];
        const room = Math.max(0, maxMove * weight * blend - moves[j].length());
        moves[j].addScaledVector(axis, -Math.min(delta * blend, room));
      }
    }
    const tangent = (j, adjusted) => {
      const i = Math.max(0, j - 1),
        k = Math.min(count, j + 1);
      const t = rows[k].center.clone().sub(rows[i].center);
      if (adjusted) t.add(moves[k]).sub(moves[i]);
      return t.normalize();
    };
    for (let j = 0; j <= count; j++) {
      const delta = moves[j];
      if (delta.lengthSq() < 1e-10) continue;
      rotation.setFromUnitVectors(tangent(j, false), tangent(j, true));
      for (let i = at + stride * j; i < at + stride * (j + 1); i += 3) {
        n.fromArray(h.pos, i).add(delta).toArray(h.pos, i);
        n.fromArray(h.nor, i).applyQuaternion(rotation).normalize().toArray(h.nor, i);
      }
    }
    return {
      name: p.name,
      before: rows.reduce((a, r) => a + r.breaches, 0),
      after: rows.reduce((a, r, j) => a + row(j).breaches, 0),
      mm: Math.max(...moves.map((v) => v.length())),
    };
  });
}
