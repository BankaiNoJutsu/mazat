// Artist controls have to hold at the ends as well as in the hero view.
import { cut } from "./design.mjs";
import { draft, ranges } from "../salon/index.mjs";
import { checkFaces } from "../strands/check-faces.mjs";
import { details } from "../strands/experiments.mjs";
import { dome, mapDome, restHit } from "../strands/dome.mjs";
import { combs, charts } from "./combs.mjs";
import { tuck } from "../strands/tuck.mjs";
import assert from "node:assert/strict";
let total = 0;
for (const key of Object.keys(details)) {
  const { h, recipe } = cut(key);
  const prev = draft(key).h;
  const art = dome(combs[key], charts[key]);
  let inspected = 0;
  function verify({ h: g, tucks }) {
    assert.ok(g.faces.length < 90000 && g.faces.length === h.faces.length);
    assert.ok(g.pos.every(Number.isFinite) && g.nor.every(Number.isFinite));
    for (const t of tucks) assert.equal(t.after, 0, "Underlayer escaping " + t.name);
    inspected += checkFaces(g);
  }
  verify(cut(key));
  assert.deepEqual(h.pos, cut(key).h.pos);
  for (const [name, { guide, section }] of h.strokes) {
    const original = prev.strokes.get(name);
    if (original && !original.parent)
      assert.deepEqual(
        guide.keys[0].slice(0, 3),
        original.guide.keys[0].slice(0, 3),
        "Unseated root " + name,
      );
    const { x, y, z } = guide.at(0.28).p;
    assert.ok(Number.isFinite(art(x, y, z)));
    const { start, stride, length } = section.el;
    assert.ok(start + (length - 1) * stride < h.pos.length);
  }
  const knobs = Object.entries(ranges[key]);
  for (let corner = 0; corner < 2 ** knobs.length; corner++)
    verify(cut(key, Object.fromEntries(knobs.map(([k, v], i) => [k, v[(corner >> i) & 1]]))));
  for (const [k, v] of details[key].probes) verify(cut(key, { [k]: v }));
  const parent = details[key].lock.parent;
  const refit = cut(key, {}, { [parent]: { trim: 0.056 } });
  verify(refit);
  assert.equal(refit.recipe.edits[parent].trim, 0.056);
  assert.notDeepEqual(h.strokes.get(parent).guide.keys, refit.h.strokes.get(parent).guide.keys);
  assert.throws(() => cut(key, {}, { missing: { trim: 0.1 } }), /Unknown lock/);
  assert.throws(() => cut(key, {}, { [parent]: { trim: -0.1 } }), /between/);
  assert.throws(() => tuck(h, { under: () => true, over: () => true }), /disjoint/);
  console.log(
    key,
    h.strokes.size,
    "custom sections",
    Object.keys(recipe.edits).length,
    "edits",
    h.faces.length / 3,
    "triangles",
    inspected,
    "front samples",
  );
  total += inspected;
}
assert.deepEqual(mapDome(0, 1668, -31), [0, 0]);
assert.deepEqual(
  restHit({ faces: [1, 0, 2], pos: [1, 2, 0, 3, 2, 0, 1, 4, 0] }, [0, 0, 1, 0, 0, 1], 0, 0.25, 0.5),
  [1.5, 3, 0],
);
console.log(total, "front triangle samples passed.");
