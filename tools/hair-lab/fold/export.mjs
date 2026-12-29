// Same cut, rig and shader as Lab 04. The only changed resources are
// pigment and the interior lighting normals of the locks.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { character, out, exportCut, metrics } from "../export.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { cuts, lockStudy } from "../cases.mjs";
import { finishDraft, dyes, mesh, viewData } from "../finish/export.mjs";
import { cut } from "../planes/design.mjs";
import { graphic } from "../planes/graphic.mjs";
import { ink } from "./ink.mjs";
import { attach } from "./join.mjs";

export function cel(key, params, edits, handles = {}, treatment = {}) {
  const design = cut(key, params, edits);
  treatment.prepare?.(design);
  let pairs;
  const job = finishDraft(design, (guide, sample) => {
    graphic(guide, sample, 0.84);
    ink(guide, handles, treatment.paint);
    // At the bob's temple only one edge of the broader lock meets the
    // cheek. Share light along that edge without flattening its free side.
    const neighbours =
      key === "curve"
        ? [1, -1].map((side) => [
            "temple bevel " + side,
            "cheek crescent " + side,
            { reach: 6, from: 0.644, to: 0.764, edge: 0.596 },
          ])
        : [];
    pairs = attach(guide, design.h.strokes, neighbours, treatment.pigment);
    treatment.after?.(guide);
  });
  job.guide.recipe.paintStudy = "cel";
  if (Object.keys(handles).length) job.guide.recipe.handles = structuredClone(handles);
  return { ...job, pairs };
}

export function verify(control, trial) {
  const a = control.doc,
    b = trial.doc;
  assert.equal(b.asset.extras.mazatHair.recipe.paintStudy, "cel");
  assert.equal(b.asset.extras.mazatHair.recipe.finishStudy, "matte");
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (!["buffers", "bufferViews", "asset"].includes(k)) assert.deepEqual(a[k], b[k], k);
  }
  const raw = structuredClone(b.asset);
  delete raw.extras.mazatHair.recipe.paintStudy;
  assert.deepEqual(raw, a.asset);
  const p = mesh(a);
  const tex = a.materials[p.material].pbrMetallicRoughness.baseColorTexture;
  const albedo = a.images[a.textures[tex.index].source].bufferView;
  const normal = a.accessors[p.attributes.NORMAL].bufferView;
  assert.equal(a.bufferViews.length, b.bufferViews.length);
  const diff = a.bufferViews.flatMap((_, i) => (viewData(control, i).equals(viewData(trial, i)) ? [] : [i]));
  assert.deepEqual(
    diff,
    [normal, albedo].sort((a, b) => a - b),
    "Unexpected change outside normals and pigment",
  );
  const n = stream(trial, p.attributes.NORMAL);
  for (let i = 0; i < n.length; i += 3)
    assert.ok(Math.abs(Math.hypot(n[i], n[i + 1], n[i + 2]) - 1) < 0.001, "Non-unit normal at " + i / 3);
  return diff;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(
    lockStudy && args.every((k) => cuts.includes(k) || dyes.includes(k)),
    "Set study 03 and use a known cut or dye",
  );
  const vrm = resolve(out, "vrm");
  const keys = cuts.filter((k) => args.includes(k)),
    tones = dyes.filter((k) => args.includes(k));
  for (const name of keys.length ? keys : cuts) {
    const { guide, apply, pairs } = cel(name);
    assert.ok(pairs.length && pairs.every((p) => p.hits > 0), "Missing split in " + name);
    console.log(name, pairs.length, "joins");
    for (const tone of tones.length ? tones : dyes) {
      const slug = name + "-" + tone;
      const control = readAvatar(readFileSync(resolve(vrm, "planes-" + slug + ".vrm")));
      const { raw } = apply(await exportCut(character(name, tone), { name, guide }), tone);
      const diff = verify(control, readAvatar(raw));
      const result = metrics(raw);
      assert.ok(result.triangles < 30000);
      writeFileSync(resolve(vrm, "cel-" + slug + ".vrm"), raw);
      writeFileSync(resolve(vrm, "cel-" + slug + ".json"), JSON.stringify(result));
      console.log(slug, result.triangles, "tris", result.chains, "chains", diff, "only", result.bytes, "B");
    }
  }
}
