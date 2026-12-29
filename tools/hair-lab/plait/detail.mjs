// Show only original triangles from a reloaded VRM. Do not rescale
// individual layers between views. Render with the same scene and swatch.
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { lockStudy } from "../cases.mjs";
import { stage, save, folder } from "../render.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { mesh } from "../finish/export.mjs";
import { cut } from "../planes/design.mjs";
assert.ok(lockStudy, "Set MAZAT_HAIR_STUDY to 03");
const dest = resolve(folder, "plait/method");
mkdirSync(dest, { recursive: true });
const { h } = cut("tails"),
  indices = h.faces.length;
const [cap] = h.parts;
const range = (p) => {
  const first = p.start / 3,
    last = first + (p.stride * p.length) / 3;
  const lo = h.faces.findIndex((i) => i >= first && i < last);
  const hi = h.faces.findLastIndex((i) => i >= first && i < last) + 1;
  assert.ok(
    lo >= 0 &&
      hi > lo &&
      lo % 3 === 0 &&
      hi % 3 === 0 &&
      h.faces.slice(lo, hi).every((i) => i >= first && i < last),
    p.name,
  );
  return [lo, hi];
};
const base = range(cap),
  links = h.parts
    .filter((p) => /^(crown ground|nape wisp|collar|ear seat|ear return|high petal)/.test(p.name))
    .map(range);
assert.equal(cap.name, "crown ground");
const cameras = [];
await stage(async (run) => {
  for (const kind of ["ridge", "crest"]) {
    const id = kind + "-tails-honey";
    const m = readAvatar(readFileSync(resolve(folder, "vrm", id + ".vrm")));
    const index = stream(m, mesh(m.doc).indices);
    assert.ok(index.length === indices && index.every((i, j) => i === h.faces[j]));
    await run("load", { id, width: 896, height: 1008, ss: 2 });
    if (!cameras.length) {
      const points = await run("inspectSection", { indices, start: base[0], end: base[1] });
      for (const [az, pitch] of [
        [180, 11],
        [120, 41],
        [262, 14],
      ])
        cameras.push(await run("frameSection", { points, az, pitch, pad: 1.067 }));
    }
    for (const [mode, parts] of [
      ["context", null],
      ["join", links],
      ["piece", [base]],
    ]) {
      if (parts) await run("peel", { indices, parts });
      for (const [i, cam] of cameras.entries())
        save(resolve(dest, ["lock", "tails", kind, mode, i].join("-") + ".webp"), await run("frame", cam));
    }
    console.log(id, "9 layers");
  }
});
