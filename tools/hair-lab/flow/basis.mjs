import { stage, folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
assert.ok(lockStudy);
const keys = ["tails", "layers"];
mkdirSync(resolve(folder, "flow"), { recursive: true });
await stage(async (run) => {
  for (const key of keys) {
    const id = "cel-" + key + "-honey";
    await run("load", { id, width: 320, height: 360, ss: 1 });
    const data = await run("motionBasis", { frames: Array.from({ length: 120 }, (_, i) => i) });
    writeFileSync(resolve(folder, "flow", key + ".json"), JSON.stringify(data));
    console.log(key, data.length, data[0].body.a.length, data[0].hair.a.length);
  }
});
