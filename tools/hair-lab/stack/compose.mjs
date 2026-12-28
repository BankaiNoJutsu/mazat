// Combine the four named cuts from Study 03. Front contacts can share
// motion. Fitted lengths use a tighter weight budget and their own springs.
import assert from "node:assert/strict";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { cut } from "../planes/design.mjs";
import { cel } from "../fold/export.mjs";
import { join } from "../fold/join.mjs";
import { rest } from "../flow/measure.mjs";
import { settle } from "./brace.mjs";
import { follow } from "./contact.mjs";
import { model, probes, readTakes } from "./travel.mjs";
import { contours } from "./contours.mjs";
import { bridge } from "./bridge.mjs";
import { cover } from "./cover.mjs";
import { takeover } from "./paint.mjs";
import { facet, falloff } from "./facet.mjs";
import { bind } from "./binding.mjs";

export function surface(key) {
  const long = key === "tails" || key === "layers";
  const ref = long ? "stride" : "layer";
  const shape = cut(key).h.finish(),
    base = model(key, ref);
  assert.ok(shape.index.length === base.index.length && shape.index.every((x, i) => x === base.index[i]));
  const fixed = new Set();
  let fit = base;
  if (long) {
    const m = rest(key, ref);
    const { scale, delta } = scalpFrame(m.model);
    if (key === "layers") {
      const { pos, joints, weights } = settle(m);
      fit = { ...base, pos, joints, weights };
    }
    shape.pos = fit.pos.map((v, i) => (v - delta[i % 3]) / scale);
    for (const p of m.parts) fixed.add(p.name);
  }
  return { key, ref, base, fixed, shape, fit };
}
export function flexible(pair, fixed) {
  return !fixed.has(pair.over) && !fixed.has(pair.lock);
}
export function support(key) {
  const { ref, shape, base, fixed, fit } = surface(key);
  const rows = probes(key, shape);
  let skin = bind(
    shape,
    fit,
    rows.filter((pair) => flexible(pair, fixed)),
    { reach: 18, pressure: 48 },
  );
  if (ref === "stride") {
    const training = readTakes(key, model(key));
    const gain = key === "tails" ? 0.41 : 0.056;
    skin = follow(shape, skin, rows, training, { gain, limit: 0.071 });
  }
  const job = cel(
    key,
    undefined,
    undefined,
    {},
    {
      paint: facet,
      pigment: takeover,
      after: (guide) => {
        // A custom inlay starts underneath the rim of a fitted tail.
        if (key === "tails")
          for (const side of [-1, 1]) {
            const find = (label) => guide.parts.find((p) => p.name === label + " " + side);
            const { hits } = join({ ...guide, pos: base.pos }, find("ribbon reprise"), find("ribbon arc 3"), {
              reach: 19,
              from: 0.243,
              to: 0.56,
              pigment: takeover,
            });
            assert.ok(hits > 0, "Missing grip on the ribbon");
          }
        // Use one uninterrupted cast across the fork in the temple.
        const doBridge = key === "shag";
        const masks = doBridge ? contours[key].filter((row) => !row[0].startsWith("wing ")) : contours[key];
        cover(guide, masks, { surface: ref === "stride" ? shape : guide, falloff });
        if (doBridge) bridge(guide);
      },
    },
  );
  job.guide.recipe.paintStudy = "joined";
  job.guide.recipe.followStudy = "joined";
  return { ...job, base, skin, ref };
}
export function tune(key, d) {
  if (key === "tails") return;
  const chest = d.extensions.VRMC_vrm.humanoid.humanBones.spine.node;
  let n = 0;
  for (const s of d.extensions.VRMC_springBone.springs) {
    if (!/^Mazat_Hair_(Front|Nape|[LR]_Side)$/.test(s.name)) continue;
    s.center = chest;
    for (const j of s.joints.slice(0, -1)) {
      j.stiffness *= 1.22 * (s.name.endsWith("Nape") ? 1.11 : 1);
      j.dragForce = Math.min(0.84, j.dragForce + 0.027);
    }
    n++;
  }
  assert.equal(n, 4, "Lost a temple, nape or fringe chain");
}
