// Align paint at the overlapping parts of long locks without rigidly
// fastening them together. Use only the original four influences, and
// protect the silhouette by penalizing gradients of the weight *change*.
// The solver runs offline, once per cut. No runtime constraint or shader.
import { activities } from "../flow/activities.mjs";
import { difference } from "./travel.mjs";
import { ease } from "../salon/comb.mjs";
import assert from "node:assert/strict";

function delta(row, basis, out, sign, w = 1000) {
  const { bone, x, y, z } = row;
  for (let i = 0; i < basis.length; i++) {
    const b = basis[i][bone];
    out[3 * i] += sign * (x * b[0] + y * b[4] + z * b[8] + w * b[12]);
    out[3 * i + 1] += sign * (x * b[1] + y * b[5] + z * b[9] + w * b[13]);
    out[3 * i + 2] += sign * (x * b[2] + y * b[6] + z * b[10] + w * b[14]);
  }
}
function dot(a, b) {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}
function joins(rows, rules, basis, m, { gain, buried }) {
  let active = 0;
  for (const { points } of rows)
    for (const c of points) {
      const sides = [];
      for (const [s, list] of [
        [1, c.higher],
        [-1, c.lower],
      ])
        for (const [i, t] of list) if (t > 1e-6 && rules.has(i)) sides.push([s, rules.get(i), t]);
      if (!sides.length) continue;
      const residual = new Float64Array(3 * basis.length);
      for (const term of difference(c, m)) delta(term, basis, residual, 1, term.w);
      const gap = [0, 1, 2].map(
        (a) =>
          1000 *
          (c.higher.reduce((sum, [j, f]) => sum + f * m.pos[3 * j + a], 0) -
            c.lower.reduce((sum, [j, f]) => sum + f * m.pos[3 * j + a], 0)),
      );
      const k = (gain * (c.seen ? 1 : buried) * ease(0.002, 0.243, c.strength)) / basis.length;
      for (const [s, r, t] of sides) {
        const [x, y, z] = [0, 1, 2].map((a) => m.pos[3 * r.id + a] * 1000 + (s < 0 ? gap[a] : 0));
        for (const d of r.axes) {
          const grad = new Float64Array(residual.length);
          delta({ bone: d.bone, x, y, z }, basis, grad, t * s);
          delta({ bone: r.base, x, y, z }, basis, grad, -t * s);
          d.pairs.push({ residual, grad, k });
          d.scale += dot(grad, grad) * k;
        }
      }
      active++;
    }
  return active;
}
function neighbourhood(shape, m, parts, reach, limit, anchor) {
  const rules = new Map();
  for (const p of shape.parts) {
    if (!parts.has(p.name)) continue;
    const end = p.start / 3 + (p.length * p.stride) / 3;
    for (let id = p.start / 3; id < end; id++) {
      const off = 4 * id,
        h = m.pos[3 * id + 1] * 1000;
      const f = limit * ease(1010, 1125, h) * ease(1507, 1455, h);
      const j = [0, 1, 2, 3]
        .filter((i) => m.weights[off + i] > 0.00001)
        .sort((a, b) => m.weights[off + b] - m.weights[off + a])
        .map((i) => i + off);
      if (j.length <= 1 || f < 0.0001) continue;
      const main = j.shift(),
        base = m.joints[main];
      const axes = j.map((q) => ({ off: q, bone: m.joints[q], pairs: [], scale: 0 }));
      rules.set(id, {
        id,
        base,
        main,
        axes,
        limit: f,
        a: new Float64Array(m.doc.nodes.length),
        links: [],
        stiff: anchor,
      });
    }
  }
  const link = (i, j, w) => {
    const a = rules.get(i),
      b = rules.get(j);
    if (!a) return;
    a.stiff += w;
    if (b) a.links.push({ a: b.a, w });
  };
  for (const p of shape.parts) {
    if (!parts.has(p.name)) continue;
    const n = p.stride / 3;
    for (let v = 0; v < p.length; v++)
      for (let u = 0; u < n; u++) {
        const i = p.start / 3 + v * n + u;
        for (const j of [i - u + ((u + 1) % n), v < p.length - 1 ? i + n : null]) {
          if (j === null) continue;
          const distance = 1000 * Math.hypot(...[0, 1, 2].map((a) => m.pos[3 * i + a] - m.pos[3 * j + a]));
          const strength = (reach / Math.max(distance, 4)) ** 2;
          link(i, j, strength);
          link(j, i, strength);
        }
      }
  }
  return rules;
}
export function follow(shape, m, rows, takes, config = {}) {
  const options = { gain: 0.00072, anchor: 1, reach: 24, limit: 0.067, buried: 0.23, ...config };
  // Use a slow turn, walks and idle poses only. Entire fast moves
  // are left out so we can evaluate how the adjustment generalizes.
  const clips = takes.filter((t) => !t.clip || activities.includes(t.clip));
  assert.equal(clips.length, 1 + activities.length);
  const basis = clips.flatMap((t) => t.rows.filter((r, i) => i % 19 === 7).map((f) => f.a));
  const parts = new Set(rows.flatMap((row) => [row.over, row.lock]));
  const rules = neighbourhood(shape, m, parts, options.reach, options.limit, options.anchor);
  const n = joins(rows, rules, basis, m, options);
  const flat = [...rules.values()];
  let residual = 0,
    steps = 0;
  for (; steps < 96; steps++) {
    residual = 0;
    for (let j = 0; j < flat.length; j++) {
      const r = flat[steps % 2 ? flat.length - 1 - j : j],
        { a, stiff, base, main, limit } = r;
      for (const { off, bone, pairs, scale } of r.axes) {
        let cost = stiff * (a[bone] - a[base]);
        for (const b of r.links) cost -= b.w * (b.a[bone] - b.a[base]);
        for (const p of pairs) cost += p.k * dot(p.grad, p.residual);
        const v = -cost / (scale + 2 * stiff);
        // Trade a small weight between existing bones. Constrain both
        // weights before committing so the skin is always a simplex.
        const lo = Math.max(a[base] - limit, Math.max(-m.weights[off], -limit) - a[bone]);
        const hi = Math.min(a[base] + Math.min(limit, m.weights[main]), limit - a[bone]);
        const h = Math.min(hi, Math.max(lo, v));
        if (Math.abs(h) < 1e-10) continue;
        a[bone] += h;
        a[base] -= h;
        residual = Math.max(residual, Math.abs(h));
        for (const { grad, residual } of pairs)
          for (let i = 0; i < grad.length; i++) residual[i] += grad[i] * h;
      }
    }
    if (residual < 0.000003) break;
  }
  const weights = m.weights.slice();
  let max = 0;
  for (const r of flat)
    for (const off of [r.main, ...r.axes.map((p) => p.off)]) {
      const amount = r.a[m.joints[off]];
      max = Math.max(max, Math.abs(amount));
      weights[off] = Math.max(0, m.weights[off] + amount);
    }
  assert.ok(max <= options.limit + 1e-6);
  return { ...m, weights, detail: { n, steps, residual, max } };
}
