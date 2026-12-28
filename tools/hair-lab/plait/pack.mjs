import { copyFileSync, mkdirSync, readdirSync, writeFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { folder } from "../render.mjs";
import { catalog, looks, lockStudy } from "../cases.mjs";
import { details } from "../strands/experiments.mjs";
import { dyes } from "../finish/export.mjs";
assert.ok(lockStudy, "Set MAZAT_HAIR_STUDY to 03");
const dest = resolve(folder, "crown"),
  controls = resolve(folder, "joined"),
  source = resolve(folder, "plait");
const samples = ["joined", "ridge", "crest"];
const config = {
  title: "Hair Lab 08",
  code: "crown-08",
  cuts: { tails: { title: catalog.tails.title, pigment: catalog.tails.pigment, ref: details.tails.name } },
  dyes: Object.fromEntries(dyes.map((key) => [key, looks[key].name])),
  samples,
  labels: ["Lab 07", "Swept", "Tucked"],
  planes: true,
  cel: true,
  layer: true,
  focus: {
    name: "High Pigtails",
    start: 4,
    guide: "Compare the part from the back, then turn to see where the hair gathers at the ties.",
    details: { tails: ["Crown", "Follow the overlap toward each tie. Open Crown to lift the tails away."] },
    modes: { context: "In cut", join: "Ties", piece: "Base" },
    button: "Crown",
    explain: [
      "The earlier cut, with a straight part and matching ridges on both sides.",
      "A finer part with staggered sections. The crown is smoother in both new versions.",
      "A deeper turn at the part. A few tapered locks cover the painted lines underneath. Both versions use the same mesh and motion.",
    ],
    previous: "https://hair-studio-07.mazat-study-b0464cbd2e864a.pages.dev/",
    returnLabel: "Compare with the editor in Hair Lab 07",
  },
};
const files = new Set(["keys.js"]);
const take = (base, path) => {
  const from = resolve(base, path),
    to = resolve(dest, path);
  assert.ok(statSync(from).size > 0 && !files.has(path), path);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
  files.add(path);
};
const finish = fileURLToPath(new URL("../finish/", import.meta.url));
for (const p of ["index.html", "review.js", "finish.css"]) take(finish, p);
for (const p of ["_headers", "fawn.svg", "inter.woff2", "inter-license.txt"]) take(controls, p);
for (let i = 0; i < 7; i++) for (const key of ["", "c"]) take(controls, "refs/tails-" + key + i + ".webp");
for (const version of samples) {
  for (const dye of dyes)
    for (let i = 52; i <= 65; i++)
      take(
        version === "joined" ? controls : source,
        "shots/" + [version, "tails", dye, i].join("-") + ".webp",
      );
  if (version !== "joined")
    for (const mode of ["piece", "join", "context"])
      for (let i = 0; i < 3; i++) take(source, "method/lock-tails-" + [version, mode, i].join("-") + ".webp");
}
writeFileSync(resolve(dest, "keys.js"), "window.FINISHES=" + JSON.stringify(config) + ";\n");
const list = readdirSync(dest, { recursive: true })
  .filter((s) => statSync(resolve(dest, s)).isFile())
  .map((s) => s.replaceAll("\\", "/"));
assert.deepEqual(new Set(list), files, "The site must contain only the selected images and viewer files");
console.log(config.title, files.size, "files", dest);
