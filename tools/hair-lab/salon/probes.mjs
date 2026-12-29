import { out, exportCut, character, metrics } from "../export.mjs";
import { groom } from "../groom.mjs";
import { stage, save, angles } from "../render.mjs";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { alternate } from "./experiments.mjs";
import { lockStudy } from "../cases.mjs";
const { details } = await import(lockStudy ? "../strands/experiments.mjs" : "./experiments.mjs");
import { ranges } from "./index.mjs";

// Make the samples using the actual recipes, before fit, binding and VRM
// export. A length control must leave the roots and independent pieces alone.
const fixed = {
  // The temple cushion travels with the cheek when the bob gets longer.
  // The fixed anchors are the crown and the two blunt edges above the brow.
  curve: ["crown ground", "edge -1 1", "edge 1 1"],
  shag: ["crown ground", "ear seat 1"],
  layers: ["crown ground", "temple seat -1"],
  tails: ["ear seat 1", "ear seat -1"],
  bob: ["crown ground", "part petal"],
  fringe: ["straight edge 4", "knot"],
  coronet: ["tension", "cheek 1"],
  sweep: ["taper", "sideburn -1"],
};
export async function probes(keys) {
  const dir = resolve(out, "gallery", "method"),
    vrms = resolve(out, "vrm");
  mkdirSync(dir, { recursive: true });
  mkdirSync(vrms, { recursive: true });
  const shots = [];
  for (const name of keys) {
    const initial = groom(name);
    assert.deepEqual(details[name].probes.map((p) => p[0]).sort(), Object.keys(ranges[name]).sort());
    for (const [control, value, , , views, scale] of details[name].probes) {
      const guide = groom(name, { [control]: value });
      assert.equal(initial.pos.length, guide.pos.length);
      assert.ok(
        guide.pos.some((x, i) => x !== initial.pos[i]),
        "Inactive control " + control,
      );
      for (const label of fixed[name]) {
        const p = initial.parts.find((p) => p.name === label);
        assert.ok(p, label);
        assert.ok(
          initial.pos
            .subarray(p.start, p.start + p.stride * p.length)
            .every((x, i) => x === guide.pos[p.start + i]),
          control + " changed " + label,
        );
      }
      const id = alternate(name, control);
      const bytes = await exportCut(character(name), { name, guide });
      const stats = metrics(bytes);
      assert.ok(stats.triangles < 30000 && stats.triangles > 0 && stats.lineBytes > 0);
      writeFileSync(resolve(vrms, id + ".vrm"), bytes);
      writeFileSync(resolve(vrms, id + ".json"), JSON.stringify(stats));
      const frames = views.map((v) => (v >= 48 || scale === "full" ? v : 24 + v));
      shots.push({ name, control, id, frames });
    }
  }
  await stage(async (run) => {
    for (const { name, control, id, frames } of shots) {
      await run("load", { id, width: 800, height: 900, ss: 2 });
      for (const n of frames)
        save(
          resolve(dir, "option-" + name + "-" + control + "-" + n + ".webp"),
          await run("frame", angles[n]),
        );
      console.log(name, control, frames);
    }
  });
}
