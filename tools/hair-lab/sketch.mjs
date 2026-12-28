// Fast art check. No prerequisites beyond the normal checkout and browser.
// Names are fixed so re-running the same design never grows the cache.
import { newCut } from "./strands/index.mjs";
import { check as checkHandle, paintBounds, extent } from "./fold/ink.mjs";
import { bounds, checkEdit } from "./strands/edit.mjs";
import { draft, ranges } from "./salon/index.mjs";
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const [name, ...flags] = process.argv.slice(2);
const smooth = flags.includes("--smooth"),
  shape = flags.includes("--shape"),
  curves = smooth || shape,
  layer = flags.includes("--layer"),
  cel = flags.includes("--cel"),
  ink = cel || layer,
  planes = flags.includes("--planes"),
  matte = flags.includes("--matte");
const args = flags.filter(
  (x) => !["--planes", "--matte", "--cel", "--layer", "--shape", "--smooth"].includes(x),
);
if (!name || name === "--help") {
  console.log(
    "node tools/hair-lab/sketch.mjs CUT setting=value ... [tone=studio|inlay|ink|honey|pearl|dusk]",
  );
  console.log("node tools/hair-lab/sketch.mjs CUT [--planes|--matte|--cel|--layer|--smooth|--shape] --locks");
  console.log(
    'node tools/hair-lab/sketch.mjs shag --layer "lock=low keel" "over=nape diagonal" lip=6 shade=.3',
  );
  console.log(
    'node tools/hair-lab/sketch.mjs layers --cel "lock=silk curl 1" at=.45 across=.31 span=.16 pressure=.9 tone=inlay',
  );
  console.log('node tools/hair-lab/sketch.mjs tails --planes "lock=ear return 1" trim=.12');
  console.log('node tools/hair-lab/sketch.mjs layers "lock=silk curl 1" bend=8 twist=15 width=.85');
  console.log('node tools/hair-lab/sketch.mjs layers --smooth "lock=silk curl 1" bend=7 twist=12');
  console.log("node tools/hair-lab/sketch.mjs shag --shape tone=honey");
  console.log('node tools/hair-lab/sketch.mjs curve --shape "lock=center veil" fit=auto bend=6 width=.94');
  console.log("Fit a custom lock with fit=arc, fit=wave or fit=auto. Omit lock= to fit all editable locks.");
  console.log("node tools/hair-lab/sketch.mjs curve --shape profile=path/to/custom.json");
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
  if (
    [planes, matte, cel, layer, smooth, shape].filter(Boolean).length > 1 ||
    ((planes || matte || ink || curves) && !newCut(name))
  )
    throw Error("Use one finish on a Lab 03 cut");
  const { looks, catalog } = await import("./cases.mjs");
  const design = planes || ink || curves ? (await import("./planes/design.mjs")).cut : draft;
  if (args.length === 1 && args[0] === "--locks") {
    const { strokes: names, parts } = design(name).h;
    if (!names) throw Error("Local lock editing requires a study 03 cut.");
    for (const { name: label } of parts) {
      const stroke = names.get(label);
      const range = ink && extent(name, label);
      if (!stroke && !range) continue;
      const shape = stroke ? (stroke.parent ? " (follows " + stroke.parent + ")" : "") : " (paint only)";
      console.log(label + shape + (range ? "  ·  crease " + range[0] + " < at < " + range[1] : ""));
    }
    if (layer) {
      const { contours } = await import("./stack/contours.mjs");
      console.log("Painted overlaps (lip in mm, positive shade up to .68)");
      for (const [over, lock, , , lip, shade] of contours[name])
        console.log('"lock=' + lock + '" "over=' + over + '" lip=' + lip + " shade=" + shade);
    }
    process.exit(0);
  }
  const overrides = {},
    changes = {},
    handle = {},
    overlap = {};
  let target, profile, fit;
  let tone = "studio";
  const seen = new Set();
  for (const arg of args) {
    const [key, val, ...extra] = arg.split("=");
    if (!val?.trim() || extra.length || seen.has(key))
      throw Error("Expected one value per control. Check " + arg);
    seen.add(key);
    if (key === "tone" && Object.hasOwn(looks, val)) tone = val;
    else if (key === "lock" && newCut(name)) target = val;
    else if (shape && key === "profile") profile = val;
    else if (shape && key === "fit" && ["arc", "auto", "wave"].includes(val)) fit = val;
    else if (layer && key === "over") overlap.over = val;
    else if (layer && (key === "lip" || key === "shade")) overlap[key] = Number(val);
    else if (ink && Object.hasOwn(paintBounds, key)) handle[key] = Number(val);
    else if (Object.hasOwn(bounds, key) && newCut(name)) changes[key] = Number(val);
    else {
      if (!Object.hasOwn(ranges[name], key)) throw Error("Unknown setting " + arg);
      const [a, b] = ranges[name][key],
        n = Number(val);
      if (!Number.isFinite(n) || n < a || n > b) throw Error("Use " + key + " between " + a + " and " + b);
      overrides[key] = n;
    }
  }
  if (fit && profile) throw Error("Choose fit= or a profile file.");
  checkEdit(changes);
  const hasHandle = !!Object.keys(handle).length;
  const hasEdit = !!Object.keys(changes).length;
  const hasOverlap = !!Object.keys(overlap).length;
  if (hasOverlap) {
    if (!target || !overlap.over || !("lip" in overlap || "shade" in overlap))
      throw Error("Name a lock and an overhang with over=, then give lip and/or shade.");
    const { recipe } = await import("./stack/paint.mjs");
    recipe(name, { ...overlap, lock: target });
  }
  if ((!curves && !!target !== (hasEdit || hasHandle || hasOverlap)) || (curves && hasEdit && !target))
    throw Error("Choose a lock and at least one local edit. Use --locks for names.");
  if (target && hasEdit && !design(name).h.strokes.has(target)) throw Error("Unknown lock " + target);
  if (hasHandle) {
    if (!design(name).h.parts.some((p) => p.name === target)) throw Error("Unknown section " + target);
    checkHandle(name, target, handle);
  }
  if (!curves && !target && !Object.keys(overrides).length)
    throw Error("Supply a design change. Use --help to list controls.");
  const { out, exportCut, character, metrics } = await import("./export.mjs");
  const { style } = await import("./salon/index.mjs");
  const { stage, save, angles } = await import("./render.mjs");
  const vrm = resolve(out, "vrm"),
    dest = resolve(out, "sketches");
  for (const d of [vrm, dest]) mkdirSync(d, { recursive: true });
  const ids = [];
  const sculpt = curves ? await import("./fair/sketch.mjs") : null;
  const custom = sculpt ? sculpt.profiles(name, profile) : {};
  const treatment = shape ? "shape" : "smooth";
  const request = { target, custom, fit, mode: treatment, params: overrides };
  let limit;
  if (curves && target && hasEdit) {
    limit = sculpt.fitEdit(name, { ...request, edits: { [target]: changes } });
    request.edits = limit.edits;
    if (limit.retained < 1) {
      console.warn(limit.reason);
      console.warn(
        "Limited",
        limit.limited.join(", "),
        "to",
        (100 * limit.fraction).toFixed(1) + "% of the requested change.",
        limit.edits,
      );
    }
  }
  const edits =
    (curves ? (fit || treatment) + " / " : "") +
    (target ? target + " / " : "") +
    Object.entries({ ...overrides, ...(request.edits?.[target] ?? changes), ...handle, ...overlap })
      .map(([k, v]) => k + " " + v)
      .join(", ");
  for (const [which, values] of [
    ["base", {}],
    ["edit", overrides],
  ]) {
    const id = "sketch-" + name + "-" + which;
    const edits = target && hasEdit && which === "edit" ? { [target]: changes } : undefined;
    const handles = hasHandle && which === "edit" ? { [target]: handle } : undefined;
    const build = curves
      ? sculpt.sketch(name, { ...request, mode: which === "base" ? "before" : treatment })
      : layer
        ? (await import("./stack/paint.mjs")).layered(
            name,
            values,
            edits,
            handles,
            hasOverlap && which === "edit" ? { ...overlap, lock: target } : undefined,
          )
        : cel
          ? (await import("./fold/export.mjs")).cel(name, values, edits, handles)
          : planes
            ? (await import("./planes/export.mjs")).sculpted(name, values, edits)
            : matte
              ? (await import("./finish/export.mjs")).finishDraft(draft(name, values, { edits }))
              : null;
    if (curves && which === "edit") {
      const report = resolve(dest, name + "-locks.json");
      const { report: _, ...adjustment } = limit ?? {};
      writeFileSync(report, JSON.stringify({ adjustment, locks: build.stats }, null, 2));
      console.log(build.stats.length, "shaped locks. Edge report", report);
      for (const lock of build.stats)
        if (lock.recovered)
          console.warn(lock.name, lock.recovered, "blend", lock.blend, "radius", lock.radius);
    }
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
  console.log(
    curves
      ? "Original drawing on the left and finished locks on the right"
      : "Default on the left and edit on the right",
    image,
  );
}
