import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { cuts, looks, wholeStudy } from "../cases.mjs";
import { out, exportCut, character, metrics } from "../export.mjs";
import { dress } from "./weights.mjs";
import { carry } from "./fall.mjs";
import { roundCrown } from "../plait/apex.mjs";
import { mesh } from "../finish/export.mjs";
import { readAvatar, packAvatar } from "../../../src/avatar.js";
import { stream, syncBounds } from "../../../src/fit.js";
import { build, variants } from "./cut.mjs";
import { paint, reflect } from "./paint.mjs";
import { angles, stage, save } from "../render.mjs";

export const dir = resolve(out, "whole");
export const vrm = resolve(out, "vrm");
export const choices = (options, argv, fallback = options) =>
  options.some((v) => argv.includes(v)) ? options.filter((v) => argv.includes(v)) : fallback;
export const tones = Object.keys(looks);
export const code = (v, k, t) => [v, k, t].join("-");

export function compile(key, v) {
  const plan = build(key, v);
  const { reports, rows, recipe } = plan;
  for (const r of reports) {
    assert.ok(r.blend === 1 && r.displacement > 0, "Incomplete fit on " + key + " " + v + " " + r.name);
  }
  const guide = paint(plan);
  console.log(
    key,
    v,
    rows.length,
    "locks including",
    rows.filter((s) => s.zone === "fringe").length,
    "forehead.",
    recipe.directed,
    "directed.",
    guide.index.length / 3,
    "triangles",
  );
  writeFileSync(resolve(dir, v + "-" + key + ".json"), JSON.stringify({ recipe, reports, rows }));
  return guide;
}
export async function output(key, v, t, guide) {
  const p = character(key, t);
  let raw = await exportCut(p, guide ? { name: key, guide } : null);
  if (guide) raw = reflect(raw, guide);
  if (guide) {
    const rig = readAvatar(raw),
      { doc, binary } = rig;
    const { attributes: a } = mesh(doc);
    const pos = stream(rig, a.POSITION);
    if (key === "hime") carry(rig, guide, pos, stream(rig, a.NORMAL));
    else if (key === "side") roundCrown(rig, guide.parts[0], pos, stream(rig, a.NORMAL));
    dress(key, rig, guide.parts, pos);
    syncBounds(doc.accessors[a.POSITION], pos);
    raw = packAvatar(doc, [binary], binary.byteLength);
  }
  const info = metrics(raw);
  const id = code(v, key, t);
  writeFileSync(resolve(vrm, id + ".vrm"), raw);
  writeFileSync(resolve(vrm, id + ".json"), JSON.stringify(info));
  console.log(id, info.triangles, "triangles,", info.chains, "springs");
  return id;
}
export async function proofs(ids, w = 330) {
  const where = resolve(out, "proof");
  mkdirSync(where, { recursive: true });
  const views = [59, 60, 61, 62, 63, 64, 65, 48, 52, 54, 56, 51].map((i) => angles[i]);
  await stage(async (run) => {
    for (const id of ids) {
      await run("load", { id, width: w, height: Math.round(w * 1.125), ss: 2 });
      save(resolve(where, id + ".png"), await run("proof", { views, cols: 4 }));
    }
  });
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    proof = args.includes("--proof");
  assert.ok(
    wholeStudy && args.every((k) => [...tones, ...cuts, ...variants, "stock", "--proof"].includes(k)),
    "Choose study 04 and known keys",
  );
  mkdirSync(dir, { recursive: true });
  mkdirSync(vrm, { recursive: true });
  const ids = [];
  for (const key of choices(cuts, args)) {
    for (const v of choices(["stock", ...variants], args, proof ? ["mixed"] : ["stock", ...variants])) {
      const guide = v === "stock" ? null : compile(key, v);
      for (const t of choices(tones, args, proof ? ["honey"] : tones))
        ids.push(await output(key, v, t, guide));
    }
  }
  if (proof) await proofs(ids, Number(process.env.MAZAT_SIZE || 318));
}
