import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { out, metrics, character, exportCut } from "../export.mjs";
import { mesh, dyes, viewData } from "../finish/export.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { layered } from "./paint.mjs";

function verify(control, result, study) {
  const a = control.doc,
    b = result.doc;
  const info = structuredClone(b.asset);
  assert.equal(info.extras.mazatHair.recipe.paintStudy, study);
  info.extras.mazatHair.recipe.paintStudy = "cel";
  assert.deepEqual(info, a.asset);
  for (const field of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (!["asset", "buffers", "bufferViews"].includes(field)) assert.deepEqual(a[field], b[field], field);
  assert.equal(a.bufferViews.length, b.bufferViews.length);
  const diff = a.bufferViews.flatMap((v, i) => (viewData(control, i).equals(viewData(result, i)) ? [] : [i]));
  const mat = a.materials[mesh(a).material];
  const c = mat.pbrMetallicRoughness.baseColorTexture;
  assert.deepEqual(diff, [a.images[a.textures[c.index].source].bufferView], "Only change the paint");
}
const args = process.argv.slice(2);
const study = "layer";
assert.ok(lockStudy && args.every((k) => cuts.includes(k) || dyes.includes(k)));
const ton = dyes.filter((k) => args.includes(k)),
  keys = cuts.filter((k) => args.includes(k));
const file = (v, k, c) => resolve(out, "vrm", [v, k, c].join("-"));
for (const name of keys.length ? keys : cuts) {
  const { guide, apply } = layered(name);
  for (const tone of ton.length ? ton : dyes) {
    const control = readAvatar(readFileSync(file("cel", name, tone) + ".vrm"));
    const { raw } = apply(await exportCut(character(name, tone), { name, guide }), tone);
    const result = metrics(raw);
    verify(control, readAvatar(raw), study);
    const path = file(study, name, tone);
    writeFileSync(path + ".vrm", raw);
    writeFileSync(path + ".json", JSON.stringify(result));
    console.log(study, name, tone, result.triangles, "triangles, pigment only");
  }
}
