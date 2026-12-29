// Test each cast shadow and lock join on the saved VRM. The optional
// lighting direction is local to one rendered view.
import { stage, folder, save } from "../render.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const args = process.argv.slice(2);
const folderName = resolve(folder, "relight");
mkdirSync(folderName, { recursive: true });
const versions = ["planes", "cel"];
assert.ok(lockStudy && args.every((k) => cuts.includes(k)), "Select Lab 03 and a valid key");
const angles = [
  { az: 16, pitch: 1 },
  { az: 96, pitch: 6 },
  { az: -155, pitch: 8 },
];
const sun = [
  [1, 0.33, 0.05],
  [-0.92, 0.38, 0.08],
  [0.24, 0.27, -1],
  [-0.331, 1, 0.28],
];
await stage(async (run) => {
  for (const key of args.length ? args : cuts)
    for (const dye of ["inlay", "honey"]) {
      const views = angles.flatMap((view) => sun.map((light) => ({ ...view, sun: light, mode: "head" })));
      for (const kind of versions) {
        const id = kind + "-" + key + "-" + dye;
        await run("load", { id, width: 350, height: 394, ss: 2 });
        const data = await run("proof", { views, cols: sun.length });
        save(resolve(folderName, id + ".png"), data);
        console.log(id, views.length, "views");
      }
    }
});
