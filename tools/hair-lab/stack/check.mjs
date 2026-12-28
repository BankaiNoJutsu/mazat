// Check the layered experiment on the exported meshes. Each pair of
// barycentric points is fixed before looking at either animation. Their
// relative displacement is a proxy for a widening gap, not a pixel count.
import assert from "node:assert/strict";
import { Matrix4 } from "three";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { folder } from "../render.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { cuts, lockStudy } from "../cases.mjs";
import { activities, additional, windowOf } from "../flow/activities.mjs";
import { difference, shift, model, probes, readTakes } from "./travel.mjs";
import { surface } from "./compose.mjs";
import { survey } from "./ear.mjs";

const transform = new Matrix4().makeRotationX(-0.51).setPosition(4, -3, 7);
const upper = transform.clone();
const unit = difference(
  {
    higher: [
      [0, 0.2],
      [1, 0.8],
    ],
    lower: [[2, 1]],
  },
  {
    pos: [0.12, 0.44, 0.56, 0.18, 0.44, 0.62, 0.21, 0.78, 0.8],
    weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    joints: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
  },
);
const relative = () => shift(unit, [upper.elements, transform.elements]);
assert.ok(relative() < 1e-9, "A rigid transform must cancel");
upper.elements[12] += 0.003;
upper.elements[13] -= 0.004;
assert.ok(Math.abs(relative() - 5) < 1e-9, "A 3/4/5 displacement must be 5 mm");

function confirmSkin(m, base, long) {
  assert.deepEqual(m.index, base.index);
  const names = m.doc.skins[m.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin].joints.map(
    (j) => m.doc.nodes[j].name,
  );
  const head = names.indexOf("J_Bip_C_Head");
  assert.ok(head >= 0);
  const fixed = names.map((n, key) => key !== head && !/^Mazat_Hair_(Front|Nape|[RL]_Side)_/.test(n));
  const count = m.pos.length / 3;
  for (const array of [m.joints, m.weights]) assert.equal(array.length, count * 4);
  for (let k = 0; k < 4 * count; k += 4) {
    let sum = 0;
    for (let i = k; i < k + 4; i++) {
      const id = m.joints[i],
        w = m.weights[i];
      assert.ok(Number.isInteger(id) && id >= 0 && id < names.length && w >= 0 && w <= 1);
      sum += w;
      if (!long && fixed[base.joints[i]] && base.weights[i] > 0) {
        let total = 0;
        for (let j = k; j < k + 4; j++) if (m.joints[j] === base.joints[i]) total += m.weights[j];
        assert.ok(Math.abs(total - base.weights[i]) < 0.00002, "Non-hair influence changed");
      }
    }
    assert.ok(Math.abs(sum - 1) < 0.00002, "Weights must sum to one");
  }
  return head;
}
function checkTakes(takes) {
  assert.deepEqual(
    takes.map((t) => t.clip),
    [null, ...activities, ...additional],
  );
  for (const t of takes) {
    assert.equal(t.rows.length, windowOf(t.clip).count);
    t.rows.forEach(({ i }, index) => assert.equal(i, index));
  }
}
function readOut(list) {
  const nums = list.slice().sort((a, b) => a - b);
  assert.ok(nums.every(Number.isFinite) && nums.length);
  return { frames: nums.length, peak: nums.at(-1), p95: nums[Math.ceil(nums.length * 0.95) - 1] };
}
function score(m, takes, samples, head) {
  const terms = samples.map((p) => difference(p, m));
  const frames = [],
    outside = [],
    details = [];
  let worst;
  for (const { rows, clip, label } of takes) {
    const values = [];
    for (const { a, i } of rows) {
      assert.ok(a[head]);
      let max = 0;
      for (const [j, q] of terms.entries()) {
        const d = shift(q, a);
        if (!worst || d > worst.d) {
          const { over, lock, u, v } = samples[j];
          worst = { label, i, over, lock, u, v, d };
        }
        max = Math.max(max, d);
      }
      values.push(max);
    }
    if (additional.includes(clip)) outside.push(...values);
    frames.push(...values);
    details.push({ clip, label, ...readOut(values) });
  }
  return { ...readOut(frames), otherMoves: readOut(outside), details, worst };
}

assert.ok(lockStudy, "Set MAZAT_HAIR_STUDY to 03");
const flags = process.argv.slice(2);
const report = {};
for (const key of cuts) {
  const { base, shape, ref } = surface(key),
    m = model(key),
    after = model(key, "joined");
  const head = confirmSkin(after, base, ref === "stride");
  assert.deepEqual(m.doc.skins, after.doc.skins);
  const a = readTakes(key, m),
    b = readTakes(key, after, "joined");
  checkTakes(a);
  checkTakes(b);
  const rows = probes(key, shape);
  // Select a stable subset based on geometry alone. Do not filter it
  // again by Lab 07 paint strength, error or visibility on a given frame.
  const samples = rows.flatMap(({ over, lock, points }) =>
    points.filter((p) => p.seen && p.strength > 0.095).map((p) => ({ ...p, over, lock })),
  );
  assert.ok(samples.length > 120);
  const before = score(m, a, samples, head),
    now = score(after, b, samples, head);
  for (const [left, right] of [
    [before, now],
    [before.otherMoves, now.otherMoves],
  ]) {
    assert.ok(right.peak < left.peak && right.p95 < left.p95, "Excess relative displacement on " + key);
  }
  const ears = [];
  if (!flags.includes("--skip-ears") && (key === "curve" || key === "layers")) {
    const rig = readAvatar(readFileSync(resolve(folder, "vrm", "joined-" + key + "-honey.vrm")));
    for (const az of [40, 65, 90, 115, 140]) {
      const results = survey(rig, after, shape, b, az);
      assert.equal(results.length, now.frames * 2);
      assert.ok(
        results.every((row) => row.total > 0 && !row.count),
        "Check ear coverage on " + key + " at " + az + " degrees",
      );
      ears.push({ az, checks: results.length });
    }
  }
  console.log(
    key,
    samples.length,
    "pairs of points,",
    now.frames,
    "frames, peak",
    before.peak.toFixed(2),
    now.peak.toFixed(2),
    "p95",
    before.p95.toFixed(2),
    now.p95.toFixed(2),
    "mm,",
    ears.length,
    "ear views per side",
  );
  report[key] = { points: samples.length, before, now, ears };
}
if (!flags.includes("--skip-ears"))
  writeFileSync(resolve(folder, "stack", "contact-check.json"), JSON.stringify(report, null, 2) + "\n");
