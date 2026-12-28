import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { out, metrics, character, exportCut } from "../export.mjs";
import { mesh, dyes, viewData } from "../finish/export.mjs";
import { lockStudy } from "../cases.mjs";
import { readAvatar, packAvatar } from "../../../src/avatar.js";
import { syncBounds, stream } from "../../../src/fit.js";
import { support } from "../stack/compose.mjs";
import { stage, angles, save } from "../render.mjs";
import { apply } from "./wrap.mjs";
import { roundCrown } from "./apex.mjs";
const key = "tails",
  versions = ["ridge", "crest"],
  args = process.argv.slice(2);
const filter = (arr, fallback = arr) =>
  arr.some((i) => args.includes(i)) ? arr.filter((i) => args.includes(i)) : fallback;
assert.ok(lockStudy && args.every((v) => [...versions, ...dyes, "--all"].includes(v)));
const root = resolve(out, "plait", "shots");
mkdirSync(root, { recursive: true });
const job = async (version, palette) => {
  const study = support(key);
  const { guide, skin } = study;
  apply(guide, version);
  guide.recipe.paintStudy = version;
  for (const tone of palette) {
    const control = readAvatar(readFileSync(resolve(out, "vrm", "joined-" + key + "-" + tone + ".vrm")));
    const m = readAvatar(study.apply(await exportCut(character(key, tone), { name: key, guide }), tone).raw);
    const { doc, binary } = m,
      primitive = mesh(doc),
      attr = primitive.attributes;
    stream(m, attr.POSITION).set(skin.pos);
    stream(m, attr.NORMAL).set(stream(control, attr.NORMAL));
    stream(m, attr.JOINTS_0).set(skin.joints);
    stream(m, attr.WEIGHTS_0).set(skin.weights);
    assert.deepEqual(stream(m, attr.POSITION), stream(control, attr.POSITION));
    const stats = roundCrown(m, guide.parts[0], stream(m, attr.POSITION), stream(m, attr.NORMAL));
    syncBounds(doc.accessors[attr.POSITION], stream(m, attr.POSITION));
    const raw = packAvatar(doc, [binary], binary.byteLength);
    const shot = readAvatar(raw),
      tex = doc.materials[primitive.material].pbrMetallicRoughness.baseColorTexture;
    const changed = doc.images[doc.textures[tex.index].source].bufferView;
    // Verify the complete asset, including every joint weight, material,
    // spring, outline and all buffers outside the two adjusted streams
    // and the painted color atlas. Ignore the byte offsets after PNG packing.
    const expected = structuredClone(control.doc);
    expected.asset.extras.mazatHair.recipe.paintStudy = version;
    syncBounds(expected.accessors[attr.POSITION], stream(shot, attr.POSITION));
    for (const name of new Set([...Object.keys(expected), ...Object.keys(shot.doc)]))
      if (name !== "bufferViews" && name !== "buffers")
        assert.deepEqual(shot.doc[name], expected[name], name);
    assert.equal(doc.bufferViews.length, expected.bufferViews.length);
    const diff = doc.bufferViews.flatMap((_, i) =>
      viewData(control, i).equals(viewData(shot, i)) ? [] : [i],
    );
    assert.deepEqual(
      diff,
      [changed, ...[attr.POSITION, attr.NORMAL].map((n) => doc.accessors[n].bufferView)].sort(
        (a, b) => a - b,
      ),
    );
    const cap = guide.parts[0],
      end = cap.start + cap.stride * cap.length;
    for (const n of [attr.POSITION, attr.NORMAL])
      assert.deepEqual(stream(shot, n).subarray(end), stream(control, n).subarray(end));
    const id = [version, key, tone].join("-");
    writeFileSync(resolve(out, "vrm", id + ".vrm"), raw);
    writeFileSync(resolve(out, "vrm", id + ".json"), JSON.stringify(metrics(raw)));
    console.log(id, metrics(raw).triangles, "triangles, crown correction up to", stats.peak.toFixed(2), "mm");
  }
};
const ids = [];
for (const v of filter(versions)) {
  const palette = filter(dyes, args.includes("--all") ? dyes : ["inlay"]);
  await job(v, palette);
  for (const tone of palette) ids.push([v, key, tone].join("-"));
}
await stage(async (run) => {
  for (const id of ids) {
    await run("load", { id, width: 800, height: 900, ss: 2 });
    const views = args.includes("--all")
      ? Array.from({ length: 14 }, (_, n) => n + 52)
      : [63, 65, 64, 61, 60, 59];
    for (const n of views) save(resolve(root, id + "-" + n + ".webp"), await run("frame", angles[n]));
    console.log(id, views.length, "renders");
  }
});
