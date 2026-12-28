// Render physical sections directly from two reloaded exports. Both use
// the same swatch. Default compares cross sections with unchanged rails.
// --planes compares the Matte rails to the revised cut from Study 04.
import assert from "node:assert/strict";
import { cut } from "../planes/design.mjs";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { character, exportCut, out, metrics } from "../export.mjs";
import { stage, save } from "../render.mjs";
import { draft } from "../salon/index.mjs";
import { polish } from "../salon/finish.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { details } from "./experiments.mjs";

assert.ok(lockStudy, "Select study 03");
const planes = process.argv.includes("--planes");
const vrms = resolve(out, "vrm"),
  dest = resolve(out, planes ? "planes" : "gallery", "method");
for (const dir of [vrms, dest]) mkdirSync(dir, { recursive: true });
const requested = process.argv.slice(2).filter((x) => x !== "--planes");
const data = [];
for (const name of requested.length ? requested : cuts) {
  assert.ok(Object.hasOwn(details, name), "Unknown lock study");
  const { parent, child, turns } = details[name].lock;
  const models = [];
  let control;
  for (const first of [true, false]) {
    const rounded = first && !planes;
    const { h, recipe, draw } = planes && !first ? cut(name) : draft(name, {}, { rounded });
    const master = h.strokes.get(parent),
      branch = h.strokes.get(child);
    assert.ok(master, parent);
    if (rounded) control = master.guide.keys;
    else {
      if (!planes) assert.deepEqual(master.guide.keys, control);
      assert.ok(branch && branch.start === master.end, "Tip must directly follow " + parent);
    }
    const kind = planes ? (first ? "matte" : "planes") : rounded ? "round" : "carved";
    const id = planes ? kind + "-" + name + "-honey" : "lock-" + name + "-" + kind + "-honey";
    const bytes = planes
      ? readFileSync(resolve(vrms, id + ".vrm"))
      : await exportCut(character(name), { name, guide: polish(h, recipe, draw) });
    const avatar = readAvatar(bytes),
      { doc } = avatar;
    const prim = doc.meshes[doc.nodes.find((n) => n.name === "Hair" && n.mesh != null).mesh].primitives[0];
    const ix = stream(avatar, prim.indices);
    assert.ok(ix.length === h.faces.length && ix.every((i, j) => i === h.faces[j]), "Lost named triangles");
    if (!planes) {
      writeFileSync(resolve(vrms, id + ".vrm"), bytes);
      writeFileSync(resolve(vrms, id + ".json"), JSON.stringify(metrics(bytes)));
    }
    const range = { start: master.start, end: branch?.end ?? master.end, indices: ix.length };
    const tri = (range.end - range.start) / 3;
    assert.ok(tri > 90 && tri < 2200);
    models.push({ id, kind, range, tri });
    console.log(name, kind, tri, "section triangles", metrics(bytes).triangles, "total");
  }
  data.push({ name, turns, models });
}
await stage(async (run) => {
  for (const { name, turns, models } of data) {
    const points = [];
    const load = ({ id }) => run("load", { id, width: 768, height: 864, ss: 2 });
    for (const item of models) {
      await load(item);
      points.push(...(await run("inspectSection", item.range)));
    }
    const cameras = [];
    for (const az of turns) cameras.push(await run("frameSection", { points, az, pitch: 3, pad: 1.215 }));
    for (const model of models) {
      await load(model);
      for (const mode of ["context", "piece"]) {
        if (mode === "piece") await run("inspectSection", { ...model.range, hide: true });
        for (const [i, camera] of cameras.entries()) {
          const [y, z, span] = camera.focus;
          const view = { ...camera, focus: [y, z, mode === "piece" ? span : Math.max(0.234, span * 1.467)] };
          const filename = ["lock", name, model.kind, mode, i].join("-") + ".webp";
          save(resolve(dest, filename), await run("frame", view));
        }
      }
    }
    console.log("Checked", name, turns);
  }
});
