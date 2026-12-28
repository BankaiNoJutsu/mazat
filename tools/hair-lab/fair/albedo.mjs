// Re-bake just the lock albedo against the fitted clearance envelope.
// Never overwrite spring weights, shader information or the reflectance map.
import assert from "node:assert/strict";
import { readAvatar, packAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { mesh, viewData } from "../finish/export.mjs";
import { exportCut, character } from "../export.mjs";
import { finish } from "./paint.mjs";

const pad = (n) => -n & 3;
export function colorView({ doc }) {
  const { baseColorTexture } = doc.materials[mesh(doc).material].pbrMetallicRoughness;
  return doc.images[doc.textures[baseColorTexture.index].source].bufferView;
}
function splice({ doc, binary }, index, data) {
  const at = doc.bufferViews[index],
    start = at.byteOffset;
  const last = start + at.byteLength;
  const end = Math.min(binary.length, last + pad(last));
  const delta = data.length + pad(data.length) - (end - start);
  for (const other of doc.bufferViews) {
    if (other === at) continue;
    const pos = other.byteOffset ?? 0;
    if (pos >= end) other.byteOffset = pos + delta;
    else assert.ok(pos + other.byteLength <= start);
  }
  at.byteLength = data.length;
  return packAvatar(
    doc,
    [binary.subarray(0, start), data, new Uint8Array(pad(data.length)), binary.subarray(end)],
    binary.length + delta,
  );
}
export function prepare(key, h) {
  const fitted = Float32Array.from(h.pos, (x) => x * 0.001);
  const { guide } = finish(key, { fitted });
  return async (tone, model) => {
    const other = readAvatar(await exportCut(character(key, tone), { name: key, guide }));
    const uv = (asset) => stream(asset, mesh(asset.doc).attributes.TEXCOORD_0);
    const a = uv(model),
      b = uv(other);
    assert.ok(a.length === b.length && a.every((v, i) => v === b[i]), "UV layout changed");
    return splice(model, colorView(model), viewData(other, colorView(other)));
  };
}
