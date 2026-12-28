import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { out, metrics, character, exportCut } from "../export.mjs";
import { mesh, dyes, viewData } from "../finish/export.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { readAvatar, packAvatar } from "../../../src/avatar.js";
import { syncBounds, stream } from "../../../src/fit.js";
import { support, tune } from "./compose.mjs";

function verify(key, control, result) {
  const a = control.doc,
    b = result.doc;
  const doc = structuredClone(a);
  const p = mesh(doc),
    attr = p.attributes;
  tune(key, doc);
  if (key === "layers") syncBounds(doc.accessors[attr.POSITION], stream(result, attr.POSITION));
  const recipe = doc.asset.extras.mazatHair.recipe;
  recipe.paintStudy = "joined";
  recipe.followStudy = "joined";
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (!["buffers", "bufferViews"].includes(k)) assert.deepEqual(doc[k], b[k], k);
  assert.equal(a.bufferViews.length, b.bufferViews.length);
  const diff = a.bufferViews.flatMap((_, i) => (viewData(control, i).equals(viewData(result, i)) ? [] : [i]));
  const tex = a.materials[p.material].pbrMetallicRoughness.baseColorTexture;
  const albedo = a.images[a.textures[tex.index].source].bufferView;
  const allowed = [
    albedo,
    ...(key === "layers" ? [a.accessors[attr.POSITION].bufferView] : []),
    ...[attr.JOINTS_0, attr.WEIGHTS_0].map((j) => a.accessors[j].bufferView),
  ];
  assert.ok(diff.includes(albedo) && diff.every((i) => allowed.includes(i)), "Unexpected buffer change");
}
const args = process.argv.slice(2);
assert.ok(lockStudy && args.every((k) => cuts.includes(k) || dyes.includes(k)));
const tones = dyes.filter((k) => args.includes(k)),
  keys = cuts.filter((k) => args.includes(k));
const stem = (tag, key, dye) => resolve(out, "vrm", [tag, key, dye].join("-"));
for (const key of keys.length ? keys : cuts) {
  const { guide, apply, base, skin, ref } = support(key);
  for (const dye of tones.length ? tones : dyes) {
    const control = readAvatar(readFileSync(stem(ref, key, dye) + ".vrm"));
    const m = readAvatar(apply(await exportCut(character(key, dye), { name: key, guide }), dye).raw);
    const { doc, binary } = m,
      attr = mesh(doc).attributes;
    // The fit and the rig in this experiment are constant across dyes.
    assert.deepEqual(stream(control, attr.POSITION), base.pos);
    assert.deepEqual(stream(control, attr.JOINTS_0), base.joints);
    assert.deepEqual(stream(control, attr.WEIGHTS_0), base.weights);
    stream(m, attr.POSITION).set(skin.pos);
    stream(m, attr.NORMAL).set(stream(control, attr.NORMAL));
    stream(m, attr.JOINTS_0).set(skin.joints);
    stream(m, attr.WEIGHTS_0).set(skin.weights);
    syncBounds(doc.accessors[attr.POSITION], skin.pos);
    tune(key, doc);
    const raw = packAvatar(doc, [binary], binary.byteLength),
      stats = metrics(raw);
    verify(key, control, readAvatar(raw));
    const path = stem("joined", key, dye);
    writeFileSync(path + ".vrm", raw);
    writeFileSync(path + ".json", JSON.stringify(stats));
    console.log(
      key,
      dye,
      stats.triangles,
      "triangles",
      skin.edited,
      "adjusted vertices",
      skin.steps,
      "iterations",
    );
  }
}
