// Read previously saved --gear --keep exports through the real Mazat
// loader. Contact sheets are local QA, never part of the mobile bundle.
import { resolve } from "node:path";
import { writeFileSync, readFileSync, unlinkSync, existsSync } from "node:fs";
import { stage, folder, save } from "../render.mjs";
import { all, selection } from "./list.mjs";
import { round } from "../cases.mjs";

const args = process.argv.slice(2);
if (round !== "05") throw Error("Set MAZAT_HAIR_STUDY=05");
const keys = args.includes("--all") ? all : selection(args);
const dst = resolve(folder, "validation");
const looks = [
  ["cap", false, /Baseball cap/i],
  ["gear", true, /ACH helmet/i],
  ["pack", false, /Large rucksack/i],
  ["hood", true, /Ghillie hood/i],
];
const groups = args.filter((s) => s.startsWith("look=")).map((s) => s.slice(5));
const w = Number(process.env.MAZAT_SIZE || 206);
await stage(async (run) => {
  for (const k of keys) {
    for (const [name, male, expected] of looks) {
      if (groups.length && !groups.includes(name)) continue;
      const id = k + "-" + name;
      const output = resolve(dst, id + ".png");
      if (args.includes("--reuse") && existsSync(output)) continue;
      const b = readFileSync(resolve(dst, id + ".vrm"));
      const doc = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
      if (!doc.materials.some((m) => expected.test(m.name))) throw Error("Missing gear on " + id);
      const renderId = "fit-" + process.pid + "-" + id,
        stem = resolve(folder, "vrm", renderId);
      const scale = male ? 1.12 : 1;
      const focus = (y, z, w) => [(male ? 0.0636 : 0) + scale * y, scale * z, scale * w];
      const normal = name === "pack" || name === "hood";
      const wide = normal ? focus(1.281, -0.075, 0.686) : focus(1.385, -0.047, 0.472);
      const views = [
        { az: 19, pitch: 1, focus: wide },
        { az: 96, pitch: 0, focus: wide },
        { az: 173, pitch: 9, focus: wide },
      ];
      try {
        writeFileSync(stem + ".vrm", b, { flag: "wx" });
        writeFileSync(stem + ".json", "{}", { flag: "wx" });
        await run("load", { id: renderId, width: w, height: Math.round(w * 1.125), ss: 2 });
        save(output, await run("proof", { views, cols: 3 }));
      } finally {
        for (const ext of [".vrm", ".json"]) if (existsSync(stem + ext)) unlinkSync(stem + ext);
      }
    }
    console.log("Gear", k);
  }
});
