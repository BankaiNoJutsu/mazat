// The comparison uses existing editor and Lab 03 Matte exports as controls.
// All passes load through the same AAA Anime VRM renderer.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { character, out, exportCut, metrics } from "../export.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { cuts, lockStudy } from "../cases.mjs";
import { finishDraft, dyes, mesh } from "../finish/export.mjs";
import { cut } from "./design.mjs";
import { graphic } from "./graphic.mjs";
const vrm = resolve(out, "vrm");
export function sculpted(key, params, edits) {
  const design = cut(key, params, edits);
  return finishDraft(design, (guide, sample) => graphic(guide, sample, 0.84));
}
export function verify(control, trial) {
  const a = control.doc,
    b = trial.doc;
  const main = mesh(a),
    other = mesh(b);
  assert.equal(b.asset.extras.mazatHair.recipe.variant, "planes");
  assert.equal(b.asset.extras.mazatHair.recipe.finishStudy, "matte");
  assert.deepEqual(a.skins, b.skins);
  assert.deepEqual(a.nodes, b.nodes);
  assert.deepEqual(a.materials, b.materials);
  assert.deepEqual(a.extensions, b.extensions);
  assert.equal(a.meshes.length, b.meshes.length);
  for (const [i, m] of a.meshes.entries()) {
    for (const [j, p] of m.primitives.entries()) {
      if (p === main) continue;
      const q = b.meshes[i].primitives[j];
      assert.equal(p.material, q.material);
      for (const k of ["POSITION", "NORMAL", "JOINTS_0", "WEIGHTS_0"]) {
        if (p.attributes[k] !== undefined)
          assert.deepEqual(
            stream(control, p.attributes[k]),
            stream(trial, q.attributes[k]),
            "Changed " + k + " on " + m.name,
          );
      }
    }
  }
  const old = stream(control, main.attributes.POSITION),
    fresh = stream(trial, other.attributes.POSITION);
  assert.ok(
    old.length !== fresh.length || old.some((x, i) => x !== fresh[i]),
    "Hair geometry was not revised",
  );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(
    lockStudy && args.every((x) => cuts.includes(x) || dyes.includes(x)),
    "Set study 03 and use a known key or colour",
  );
  const keys = cuts.filter((x) => args.includes(x)),
    tones = dyes.filter((x) => args.includes(x));
  mkdirSync(vrm, { recursive: true });
  for (const name of keys.length ? keys : cuts) {
    const { guide, apply } = sculpted(name);
    for (const tone of tones.length ? tones : dyes) {
      const id = [name, tone].join("-");
      const control = readAvatar(readFileSync(resolve(vrm, "matte-" + id + ".vrm")));
      const { raw } = apply(await exportCut(character(name, tone), { name, guide }), tone);
      verify(control, readAvatar(raw));
      const result = metrics(raw);
      assert.ok(result.triangles < 30000);
      writeFileSync(resolve(vrm, "planes-" + id + ".vrm"), raw);
      writeFileSync(resolve(vrm, "planes-" + id + ".json"), JSON.stringify(result));
      console.log(id, result.triangles, "triangles", result.chains, "chains", result.bytes, "B");
    }
  }
}
