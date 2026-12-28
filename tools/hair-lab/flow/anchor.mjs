// Attach a split to a specific point of its fitted parent. This runs
// after the shoulder pass. No helper bones or animation callbacks.
import { Triangle } from "three";
import { vec, ease } from "../salon/comb.mjs";
import assert from "node:assert/strict";

// Use the real two triangles, not the bilinear surface of a twisted
// quad. Mirror the author's across coordinate with the parent.
function onFace(m, stroke, across, at) {
  const { m: cols, n, back, start, stride } = stroke.section.el;
  const u = (stroke.opt.mirror < 0 ? 1 - across : across) * cols,
    v = at * n;
  const col = Math.min(cols - 1, Math.floor(u)),
    row = Math.min(n - 1, Math.floor(v));
  const x = u - col,
    y = v - row,
    offset = stroke.start + 6 * (row * (cols + back) + col);
  const first = (start + row * stride) / 3 + col,
    step = stride / 3;
  const local = (id) => vec((id - first) % step, Math.floor((id - first) / step), 0);
  const uv = vec(x, y, 0);
  let bary, ids;
  for (let j = offset; j < offset + 6; j += 3) {
    ids = Array.from(m.h.faces.slice(j, j + 3));
    const tri = new Triangle(...ids.map(local));
    const b = tri.getBarycoord(uv, vec());
    if (b && b.toArray().every((f) => f >= -1e-7)) {
      bary = b.toArray();
      break;
    }
  }
  assert.ok(bary, "Unsupported face layout");
  const [a, b, c] = ids.map((k) => vec().fromArray(m.pos, 3 * k));
  const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  assert.ok(normal.lengthSq() > 0.95);
  const center = a.multiplyScalar(bary[0]).addScaledVector(b, bary[1]).addScaledVector(c, bary[2]);
  return { ids, bary, normal, center };
}

export function keepFour(w, joints, weights, off) {
  const used = [];
  for (let k = 0; k < w.length; k++) if (w[k] > 0.00001) used.push(k);
  used.sort((a, b) => w[b] - w[a]);
  const sum = used.slice(0, 4).reduce((s, i) => s + w[i], 0);
  assert.ok(sum > 0, "No weight on vertex " + off / 4);
  for (let i = 0; i < 4; i++) {
    const k = used[i];
    joints[off + i] = k ?? 0;
    weights[off + i] = k == null ? 0 : w[k] / sum;
  }
}

export function atRoot(m, label, { at, across, depth = 0.35, fade = 0.227 }) {
  assert.ok(
    at >= 0 && at <= 1 && across >= 0 && across <= 1 && depth >= 0 && depth <= 5 && fade > 0 && fade < 0.7,
    "Invalid split controls",
  );
  const stroke = m.h.strokes.get(label);
  const parent = m.h.strokes.get(stroke?.parent);
  assert.ok(parent && m.parts.some((p) => p.name === label), "Missing split " + label);
  const { pos, joints, weights } = m;
  const { ids, bary, normal, center } = onFace(m, parent, across, at);
  const { start, stride, n } = stroke.section.el;
  const shift = center.addScaledVector(normal, -depth / 1000);
  const base = vec();
  for (let k = start; k < start + stride; k += 3) base.add(vec().fromArray(pos, k));
  shift.sub(base.multiplyScalar(3 / stride));
  assert.ok(shift.length() < 0.018, "Attachment too far from " + label);
  // The first ring inherits its support's motion. The original weights
  // return immediately to preserve the longitudinal gradient. Only
  // the position offset is feathered down the length.
  const pin = new Float64Array(m.bones.length);
  for (const [i, id] of ids.entries())
    for (let j = id * 4; j < id * 4 + 4; j++) pin[joints[j]] += weights[j] * bary[i];
  for (let j = 0; j < n * fade; j++) {
    const a = ease(fade, 0, j / n);
    const row = start + j * stride;
    for (let k = row; k < row + stride; k += 3) {
      vec().fromArray(pos, k).addScaledVector(shift, a).toArray(pos, k);
      if (!j) keepFour(pin, joints, weights, 4 * (k / 3));
    }
  }
  return { label, mm: shift.length() * 1000 };
}
