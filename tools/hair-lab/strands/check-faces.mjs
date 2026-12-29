import { vec } from "../salon/comb.mjs";
import assert from "node:assert/strict";

// A rail that doubles back makes a locally reversed triangle. A vertex
// normal test can miss this because the normals are deliberately combed.
// Use the front row's geometric cross product and the guide's face instead.
export function checkFaces(h) {
  let inspected = 0;
  const p = vec(),
    a = vec(),
    b = vec();
  for (const [name, stroke] of h.strokes) {
    const { n, m, back } = stroke.section.el;
    for (let j = 0; j < n; j++) {
      const out = stroke.guide.at((j + 0.5) / n).n;
      out.x *= stroke.opt.mirror;
      for (let f = 0; f < 2 * m; f++) {
        const k = stroke.start + 6 * j * (m + back) + 3 * f;
        p.fromArray(h.pos, h.faces[k] * 3);
        a.fromArray(h.pos, h.faces[k + 1] * 3).sub(p);
        b.fromArray(h.pos, h.faces[k + 2] * 3).sub(p);
        assert.ok(a.cross(b).dot(out) > 0, "Reversed face on " + name + " at row " + j);
        inspected++;
      }
    }
  }
  return inspected;
}
