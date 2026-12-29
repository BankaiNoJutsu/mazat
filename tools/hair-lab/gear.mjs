import { stage, folder, save } from "./render.mjs";
import { cuts } from "./cases.mjs";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
const args = process.argv.slice(2).filter((k) => k !== "--planes");
const prefix = process.argv.includes("--planes") ? "planes-" : "";
const dir = resolve(folder, prefix + "gear");
mkdirSync(dir, { recursive: true });
await stage(async (run) => {
  for (const key of cuts) {
    if (args.length && !args.includes(key)) continue;
    for (const item of ["cap", "gear", "pack", "hood"]) {
      const id = prefix + "check-" + key + "-" + item;
      const {
        head: [, y, z],
      } = await run("load", { id, width: 360, height: 404 });
      const views = [20, 95, 145, 200].map((az, i) => {
        const close = i === 0 || i === 3;
        return {
          az,
          pitch: i === 3 ? 18 : 1,
          focus: [y + (close ? 0.089 : -0.022), z - 0.023, close ? 0.456 : 0.651],
        };
      });
      save(resolve(dir, id + ".png"), await run("proof", { views, cols: 4 }));
    }
  }
});
