import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { out, character, exportCut, metrics } from "../export.mjs";
import { round, looks } from "../cases.mjs";
import { readAvatar, packAvatar } from "../../../src/avatar.js";
import { paint, reflect } from "../whole/paint.mjs";
import { build as pilot } from "../whole/cut.mjs";
import { instance } from "../mount.mjs";
import { captureFor } from "./headwear.mjs";
import { bind } from "./bind.mjs";
import { second } from "./second.mjs";
import { round as rounded } from "./short.mjs";
import { asymmetric } from "./asymmetric.mjs";
import { pixies } from "./petals.mjs";
import { shaggy } from "./shaggy.mjs";
import { mullet } from "./mullet.mjs";
import { parted } from "./parted.mjs";
import { crops } from "./crops.mjs";
import { braids } from "./braids.mjs";
import { pairs } from "./pairs.mjs";
import { ties } from "./ties.mjs";
import { finishes } from "./finishes.mjs";
import { third } from "./third.mjs";
import { first } from "./first.mjs";
import { catalog, selection } from "./list.mjs";

export const folder = resolve(out, "vrm");
export function design(key) {
  const c = catalog[key];
  if (c.batch === 0) return pilot(key, "mixed");
  if (c.batch === 1) return first(key, "mixed");
  if (c.batch === 2) return second(key);
  if (c.batch === 3) return third(key);
  if (c.batch === 4) return rounded(key);
  if (c.batch === 5) return asymmetric(key);
  if (c.batch === 6) return pixies(key);
  if (c.batch === 7) return shaggy(key);
  if (c.batch === 8) return mullet(key);
  if (c.batch === 9) return parted(key);
  if (c.batch === 10) return crops(key);
  if (c.batch === 11) return braids(key);
  if (c.batch === 12) return pairs(key);
  if (c.batch === 13) return ties(key);
  if (c.batch === 14) return finishes(key);
  throw Error("No recipe for " + key);
}
export function prepare(key) {
  const plan = design(key);
  const { rows, reports, recipe, h } = plan;
  assert.ok(rows.length === h.strokes.size);
  const n = rows.filter((r) => r.directed).length;
  assert.ok(n && n * 2 < rows.length, key + " must have directed accents and an automatic majority");
  assert.ok(
    rows.some((r) => r.directed && r.zone === "fringe"),
    key + " has no shaped fringe",
  );
  assert.ok(
    reports.every((r) => r.blend > 0 && r.displacement > 0),
    key + " has a missed lock",
  );
  const guide = paint(plan);
  plan.meta.pigment?.(guide);
  return { key, plan, guide, info: { rows, reports, recipe } };
}
export async function compile(prepared, p) {
  const { key, plan, guide } = prepared;
  const tails = captureFor(key, p);
  const raw = await exportCut(p, { name: key, guide, capture: tails?.capture });
  const rig = readAvatar(reflect(raw, guide));
  // The rest surface for contact must have the same slider settings as
  // the mounted hair. Pigment and specular UVs stay in the original atlas.
  const rest = p.values?.hairLength || p.values?.hairVolume ? instance(guide, p.values) : guide;
  // Respect post-fit compression under fitted headwear.
  const hat = !!p.hat && p.hat !== "none";
  const covered = hat || p.comms === "headset";
  tails?.fit(rig, rest);
  bind(key, rig, rest, { ...plan.meta, covered, hat, motion: p.detailed?.hairMotion });
  const { doc, binary } = rig;
  return packAvatar(doc, [binary], binary.byteLength);
}
export const tones = ["honey", ...Object.keys(looks).filter((x) => x !== "honey")];
export const path = (k, v = "mixed", t = "honey") => resolve(folder, [v, k, t].join("-"));
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(round, "05", "Set MAZAT_HAIR_STUDY=05");
  const args = process.argv.slice(2),
    selected = tones.filter((t) => args.includes(t));
  mkdirSync(folder, { recursive: true });
  for (const k of selection(args)) {
    try {
      const draft = prepare(k);
      const { recipe, rows } = draft.info;
      console.log(k, rows.length, "locks", recipe.directed, "directed", draft.guide.index.length / 3, "triangles");
      writeFileSync(resolve(out, k + ".json"), JSON.stringify(draft.info));
      if (args.includes("--design")) continue;
      for (const t of selected.length ? selected : tones) {
        const stem = path(k, "mixed", t);
        const raw = await compile(draft, character(k, t));
        const info = metrics(raw);
        const stock = path(k, "stock", t) + ".json";
        if (existsSync(stock))
          assert.equal(info.chains, JSON.parse(readFileSync(stock)).chains, k + " springs changed");
        writeFileSync(stem + ".vrm", raw);
        writeFileSync(stem + ".json", JSON.stringify(info));
        console.log(k, t, info.chains, "chains");
      }
    } catch (e) {
      console.error(k, e.stack);
      process.exitCode = 1;
    }
  }
}
