// Geometric comparison on the same animation frames, with no dependency
// on whether a camera happens to see the point of intersection.
import { rig, rest, posed } from "./measure.mjs";
import { activities, additional, windowOf } from "./activities.mjs";
import { draped, tester, crosses } from "./crossing.mjs";
import { stride } from "./stride.mjs";
import { folder } from "../render.mjs";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { Vector3 } from "three";
import assert from "node:assert/strict";

const vec = (...p) => new Vector3(...p);
const floor = [vec(0, 0, 0), vec(5, 0, 0), vec(0, 5, 0)];
const passing = [vec(1, 1, -1), vec(1, 1, 1), vec(2, 1, -1)];
assert.ok(crosses(...passing, ...floor));
assert.ok(crosses(...floor, ...passing));
assert.ok(!crosses(...passing, ...floor, { visible: () => false }));
assert.ok(!crosses(...floor, ...floor));
assert.ok(!crosses(...passing.map((v) => v.clone().add(vec(2, 2, 0))), ...floor));
assert.ok(!crosses(...passing.map((v) => v.clone().add(vec(0, 0, 2))), ...floor));

const args = process.argv.slice(2);
const more = args.includes("--more");
const list = args.filter((arg) => arg !== "--more");
assert.ok(list.every((c) => activities.includes(c) || additional.includes(c)));
const clips = list.length ? list : more ? additional : [null, ...activities];
const versions = ["cel", "flow", "stride"];
const summary = [];
const sums = versions.map(() => 0);
let samples = 0;
const add = (dest, src) => {
  for (const [k, v] of Object.entries(src)) dest[k] = (dest[k] || 0) + v;
};
for (const key of ["tails", "layers"]) {
  const models = versions.map((v) => rest(key, v));
  const [original, previous, trial] = models;
  assert.deepEqual(stride(previous).pos, trial.pos, "Re-export Stride first");
  for (const attribute of ["joints", "weights", "bones"])
    assert.deepEqual(previous[attribute], trial[attribute]);
  for (const m of models) {
    assert.deepEqual(m.bones, original.bones);
    assert.deepEqual(m.model.doc.skins, original.model.doc.skins);
    assert.deepEqual(m.model.doc.extensions.VRMC_springBone, original.model.doc.extensions.VRMC_springBone);
  }
  const faces = draped(original);
  assert.ok(faces.length > 5000);
  for (const clip of clips) {
    const { label, count } = windowOf(clip);
    const m = rig(
      key,
      Array.from({ length: count }, (_, i) => i),
      2,
      clip,
    );
    assert.equal(m.series.length, count);
    const rows = versions.map((version) => ({
      key,
      clip,
      label,
      version,
      frames: count,
      faces: faces.length,
      active: 0,
      total: 0,
      peak: 0,
      worst: null,
      locks: {},
      groups: {},
      history: [],
    }));
    const work = new Float32Array(original.pos.length);
    for (const { i, body, a } of m.series) {
      const test = tester(original, body, faces);
      samples++;
      for (const [j, g] of models.entries()) {
        const result = test(posed(a, g.pos, g.joints, g.weights, work, m.ids));
        const row = rows[j],
          n = result.count;
        row.history.push(n);
        if (!n) continue;
        row.active++;
        sums[j]++;
        row.total += n;
        if (n > row.peak) {
          row.worst = i;
          row.peak = n;
        }
        add(row.locks, result.locks);
        add(row.groups, result.groups);
      }
    }
    console.log(
      key,
      label,
      count,
      rows.map((r) => r.active).join(" / "),
      rows[2].worst === null ? "" : "Stride peak at frame " + rows[2].worst,
    );
    summary.push(...rows);
  }
}
console.log("Poses per version", samples, "with crossings for Cel, Flow, Stride", sums);
if (!list.length) {
  writeFileSync(
    resolve(folder, "flow", more ? "additional.json" : "activities.json"),
    JSON.stringify(summary, null, 2),
  );
  if (!more) assert.equal(sums.at(-1), 0, "Check basic movement");
  assert.ok(sums[2] < sums[1] && sums[1] < sums[0]);
}
