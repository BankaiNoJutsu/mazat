// Pack a positive list. Never stage authoring files, VRMs or raw reference assets.
import {
  existsSync,
  readFileSync,
  copyFileSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
  statSync,
} from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { folder } from "../render.mjs";
import { catalog, looks, lockStudy } from "../cases.mjs";
import { details } from "../strands/experiments.mjs";
import { dyes } from "../finish/export.mjs";
import { timeline } from "../stack/scenes.mjs";
import { proof } from "./examples.mjs";
import { area, dir, initial, versions } from "./files.mjs";
assert.ok(lockStudy, "Set MAZAT_HAIR_STUDY to 03");

const dest = resolve(dir, "site"),
  joined = resolve(folder, "joined");
const local = fileURLToPath(new URL("./", import.meta.url));
const cuts = {},
  degrees = [-27, 0, 39, 62, 84];
const files = new Set(["keys.js", "samples.js"]);
let bytes = 0;
function take(base, file, to = file) {
  const src = resolve(base, file),
    out = resolve(dest, to);
  const { size } = statSync(src);
  assert.ok(size > 0 && size < 24e6 && !files.has(to), to);
  mkdirSync(dirname(out), { recursive: true });
  if (!existsSync(out) || statSync(out).size !== size || !readFileSync(src).equals(readFileSync(out)))
    copyFileSync(src, out);
  files.add(to);
  bytes += size;
}
for (const name of ["index.html", "review.js", "fair.css", "curves.html", "curves.js"]) take(local, name);
writeFileSync(resolve(dest, "samples.js"), "window.SAMPLES=" + JSON.stringify(proof()) + ";\n");
for (const file of ["_headers", "fawn.svg", "inter.woff2", "inter-license.txt"]) take(joined, file);
for (const key of Object.keys(area)) {
  const clips = timeline(key).map(({ id, label, start, count, frame }) => ({
    id,
    label,
    start,
    count,
    frame,
  }));
  const base = initial(key);
  cuts[key] = {
    name: catalog[key].title,
    ref: details[key].name,
    base,
    clips,
    pigment: catalog[key].pigment,
  };
  for (const t of dyes)
    for (const v of [base, ...versions]) {
      for (let i = 52; i <= 65; i++) {
        const name = [v, key, t, i].join("-") + ".webp";
        if (v === base) take(base === "crest" ? resolve(folder, "plait") : joined, "shots/" + name);
        else take(dir, name, "shots/" + name);
      }
      for (const section of ["scene", "group", "solo"])
        for (const angle of degrees) take(dir, "locks/" + [v, key, t, section, angle].join("-") + ".webp");
    }
  // Geometry-only comparison on the actual haircut, in one palette.
  for (let i = 59; i <= 65; i++) {
    const name = "auto-" + key + "-honey-" + i + ".webp";
    take(dir, name, "shots/" + name);
  }
  for (const section of ["group", "solo"])
    for (const angle of degrees)
      take(dir, "locks/" + ["auto", key, "honey", section, angle].join("-") + ".webp");
  for (let i = 0; i < 7; i++) for (const c of ["", "c"]) take(joined, "refs/" + key + "-" + c + i + ".webp");
  take(dir, "motion/" + key + ".mp4");
  for (const { start, count } of clips)
    for (let i = start; i < start + count; i++) take(dir, "motion/" + key + "-" + i + ".webp");
}
const config = {
  study: "fair-09",
  cuts,
  degrees,
  tones: Object.fromEntries(dyes.map((t) => [t, looks[t].name])),
};
writeFileSync(resolve(dest, "keys.js"), "window.LAB=" + JSON.stringify(config) + ";\n");
const list = readdirSync(dest, { recursive: true })
  .filter((f) => statSync(resolve(dest, f)).isFile())
  .map((f) => f.replaceAll("\\", "/"));
assert.deepEqual(new Set(list), files, "Unlisted files in the preview. Pack to a clean directory.");
console.log(files.size, "files", Math.ceil(bytes / 1e6), "MB total in", dest);
