import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { out, character, exportCut, metrics } from "../export.mjs";
import { looks, round } from "../cases.mjs";
import { all, selection } from "./list.mjs";
if (round !== "05") throw Error("Set MAZAT_HAIR_STUDY=05");
const args = process.argv.slice(2);
const keys = args.includes("--all") ? all : selection(args);
const tones = args.filter((a) => a in looks);
mkdirSync(resolve(out, "vrm"), { recursive: true });
for (const key of keys) {
  for (const tone of tones.length ? tones : Object.keys(looks)) {
    const stem = resolve(out, "vrm", "stock-" + key + "-" + tone);
    if (args.includes("--reuse") && existsSync(stem + ".json") && existsSync(stem + ".vrm")) continue;
    try {
      const raw = await exportCut(character(key, tone));
      const info = metrics(raw);
      writeFileSync(stem + ".vrm", raw);
      writeFileSync(stem + ".json", JSON.stringify(info));
      console.log(key, tone, info.triangles, info.chains, info.motion);
    } catch (e) {
      console.error(key, tone, e.stack);
      process.exitCode = 1;
      break;
    }
  }
}
