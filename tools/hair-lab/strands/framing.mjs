// Protect the comparison against a haircut that fits at rest but loses a
// tip when it swings. Head, nape and part are intentional detail crops.
import assert from "node:assert/strict";
import { lockStudy, cuts, stem } from "../cases.mjs";
import { stage, angles, timing, filmView } from "../render.mjs";
assert.ok(lockStudy, "Select study 03");
const planes = process.argv.includes("--planes");
const full = angles.filter((v) => v.mode == null || v.mode === "full");
const film = Array.from({ length: timing.duration * timing.fps }, (_, i) => filmView(i));
await stage(async (run) => {
  for (const key of cuts) {
    for (const id of planes ? ["planes-" + key + "-honey"] : [stem(key, false), stem(key, true)]) {
      await run("load", { id, width: 400, height: 450, ss: 1 });
      const bounds = await run("measure", { views: [...full, ...film], stride: 1 });
      let edge = 0,
        worst = 0;
      for (const [i, box] of bounds.entries()) {
        const x = Math.max(...box.map(Math.abs));
        assert.ok(Number.isFinite(x), "Invalid extent on " + id);
        if (x > edge) {
          edge = x;
          worst = i;
        }
      }
      const label = worst < full.length ? "full view " + worst : "motion frame " + (worst - full.length);
      assert.ok(edge < 0.97, "Hair too near frame edge on " + id + " in " + label + " at " + edge);
      console.log(id, "closest to edge in " + label, Math.round((1 - edge) * 500) / 10 + "% margin");
    }
  }
});
