import { fade } from "./base/curves.js";
import { Quaternion, Vector3 } from "three";

// A bob or short tail should come to rest on the shoulder, not shoot
// backwards like a long curtain. Read the upper envelope of the fitted
// garment and let the last rings of the lock sit above it. A genuinely
// high collar wraps the nape, so cap the compression above the jaw.
export function seatTips(mesh, frame, joints, weights) {
  if (frame.layer) return;
  const { pos: p, normal: n } = mesh;
  const affected = [];
  for (const part of mesh.parts) {
    const { start, length, stride, ink } = part;
    if (ink?.static || part.name.startsWith("nape ")) continue;
    const end = start + length * stride;
    let low = Infinity;
    for (let i = start + 1; i < end; i += 3) low = Math.min(low, 1000 * p[i]);
    if (low < 1318 || low > 1436) continue;
    affected.push({ start, end, stride, low });
  }
  if (!affected.length) return;
  const { fore, aft, index, step } = frame.surface();
  const cache = new Map();
  function height(x, z) {
    const ix = Math.round(x / step),
      iz = Math.round(z / step),
      key = ix * 512 + iz;
    if (cache.has(key)) return cache.get(key);
    const depth = iz * step;
    let h = 1290;
    for (let off = -4; off <= 4; off++) {
      const u = (ix + off) * step;
      // The neck runs up through the opening and is not a shoulder.
      for (let y = 1448; y > h; y -= step) {
        const j = index(u, y);
        if (j < 0 || fore[j] < aft[j]) continue;
        const dz = Math.max(0, depth - fore[j], aft[j] - depth);
        const penalty = 0.035 * (dz * dz + off * off * step * step);
        h = Math.max(h, y - penalty);
      }
    }
    cache.set(key, h);
    return h;
  }
  const begin = new Vector3(),
    finish = new Vector3(),
    dir = new Vector3(),
    rot = new Quaternion();
  for (const { start, end, stride, low } of affected) {
    let lift = 0;
    for (let i = start; i < end; i += 3) {
      const y = 1000 * p[i + 1];
      if (y >= 1448) continue;
      const x = p[i] * 1000,
        z = p[i + 2] * 1000;
      const room = height(x, z) + 6 + fade(94, 137, Math.abs(x)) * 5 - y;
      lift = Math.max(lift, room * fade(1470, 1432, y));
    }
    if (!lift) continue;
    // A single monotonic arc keeps overlapping rings in order. A small
    // share of the neck follows the tips during head turns and nods.
    const stop = Math.min(1516, low + 136);
    lift = Math.min(lift, 0.43 * (stop - low));
    const old = p.subarray(start, end).slice();
    for (let i = start; i < end; i += 3) {
      const y = p[i + 1] * 1000,
        t = fade(stop, low, y);
      if (!t) continue;
      p[i + 1] += 0.001 * t * lift;
      const k = (i / 3) * 4;
      if (weights[k] === 1 && joints[k] === frame.joint && frame.chain[1] >= 0) {
        const a = t * fade(0, 20, lift) * 0.54;
        weights[k] = 1 - a;
        weights[k + 1] = a;
        joints[k + 1] = frame.chain[1];
      }
    }
    for (let i = start; i < end; i += stride) {
      const a = Math.max(start, i - stride),
        b = Math.min(end - stride, i + stride);
      if (p[b + 1] * 1000 > stop && p[a + 1] * 1000 > stop) continue;
      begin.fromArray(old, b - start).sub(dir.fromArray(old, a - start));
      finish.fromArray(p, b).sub(dir.fromArray(p, a));
      if (Math.min(begin.lengthSq(), finish.lengthSq()) < 1e-10) continue;
      rot.setFromUnitVectors(begin.normalize(), finish.normalize());
      for (let j = i; j < i + stride; j += 3) dir.fromArray(n, j).applyQuaternion(rot).normalize().toArray(n, j);
    }
  }
}
