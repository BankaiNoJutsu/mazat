import assert from "node:assert/strict";
import { test } from "node:test";
import { Euler, MathUtils, Quaternion } from "three";
import { readAvatar } from "../src/avatar.js";
import { fromTemplate } from "../src/templates.js";
import { detailedStarter } from "../src/catalog.js";
import { compose } from "../src/compose.js";
import { detailedSettings } from "../src/detailed/settings.js";
import { stream } from "../src/fit.js";
import { load } from "./shirt-model.mjs";
import { needsReview, scoreSkirt, skirtPoses, skirtRig } from "./skirt-poses.mjs";

const library = JSON.parse(new TextDecoder().decode(await load("index.json")));
const poses = (await skirtPoses()).filter(({ label }) =>
  ["Bind", "Breathing", "Relaxed idle", "Standing", "Walk"].includes(label));

// Exercise pure humanoid rotations without depending on the editor's clips
// or the relaxed preview. Cover one knee turning in and both knees together.
const rotation = (...angles) => new Quaternion().setFromEuler(new Euler(...angles.map(MathUtils.degToRad)));
const left = { leftUpperLeg: rotation(-17, -32, -9), leftLowerLeg: rotation(19, 0, -2) };
const right = { rightUpperLeg: rotation(-17, 32, 9), rightLowerLeg: rotation(19, 0, 2) };
poses.push(
  { label: "Left knee in", rotations: left },
  { label: "Right knee in", rotations: right },
  { label: "Both knees in", rotations: { ...left, ...right } },
);

test("Relaxed idle keeps the original timing, hips and upper body", async () => {
  const frames = await skirtPoses(true);
  const original = frames.filter((f) => f.label === "Breathing");
  const relaxed = frames.filter((f) => f.label === "Relaxed idle");
  assert.ok(original.length > 1);
  assert.equal(original.length, relaxed.length);
  const rest = new Quaternion();
  for (const [i, { rotations, frame }] of original.entries()) {
    assert.equal(relaxed[i].frame, frame);
    assert.ok(rotations.leftUpperLeg && rotations.rightUpperLeg && rotations.hips);
    for (const [name, q] of Object.entries(rotations)) {
      const actual = relaxed[i].rotations[name];
      if (/(Leg|Foot|Toes)$/.test(name)) {
        const angle = actual.clone().normalize().angleTo(rest);
        assert.ok(Math.abs(angle - 0.33 * q.clone().normalize().angleTo(rest)) < 0.0001, name);
      } else assert.deepEqual(actual, q);
    }
  }
});

function checkExport(bytes, label, dress) {
  const model = readAvatar(bytes);
  const { parts, joints, hip, knee } = skirtRig(model);
  const allowed = new Set(["hips", "leftUpperLeg", "rightUpperLeg", "leftLowerLeg", "rightLowerLeg"]
    .map((name) => joints[name]));
  let measured = 0;
  for (const q of parts) {
    const fabric = model.doc.materials[q.material].extras?.mazatFabric;
    if (dress ? !fabric?.key.startsWith(dress + ".") : !fabric?.skirt) continue;
    const p = stream(model, q.attributes.POSITION);
    const w = stream(model, q.attributes.WEIGHTS_0);
    const j = stream(model, q.attributes.JOINTS_0);
    for (const i of new Set(stream(model, q.indices))) {
      if (p[3 * i + 1] > hip.y || p[3 * i + 1] < knee.y) continue;
      for (let k = i * 4; k < i * 4 + 4; k++)
        if (w[k] > 0) assert.ok(allowed.has(j[k]), label + " uses a nonstandard skirt joint");
      measured++;
    }
  }
  assert.ok(measured > 10);
  const scores = scoreSkirt(bytes, poses, dress);
  for (const [i, score] of scores.entries()) {
    const { label: pose, frame } = poses[i];
    assert.ok(!needsReview(score), [label, pose, frame, JSON.stringify(score)].join(" "));
  }
}

test("Exported pleats, bell, fitted hem and dress hold together through inward turns, both idles and walk leads", async () => {
  for (const [id, body, preset] of [
    ["Bottoms-97b6fb69a0bf238f", "Female", "Athletic"],
    ["Bottoms-137", "Female", "Hourglass"],
    ["Bottoms-008", "Male", "Heavyweight"],
    ["Onepiece-006", "Female", "Curvy"],
  ]) {
    const p = detailedStarter(body === "Male" ? "Rimor" : "Yvette-Proto");
    p.tints = {};
    p.detailed = detailedSettings(body, { preset });
    const dress = id.startsWith("Onepiece-") ? id : undefined;
    if (dress) {
      delete p.wear.Tops;
      delete p.wear.Bottoms;
      p.wear.Onepiece = id;
    } else p.wear.Bottoms = id;
    p.preserveFullBody = preset === "Heavyweight" || preset === "Hourglass";
    checkExport(await compose(p, library, load), id, dress);
  }
});

test("Fitted tactical skirt clears the new thigh profile through both idles, walking and running", async () => {
  const bytes = await compose(fromTemplate("iona"), library, load);
  const moves = (await skirtPoses()).filter(f =>
    ["Bind", "Breathing", "Relaxed idle", "Standing", "Walk", "Run"].includes(f.label));
  for (const [i, score] of scoreSkirt(bytes, moves).entries()) {
    const { label, frame } = moves[i];
    assert.ok(!needsReview(score), [label, frame, JSON.stringify(score)].join(" "));
  }
});

test("Changing hips in the editor yields the same skirt geometry and weights as a fresh VRM", async () => {
  const p = detailedStarter("Yvette-Proto");
  p.tints = {};
  p.wear.Bottoms = "Bottoms-008";
  let refit;
  await compose(p, library, load, null, (fn) => { refit = fn; });
  for (const hips of [32, -19, 32]) {
    p.detailed.values.hips = hips;
    // Move into and back out of the fitted, higher volume shape.
    p.detailed.lowerVolume = hips < 0 ? 100 : 0;
    p.detailed.lowerFit = hips < 0 ? 90 : 0;
    const { patch } = await refit({ settings: p.detailed, ...p.values });
    const model = readAvatar(await compose(p, library, load));
    const node = model.doc.nodes.find((n) => n.name === "Body" && n.mesh != null);
    const parts = model.doc.meshes[node.mesh].primitives;
    const index = parts.findIndex((q) => model.doc.materials[q.material].extras?.mazatFabric?.skirt);
    assert.ok(index >= 0);
    const live = patch.geometry[node.mesh][index];
    assert.equal(live.material, parts[index].material);
    for (const [key, attr] of Object.entries({
      position: "POSITION", normal: "NORMAL", skinWeight: "WEIGHTS_0", skinIndex: "JOINTS_0",
    })) {
      const stored = stream(model, parts[index].attributes[attr]);
      assert.equal(live.attributes[key].length, stored.length);
      assert.equal(live.attributes[key].findIndex((v, j) => v !== stored[j]), -1, key);
    }
  }
});
