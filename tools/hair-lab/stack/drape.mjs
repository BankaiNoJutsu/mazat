// Catch regressions in the earlier Stride study even if the spring for a
// neighbouring lock is retuned. Body matrices are from flow/basis.mjs.
import { rest, posed } from "../flow/measure.mjs";
import { tester, draped } from "../flow/crossing.mjs";
import { surface } from "./compose.mjs";
import { checkFaces } from "../strands/check-faces.mjs";
import { model, readTakes } from "./travel.mjs";
import { folder } from "../render.mjs";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const keys = process.argv.slice(2);
const totals = [0, 0],
  log = [];
for (const key of keys.length ? keys : ["layers", "tails"]) {
  const trial = rest(key, "joined"),
    control = rest(key, "stride");
  const takes = readTakes(key, model(key, "joined"), "joined");
  const faces = draped(trial),
    buf = new Float32Array(trial.pos.length);
  const ids = [...new Set(faces.flatMap((p) => [p.a, p.b, p.c]))];
  const head = trial.bones.indexOf("J_Bip_C_Head");
  assert.deepEqual(control.bones, trial.bones);
  const { fit } = surface(key);
  assert.deepEqual(fit.pos, trial.pos);
  checkFaces({ ...trial.h, pos: trial.pos });
  for (const id of ids)
    for (let j = id * 4; j < id * 4 + 4; j++) {
      assert.ok(Math.abs(trial.weights[j] - fit.weights[j]) <= 0.07101);
      assert.equal(trial.joints[j], fit.joints[j]);
    }
  for (const { clip, label, rows } of takes) {
    const basis = JSON.parse(readFileSync(resolve(folder, "flow", key + (clip ? "-" + clip : "") + ".json")));
    const missed = [];
    for (const { i, a } of rows) {
      const b = basis[i];
      assert.equal(i, b.i);
      assert.ok(
        b.hair.a[head].every((x, j) => Math.abs(x - a[head][j]) < 1e-5),
        "Pose alignment",
      );
      const test = tester(control, b.body.a, faces);
      const after = posed(a, trial.pos, trial.joints, trial.weights, buf, ids);
      const before = posed(b.hair.a, control.pos, control.joints, control.weights, undefined, ids);
      const code = test(after),
        was = before.every((v, k) => v === after[k]) ? code : test(before);
      assert.ok(
        !code.count || was.count,
        "Introduced a visible-material crossing on " + key + "/" + label + "/" + i,
      );
      if (was.count) totals[0]++;
      if (code.count) totals[1]++;
      if (was.count || code.count)
        missed.push({ i, before: was.count, after: code.count, locks: code.locks, groups: code.groups });
    }
    log.push({ key, label, clip, count: rows.length, missed });
    console.log(
      key,
      label,
      rows.length,
      missed.filter((q) => q.before).length,
      missed.filter((q) => q.after).length,
    );
  }
}
console.log(
  "Exposure test, Stride vs Joined",
  log.reduce((a, q) => a + q.count, 0),
  "poses",
  ...totals,
);
writeFileSync(resolve(folder, "stack", "drape" + keys.join("") + ".json"), JSON.stringify(log, null, 2));
assert.ok(totals[1] <= totals[0], "Inspect the new intersections");
