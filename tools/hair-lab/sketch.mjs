// Fast art check. No prerequisites beyond the normal checkout and browser.
// Names are fixed so re-running the same design never grows the cache.
import { ranges } from "./salon/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [name, ...args] = process.argv.slice(2);
if (!name || name === "--help") {
  console.log("node tools/hair-lab/sketch.mjs CUT setting=value ... [tone=studio|ink|honey|pearl|dusk]");
  for (const [key, values] of Object.entries(ranges))
    console.log(
      key,
      Object.entries(values)
        .map(([k, [a, b, v]]) => k + "=" + v + " (" + a + " to " + b + ")")
        .join(", "),
    );
} else {
  if (!Object.hasOwn(ranges, name)) throw Error("Choose " + Object.keys(ranges).join(", "));
  process.env.MAZAT_HAIR_STUDY = "02";
  const { looks, catalog } = await import("./cases.mjs");
  const overrides = {};
  let tone = "studio";
  const seen = new Set();
  for (const arg of args) {
    const [key, val, ...extra] = arg.split("=");
    if (!val?.trim() || extra.length || seen.has(key))
      throw Error("Expected one value per control. Check " + arg);
    seen.add(key);
    if (key === "tone" && Object.hasOwn(looks, val)) tone = val;
    else {
      if (!Object.hasOwn(ranges[name], key)) throw Error("Unknown setting " + arg);
      const [a, b] = ranges[name][key],
        n = Number(val);
      if (!Number.isFinite(n) || n < a || n > b) throw Error("Use " + key + " between " + a + " and " + b);
      overrides[key] = n;
    }
  }
  if (!Object.keys(overrides).length) throw Error("Supply a design change. Use --help to list controls.");
  const { out, exportCut, character, metrics } = await import("./export.mjs");
  const { style } = await import("./salon/index.mjs");
  const { stage, save, angles } = await import("./render.mjs");
  const vrm = resolve(out, "vrm"),
    dest = resolve(out, "sketches");
  for (const d of [vrm, dest]) mkdirSync(d, { recursive: true });
  const ids = [];
  const edits = Object.entries(overrides)
    .map(([k, v]) => k + " " + v)
    .join(", ");
  for (const [which, values] of [
    ["base", {}],
    ["edit", overrides],
  ]) {
    const id = "sketch-" + name + "-" + which;
    const guide = style(name, values);
    const bytes = await exportCut(character(name, tone), { name, guide });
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
