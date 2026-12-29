// Lightweight authoring entry. It needs a normal checkout and a local
// browser. The recorded motion bake is reserved for export review.
import { readFileSync } from "node:fs";
import { refine, UnsafeLock } from "./locks.mjs";
import { bounds, checkEdit } from "../strands/edit.mjs";
import { finish } from "./paint.mjs";
import { targets } from "./profiles.mjs";
import { validate } from "./guard.mjs";
import { cut } from "../planes/design.mjs";

export function profiles(key, path) {
  if (!path) return {};
  const spec = JSON.parse(readFileSync(path, "utf8").replace(/^\uFEFF/, ""));
  if (!spec || typeof spec !== "object" || Array.isArray(spec) || !Object.keys(spec).length)
    throw Error("Supply a JSON object with one profile per named lock");
  const { h } = cut(key);
  for (const [name, handle] of Object.entries(spec)) {
    if (!h.strokes.has(name)) throw Error("No such lock " + name);
    const kind = validate(handle);
    if (kind === "echo" && !h.strokes.get(name).parent) throw Error("Only a child lock can echo a parent");
  }
  return spec;
}

// Reuse the same selector for a quick geometric feasibility test and
// the textured preview. Editing a parent includes its attached tips.
function selection(key, { mode, custom = {}, target, fit }, drawing) {
  const isCustom = Object.keys(custom).length > 0;
  const include = new Set(Object.keys(custom));
  if (target) include.add(target);
  if (include.size) {
    const { h } = drawing ?? cut(key);
    for (const name of include) {
      const stroke = h.strokes.get(name);
      if (!stroke) throw Error("No such lock " + name);
      if (stroke.parent) include.add(stroke.parent);
    }
    for (const [name, stroke] of h.strokes) if (include.has(stroke.parent)) include.add(name);
  }
  return (name) => {
    if (include.size && !include.has(name)) return;
    if (Object.hasOwn(custom, name)) return custom[name];
    if (fit) return { fit };
    if (isCustom) return {};
    return targets(key, name, mode) ?? (target ? (mode === "shape" ? { fit: "auto" } : {}) : undefined);
  };
}

// The tool only backs off a numeric edit when an actual surface fails.
// Never swallow malformed input. Probe a ladder first because the artist's
// intended twist can become invalid and then valid again as it increases.
export function fitEdit(key, options) {
  const { edits, params, target } = options;
  if (!target || !edits || !Object.hasOwn(edits, target)) throw Error("Name a lock and an edit to limit");
  const request = edits[target];
  checkEdit(request);
  const design = cut(key, params, edits),
    choose = selection(key, options, design);
  const check = (h) => refine(h, choose);
  try {
    return { edits, retained: 1, report: check(design.h) };
  } catch (e) {
    if (!(e instanceof UnsafeLock)) throw e;
    const reason = e.message;
    const baseline = cut(key, params).recipe.edits?.[target] ?? {};
    const from = (k) => baseline[k] ?? bounds[k][2];
    const axes = Object.keys(request)
      .filter((k) => from(k) !== request[k])
      .sort();
    const tryAt = (changed, t) => {
      const closest = { ...request };
      for (const name of changed) {
        const start = from(name);
        closest[name] = +(start + t * (request[name] - start)).toFixed(6);
      }
      const adjusted = { ...edits, [target]: closest };
      try {
        const report = check(cut(key, params, adjusted).h);
        return {
          edits: adjusted,
          request,
          reason,
          report,
          limited: changed,
          fraction: t,
          retained: 1 - ((1 - t) * changed.length) / axes.length,
        };
      } catch (error) {
        if (!(error instanceof UnsafeLock)) throw error;
        return null;
      }
    };
    function search(changed, steps) {
      for (let step = steps - 1; step >= 0; step--) {
        let best = tryAt(changed, step / steps);
        if (!best) continue;
        let high = (step + 1) / steps;
        for (let j = 0; j < 6; j++) {
          const mid = (best.fraction + high) / 2,
            probe = tryAt(changed, mid);
          if (probe) best = probe;
          else high = mid;
        }
        // Leave a small margin for quantization of VRM float positions.
        return tryAt(changed, best.fraction * 0.99) ?? best;
      }
    }
    // Changing just the offending handle often saves the entire silhouette.
    // Backing off every control at once can erase an intentional roll.
    if (axes.length > 1) {
      let best;
      for (const axis of axes) {
        const candidate = search([axis], 4);
        if (candidate && (!best || candidate.retained > best.retained)) best = candidate;
      }
      if (best) return best;
    }
    const result = axes.length && search(axes, 16);
    if (result?.retained > 0) return result;
    throw e;
  }
}

export function sketch(key, options) {
  const { params, edits, mode, custom = {}, target, fit } = options;
  const job = finish(key, { mode, params, edits, choose: selection(key, options) });
  if (Object.keys(custom).length && mode !== "before") job.guide.recipe.lockProfiles = custom;
  if (fit && mode !== "before") job.guide.recipe.lockFit = fit;
  if (target && mode !== "before") job.guide.recipe.lockTarget = target;
  return job;
}
