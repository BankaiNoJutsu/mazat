// Same frames at every step. Crop with the visible half of the old lock
// as an anchor. Project the actual exported avatar, including outlines.
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { stage, save } from "../render.mjs";
import { mesh } from "../finish/export.mjs";
import { cut } from "../planes/design.mjs";
import { initial, dir, file, select, area, versions as samples } from "./files.mjs";

import { sections, aimAtLocks } from "./camera.mjs";
export async function parts(args) {
  const keys = select(Object.keys(area), args);
  const shots = args.includes("--quick") ? [39] : [39, 0, 84, -27, 62];
  const versions = args.includes("auto") ? ["auto"] : select(["before", ...samples], args);
  const tones = select(["honey", "pearl", "ink", "inlay", "studio", "dusk"], args, ["honey"]);
  const dest = resolve(dir, "locks");
  mkdirSync(dest, { recursive: true });
  await stage(async (run) => {
    for (const key of keys) {
      const { h } = cut(key),
        indices = h.faces.length;
      const range = sections(h, area[key]);
      const cameras = await aimAtLocks(run, key, h, shots);
      const layers = [
        ["scene", null],
        ["group", [0, 1, 2, 3]],
        ["solo", [0]],
      ];
      if (args.includes("--pieces")) layers.push(["slip", [0, 1]], ["behind", [2, 3]]);
      for (const v of versions)
        for (const tone of tones) {
          const ver = v === "before" ? initial(key) : v;
          const id = [ver, key, tone].join("-");
          const model = readAvatar(readFileSync(file(ver, key, tone)));
          const ix = stream(model, mesh(model.doc).indices);
          assert.ok(ix.length === indices && ix.every((p, i) => p === h.faces[i]));
          const load = (id) => run("load", { id, width: 800, height: 900, ss: 2 });
          await load(id);
          for (const [mode, list] of layers) {
            if (list)
              await run("peel", {
                indices,
                parts: list.map((i) => [range[i].start, range[i].end]).sort((a, b) => a[0] - b[0]),
              });
            for (const [j, camera] of cameras.entries())
              save(
                resolve(dest, [ver, key, tone, mode, shots[j]].join("-") + ".webp"),
                await run("frame", camera),
              );
          }
          console.log(id, "lock views", cameras.length * layers.length);
        }
    }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  await parts(process.argv.slice(2));
