import { study } from "./session.mjs";
import * as wear from "../../src/detailed/hair/wear.js";
import { dimensions } from "../../src/detailed/hair/sculpt.js";
import { ease } from "../../src/detailed/hair/shape.js";
export * from "../../src/detailed/hair/wear.js";

// The unposed rest mesh owns UVs and ink. Fit a fresh copy for each rig.
export function instance(guide, values) {
  const { pos, normal, uv } = guide;
  return dimensions({ ...guide, guide, pos: pos.slice(), normal: normal.slice(), uv: uv.slice() }, values);
}
// The regular shoulder drape starts above a *low* tie. Without this
// correction the first rows move off the elastic on head turns. Apply it
// before Mazat allocates spring slots. It survives ordinary VRM skinning.
export function fit(mesh, frame, staticHead = false) {
  const data = wear.fit(mesh, frame, staticHead);
  const pin = mesh.recipe?.pin;
  if (!pin || staticHead || frame.layer || mesh.recipe.finish === "wind") return data;
  const { skinIndex, skinWeight, position } = data;
  const head = frame.joint;
  for (const { ink, start, stride, length } of mesh.parts) {
    if (ink?.place !== "back" || ink.static) continue;
    for (let i = start; i < start + stride * length; i += 3) {
      const y = ((position[i + 1] - frame.delta[1]) * 1000) / frame.scale;
      // Spread the bend down the whole fall. A short fade here bends the
      // braid into a sharp S as soon as the character turns their head.
      const pinned = ease(pin - 265, pin - 10, y);
      if (!pinned) continue;
      const offset = (i / 3) * 4;
      let slot = offset;
      for (let j = offset; j < offset + 4; j++) {
        if (skinIndex[j] === head) {
          slot = j;
          break;
        }
        if (skinWeight[j] < skinWeight[slot]) slot = j;
      }
      const old = skinWeight[slot];
      if (skinIndex[slot] === head && old >= pinned) continue;
      // A high fastening can already be within one float step of a
      // rigid head weight. Snap it without dividing by the tiny residual.
      if (old > 0.99999) {
        skinWeight.fill(0, offset, offset + 4);
        skinIndex[offset] = head;
        skinWeight[offset] = 1;
        continue;
      }
      const fraction = (1 - pinned) / (1 - old);
      for (let j = offset; j < offset + 4; j++) skinWeight[j] *= fraction;
      skinWeight[slot] = pinned;
      skinIndex[slot] = head;
    }
  }
  return data;
}

export function crown(locks, values) {
  const s = study.getStore();
  if (!s) return wear.crown(locks, values);
  if (locks.AllHair !== s.base) throw Error("Wrong motion profile for " + s.name);
  s.installed = true;
  return instance(s.guide, values);
}
export function hairline(tone, locks, saturation) {
  // The four looks share one parted hairline including the ears and nape.
  if (study.getStore()?.guide.recipe.base === "study-01") locks = { AllHair: "AllHair-d8ef7bb1655122d1" };
  return wear.hairline(tone, locks, saturation);
}
