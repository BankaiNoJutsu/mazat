import { keepFour } from "../flow/anchor.mjs";
import assert from "node:assert/strict";
import { ease } from "../salon/comb.mjs";

// Move the painted contacts together without locking the silhouette.
// Solve for a *correction* to the spring weights. The difference of
// corrections along each edge is penalized, so the existing drape and
// the gradient from roots to tips stay intact away from the contact.
export function bind(guide, m, rows, { reach = 13, pressure = 32, amount = 1, unseen = 0.384 } = {}) {
  const skin = m.doc.skins[m.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const names = skin.joints.map((i) => m.doc.nodes[i].name);
  const head = names.indexOf("J_Bip_C_Head");
  const allowed = names.map((name, i) => i === head || /^Mazat_Hair_(Front|Nape|[RL]_Side)_/.test(name));
  const ids = allowed.flatMap((on, i) => (on ? [i] : []));
  assert.ok(head >= 0 && ids.length > 1);
  const n = ids.length;
  const rules = new Map();
  for (const p of guide.parts) {
    if (!rows.some((row) => p.name === row.over || p.name === row.lock)) continue;
    const stride = p.stride / 3;
    for (let j = 0; j < p.length; j++)
      for (let k = 0; k < stride; k++) {
        const i = p.start / 3 + j * stride + k;
        const base = new Float64Array(n),
          fixed = [];
        let total = 0;
        for (let off = 4 * i; off < 4 * i + 4; off++) {
          const joint = m.joints[off];
          if (!allowed[joint]) {
            if (m.weights[off] > 0) fixed.push([joint, m.weights[off]]);
            continue;
          }
          const w = m.weights[off];
          base[ids.indexOf(joint)] += w;
          total += w;
        }
        if (total < 0.885 || fixed.length > 2) continue;
        for (let a = 0; a < n; a++) base[a] /= total;
        const along = j / p.n;
        const stiff =
          1 + 18 * ease(0.982, 0.885, total) + 12 * ease(0.22, 0.042, along) + 7 * ease(0.83, 1, along);
        rules.set(i, {
          i,
          base,
          fixed,
          total,
          dx: new Float64Array(n),
          diag: stiff,
          to: new Map(),
          rhs: new Float64Array(n),
        });
      }
  }
  const across = (a, b, f) => a.to.set(b, (a.to.get(b) || 0) + f);
  for (const p of guide.parts) {
    const step = p.stride / 3;
    for (let row = 0; row < p.length; row++) {
      const k = p.start / 3 + step * row;
      for (let h = 0; h < step; h++) {
        const i = k + h;
        for (const j of [k + ((h + 1) % step), row + 1 < p.length ? i + step : null]) {
          if (j == null) continue;
          const a = rules.get(i),
            b = rules.get(j);
          if (!a && !b) continue;
          const d = 1000 * Math.hypot(...[0, 1, 2].map((t) => m.pos[3 * i + t] - m.pos[3 * j + t]));
          const weight = Math.min(36, (reach / Math.max(d, 2)) ** 2);
          if (a) a.diag += weight;
          if (b) b.diag += weight;
          if (a && b) {
            across(a, b, -weight);
            across(b, a, -weight);
          }
        }
      }
    }
  }
  for (const { points } of rows)
    for (const { higher, lower, seen, strength } of points) {
      const section = [...higher, ...lower.map(([i, w]) => [i, -w])].map(([i, w]) => [rules.get(i), w]);
      if (!section.every(([a]) => a)) continue;
      const f = pressure * (seen ? 1 : unseen) * (0.26 + 0.74 * ease(0.01, 0.233, strength));
      for (const [a, x] of section)
        for (const [b, y] of section) {
          const h = f * x * y;
          if (a === b) a.diag += h;
          else across(a, b, h);
          for (let j = 0; j < n; j++) a.rhs[j] -= h * b.base[j];
        }
    }
  const system = [...rules.values()].map((a) => ({ ...a, to: [...a.to] }));
  const v = new Float64Array(n);
  let steps = 0;
  for (; steps < 110; steps++) {
    let max = 0;
    const dir = steps % 2;
    for (let i = 0; i < system.length; i++) {
      const a = system[dir ? system.length - 1 - i : i];
      v.set(a.rhs);
      for (const [b, h] of a.to) for (let j = 0; j < n; j++) v[j] -= h * b.dx[j];
      for (let j = 0; j < n; j++) {
        const delta = v[j] / a.diag - a.dx[j];
        a.dx[j] += delta;
        max = Math.max(max, Math.abs(delta));
      }
    }
    if (max < 0.0000035) break;
  }
  const joints = m.joints.slice(),
    weights = m.weights.slice(),
    w = new Float64Array(names.length);
  let edited = 0;
  for (const { i, base, dx, fixed, total } of system) {
    if (!dx.some((t) => Math.abs(t) > 0.0002)) continue;
    w.fill(0);
    // Keep non-head weights intact. Only the remaining slots may be
    // shared between the head and the neighbouring hair springs.
    const ready = ids
      .map((bone, k) => [bone, Math.max(0, base[k] + amount * dx[k])])
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4 - fixed.length);
    const sum = ready.reduce((a, b) => a + b[1], 0);
    for (const [j, f] of ready) w[j] = (f * total) / sum;
    for (const [j, f] of fixed) w[j] = f;
    keepFour(w, joints, weights, i * 4);
    edited++;
  }
  return { ...m, joints, weights, edited, steps };
}
