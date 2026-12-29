import { copyFileSync, statSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { folder } from "../render.mjs";
import { cuts, catalog, looks, lockStudy } from "../cases.mjs";
import { dyes } from "./export.mjs";
import { timeline } from "../stack/scenes.mjs";
import { samples, planes, cel, layer, joined, labels, study, code, title } from "./round.mjs";
import assert from "node:assert/strict";
assert.ok(lockStudy, "Select study 03");
const root = resolve(folder, study);
const src = resolve(folder, "gallery");
import { details } from "../strands/experiments.mjs";
const source = fileURLToPath(new URL(".", import.meta.url));
function check(path) {
  const file = resolve(root, path);
  assert.ok(statSync(file).size > 0, path);
  return file;
}
for (const k of cuts) {
  check("motion/" + k + ".mp4");
  if (joined)
    for (const { start, count } of timeline(k))
      for (let n = start; n < start + count; n++) check("frames/" + k + "-" + n + ".webp");
  if (planes)
    for (const type of cel ? ["piece", "context", "join"] : ["piece", "context"])
      for (const kind of samples.slice(1))
        for (let turn = 0; turn < 3; turn++) check(["method/lock", k, kind, type, turn].join("-") + ".webp");
  for (const n of ["", "c"]) for (let i = 0; i < 7; i++) check("refs/" + k + "-" + n + i + ".webp");
  for (const sample of samples)
    for (const dye of dyes)
      for (let view = 52; view < 66; view++)
        check("shots/" + sample + "-" + k + "-" + dye + "-" + view + ".webp");
}
for (const asset of ["fawn.svg", "inter.woff2", "inter-license.txt", "_headers"])
  copyFileSync(resolve(src, asset), resolve(root, asset));
const data = {
  cuts: Object.fromEntries(
    cuts.map((key) => [
      key,
      { title: catalog[key].title, pigment: catalog[key].pigment, ref: details[key].name },
    ]),
  ),
  dyes: Object.fromEntries(dyes.map((k) => [k, looks[k].name])),
  samples,
  labels,
  planes,
  ...(cel ? { cel: true } : {}),
  ...(layer ? { layer: true } : {}),
  ...(joined
    ? {
        timeline: Object.fromEntries(
          cuts.map((k) => [
            k,
            timeline(k).map(({ id, label, frame, start, count }) => ({ id, label, frame, start, count })),
          ]),
        ),
      }
    : {}),
  title,
  code,
};
writeFileSync(resolve(root, "keys.js"), "window.FINISHES=" + JSON.stringify(data) + ";\n");

for (const f of ["_headers", "fawn.svg", "inter.woff2", "inter-license.txt", "keys.js"]) check(f);
for (const f of ["index.html", "finish.css", "review.js"]) copyFileSync(resolve(source, f), resolve(root, f));
console.log(title, root);
