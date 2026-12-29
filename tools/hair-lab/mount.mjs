import { study } from "./session.mjs";
import * as wear from "../../src/detailed/hair/wear.js";
import { loadGuide as fromLibrary } from "../../src/detailed/hair/guide.js";
import { bindLocks as bindLibrary } from "../../src/detailed/hair/bind.js";
import { paintMap } from "../../src/detailed/hair/color.js";
export * from "../../src/detailed/hair/wear.js";

// The same fitter seats both baked and in-progress locks on a fresh mesh.
export function fit(mesh, frame) {
  const data = wear.fit(mesh, frame);
  study.getStore()?.capture?.(data, frame);
  return data;
}

export function loadGuide(id, load) {
  const s = study.getStore();
  if (!s) return fromLibrary(id, load);
  if (id !== s.base) throw Error("Wrong motion profile for " + s.name);
  s.installed = true;
  const guide = { ...s.guide, paint: paintMap(s.guide) };
  if (s.meta) {
    guide.id = id;
    guide.key = s.name;
    guide.meta = s.meta;
    guide.parts = guide.parts.map(part => ({ ...part, independent: s.meta.independent?.(part) }));
  }
  return guide;
}
// Older studies bind after export. Current drafts and the baked control
// share the live fitter, including headwear and manual motion settings.
export function bindLocks(...args) {
  const s = study.getStore();
  if (!s || s.meta) return bindLibrary(...args);
}
export function hairline(tone, locks, saturation) {
  // The four looks share one parted hairline including the ears and nape.
  if (study.getStore()?.guide.recipe.base === "study-01") locks = { AllHair: "AllHair-d8ef7bb1655122d1" };
  return wear.hairline(tone, locks, saturation);
}
