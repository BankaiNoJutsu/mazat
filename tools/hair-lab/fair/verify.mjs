// Reopen every saved file. Verify the *actual export* rather than the
// in-memory generator or metrics from before the final paint and weights.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { cut } from "../planes/design.mjs";
import { mesh, viewData, dyes } from "../finish/export.mjs";
import { colorView } from "./albedo.mjs";
import { dir, file, area, initial, versions } from "./files.mjs";
import { targets } from "./profiles.mjs";
import { inspector, selfCross } from "./guard.mjs";
import { processCut } from "./trial.mjs";
import { model } from "../stack/travel.mjs";
import { measure } from "./locks.mjs";
import { Vector3 } from "three";

const colors = process.argv.includes("--quick") ? ["honey"] : dyes;
const changes = { POSITION: 3, NORMAL: 3, JOINTS_0: 4, WEIGHTS_0: 4 };
const read = (key, ver, tone) => readAvatar(readFileSync(file(ver, key, tone)));
const json = (name) => JSON.parse(readFileSync(resolve(dir, name + ".json"), "utf8"));
const attr = (m, field) => stream(m, mesh(m.doc).attributes[field]);
const equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const fields = (m) => Object.fromEntries(Object.keys(changes).map((k) => [k, attr(m, k)]));
function unchanged(before, after, ver) {
  const a = before.doc,
    b = after.doc;
  assert.equal(b.asset.extras.mazatHair.recipe.curveStudy, ver);
  for (const prop of [
    "nodes",
    "meshes",
    "scenes",
    "skins",
    "materials",
    "extensions",
    "extensionsRequired",
    "extensionsUsed",
    "images",
    "textures",
    "samplers",
    "animations",
  ])
    assert.deepEqual(b[prop], a[prop], prop);
  const ix = mesh(a).attributes;
  const albedo = colorView(before);
  assert.equal(albedo, colorView(after));
  const allowed = new Set(Object.keys(changes).map((key) => a.accessors[ix[key]].bufferView));
  if (ver === "shape") allowed.add(albedo);
  assert.equal(a.accessors.length, b.accessors.length);
  for (const [i, t] of a.accessors.entries()) {
    if (i !== ix.POSITION) assert.deepEqual(b.accessors[i], t);
    else
      for (const k of Object.keys(t))
        if (!["min", "max"].includes(k)) assert.deepEqual(b.accessors[i][k], t[k]);
  }
  assert.equal(a.bufferViews.length, b.bufferViews.length);
  for (let i = 0; i < a.bufferViews.length; i++) {
    if (allowed.has(i)) continue;
    const data = viewData(after, i);
    assert.ok(Buffer.compare(viewData(before, i), data) === 0, "Changed outside lock surface at view " + i);
  }
  if (ver === "shape") assert.ok(Buffer.compare(viewData(before, albedo), viewData(after, albedo)) !== 0);
}
function inspect(m, h, ids, raw, ver, baseline) {
  const after = fields(m);
  const skin = m.doc.skins[m.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const { scale, delta } = scalpFrame(m);
  const lengths = after.POSITION.length / 3;
  assert.equal(lengths, ids.length);
  for (let k = 0; k < lengths; k++) {
    for (const [key, size] of Object.entries(changes)) {
      const u = after[key];
      for (let off = size * k; off < size * (k + 1); off++) {
        assert.ok(Number.isFinite(u[off]));
        if (!ids[k]) assert.equal(u[off], raw[key][off], key + " outside target");
        if (baseline) assert.equal(u[off], baseline[key][off], key + " varies with dye or paint");
      }
    }
    if (!ids[k]) continue;
    const norm = Math.hypot(...after.NORMAL.subarray(3 * k, 3 * k + 3));
    assert.ok(Math.abs(norm - 1) < 1e-5);
    let sum = 0;
    for (let col = k * 4; col < k * 4 + 4; col++) {
      assert.ok(after.JOINTS_0[col] < skin.joints.length);
      const w = after.WEIGHTS_0[col];
      assert.ok(w >= 0 && w <= 1);
      sum += w;
    }
    assert.ok(Math.abs(sum - 1) < 1e-5);
  }
  if (!baseline)
    for (const [name, stroke] of h.strokes) {
      const p = stroke.section.el;
      if (!ids[p.start / 3]) continue;
      const rows = Array.from({ length: p.n + 1 }, (_, j) =>
        Array.from({ length: p.m + p.back + 1 }, (_, i) => {
          const at = p.start + p.stride * j + 3 * i;
          const point = new Vector3().fromArray(after.POSITION, at);
          if (!j || (["smooth", "auto"].includes(ver) && j === p.n))
            assert.ok(
              point.distanceTo(new Vector3().fromArray(raw.POSITION, at)) < 1e-8,
              "Anchor moved " + name,
            );
          return point.sub(new Vector3(...delta)).multiplyScalar(1000 / scale);
        }),
      );
      for (const row of rows) assert.ok(row[0].distanceTo(row.at(-1)) < 1e-3, "Open seam " + name);
      const report = inspector(h, stroke)(rows);
      assert.ok(
        report.outward > 0 && report.reverse > 0 && report.area > 1e-8 && report.thin > 1e-4,
        "Bad faces " + name,
      );
      assert.equal(selfCross(h, stroke, rows), undefined, "Crossed lock " + name);
      const score = measure(rows, p.m);
      assert.ok(score.peak <= Math.max(32, 360 / p.n) + 0.03, "Peak angle " + name);
    }
  return after;
}
let count = 0;
for (const key of Object.keys(area)) {
  const { h } = cut(key),
    ids = new Uint8Array(h.pos.length / 3),
    first = {};
  for (const [
    name,
    {
      section: { el: p },
    },
  ] of h.strokes)
    if (targets(key, name, "smooth")) ids.fill(1, p.start / 3, (p.start + p.stride * p.length) / 3);
  for (const tone of colors) {
    const before = read(key, initial(key), tone);
    const raw = fields(before);
    for (const ver of tone === "honey" ? [...versions, "auto"] : versions) {
      const m = read(key, ver, tone);
      unchanged(before, m, ver);
      const colorGroup = ver === "form" ? "shape" : ver;
      // Confirm that the code in the checkout still produces the saved
      // surface. Other dyes and the alternate paint must match it exactly.
      if (!first[colorGroup]) {
        const generated = read(key, initial(key), tone);
        processCut(key, ver, generated);
        for (const k of ["POSITION", "NORMAL"])
          assert.ok(equal(attr(generated, k), attr(m, k)), "Outdated " + key + " " + ver + " " + k);
      }
      const exportData = inspect(m, h, ids, raw, ver, first[colorGroup]);
      first[colorGroup] ??= exportData;
      count++;
    }
  }
  if (!process.argv.includes("--files-only")) {
    const skin = json("face-" + key),
      anim = json("animation-" + key);
    assert.equal(anim.takes, 18);
    assert.equal(anim.frames, 1819);
    assert.equal(skin.checked, anim.frames);
    const source = model(key, "joined").hash;
    assert.equal(anim.base, source, "Recheck animation against the current rig");
    assert.equal(skin.base, source, "Recheck the current face");
    for (const v of [initial(key), "smooth", "shape", "auto"]) {
      const hash = model(key, v).hash;
      assert.equal(anim.versions[v].hash, hash, "Stale animation report for " + key + " " + v);
      assert.equal(
        skin[v === initial(key) ? "before" : v].hash,
        hash,
        "Stale face report for " + key + " " + v,
      );
    }
    for (const ver of ["smooth", "shape", "auto"]) {
      assert.equal(skin[ver].frames.length, 0);
      assert.deepEqual(skin[ver].hits, {});
      const { rows, ears } = anim.versions[ver];
      const old = anim.versions[initial(key)].rows;
      const peak = (stats) => Math.max(...stats.map((r) => r.worst.peak));
      assert.ok(peak(rows) < peak(old), "More abrupt motion on " + key);
      assert.equal(rows.length, [...h.strokes.keys()].filter((n) => targets(key, n, "smooth")).length);
      if (["layers", "curve"].includes(key)) {
        assert.equal(ears.length, 5);
        for (const sample of ears) {
          assert.equal(sample.hits, 0);
          assert.equal(sample.checked, 2 * anim.frames);
        }
      }
    }
  }
  console.log(
    key,
    ids.reduce((a, b) => a + b, 0),
    "selected vertices of",
    ids.length,
    "·",
    h.faces.length / 3,
    "triangles",
  );
}
console.log("Verified", count, "reopened exports across", colors.length, "colors.");
