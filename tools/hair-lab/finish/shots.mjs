// Same exported cameras, light rig, pose and compression as Study 03.
// Reuse its existing plates, then render only the new pigments.
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { angles, folder, stage, save } from "../render.mjs";
import { planes, args, study, samples } from "./round.mjs";
import { dyes, mesh, viewData } from "./export.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { details } from "../strands/experiments.mjs";
import assert from "node:assert/strict";
const src = resolve(folder, "gallery");
const dir = resolve(folder, study);
const dest = resolve(dir, "shots");
const select = cuts.filter((k) => args.includes(k)),
  palette = dyes.filter((d) => args.includes(d));
assert.ok(lockStudy && args.every((x) => cuts.includes(x) || dyes.includes(x)), "Check study and keys");
for (const d of [dest, resolve(dir, "refs")]) mkdirSync(d, { recursive: true });
const file = (name) => resolve(folder, "vrm", name + ".vrm");
function verify(key, tone) {
  const get = (kind) => readAvatar(readFileSync(file([kind, key, tone].join("-"))));
  const a = get("matte"),
    b = get("satin");
  const rim = (avatar) => {
    const d = avatar.doc,
      mat = d.materials[mesh(d).material].extensions.VRMC_materials_mtoon;
    const ref = d.textures[mat.rimMultiplyTexture.index];
    return d.images[ref.source].bufferView;
  };
  assert.deepEqual(a.doc.materials, b.doc.materials);
  assert.deepEqual(a.doc.meshes, b.doc.meshes);
  assert.deepEqual(a.doc.extensions, b.doc.extensions);
  const diff = a.doc.bufferViews.flatMap((v, i) => (viewData(a, i).equals(viewData(b, i)) ? [] : [i]));
  assert.deepEqual(diff, [rim(a)], "Only the reflection mask should change between Matte and Satin");
}
await stage(async (run) => {
  for (const key of select.length ? select : cuts) {
    for (const tone of palette.length ? palette : dyes) {
      if (!planes) verify(key, tone);
      for (const kind of samples) {
        const id = [kind, key, tone].join("-");
        const cached =
          kind === "study" || kind === "stock"
            ? src
            : (kind === "planes" && study === "cel") ||
                (kind === "cel" && study === "layer") ||
                (kind === "layer" && study === "joined")
              ? resolve(folder, kind)
              : planes && kind === "matte"
                ? resolve(folder, "finish")
                : null;
        if (!cached) await run("load", { id, width: 800, height: 900, ss: 2 });
        for (let n = 52; n < 66; n++) {
          const path = resolve(dest, id + "-" + n + ".webp");
          if (cached) copyFileSync(resolve(cached, "shots", id + "-" + n + ".webp"), path);
          else save(path, await run("frame", angles[n]));
          assert.ok(statSync(path).size > 2048);
        }
      }
      console.log(key, tone, planes ? "42 comparison stills" : "one mask difference, 42 comparison stills");
    }
    for (const zoom of ["", "c"])
      for (let n = 0; n < 7; n++)
        copyFileSync(
          resolve(src, "refs", details[key].file + "-" + zoom + n + ".webp"),
          resolve(dir, "refs", key + "-" + zoom + n + ".webp"),
        );
  }
});
