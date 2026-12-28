import { stride } from "./stride.mjs";
import { join } from "../fold/join.mjs";
import { cel } from "../fold/export.mjs";
import { rest } from "./measure.mjs";
import { profile, profiles } from "./pilot.mjs";
import { packAvatar, readAvatar } from "../../../src/avatar.js";
import { syncBounds, stream } from "../../../src/fit.js";
import { metrics, out, character, exportCut } from "../export.mjs";
import { mesh, dyes, viewData } from "../finish/export.mjs";
import { lockStudy } from "../cases.mjs";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { Vector3, Quaternion } from "three";
import { checkFaces } from "../strands/check-faces.mjs";
// Keep the authored facets aligned with a changing tangent. Recomputing
// all normals from the mesh here loses the stylized lighting pass.
function carry(m, target, n) {
  const a = new Vector3(),
    b = new Vector3(),
    v = new Vector3(),
    q = new Quaternion();
  for (const p of m.parts) {
    const end = p.start + p.length * p.stride;
    for (let i = p.start; i < end; i += 3) {
      const low = i - p.stride < p.start ? i : i - p.stride,
        high = i + p.stride >= end ? i : i + p.stride;
      a.fromArray(m.pos, high).sub(v.fromArray(m.pos, low));
      b.fromArray(target, high).sub(v.fromArray(target, low));
      if (a.equals(b) || Math.min(a.lengthSq(), b.lengthSq()) < 1e-10) continue;
      q.setFromUnitVectors(a.normalize(), b.normalize());
      v.fromArray(n, i).applyQuaternion(q).normalize().toArray(n, i);
    }
  }
}

// Paint the start of both return strands from their actual neighbours
// after fitting. Keep the old coordinates for the procedural colour map.
function coat(pos) {
  const job = cel("tails");
  const { guide } = job;
  for (const side of [-1, 1]) {
    const find = (k) => guide.parts.find((q) => q.name === k + " " + side);
    const { hits } = join({ ...guide, pos }, find("ribbon reprise"), find("ribbon arc 3"), {
      reach: 19,
      from: 0.243,
      to: 0.56,
    });
    assert.ok(hits > 0, "Unseated return strand");
  }
  return job;
}

function verify(control, trial, source, study) {
  const a = control.doc,
    b = trial.doc;
  const p = mesh(a);
  const { POSITION, NORMAL, JOINTS_0, WEIGHTS_0 } = p.attributes;
  const allowed = [POSITION, NORMAL, JOINTS_0, WEIGHTS_0].map((id) => a.accessors[id].bufferView);
  if (source.name === "tails") {
    const tex = a.materials[p.material].pbrMetallicRoughness.baseColorTexture;
    allowed.push(a.images[a.textures[tex.index].source].bufferView);
  }
  const asset = structuredClone(b.asset);
  assert.equal(asset.extras.mazatHair.recipe.followStudy, study);
  delete asset.extras.mazatHair.recipe.followStudy;
  assert.deepEqual(asset, a.asset);
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
    if (!["buffers", "bufferViews", "asset", "accessors"].includes(k)) assert.deepEqual(b[k], a[k], k);
  const accessors = structuredClone(a.accessors);
  syncBounds(accessors[POSITION], stream(trial, POSITION));
  assert.deepEqual(accessors, b.accessors);
  assert.equal(a.bufferViews.length, b.bufferViews.length);
  const changed = a.bufferViews.flatMap((_, i) =>
    viewData(control, i).equals(viewData(trial, i)) ? [] : [i],
  );
  assert.deepEqual(
    changed,
    allowed.sort((x, y) => x - y),
    "Unexpected change outside the draped hair",
  );
  const active = new Set();
  for (const p of source.parts)
    for (let j = p.start; j < p.start + p.length * p.stride; j += 3) active.add(j / 3);
  for (const id of [POSITION, NORMAL, JOINTS_0, WEIGHTS_0]) {
    const original = stream(control, id),
      result = stream(trial, id);
    const n = id === POSITION || id === NORMAL ? 3 : 4;
    for (let i = 0; i < result.length; i += n) {
      if (!active.has(i / n))
        for (let j = 0; j < n; j++) assert.equal(result[i + j], original[i + j], "Edited a fixed section");
      if (id === NORMAL) assert.ok(Math.abs(Math.hypot(result[i], result[i + 1], result[i + 2]) - 1) < 0.001);
    }
  }
  return checkFaces({ ...source.h, pos: stream(trial, POSITION) });
}

const study = process.argv.includes("--stride") ? "stride" : "flow";
const args = process.argv.slice(2).filter((k) => k !== "--stride");
assert.ok(
  lockStudy && args.every((v) => dyes.includes(v) || v in profiles),
  "Use study 03 and select a cut or dye",
);
const tones = args.filter((v) => dyes.includes(v)),
  keys = Object.keys(profiles).filter((k) => args.includes(k));
for (const key of keys.length ? keys : Object.keys(profiles)) {
  let pigment;
  for (const dye of tones.length ? tones : dyes) {
    const m = rest(key, "cel", dye);
    const active = study === "stride" ? stride(profile(m)) : profile(m);
    let model = m.model;
    if (key === "tails") {
      pigment ??= coat(active.pos);
      const { apply, guide } = pigment;
      model = readAvatar(apply(await exportCut(character(key, dye), { name: key, guide }), dye).raw);
    }
    const { doc, binary } = model,
      attrs = mesh(doc).attributes;
    carry(m, active.pos, stream(model, attrs.NORMAL));
    stream(model, attrs.POSITION).set(active.pos);
    stream(model, attrs.JOINTS_0).set(active.joints);
    stream(model, attrs.WEIGHTS_0).set(active.weights);
    syncBounds(doc.accessors[attrs.POSITION], active.pos);
    doc.asset.extras.mazatHair.recipe.followStudy = study;
    const raw = packAvatar(doc, [binary], binary.byteLength);
    const result = metrics(raw);
    assert.ok(result.triangles < 30000);
    const checked = verify(rest(key, "cel", dye).model, readAvatar(raw), m, study);
    const target = resolve(out, "vrm", study + "-" + key + "-" + dye);
    writeFileSync(target + ".vrm", raw);
    writeFileSync(target + ".json", JSON.stringify(result));
    console.log(
      key,
      dye,
      result.triangles,
      "triangles,",
      result.chains,
      "chains,",
      checked,
      "front faces checked",
    );
  }
}
