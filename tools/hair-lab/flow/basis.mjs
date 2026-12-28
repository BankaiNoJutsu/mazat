import { stage, folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
assert.ok(lockStudy);
import { activities, additional } from "./activities.mjs";
const clips = process.argv.includes("--more")
  ? additional
  : process.argv.includes("--activities")
    ? activities
    : [null];
const keys = ["tails", "layers"];
mkdirSync(resolve(folder, "flow"), { recursive: true });
await stage(async (run) => {
  for (const clip of clips)
    for (const key of keys) {
      const id = "cel-" + key + "-honey";
      await run("load", { id, width: 320, height: 360, ss: 1 });
      const data = await run("motionBasis", { clip, frames: Array.from({ length: 120 }, (_, i) => i) });
      writeFileSync(resolve(folder, "flow", (clip ? key + "-" + clip : key) + ".json"), JSON.stringify(data));
      console.log(clip, key, data.length, data[0].body.a.length, data[0].hair.a.length);
    }
});
