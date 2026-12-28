import { collection, prepare, finishForm, cloneWaves } from "./cuts/flow/form.js";
import { coilShape } from "./cuts/flow/coils.js";
import { finishPaint } from "./cuts/flow/paint.js";
import { partedCuts, preparePart, paintPart } from "./cuts/parting.js";
import { sweep } from "./cuts/accents.js";
import { combine } from "./cuts/part.js";
import { Hair } from "./shape.js";
import { updoGuide } from "./flow/styles.js";
import { artists } from "./cuts/index.js";
import { byId, number } from "./catalog.js";
export { lookSettings, bun } from "./flow/styles.js";
// Keep a small working set for the slider loop. Reusing a cached guide
// also reuses its 2048-square pigment, line and visibility maps.
const guides = new Map();
const browSafe = new Set([
  4, 5, 11, 12, 13, 14, 18, 19, 20, 21, 22, 24, 26, 27, 28, 31, 32, 33, 34, 35, 36, 37, 38, 40, 42, 43, 44, 45, 46,
  47, 48, 49, 50, 51, 52, 53, 54,
]);
export function buildCut(locks) {
  const i = locks.AllHair ? number(byId(locks.AllHair)) : -1;
  const painted = collection.has(i);
  const updo = updoGuide(locks);
  if (updo && !painted) return updo;
  const key = i;
  let guide = guides.get(key);
  if (!guide) {
    const h = new Hair("silk");
    h.locks = locks;
    if (locks.AllHair) {
      h.cutIndex = i;
      if (updo && painted) cloneWaves(h, updo);
      else if (painted && (i === 4 || i === 5)) coilShape(h, i);
      else if (artists[i]) artists[i](h, i);
      else return null;
    } else return null;
    if (h.crown && browSafe.has(h.cutIndex)) h.crown.clearBrow = true;
    if (partedCuts.has(h.cutIndex)) preparePart(h);
    if (painted) prepare(h);
    if (!updo && i !== 4 && i !== 5) {
      combine(h);
      sweep(h);
      h.finishFlow?.();
    }
    if (painted) {
      finishForm(h);
      finishPaint(h);
    }
    if (partedCuts.has(h.cutIndex)) paintPart(h);
    guide = h.finish();
    if (guides.size >= 5) guides.delete(guides.keys().next().value);
    guides.set(key, guide);
  }
  return { ...guide, guide, pos: guide.pos.slice(), normal: guide.normal.slice(), uv: guide.uv.slice() };
}
