// Repeatable preset coverage plus an intentionally extreme final edit.
// Exercise the actual command's parent/child selection and limiter.
import assert from "node:assert/strict";
import { cut } from "../planes/design.mjs";
import { fitEdit } from "./sketch.mjs";
import { area } from "./files.mjs";
const trials = [
  { bend: 4, twist: 18, width: 0.85, taper: 0.02 },
  { bend: -6, twist: -23, width: 1.16, depth: 0.98, push: -2 },
  { trim: 0.1, twist: 14, taper: 0.27, push: 4 },
  { bend: 10, width: 0.69, depth: 0.74 },
  { bend: -12, twist: -46, trim: 0.14, width: 1.31, taper: -0.1, push: 6 },
  { width: 1.39, twist: 58, depth: 1.36, taper: -0.43, trim: 0.22, bend: 18, push: 16 },
];
let tested = 0,
  adjusted = [];
for (const key of Object.keys(area)) {
  const names = [...cut(key).h.strokes.keys()];
  for (const [index, request] of trials.entries())
    for (const name of names) {
      const solve = () =>
        fitEdit(key, { target: name, mode: "shape", fit: "auto", edits: { [name]: request } });
      const result = solve();
      assert.ok(result.report.some((r) => r.name === name));
      for (const { score, original, faces, displacement } of result.report) {
        assert.ok(score.peak <= original.peak + 0.001 && score.variation <= original.variation + 0.001);
        assert.ok(faces.outward > 0 && faces.reverse > 0 && displacement / original.length <= 0.072);
      }
      tested++;
      if (result.retained === 1) continue;
      assert.ok(result.reason && result.limited?.length && result.retained > 0);
      for (const k of Object.keys(request))
        if (!result.limited.includes(k)) assert.equal(result.edits[name][k], request[k]);
      assert.deepEqual(solve(), result, "Backoff must be repeatable");
      const confirmed = fitEdit(key, { target: name, mode: "shape", fit: "auto", edits: result.edits });
      assert.equal(confirmed.retained, 1);
      assert.deepEqual(confirmed.report, result.report);
      adjusted.push({ key, name, index, controls: result.limited, applied: result.edits[name] });
    }
  console.log(key, names.length * trials.length, "cases");
}
console.log(tested, "valid edits,", adjusted.length, "needed a control adjusted");
for (const r of adjusted)
  console.log(r.key, r.name, r.index, r.controls.join(","), JSON.stringify(r.applied));
