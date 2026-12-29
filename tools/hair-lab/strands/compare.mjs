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
const cel = process.argv.includes("--cel");
const planes = cel || process.argv.includes("--planes");
if (cel && process.argv.includes("--planes")) throw Error("Choose one comparison");
const vrms = resolve(out, "vrm"),
  dest = resolve(out, cel ? "cel" : planes ? "planes" : "gallery", "method");
for (const dir of [vrms, dest]) mkdirSync(dir, { recursive: true });
const requested = process.argv.slice(2).filter((x) => x !== "--planes" && x !== "--cel");
const data = [];
for (const name of requested.length ? requested : cuts) {
  assert.ok(Object.hasOwn(details, name), "Unknown lock study");
  const { parent, child, turns } =
    cel && name === "tails"
      ? { parent: "cheek wing 1", child: "cheek feather 1", turns: [23, 63, -19] }
      : cel && name === "shag"
        ? { ...details[name].lock, turns: [8, 33, -32] }
        : details[name].lock;
  const models = [];
  let control;
  for (const first of [true, false]) {
    const rounded = first && !planes;
    const { h, recipe, draw } = cel || (planes && !first) ? cut(name) : draft(name, {}, { rounded });
    const master = h.strokes.get(parent),
      branch = h.strokes.get(child);
    assert.ok(master, parent);
    if (rounded) control = master.guide.keys;
    else {
      if (!planes) assert.deepEqual(master.guide.keys, control);
      assert.ok(branch && branch.start === master.end, "Tip must directly follow " + parent);
    }
    const kind = cel
      ? first
        ? "planes"
        : "cel"
      : planes
        ? first
          ? "matte"
          : "planes"
        : rounded
          ? "round"
          : "carved";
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
    // Center the tightest camera on the portion that emerges from the main lock.
    // The model stays intact so the join can be judged in context.
    const root = cel
      ? {
          start: branch.start,
          end: branch.start + 3 * Math.ceil((branch.end - branch.start) * (name === "shag" ? 0.291 : 0.206)),
          indices: ix.length,
        }
      : null;
    models.push({ id, kind, range, tri, root });
    console.log(name, kind, tri, "section triangles", metrics(bytes).triangles, "total");
  }
  data.push({ name, turns, models });
}
await stage(async (run) => {
  for (const { name, turns, models } of data) {
    const points = [],
      roots = [];
    const load = ({ id }) => run("load", { id, width: 768, height: 864, ss: 2 });
    for (const item of models) {
      await load(item);
      points.push(...(await run("inspectSection", item.range)));
      if (cel) roots.push(...(await run("inspectSection", item.root)));
    }
    const cameras = [];
    for (const az of turns) cameras.push(await run("frameSection", { points, az, pitch: 3, pad: 1.215 }));
    const close = [];
    if (cel)
      for (const az of turns)
        close.push(await run("frameSection", { points: roots, az, pitch: 3, pad: 1.417 }));
    for (const model of models) {
      await load(model);
      for (const mode of cel ? ["context", "join", "piece"] : ["context", "piece"]) {
        if (mode === "piece") await run("inspectSection", { ...model.range, hide: true });
        for (const [i, camera] of cameras.entries()) {
          const [y, z, span] = camera.focus;
          const view =
            mode === "join"
              ? close[i]
              : { ...camera, focus: [y, z, mode === "piece" ? span : Math.max(0.234, span * 1.467)] };
          const filename = ["lock", name, model.kind, mode, i].join("-") + ".webp";
          save(resolve(dest, filename), await run("frame", view));
        }
      }
    }
    console.log("Checked", name, turns);
  }
});
