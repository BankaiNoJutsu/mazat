// Derive one fixed camera per action from both VRMs over the full movement.
// The same camera is used for each side. Never center on individual frames.
import { trials, variants } from "./shots.mjs";
import { stage, folder } from "../render.mjs";
import { resolve } from "node:path";
import { writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { lockStudy } from "../cases.mjs";
assert.ok(lockStudy);
await stage(async (run) => {
  for (const shot of trials) {
    const all = [];
    for (const variant of variants) {
      const id = variant + "-" + shot.key + "-inlay";
      await run("load", { id, width: 270, height: 342, ss: 1 });
      all.push(
        ...(await run("clipBounds", {
          views: Array.from({ length: shot.count }, (_, i) => ({ ...shot, focus: [1.25, 0, 1], i })),
        })),
      );
    }
    const l = Math.min(...all.map((b) => b[0])),
      r = Math.max(...all.map((b) => b[1]));
    const d = Math.min(...all.map((b) => b[2])),
      u = Math.max(...all.map((b) => b[3]));
    const a = (shot.az * Math.PI) / 180,
      b = (shot.pitch * Math.PI) / 180;
    const x = ((r + l) * 0.25 * 15) / 19,
      y = (u + d) * 0.25;
    const round = (x) => Math.round(x * 10000) * 0.0001;
    shot.centerX = round(x * Math.cos(a) - y * Math.sin(b) * Math.sin(a));
    shot.focus = [
      round(1.25 + y * Math.cos(b)),
      round(-x * Math.sin(a) - y * Math.sin(b) * Math.cos(a)),
      round(Math.max(0.69, Math.max(r - l, u - d) * 0.55 + 0.01)),
    ];
    console.log(shot.key, shot.view, shot.centerX, shot.focus);
  }
});
writeFileSync(resolve(folder, "flow", "framing.json"), JSON.stringify(trials, null, 2));
