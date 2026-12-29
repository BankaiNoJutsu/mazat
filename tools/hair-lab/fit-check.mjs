import { character, load, out, exportCut, metrics } from "./export.mjs";
import { instance, fit } from "./mount.mjs";
import { sculpted } from "./planes/export.mjs";
import { groom } from "./groom.mjs";
import { cuts, lockStudy } from "./cases.mjs";
import { readAvatar } from "../../src/avatar.js";
import { selectPiece } from "../../src/pieces.js";
import { wardrobeCatalog, rackEntries } from "../../src/wardrobe.js";
import { scalpFrame } from "../../src/detailed/hair/wear.js";
import { dressMode } from "../../src/detailed/hair/base/drape.js";
import { shell, sampleSuit } from "../../src/detailed/hair/base/shell.js";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const catalog = wardrobeCatalog(JSON.parse(new TextDecoder().decode(await load("pieces/index.json"))));
const wardrobe = [
  "Tops-009",
  "Tops-Fleece",
  "Tops-Shell",
  "Tops-Cutoff",
  "Outerwear-Initial_013",
  "Outerwear-LoadedCarrier",
  "Outerwear-Initial_015",
  "AccessoryBack-Rucksack",
  "Outerwear-Ghillie",
  "Outerwear-Rain",
  "Onepiece-117",
  "AccessoryNeck-Gorget",
];
const args = process.argv.slice(2);
const planes = args.includes("--planes");
if (planes && !lockStudy) throw Error("Use MAZAT_HAIR_STUDY=03 for planes");
const base = planes ? "planes-" : "";
const list = cuts.filter((k) => args.includes(k));
const guides = (list.length ? list : cuts).map((name) =>
  planes ? { name, ...sculpted(name) } : { name, guide: groom(name) },
);
const sizes = [
  [0, 0],
  [-100, -100],
  [100, 100],
  [-100, 100],
  [100, -100],
];
const path = resolve(out, "vrm");
mkdirSync(path, { recursive: true });
const report = { outfits: 0, fits: 0, enclosed: 0, intersections: [], exports: [] };

// Use the same independent, fine garment shell and 3 mm tolerance as
// tools/qa-detailed.mjs. A hood or pack encloses the hair intentionally.
// These need a visual check in addition to the buffer checks below.
function sample(model, p, id) {
  const f = scalpFrame(model);
  f.layer = dressMode(p.wear) || f.layer;
  const surface = shell(2),
    joints = model.doc.skins[f.node.skin].joints.length;
  if (!f.layer) sampleSuit(model, f, surface.add);
  report.outfits++;
  for (const { name, guide } of guides)
    for (const [hairLength, hairVolume] of sizes) {
      const { position, normal, skinWeight, skinIndex } = fit(instance(guide, { hairLength, hairVolume }), f);
      report.fits++;
      if (f.layer) report.enclosed++;
      let hits = 0,
        max = 0;
      let offender;
      for (let i = 0, j = 0; i < position.length; i += 3, j += 4) {
        const x = (position[i] * 1000) / f.scale,
          y = ((position[i + 1] - f.delta[1]) * 1000) / f.scale,
          z = ((position[i + 2] - f.delta[2]) * 1000) / f.scale;
        if (!Number.isFinite(x + y + z + normal[i] + normal[i + 1] + normal[i + 2]))
          throw Error("Bad position or normal");
        let w = 0;
        for (let k = j; k < j + 4; k++) {
          if (skinIndex[k] >= joints || skinWeight[k] < 0) throw Error("Bad joint");
          w += skinWeight[k];
        }
        if (!(Math.abs(w - 1) < 0.0001)) throw Error("Bad weight");
        if (f.layer || y > 1390) continue;
        const cell = surface.index(x, y);
        if (cell < 0) continue;
        const d = Math.min(z - surface.aft[cell], surface.fore[cell] - z);
        if (d > 3) {
          hits++;
          if (d > max) {
            max = d;
            offender = guide.parts.find((a) => a.start <= i && i < a.start + a.length * a.stride)?.name;
          }
        }
      }
      if (hits > 1)
        report.intersections.push({ id, name, hairLength, hairVolume, hits, max: +max.toFixed(2), offender });
    }
}
if (!args.includes("--gear-only"))
  for (const male of [false, true]) {
    const body = male ? "Male" : "Female";
    const items = args.includes("--full")
      ? [
          "Tops",
          "InnerTop",
          "Outerwear",
          "Onepiece",
          "AccessoryNeck",
          "AccessoryShoulder",
          "AccessoryBack",
          "AccessorySide",
        ].flatMap((s) => rackEntries(catalog, s, body).map((o) => o.id))
      : wardrobe;
    for (const id of ["starter", ...items]) {
      const p = character(cuts[0], "honey", male);
      if (id !== "starter") {
        p.detailed.preset = male ? "Muscular" : "Hourglass";
        if (!male) p.detailed.values.bust = 650;
        const slot = id.split("-")[0];
        if (slot === "InnerTop") selectPiece(p, "Tops", "", catalog);
        selectPiece(p, slot, id, catalog);
      }
      sample(readAvatar(await exportCut(p)), p, body + " " + id);
      if (report.outfits % 10 === 0) console.log(report.outfits, "outfits", report.fits, "fits");
    }
  }
if (args.includes("--gear") || args.includes("--gear-only")) {
  for (const g of guides) {
    for (const [test, hat, id, male] of [
      ["cap", "cap", "Tops-Fleece", false],
      ["gear", "ach", "Outerwear-LoadedCarrier", true],
      ["pack", "", "AccessoryBack-Rucksack", false],
      ["hood", "", "Outerwear-Ghillie", false],
    ]) {
      const p = character(g.name, "honey", male);
      if (hat) p.hat = hat;
      selectPiece(p, id.split("-")[0], id, catalog);
      const raw = await exportCut(p, g);
      const bytes = planes ? g.apply(raw, "honey").raw : raw;
      const key = base + "check-" + g.name + "-" + test;
      report.exports.push({ key, ...metrics(bytes) });
      writeFileSync(resolve(path, key + ".vrm"), bytes);
      writeFileSync(resolve(path, key + ".json"), JSON.stringify(report.exports.at(-1)));
      console.log(key, bytes.length);
    }
  }
}
console.log(report.fits, "fits", report.enclosed, "enclosed", report.intersections.length, "to inspect");
console.log(report.intersections.slice(0, 8));
writeFileSync(
  resolve(
    out,
    base +
      (args.includes("--gear-only") ? "gear.json" : args.includes("--full") ? "full-fit.json" : "fit.json"),
  ),
  JSON.stringify(report, null, 2),
);
if (report.intersections.length) process.exitCode = 1;
