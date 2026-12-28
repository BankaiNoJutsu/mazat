import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import { rest } from "./measure.mjs";
import { profile, profiles, gradual } from "./pilot.mjs";
import { atRoot, keepFour } from "./anchor.mjs";
import { checkFaces } from "../strands/check-faces.mjs";
assert.ok(lockStudy);
const data = (k) => JSON.parse(readFileSync(resolve(folder, k + ".json")));
const base = data("contacts"),
  trial = data("flow/contacts"),
  analysis = data("flow/analysis");
const j = new Uint16Array(4),
  w = new Float32Array(4);
keepFour([0.03, 0.87, 0.4, 0.25, 0.02, 0.32], j, w, 0);
assert.deepEqual([...j], [1, 2, 5, 3]);
assert.ok(Math.abs(w.reduce((a, b) => a + b) - 1) < 1e-6);
assert.throws(() => keepFour([0, 0], j, w, 0), /No weight/);
for (const [key, params] of Object.entries(profiles)) {
  const m = rest(key),
    result = profile(m),
    disk = rest(key, "flow");
  for (const k of ["pos", "joints", "weights"])
    assert.deepEqual(result[k], disk[k], "Stale " + key + " export");
  let prev = 0;
  for (let i = 0; i <= 1000; i++) {
    const x = gradual(i / 1000, params.enter, params.leave);
    assert.ok(x >= prev && x - prev < 0.002 && x <= 1);
    prev = x;
  }
  assert.equal(prev, 1);
  const a = base.filter((p) => p.key === key),
    b = trial.filter((p) => p.key === key);
  assert.deepEqual(
    a.map((p) => p.label),
    b.map((p) => p.label),
  );
  const worst = (rows) => Math.max(...rows.map((p) => p.peak));
  const near = (rows) => Math.max(...rows.map((p) => p.closePeak ?? 0));
  assert.ok(worst(b) < worst(a) && near(b) < 0.35, "Check " + key + " root slip");
  assert.ok(analysis[key].flow.frames === 120 && analysis[key].flow.length.hits === 0);
  if (key === "tails") {
    const selected = b.filter((p) => p.label.startsWith("windward trace "));
    assert.equal(selected.length, 2);
    for (const q of selected) {
      const sub = m.h.strokes.get(q.label).section.el;
      const first = q.pins.slice(0, sub.m + 1);
      assert.ok(
        first.every((p) => p.peak < 0.1 && p.mm < 0.6),
        "Loose root on " + q.label,
      );
    }
    const name = "windward trace -1";
    assert.throws(() => atRoot(result, name, { at: 1.5, across: 0.12 }), /Invalid/);
    assert.throws(() => atRoot(result, "no lock", params.trace), /Missing split/);
    assert.throws(() => atRoot(result, name, { at: 1, across: 0.4 }), /too far/);
    for (const across of [0.15, 0.35, 0.53, 0.74])
      for (const at of [0.157, 0.17, 0.181]) {
        const change = profile(m, { ...params, trace: { ...params.trace, at, across } });
        checkFaces({ ...m.h, pos: change.pos });
        assert.notDeepEqual(change.pos, result.pos);
        for (const q of selected) {
          const el = m.h.strokes.get(q.label).section.el;
          // The authored tips and their existing spring influences are fixed.
          const k = el.start + el.stride * el.n;
          assert.deepEqual(change.pos.slice(k, k + el.stride), result.pos.slice(k, k + el.stride));
          assert.deepEqual(
            change.weights.slice((4 * k) / 3, (4 * (k + el.stride)) / 3),
            result.weights.slice((4 * k) / 3, (4 * (k + el.stride)) / 3),
          );
        }
      }
  }
  console.log(
    key,
    b.length,
    "splits, peak shift",
    worst(a).toFixed(3),
    "to",
    worst(b).toFixed(3),
    "mm, near surface",
    near(b).toFixed(3),
    "mm",
  );
}
