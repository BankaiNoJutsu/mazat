import { resolve } from "node:path";
import { decode } from "fast-png";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { stage, folder, save } from "../render.mjs";
import { round } from "../cases.mjs";
import { frame, proofViews } from "./view.mjs";
import { selection, all } from "./list.mjs";
const args = process.argv.slice(2);
const keys = args.includes("--all") ? all : selection(args);
const w = Number(process.env.MAZAT_SIZE || 300);
if (round !== "05") throw Error("Set MAZAT_HAIR_STUDY=05");
mkdirSync(resolve(folder, "proof"), { recursive: true });
await stage(async (run) => {
  for (const k of keys) {
    const views = proofViews(frame(k).modes);
    for (const v of args.includes("--both") ? ["stock", "mixed"] : [args.includes("--stock") ? "stock" : "mixed"]) {
      const id = [v, k, args.includes("studio") ? "studio" : "honey"].join("-");
      const file = resolve(folder, "proof", id + ".png");
      if (args.includes("--reuse") && existsSync(file)) continue;
      await run("load", { id, width: w, height: Math.round(w * 1.125), ss: 2 });
      if (!args.includes("--only-masks")) save(file, await run("proof", { views, cols: 4 }));
      if (v === "mixed" && !args.includes("--no-masks")) {
        const { rows } = JSON.parse(readFileSync(resolve(folder, k + ".json")));
        const planes = [];
        for (const view of views) {
          const { data, channels } = decode(Buffer.from(await run("lockIds", { view, rows }), "base64"));
          planes.push(Buffer.from(data.filter((_, i) => i % channels === 0)));
        }
        writeFileSync(file + ".ids", Buffer.concat(planes));
      }
      console.log(id);
    }
  }
});
