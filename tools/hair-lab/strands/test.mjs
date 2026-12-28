// Exercise the authoring tool independently of the browser gallery.
import { vec } from "../salon/comb.mjs";
import { draft, ranges } from "../salon/index.mjs";
import { details } from "./experiments.mjs";
import { bounds } from "./edit.mjs";
import assert from "node:assert/strict";

const points = (h, part) => h.pos.slice(part.start, part.start + part.stride * part.length);
// A rail that doubles back makes a locally reversed triangle. A vertex
// normal test can miss this because the normals are deliberately combed.
// Use the front row's geometric cross product and the guide's face instead.
let inspected = 0;
function checkFaces(h) {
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
}

let count = 0;
for (const [key, { lock }] of Object.entries(details)) {
  const { h: base } = draft(key),
    { h: rounded } = draft(key, {}, { rounded: true });
  assert.ok(base.faces.length < 90000);
  checkFaces(base);
  const knobs = Object.entries(ranges[key]);
  for (let corner = 0; corner < 2 ** knobs.length; corner++) {
    const controls = Object.fromEntries(knobs.map(([k, v], j) => [k, v[(corner >> j) & 1]]));
    checkFaces(draft(key, controls).h);
  }
  for (const [k, v] of details[key].probes) checkFaces(draft(key, { [k]: v }).h);
  for (const [name, stroke] of base.strokes) {
    const el = stroke.section.el;
    const last = el.start + el.length * el.stride;
    assert.equal(name, el.name);
    assert.ok(stroke.end > stroke.start && stroke.end <= base.faces.length);
    for (let i = stroke.start; i < stroke.end; i++) {
      const at = base.faces[i] * 3;
      assert.ok(at >= el.start && at < last, "Index leak in " + name);
    }
    for (let i = 0; i <= 32; i++) {
      const { p, t, across, n, width, height } = stroke.guide.at(i / 32);
      assert.ok(
        Number.isFinite(p.length() + across.length() + n.length()) && width > 0 && height > 0,
        "Bad section " + name,
      );
      assert.ok(Math.min(t.length(), across.length(), n.length()) > 0.99, "Unstable guide " + name);
    }
    if (stroke.parent) assert.ok(base.strokes.has(stroke.parent) && !rounded.strokes.has(name));
    count++;
  }
  const { parent, child } = lock;
  const master = base.strokes.get(parent);
  const section = master.section.el;
  assert.equal(base.strokes.get(child).parent, parent);
  assert.deepEqual(master.guide.keys, rounded.strokes.get(parent).guide.keys);
  const change = (edits) => draft(key, {}, { edits: { [parent]: edits } }).h;
  for (const [control, [lo, hi]] of Object.entries(bounds)) {
    assert.throws(() => change({ [control]: lo - 1 }), /between/);
    assert.throws(() => change({ [control]: hi + 1 }), /between/);
    const modified = change({ [control]: hi });
    assert.notDeepEqual(points(base, section), points(modified, section), control);
    assert.deepEqual(master.guide.keys[0], modified.strokes.get(parent).guide.keys[0], "Moved a root");
  }
  const extreme = (end) => Object.fromEntries(Object.entries(bounds).map(([k, a]) => [k, a[end]]));
  for (const which of [0, 1]) {
    const opt = extreme(which),
      revision = change(opt);
    checkFaces(revision);
    assert.equal(revision.faces.length, base.faces.length);
    assert.ok(revision.pos.every(Number.isFinite) && revision.nor.every(Number.isFinite));
    for (const p of base.parts) {
      const before = points(base, p),
        after = points(revision, p);
      const changed = [parent, child].includes(p.name);
      assert.equal(!before.every((v, i) => v === after[i]), changed, key + " leaked stroke " + p.name);
    }
  }
  assert.throws(() => draft(key, {}, { edits: { missing: {} } }), /Unknown lock/);
  assert.throws(() => change({ undeclared: 0.52 }), /Unknown lock edit/);
  assert.throws(() => change({ push: NaN }), /between/);
  assert.deepEqual(draft(key).h.pos, base.pos, "Nondeterministic draft");
  console.log(key, base.strokes.size, "strokes", "·", base.faces.length / 3, "triangles");
}
console.log(inspected, "front triangles checked, including cut limits and local edits.");
console.log(count, "strokes checked. Local edits only move the selected parent and its own tip.");
