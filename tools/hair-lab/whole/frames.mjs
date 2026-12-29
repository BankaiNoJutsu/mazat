// Reopen each saved avatar. Keep the same camera across the three versions.
// Picking masks carry integer IDs only, never geometry or mesh names.
import { mkdirSync, writeFileSync, readFileSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { stage, save } from "../render.mjs";
import { cuts, wholeStudy } from "../cases.mjs";
import { choices, code, vrm, tones } from "./export.mjs";
import { editions, art, maps, data, frames, viewSizes } from "./views.mjs";
const args = process.argv.slice(2);
assert.ok(
  wholeStudy &&
    args.every((k) => [...cuts, ...editions, ...tones, "--reuse", "--proof", "--masks"].includes(k)),
  "Choose study 04, valid versions, styles and dyes",
);
for (const dir of [art, maps]) mkdirSync(dir, { recursive: true });
const [width, height] = viewSizes.portrait;
const proof = args.includes("--proof"),
  masks = args.includes("--masks");
const files = Array.from({ length: frames(cuts[0]).length }, (_, i) => i);
const shots = proof ? [59, 60, 61, 65, 68, 71, 73, 77, 52] : files;
const maskFile = (key, v, i) => resolve(maps, [v, key, i].join("-") + ".png");
const picture = (id, i) => resolve(art, id + "-" + i + ".webp");
const good = (f) => existsSync(f) && statSync(f).size > 120;
const stageKey = readFileSync(new URL("../stage.js", import.meta.url));
await stage(async (run) => {
  for (const key of choices(cuts, args)) {
    const views = frames(key);
    for (const v of choices(editions, args))
      for (const t of choices(
        tones,
        args,
        proof || masks ? ["honey"] : ["honey", ...tones.filter((x) => x !== "honey")],
      )) {
        const id = code(v, key, t);
        const makeIds = t === "honey" && v !== "stock";
        if (masks && !makeIds) continue;
        const rows = makeIds ? data(key, v).rows : null;
        const hash = createHash("sha256")
          .update(stageKey)
          .update(JSON.stringify({ views, width, height, rows }))
          .update(readFileSync(resolve(vrm, id + ".vrm")))
          .digest("hex");
        const marker = resolve(art, id + ".sha");
        if (
          args.includes("--reuse") &&
          existsSync(marker) &&
          readFileSync(marker, "utf8") === hash &&
          files.every((i) => good(picture(id, i)) && (!makeIds || good(maskFile(key, v, i))))
        )
          continue;
        const start = performance.now();
        const model = await run("load", { id, width, height, ss: 2 });
        const framed = await run("measure", { views: views.slice(0, 24), stride: 1 });
        assert.ok(
          framed.every((view) => view.every((a) => Math.abs(a) < 0.978)),
          id + " full turn crops the hair",
        );
        for (const i of shots) {
          if (!masks) save(picture(id, i), await run("frame", views[i]));
          if (makeIds) save(maskFile(key, v, i), await run("lockIds", { view: views[i], rows }));
        }
        if (!proof && !masks) writeFileSync(marker, hash);
        console.log(
          id,
          shots.length,
          "angles",
          makeIds ? "with picking" : "",
          Math.round((performance.now() - start) / 100) / 10,
          "s",
        );
      }
  }
});
