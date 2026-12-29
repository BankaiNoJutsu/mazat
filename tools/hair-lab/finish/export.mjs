// Additional finish test on the same four meshes as Study 03.
// Baseline "study" VRMs, review gallery and authoring recipes are read-only.
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { character, exportCut, metrics, out } from "../export.mjs";
import { cuts, looks, lockStudy } from "../cases.mjs";
import { draft } from "../salon/index.mjs";
import { polish } from "../salon/finish.mjs";
import { facet } from "../strands/pigment.mjs";
import { readAvatar, packAvatar } from "../../../src/avatar.js";
import { finishBrush } from "./paint.mjs";
import assert from "node:assert/strict";

const pad = (n) => -n & 3;
const root = resolve(out, "vrm");
export const samples = ["study", "matte", "satin"];
export const dyes = ["inlay", "honey", "ink", "pearl", "dusk", "studio"];
export function mesh(doc) {
  const node = doc.nodes.find((n) => n.name === "Hair" && n.mesh != null);
  return doc.meshes[node.mesh].primitives[0];
}
// Dark hair can use a dim specular colour. Pearly colours leave much
// less contrast. Increase the highlight headroom, preserving hue, and
// scale back the rest of the mask. Both new finishes use the same gain.
const gainFor = (name, dye) => {
  if (dye === "inlay" || dye === "studio") return { curve: 1.06, shag: 1.12, layers: 4.9, tails: 3.7 }[name];
  return { ink: 1, honey: 2.28, pearl: 4.92, dusk: 1.79 }[dye];
};
function amplify(mat, gain) {
  mat.parametricRimColorFactor = mat.parametricRimColorFactor.map((c) => c * gain);
}
export function replace(raw, png, kind, gain) {
  const { doc, binary } = readAvatar(raw);
  const material = doc.materials[mesh(doc).material].extensions.VRMC_materials_mtoon;
  amplify(material, gain);
  const img = doc.images[doc.textures[material.rimMultiplyTexture.index].source];
  assert.match(img.name, /lock reflectance/);
  const view = doc.bufferViews[img.bufferView];
  const lo = view.byteOffset,
    end = lo + view.byteLength;
  const hi = Math.min(binary.length, end + pad(end));
  const shift = png.length + pad(png.length) - (hi - lo);
  for (const other of doc.bufferViews) {
    if (other === view) continue;
    const start = other.byteOffset ?? 0;
    if (start >= hi) other.byteOffset = start + shift;
    else assert.ok(start + other.byteLength <= lo, "Reflection shares data");
  }
  view.byteLength = png.length;
  doc.asset.extras.mazatHair.recipe.finishStudy = kind;
  const chunks = [binary.subarray(0, lo), png, new Uint8Array(pad(png.length)), binary.subarray(hi)];
  return packAvatar(doc, chunks, binary.length + shift);
}
export const viewData = ({ doc, binary }, i) => {
  const { byteOffset = 0, byteLength } = doc.bufferViews[i];
  return binary.subarray(byteOffset, byteOffset + byteLength);
};
export function compare(control, trial, gain) {
  const a = control.doc,
    b = trial.doc;
  assert.deepEqual(a.accessors, b.accessors);
  assert.deepEqual(a.meshes, b.meshes);
  assert.deepEqual(a.nodes, b.nodes);
  assert.deepEqual(a.skins, b.skins);
  const expected = structuredClone(a.materials);
  amplify(expected[mesh(a).material].extensions.VRMC_materials_mtoon, gain);
  assert.deepEqual(expected, b.materials);
  assert.deepEqual(a.extensions, b.extensions);
  const mat = b.materials[mesh(b).material],
    toon = mat.extensions.VRMC_materials_mtoon;
  const ids = [mat.pbrMetallicRoughness.baseColorTexture, toon.shadeMultiplyTexture, toon.rimMultiplyTexture]
    .filter(Boolean)
    .map((t) => b.images[b.textures[t.index].source].bufferView);
  assert.equal(a.bufferViews.length, b.bufferViews.length);
  const changes = [];
  for (let i = 0; i < a.bufferViews.length; i++) {
    const va = viewData(control, i),
      vb = viewData(trial, i);
    if (!va.equals(vb)) changes.push(i);
  }
  assert.ok(
    changes.length >= 2 && changes.every((i) => ids.includes(i)),
    "Only hair pigment and reflected light are allowed to change. Found " + changes + " vs " + ids,
  );
  return changes;
}
// A second geometry experiment can use either finish as a fixed control.
export function finishDraft({ h, recipe, draw }, refine) {
  for (const { ink } of h.parts) {
    ink.gloss = 0;
    if (ink.facets) ink.facets = facet(ink);
  }
  let chart;
  const guide = polish(h, recipe, (book) => {
    draw(book);
    chart = book;
  });
  const sample = (x, y, z) => chart.sample(x, y, z);
  const mask = finishBrush(guide, sample);
  if (refine) refine(guide, sample);
  const maps = new Map();
  return {
    guide,
    apply(painted, tone, kind = "matte") {
      assert.ok(kind === "matte" || kind === "satin");
      const gain = gainFor(recipe.finish, tone),
        k = kind + "-" + gain;
      if (!maps.has(k)) maps.set(k, mask(kind === "satin", gain));
      return { raw: replace(painted, maps.get(k), kind, gain), gain };
    },
  };
}
export async function build(name, tones) {
  assert.ok(cuts.includes(name) && lockStudy, "Set MAZAT_HAIR_STUDY to 03 and use a Study 03 key");
  const { guide, apply } = finishDraft(draft(name));
  for (const tone of tones) {
    assert.ok(Object.hasOwn(looks, tone));
    const control = readAvatar(readFileSync(resolve(root, "study-" + name + "-" + tone + ".vrm")));
    const painted = await exportCut(character(name, tone), { name, guide });
    for (const kind of samples.slice(1)) {
      const id = [kind, name, tone].join("-");
      const { raw, gain } = apply(painted, tone, kind);
      const result = metrics(raw);
      const changed = compare(control, readAvatar(raw), gain);
      writeFileSync(resolve(root, id + ".vrm"), raw);
      writeFileSync(resolve(root, id + ".json"), JSON.stringify(result));
      console.log(
        id,
        changed.length,
        "maps, locked geometry and outlines",
        result.triangles,
        "triangles",
        result.bytes + " B",
      );
    }
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert.ok(
    lockStudy && args.every((a) => cuts.includes(a) || dyes.includes(a)),
    "Select study 03 and check cut or colour names",
  );
  const keys = cuts.filter((k) => args.includes(k)),
    tones = dyes.filter((t) => args.includes(t));
  for (const name of keys.length ? keys : cuts) await build(name, tones.length ? tones : dyes);
}
