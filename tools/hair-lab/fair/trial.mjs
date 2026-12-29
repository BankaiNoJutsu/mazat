import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { metrics } from "../export.mjs";
import { mesh, dyes } from "../finish/export.mjs";
import { readAvatar, packAvatar } from "../../../src/avatar.js";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { syncBounds, stream } from "../../../src/fit.js";
import { angles, save, stage, folder } from "../render.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { cut } from "../planes/design.mjs";
import { revise } from "./locks.mjs";
import { prepare } from "./albedo.mjs";
import { file, initial, select, dir, versions } from "./files.mjs";
import { spread, supportTips } from "./skin.mjs";
import { protect } from "./clear.mjs";
import { model, readTakes } from "../stack/travel.mjs";
export function processCut(key, mode, m) {
  const { doc } = m;
  const a = mesh(doc),
    position = stream(m, a.attributes.POSITION),
    normal = stream(m, a.attributes.NORMAL);
  const { scale, delta } = scalpFrame(m);
  const { h } = cut(key);
  assert.ok(stream(m, a.indices).every((v, i) => v === h.faces[i]));
  for (let i = 0; i < h.pos.length; i++) {
    h.pos[i] = (1000 * (position[i] - delta[i % 3])) / scale;
    h.nor[i] = normal[i];
  }
  const stats = revise(h, key, mode === "form" ? "shape" : mode);
  for (const { name } of stats) {
    const { start, stride, length } = h.data[name].el;
    for (let i = start; i < start + stride * length; i++) {
      position[i] = (h.pos[i] * scale) / 1000 + delta[i % 3];
      normal[i] = h.nor[i];
    }
  }
  doc.asset.extras.mazatHair.recipe.curveStudy = mode;
  syncBounds(doc.accessors[a.attributes.POSITION], position);
  return { stats, h };
}

// The colorways share exact geometry and one skeleton. Verify that
// before applying the same authoring bake to subsequent colorways.
export function bake(key) {
  const control = model(key, "joined");
  const challenge = readTakes(key, control, "joined").filter((t) =>
    ["studio-225", "studio-229"].includes(t.clip),
  );
  assert.equal(challenge.length, 2);
  const cache = new Map();
  return (h, rig, mode) => {
    const { doc } = rig;
    const attr = mesh(doc).attributes;
    const pos = stream(rig, attr.POSITION);
    const weights = stream(rig, attr.WEIGHTS_0);
    const joints = stream(rig, attr.JOINTS_0);
    assert.deepEqual(weights, control.weights);
    assert.deepEqual(joints, control.joints);
    for (const prop of ["skins", "nodes", "extensions"]) assert.deepEqual(doc[prop], control.doc[prop], prop);
    const id = mode === "form" ? "shape" : mode;
    if (!cache.has(id)) {
      const base = spread(key, h, { doc, pos, weights, joints });
      const radius = { shag: 37, layers: 23, curve: 21, tails: 17 }[key];
      const { skin } = protect(key, h, rig, base, challenge, { radius, margin: 1.37 });
      supportTips(key, h, skin);
      cache.set(id, { pos: pos.slice(), weights: skin.weights, joints: skin.joints });
    }
    const result = cache.get(id);
    assert.deepEqual(pos, result.pos);
    weights.set(result.weights);
    joints.set(result.joints);
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    v = args.includes("auto") ? ["auto"] : versions;
  assert.ok(
    lockStudy &&
      args.every((x) =>
        [...dyes, ...cuts, ...v, "--before", "--skip", "--full", "--sheet", "--quick"].includes(x),
      ),
  );
  if (v.includes("auto"))
    assert.ok(!dyes.some((t) => t !== "honey" && args.includes(t)), "The automatic comparison uses Honey");
  mkdirSync(dir, { recursive: true });
  const ids = [];
  let paint, prior;
  for (const key of select(cuts, args)) {
    const bind = bake(key);
    for (const tone of select(dyes, args, ["honey"])) {
      if (args.includes("--before")) ids.push([initial(key), key, tone]);
      for (const version of select(v, args)) {
        const m = readAvatar(readFileSync(file(initial(key), key, tone)));
        const { stats, h } = processCut(key, version, m);
        bind(h, m, version);
        if (version === "shape" && prior !== key) {
          prior = key;
          paint = prepare(key, h);
        }
        const raw =
          version === "shape" ? await paint(tone, m) : packAvatar(m.doc, [m.binary], m.binary.byteLength);
        writeFileSync(file(version, key, tone), raw);
        const label = [version, key, tone].join("-");
        writeFileSync(resolve(folder, "vrm", label + ".json"), JSON.stringify(metrics(raw)));
        writeFileSync(resolve(dir, label + ".json"), JSON.stringify(stats));
        console.log(
          label,
          stats.length,
          "locks, sharpest turn",
          Math.max(...stats.map((s) => s.score.peak)).toFixed(2),
        );
        ids.push([version, key, tone]);
      }
    }
  }
  if (!args.includes("--skip"))
    await stage(async (run) => {
      for (const entry of ids) {
        const id = entry.join("-");
        await run("load", { id, width: 800, height: 900, ss: 2 });
        for (const i of args.includes("--sheet")
          ? Array.from({ length: 14 }, (_, j) => j + 52)
          : args.includes("--quick")
            ? [60]
            : args.includes("--full")
              ? [59, 60, 61, 62, 45, 53, 26, 28, 33, 55, 64]
              : [60, 59, 61])
          save(resolve(dir, id + "-" + i + ".webp"), await run("frame", angles[i]));
        console.log(id);
      }
    });
}
