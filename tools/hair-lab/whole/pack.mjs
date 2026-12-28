import { resolve, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import {
  mkdirSync,
  readdirSync,
  writeFileSync,
  readFileSync,
  statSync,
  existsSync,
  copyFileSync,
} from "node:fs";
import assert from "node:assert/strict";
import { wholeStudy, catalog, cuts, looks } from "../cases.mjs";
import { base } from "../export.mjs";
import { dir, tones, code, vrm } from "./export.mjs";
import { data, groups, editions, soloAngles, fringeAngles, frames } from "./views.mjs";
import { targets, versions } from "./isolate.mjs";
import { timeline } from "./action.mjs";
import { areas } from "./cut.mjs";
import { cameraIndex } from "./coverage.mjs";
const local = fileURLToPath(new URL("./", import.meta.url)),
  dest = resolve(dir, "site");
// Preview stills while the motion pass is running. Only the unqualified
// command checks a complete gallery suitable for publication.
const preview = process.argv.includes("--preview");
const ui = process.argv.includes("--ui"),
  refs = process.env.MAZAT_HAIR_REFS;
assert.ok(wholeStudy, "Set MAZAT_HAIR_STUDY=04");
assert.ok(ui || refs, "MAZAT_HAIR_REFS points to a local review library with the Phone/refs stills.");
const counters = { files: 0, bytes: 0 };
const inventory = new Set();
function include(base, name, rel = name) {
  const src = resolve(base, name),
    dst = resolve(dest, rel);
  const { size } = statSync(src);
  assert.ok(size > 0 && size < 24e6 && !inventory.has(rel) && !relative(dest, dst).startsWith(".."), rel);
  mkdirSync(dirname(dst), { recursive: true });
  if (!existsSync(dst) || statSync(dst).size !== size || !readFileSync(src).equals(readFileSync(dst)))
    copyFileSync(src, dst);
  inventory.add(rel);
  counters.files++;
  counters.bytes += size;
}
function create(name, body) {
  writeFileSync(resolve(dest, name), body);
  inventory.add(name);
  counters.files++;
  counters.bytes += Buffer.byteLength(body);
}
for (const file of ["index.html", "whole.css", "review.js"]) include(local, file);
include(base, "src/marks/fawn.svg", "fawn.svg");
include(base, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "inter.woff2");
include(base, "node_modules/@fontsource-variable/inter/LICENSE", "inter-license.txt");
create(
  "_headers",
  "/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n",
);
const notes = {
  hime: [
    "Hoshimi Miyabi",
    "A level fringe with a few narrow breaks, stepped cheek pieces and a long, straight fall.",
    "Blunt fringe and cheek steps",
  ],
  wolf: [
    "Ellen Joe",
    "Offset sweeps across the brow, curled ends by the ears and two lengths at the nape.",
    "Offset fringe and dark underlayers",
  ],
  curtain: [
    "Dr. Ratio",
    "Two arcs frame an open part. A single longer curl crosses the brow.",
    "Height at the part and a long center curl",
  ],
  side: [
    "Yoimiya",
    "The paired tails stay short. Curved bangs lead into the gathered sides.",
    "Layered bangs and gathered roots",
  ],
};
const colors = { hime: "#484966", wolf: "#563956", curtain: "#5b598a", side: "#f4ac6a" };
const library = {};
const indexPath = resolve(dir, "picking.json");
const cameras = ui && existsSync(indexPath) ? JSON.parse(readFileSync(indexPath)) : await cameraIndex();
if (!ui) writeFileSync(indexPath, JSON.stringify(cameras));
const clips = timeline().map(({ id, label, count, frame, start }) => ({ id, label, count, frame, start }));
const numFrames = clips.reduce((n, t) => n + t.count, 0);
for (const key of cuts) {
  const { rows } = data(key);
  const { title, muse } = catalog[key];
  const [reference, description, study] = notes[key];
  const auto = rows.filter((r) => !r.directed).length,
    fringe = rows.filter((r) => r.zone === "fringe");
  const records = rows.map(({ zone, name, directed, shift }, i) => ({
    zone,
    name,
    directed,
    no: rows.slice(0, i + 1).filter((r) => r.zone === zone).length,
    shift: +shift.toFixed(1),
  }));
  const sets = groups(rows).map(({ id, ids }) => ({
    id,
    name: areas[id] ?? "All locks",
    count: ids.length,
    lead: ids.filter((i) => rows[i].directed).length,
  }));
  const count = (v) => JSON.parse(readFileSync(resolve(vrm, code(v, key, "honey") + ".json"))).triangles;
  library[key] = {
    cameras: cameras[key],
    title,
    reference,
    description,
    study,
    color: colors[key],
    auto,
    fringe: fringe.length,
    sets,
    locks: records,
    triangles: count("mixed"),
    current: count("stock"),
  };
  if (ui) continue;
  for (const v of editions)
    for (const [i] of frames(key).entries()) {
      for (const tone of tones) include(dir, "images/" + code(v, key, tone) + "-" + i + ".webp");
      if (v !== "stock") include(dir, "ids/" + [v, key, i].join("-") + ".png");
    }
  for (const v of versions)
    for (const t of targets(rows)) {
      if (v === "mixed" && t.single && !t.directed) continue;
      for (const [i] of soloAngles.entries()) include(dir, "locks/" + [v, key, t.id, i].join("-") + ".webp");
    }
  for (let i = 0; i < 7; i++)
    for (const zoom of ["", "c"])
      include(
        resolve(refs, "Phone", "refs"),
        muse.toLowerCase() + "-" + zoom + i + ".webp",
        "ref/" + key + "-" + zoom + i + ".webp",
      );
  if (preview) continue;
  include(dir, "motion/" + key + ".mp4");
  for (let i = 0; i < numFrames; i++) include(dir, "motion/" + key + "-" + i + ".webp");
}
create(
  "data.js",
  "window.REVIEW=" +
    JSON.stringify({
      revision: "whole-10",
      library,
      clips,
      areas,
      tones: Object.fromEntries(tones.map((t) => [t, looks[t].name])),
      fringeAngles,
      soloAngles,
    }) +
    ";\n",
);
if (!ui && !preview) {
  const actual = readdirSync(dest, { recursive: true, withFileTypes: true }).filter((s) => !s.isDirectory());
  for (const file of actual) {
    const path = relative(dest, resolve(file.parentPath, file.name)).replaceAll("\\", "/");
    assert.ok(file.isFile() && inventory.has(path), "Unexpected file " + path);
  }
  assert.ok(actual.length === inventory.size && actual.length < 20000);
}
console.log(
  counters.files,
  ui ? "UI files" : preview ? "preview files" : "allowlisted review files",
  Math.round(counters.bytes / 1e6),
  "MB",
);
