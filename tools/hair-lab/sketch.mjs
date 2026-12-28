// Fast art check. No prerequisites beyond the normal checkout and browser.
// Names are fixed so re-running the same design never grows the cache.
import { newCut } from "./strands/index.mjs";
import { bounds, checkEdit } from "./strands/edit.mjs";
import { draft, ranges } from "./salon/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [name, ...flags] = process.argv.slice(2);
const planes = flags.includes("--planes"),
  matte = flags.includes("--matte");
const args = flags.filter((x) => !["--planes", "--matte"].includes(x));
if (!name || name === "--help") {
  console.log(
    "node tools/hair-lab/sketch.mjs CUT setting=value ... [tone=studio|inlay|ink|honey|pearl|dusk]",
  );
  console.log("node tools/hair-lab/sketch.mjs CUT [--planes|--matte] --locks");
  console.log('node tools/hair-lab/sketch.mjs tails --planes "lock=ear return 1" trim=.12');
  console.log('node tools/hair-lab/sketch.mjs layers "lock=silk curl 1" bend=8 twist=15 width=.85');
  console.log(
    "Local controls",
    Object.entries(bounds)
      .map(([k, [lo, hi]]) => k + " " + lo + "…" + hi)
      .join(", "),
  );
  for (const [key, values] of Object.entries(ranges))
    console.log(
      key,
      Object.entries(values)
        .map(([k, [a, b, v]]) => k + "=" + v + " (" + a + " to " + b + ")")
        .join(", "),
    );
} else {
  if (!Object.hasOwn(ranges, name)) throw Error("Choose " + Object.keys(ranges).join(", "));
  process.env.MAZAT_HAIR_STUDY = newCut(name) ? "03" : "02";
  if ((planes && matte) || ((planes || matte) && !newCut(name)))
    throw Error("Use one finish on a Lab 03 cut");
  const { looks, catalog } = await import("./cases.mjs");
  const design = planes ? (await import("./planes/design.mjs")).cut : draft;
  if (args.length === 1 && args[0] === "--locks") {
    const names = design(name).h.strokes;
    if (!names) throw Error("Local lock editing requires a study 03 cut.");
    for (const [label, stroke] of names)
      console.log(label, stroke.parent ? "(follows " + stroke.parent + ")" : "");
    process.exit(0);
  }
  const overrides = {},
    changes = {};
  let target;
  let tone = "studio";
  const seen = new Set();
  for (const arg of args) {
    const [key, val, ...extra] = arg.split("=");
    if (!val?.trim() || extra.length || seen.has(key))
      throw Error("Expected one value per control. Check " + arg);
    seen.add(key);
    if (key === "tone" && Object.hasOwn(looks, val)) tone = val;
    else if (key === "lock" && newCut(name)) target = val;
    else if (Object.hasOwn(bounds, key) && newCut(name)) changes[key] = Number(val);
    else {
      if (!Object.hasOwn(ranges[name], key)) throw Error("Unknown setting " + arg);
      const [a, b] = ranges[name][key],
        n = Number(val);
      if (!Number.isFinite(n) || n < a || n > b) throw Error("Use " + key + " between " + a + " and " + b);
      overrides[key] = n;
    }
  }
  checkEdit(changes);
  if (!!target !== !!Object.keys(changes).length)
    throw Error("Choose a lock and at least one local edit. Use --locks for names.");
  if (target && !design(name).h.strokes.has(target)) throw Error("Unknown lock " + target);
  if (!target && !Object.keys(overrides).length)
    throw Error("Supply a design change. Use --help to list controls.");
  const { out, exportCut, character, metrics } = await import("./export.mjs");
  const { style } = await import("./salon/index.mjs");
  const { stage, save, angles } = await import("./render.mjs");
  const vrm = resolve(out, "vrm"),
    dest = resolve(out, "sketches");
  for (const d of [vrm, dest]) mkdirSync(d, { recursive: true });
  const ids = [];
  const edits =
    (target ? target + " / " : "") +
    Object.entries({ ...overrides, ...changes })
      .map(([k, v]) => k + " " + v)
      .join(", ");
  for (const [which, values] of [
    ["base", {}],
    ["edit", overrides],
  ]) {
    const id = "sketch-" + name + "-" + which;
    const edits = target && which === "edit" ? { [target]: changes } : undefined;
    const build = planes
      ? (await import("./planes/export.mjs")).sculpted(name, values, edits)
      : matte
        ? (await import("./finish/export.mjs")).finishDraft(draft(name, values, { edits }))
        : null;
    const guide = build?.guide ?? style(name, values, 1, { edits });
    const raw = await exportCut(character(name, tone), { name, guide });
    const bytes = build ? build.apply(raw, tone).raw : raw;
    writeFileSync(resolve(vrm, id + ".vrm"), bytes);
    writeFileSync(resolve(vrm, id + ".json"), JSON.stringify(metrics(bytes)));
    ids.push(id);
  }
  const image = resolve(dest, name + ".png");
  const views = [24, 26, 30, 42, 33, 36, 48, 49, 50, 51, 2, 12].map((i) => angles[i]);
  await stage(async (run) => {
    save(
      image,
      await run("diptych", {
        ids,
        views,
        title: catalog[name].title + " / " + looks[tone].name + " / " + edits,
      }),
    );
  });
  console.log("Default on the left and edit on the right", image);
}
