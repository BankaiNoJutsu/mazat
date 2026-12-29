import { out, exportCut, character, metrics } from "./export.mjs";
import { cuts, salonStudy } from "./cases.mjs";
import { groom } from "./groom.mjs";
import { stage, save } from "./render.mjs";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import { deepStrictEqual, notDeepStrictEqual } from "node:assert";

const tweaks = {
  waves: { bend: 0.36 },
  pony: { pin: 1534 },
  braid: { turns: 1.25 },
  bun: { fullness: 0.82 },
};
const dest = resolve(out, "gallery", "method");
mkdirSync(dest, { recursive: true });
const files = resolve(out, "vrm");
mkdirSync(files, { recursive: true });
// A/B only one control at a time. Compare the authored guide positions
// directly, before the common production fit solver drapes each result.
function positions(guide, names) {
  return guide.parts
    .filter((p) => names.includes(p.name))
    .flatMap((p) => Array.from(guide.pos.subarray(p.start, p.start + p.stride * p.length)));
}
const named = process.argv.slice(2).filter((k) => !k.startsWith("--"));
if (named.some((k) => !cuts.includes(k))) throw Error("Unknown study cut");
const keys = named.length ? named : cuts;
if (salonStudy) {
  const { probes } = await import("./salon/probes.mjs");
  await probes(keys);
} else await pilot();

async function pilot() {
  let shared;
  for (const name of keys) {
    const guide = groom(name, tweaks[name]);
    const initial = groom(name);
    notDeepStrictEqual(initial.pos, guide.pos);
    for (const cut of [initial, guide]) {
      const face = positions(cut, [
        "west sweep",
        "east sweep",
        "brow turn",
        "temple 1",
        "temple -1",
        "part lift",
      ]);
      if (!face.length) throw Error("Missing face locks");
      if (!shared) shared = face;
      deepStrictEqual(face, shared, "One control changed the fringe");
    }
    const id = "option-" + name + "-honey";
    const bytes = await exportCut(character(name), { name, guide });
    writeFileSync(resolve(files, id + ".vrm"), bytes);
    writeFileSync(resolve(files, id + ".json"), JSON.stringify(metrics(bytes)));
  }
  await stage(async (run) => {
    for (const key of keys) {
      const az = { waves: 155, pony: 107, braid: 166, bun: 128 }[key];
      const focus = key === "bun" ? [1.435, -0.043, 0.404] : [1.314, -0.028, 0.59];
      for (const v of ["study", "option"]) {
        const id = v + "-" + key + "-honey";
        await run("load", { id, width: 640, height: 710 });
        save(resolve(dest, v + "-" + key + ".webp"), await run("frame", { az, pitch: 3, focus }));
      }
      console.log(key, tweaks[key], "unchanged face guides");
    }
  });
}
