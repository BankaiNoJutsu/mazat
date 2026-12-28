import { Quaternion, Vector3 } from "three";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { ease } from "../salon/comb.mjs";

// A long straight lock can carry a contact across many rows. Keep every
// baked shoulder clearance, then spread the push over the neighboring
// rings. Do this on the back train alone, leaving the fringe untouched.
export function carry(rig, guide, pos, normal) {
  const { scale, delta } = scalpFrame(rig);
  const axis = new Vector3(),
    q = new Quaternion();
  const before = pos.slice();
  for (const { ink, start, stride, length } of guide.parts) {
    if (!ink.drape || ink.region !== "back") continue;
    const rows = Array.from({ length }, (_, j) => {
      const i = start + j * stride;
      let y = 0,
        z = 0;
      for (let k = i; k < i + stride; k += 3) {
        y += guide.pos[k + 1];
        z += guide.pos[k + 2] - (pos[k + 2] - delta[2]) / scale;
      }
      return { i, y: (y * 3000) / stride, contact: Math.max(0, (z * 3000) / stride) };
    });
    for (const { i, y, contact } of rows) {
      if (y >= 1540) continue;
      let push = 0;
      for (const tip of rows) {
        const t = (y - tip.y) / (y > tip.y ? 94 : 136);
        push = Math.max(push, tip.contact * Math.exp(-0.5 * t * t));
      }
      const amt = Math.max(0, push * ease(1540, 1444, y) - contact);
      for (let j = i; j < i + stride; j += 3) pos[j + 2] -= scale * amt * 0.001;
    }
    const direction = (points, i) => {
      const v = new Vector3();
      const lo = Math.max(start, i - stride),
        hi = Math.min(start + stride * (length - 1), i + stride);
      for (let j = 0; j < stride; j += 3)
        v.add(axis.fromArray(points, hi + j)).sub(axis.fromArray(points, lo + j));
      return v.normalize();
    };
    for (const { i, y } of rows) {
      if (y > 1570) continue;
      q.setFromUnitVectors(direction(before, i), direction(pos, i));
      for (let j = i; j < i + stride; j += 3) axis.fromArray(normal, j).applyQuaternion(q).toArray(normal, j);
    }
  }
}
