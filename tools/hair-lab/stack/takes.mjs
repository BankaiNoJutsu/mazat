// Cache only matrices that actually drive the hair. Keep independent
// skinning samples so stale caches are caught in the transfer check.
import { stage, folder } from "../render.mjs";
import { activities, additional, windowOf } from "../flow/activities.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { mesh } from "../finish/export.mjs";
import { stream } from "../../../src/fit.js";
import { readAvatar } from "../../../src/avatar.js";
import { resolve } from "node:path";
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const dir = resolve(folder, "stack", "takes");
const mode = process.argv.includes("--joined") ? "joined" : "layer";
const args = process.argv.slice(2).filter((k) => k !== "--joined");
assert.ok(lockStudy && args.every((k) => cuts.includes(k)));
mkdirSync(dir, { recursive: true });
await stage(async (run) => {
  for (const key of args.length ? args : cuts) {
    const id = mode + "-" + key + "-honey";
    const raw = readFileSync(resolve(folder, "vrm", id + ".vrm")),
      model = readAvatar(raw);
    const attr = mesh(model.doc).attributes;
    const ids = new Set(stream(model, attr.JOINTS_0));
    const hash = createHash("sha256").update(raw).digest("hex");
    const takes = [];
    for (const clip of [null, ...activities, ...additional]) {
      // Reload also between the gestures, so a spring can't inherit the
      // end of the previous take. Replay two simulation updates per frame.
      await run("load", { id, width: 320, height: 360, ss: 1 });
      const { count, label } = windowOf(clip);
      const data = await run("motionBasis", { clip, frames: Array.from({ length: count }, (_, i) => i) });
      assert.equal(data.length, count);
      const rows = data.map(({ i, hair }) => ({
        i,
        a: hair.a.map((a, id) => (ids.has(id) ? a : null)),
        points: hair.points,
      }));
      takes.push({ clip, label, rows });
    }
    writeFileSync(
      resolve(dir, (mode === "layer" ? key : mode + "-" + key) + ".json"),
      JSON.stringify({ id, hash, takes }),
    );
    console.log(
      id,
      ids.size,
      "joints",
      takes.reduce((n, t) => n + t.rows.length, 0),
      "frames",
    );
  }
});
