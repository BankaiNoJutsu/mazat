// Verify controls on the actual hair drafts. No renderer or saved exports
// required. The extra front-face coverage is checked in planes/test.mjs.
import assert from "node:assert/strict";
import { check, ink, where } from "./ink.mjs";
import { join, attach } from "./join.mjs";
import { cut } from "../planes/design.mjs";
import { details } from "../strands/experiments.mjs";
import { vec } from "../salon/comb.mjs";

function bench(key, params, edits) {
  const { h, recipe } = cut(key, params, edits);
  const g = h.finish();
  g.recipe = recipe;
  for (const p of g.parts) p.sweep = () => [120, 220, 0, 0.5, 0.3];
  return { g, h };
}
function surface(g, p, i, j) {
  const off = p.start + j * p.stride + i * 3;
  const u = i <= p.m ? i / p.m : 1 - (i - p.m) / p.back;
  const [x, y, z] = vec().fromArray(g.pos, off).multiplyScalar(1000).toArray();
  return p.sweep(x, y, z, 0, 0, u, j / p.n, i > p.m);
}

function test(key, options) {
  const { g, h } = bench(key, {}, options);
  const a = g.pos.slice(),
    normal = g.normal.slice();
  ink(g);
  const pairs = attach(g, h.strokes);
  assert.equal(pairs.length, Array.from(h.strokes.values()).filter((s) => s.parent).length);
  assert.ok(pairs.every((p) => p.hits > 0));
  assert.deepEqual(g.pos, a);
  let count = 0;
  for (const p of g.parts) {
    for (let j = 0; j <= p.n; j++) {
      for (let i = 0; i <= p.m + p.back; i++) {
        const off = p.start + j * p.stride + i * 3;
        const n = vec().fromArray(g.normal, off),
          old = vec().fromArray(normal, off);
        assert.ok(n.dot(old) > 0.64 && Math.abs(n.length() - 1) < 0.001, p.name + " invalid normal");
        if (i === 0 || i >= p.m) assert.deepEqual(n, old, "Stroke moved a seam on " + p.name);
        const row = surface(g, p, i, j);
        assert.ok(row.every(Number.isFinite) && row[0] >= 0 && row[0] <= 255, p.name + " has invalid paint");
        assert.equal(row[1], 220, "changed outline");
        assert.equal(row[4], 0.3, "changed accent");
        count++;
      }
    }
  }
  return count;
}
for (const [key, detail] of Object.entries(details)) {
  const focus = detail.lock.parent;
  let samples = test(key);
  samples += test(key, { [focus]: { twist: 22, trim: 0.12, width: 0.818 } });
  samples += test(key, { [focus]: { twist: -24, width: 1.174, depth: 0.81 } });
  console.log(key, samples, "paint samples");
}
const label = "silk curl 1",
  at = 0.447;
const handle = where("layers", label, at);
assert.ok(handle.across > 0.235 && handle.across < 0.29);
assert.equal(where("layers", label, 0), null);
assert.ok(where("layers", "part petal", at).across > 0.7, "Reversed side");
for (const e of [
  {},
  { at, pressure: 2 },
  { at, across: 1.02 },
  { at: Infinity, across: 0.1 },
  { at, shadow: 0.35 },
  { at, across: 0.1, span: 0 },
])
  assert.throws(() => check("layers", label, e));
assert.throws(() => check("layers", "missing", { at, pressure: 1 }));
const { g: left } = bench("layers"),
  { g: right } = bench("layers");
ink(left);
ink(right, { [label]: { at, across: 0.43, span: 0.15 } });
assert.deepEqual(left.normal, right.normal);
for (const id of [label, "silk curl -1"]) {
  const pair = [left, right].map((g) => g.parts.find((p) => p.name === id));
  const sample = (p, t) => p.sweep(75, 1495, 108, 0, 0, 0.374, t, false);
  for (const t of [0.19, 0.286, 0.61, 0.739]) assert.deepEqual(...pair.map((p) => sample(p, t)));
  if (id === label) assert.notDeepEqual(...pair.map((p) => sample(p, at)));
  else assert.deepEqual(...pair.map((p) => sample(p, at)));
}
const first = left.parts[1];
assert.throws(() => join(left, first, first));
for (const params of [
  { from: 0.89, to: 0.5 },
  { reach: 0.53 },
  { reach: Infinity },
  { edge: 1 },
  { edge: -1 },
  { strength: NaN },
])
  assert.throws(() => join(left, first, left.parts[2], params));
assert.equal(where("layers", label, ".46"), null);
console.log("Crease edits stay on their own lock and inside their span.");
