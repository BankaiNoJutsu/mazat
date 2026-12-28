// Offline QA. Compare the selected locks against the moving body and the
// visible garment on the long cuts. Use matching per-frame joint matrices.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { rest, posed } from "../flow/measure.mjs";
import { tester, draped } from "../flow/crossing.mjs";
import { model, readTakes } from "../stack/travel.mjs";
import { folder } from "../render.mjs";
import { targets } from "./profiles.mjs";
import { initial, dir, select } from "./files.mjs";

const args = process.argv.slice(2);
for (const key of select(["layers", "tails"], args)) {
  const trials = [initial(key), "smooth", "shape"].map((v) => rest(key, v));
  const base = trials[0];
  const takes = readTakes(key, model(key, "joined"), "joined");
  const head = base.bones.indexOf("J_Bip_C_Head");
  const faces = draped({ ...base, parts: base.h.parts.filter((p) => targets(key, p.name, "smooth")) });
  assert.ok(faces.length > 0 && head >= 0);
  const ids = [...new Set(faces.flatMap((f) => [f.a, f.b, f.c]))];
  const buf = new Float32Array(base.pos.length);
  const report = [];
  for (const m of trials) assert.deepEqual(m.bones, base.bones);
  for (const { clip, label, rows } of takes) {
    const basis = JSON.parse(readFileSync(resolve(folder, "flow", key + (clip ? "-" + clip : "") + ".json")));
    const counts = [0, 0, 0];
    let total = 0;
    for (const { i, a } of rows) {
      if (args.includes("--quick") && i % 14) continue;
      const b = basis[i];
      assert.equal(b.i, i);
      assert.ok(b.hair.a[head].every((x, j) => Math.abs(x - a[head][j]) < 1e-5));
      const test = tester(base, b.body.a, faces);
      const result = trials.map((m, j) => {
        const row = test(posed(a, m.pos, m.joints, m.weights, buf, ids));
        if (row.count) counts[j]++;
        return row;
      });
      if (result.some((r) => r.count)) report.push({ label, i, result });
      total++;
    }
    console.log(key, label, total, counts.join(" / "));
  }
  const added = report.filter(({ result: [a, b, c] }) => !a.count && (b.count || c.count));
  console.log(
    key,
    "frames with contact",
    report.length,
    "new frames",
    added.length,
    JSON.stringify(added[0]),
  );
  writeFileSync(
    resolve(dir, "contacts-" + key + (args.includes("--quick") ? "-quick" : "") + ".json"),
    JSON.stringify(report),
  );
}
