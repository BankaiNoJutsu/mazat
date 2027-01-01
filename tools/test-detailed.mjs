import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { Matrix4, Quaternion, Vector3 } from "three";
import { decode } from "fast-png";
import { compose, imageAt } from "../src/compose.js";
import { readAvatar, detailedHairReport } from "../src/avatar.js";
import { stream } from "../src/fit.js";
import { bindMatrices } from "../src/sculpt.js";
import { normalizeHair } from "../src/hair.js";
import { expandLower, snugShell } from "../src/detailed/fit/lower.js";
import { contourFace, sculptCurves } from "../src/detailed/contours.js";
import { loadGuide } from "../src/detailed/hair/guide.js";
import { applyTacticalPreset, tacticalTemplates } from "../src/appearance.js";
import { irises, paintEye } from "../src/detailed/face/iris.js";
import { fromTemplate, matchingTemplate, templates } from "../src/templates.js";
import { exportShader, shaderChoices, shadingFor } from "../src/shading.js";
import { builds, buildLabel } from "../src/physiques.js";
import { detailedStarter, sculptStarter, validate } from "../src/catalog.js";
import {
  detailed,
  contourKeys,
  detailedRender,
  detailedSettings,
  detailGroups,
  designs,
  fullCuts,
  hairMotionFor,
} from "../src/detailed/settings.js";
import { cosmeticChoices, looks, makeupDefaults, makeupInk, makeupSettings } from "../src/detailed/cosmetics.js";
import { image } from "../src/detailed/hair/base/ink.js";
import { image as faceImage, pixel } from "../src/detailed/face/paint.js";
import { applyMakeup } from "../src/detailed/face/makeup.js";
import { sculptFringe } from "../src/detailed/hair/fringe.js";
import { instance, scalpFrame } from "../src/detailed/hair/wear.js";
import { menus, surface } from "../src/detailed/face/index.js";

const load = (path) => new Uint8Array(readFileSync("public/library/" + path));
const lib = JSON.parse(new TextDecoder().decode(load("index.json")));
const exportModel = async (p, refit) => readAvatar(await compose(p, lib, async (path) => load(path), null, refit));

test("Anime starters and eleven templates use the detailed rig and retain Classic file support", () => {
  assert.deepEqual(builds, ["Chibi", detailed, "PS2"]);
  assert.equal(buildLabel("Sculpt"), "Anime Classic");
  assert.equal(buildLabel(detailed), "Anime");
  const anime = [];
  for (const t of templates) {
    const p = fromTemplate(t.id);
    assert.ok(builds.includes(p.build));
    validate(p, lib);
    if (p.build === detailed) {
      assert.equal(p.shading.preset, "AAA Anime");
      assert.ok(fullCuts.has(p.locks.AllHair));
      anime.push(p.detailed);
    } else assert.equal(p.detailed, undefined);
  }
  assert.equal(anime.length, 11);
  for (const key of ["eye", "iris", "brow", "mouth", "makeup"])
    assert.ok(new Set(anime.map(d => JSON.stringify(d[key]))).size >= 5, key);
  for (const [id, body] of [
    ["Rimor", "Male"],
    ["Yvette-Proto", "Female"],
  ]) {
    const original = sculptStarter(id);
    validate(original, lib);
    assert.equal(original.build, "Sculpt");
    assert.equal(original.detailed, undefined);
    const p = detailedStarter(id);
    validate(p, lib);
    assert.equal(p.shading.preset, "AAA Anime");
    validate({ ...p, detailed: { eye: "base" } }, lib);
    assert.equal(p.detailed.preset, "Athletic");
    assert.ok(fullCuts.has(p.locks.AllHair));
    assert.equal(p.detailed.motion, body === "Female");
    const modular = { ...original, build: detailed, locks: { Back: "Back-325" } };
    const render = detailedRender(modular, body);
    assert.deepEqual(render.locks, {});
    assert.equal(render.style, original.style);
    assert.deepEqual(modular.locks, { Back: "Back-325" });
    for (const [preset, values] of Object.entries(detailGroups[body])) {
      assert.deepEqual(detailedSettings(body, { preset, values }).values, values);
      assert.ok(existsSync("public/library/models/animedetailed-" + body + "-" + preset + ".webp"));
    }
  }
});

test("Tactical templates share the starter rig and each keeps its own VRM portrait", () => {
  assert.deepEqual(tacticalTemplates.map(t => t.id), ["vesper", "kestrel", "iona"]);
  for (const id of ["vesper", "lumi", "kestrel", "iona"]) {
    const p = fromTemplate(id);
    p.name = "Renamed";
    assert.equal(matchingTemplate(p), id);
    if (id !== "lumi") {
      assert.equal(p.rigPreset, "starter-female");
      assert.equal(p.detailed.hairMotion, "auto");
      assert.ok(p.detailed.tips);
      assert.ok(p.detailed.values.waist < 0);
    }
    p.values.eyeSize++;
    assert.equal(matchingTemplate(p), undefined);
  }
});

test("Tactical presets copy one tab and leave skin, motion and other tabs editable", () => {
  const p = fromTemplate("mika");
  p.detailed.skinColor = "#cf8b65";
  p.detailed.motion = false;
  p.detailed.hairMotion = "off";
  p.preserveFullBody = true;
  p.values.spacing = 7;
  const original = structuredClone(p);
  const v = fromTemplate("vesper");
  applyTacticalPreset(p, "Body", "vesper");
  assert.deepEqual(p.detailed.values, v.detailed.values);
  assert.equal(p.detailed.preset, "Hourglass");
  assert.equal(p.detailed.silhouette, v.detailed.silhouette);
  assert.equal(p.detailed.proportions, v.detailed.proportions);
  assert.equal(p.detailed.anatomy, v.detailed.anatomy);
  for (const key of contourKeys) assert.equal(p.detailed[key], v.detailed[key]);
  assert.deepEqual(p.values, original.values);
  assert.deepEqual(p.wear, original.wear);
  applyTacticalPreset(p, "Face", "vesper");
  assert.equal(p.detailed.iris, "saffron");
  assert.equal(p.detailed.faceSculpt, v.detailed.faceSculpt);
  assert.equal(p.eyeColor, "");
  assert.equal(p.values.spacing, v.values.spacing);
  assert.equal(p.detailed.lidTaper, v.detailed.lidTaper);
  assert.equal(p.detailed.eyeContour, v.detailed.eyeContour);
  assert.equal(p.detailed.lipContour, v.detailed.lipContour);
  assert.equal(p.detailed.featureInk, v.detailed.featureInk);
  assert.equal(p.values.hairVolume, original.values.hairVolume);
  assert.deepEqual(p.locks, original.locks);
  applyTacticalPreset(p, "Hair", "kestrel");
  assert.equal(p.detailed.iris, "saffron");
  assert.equal(p.locks.AllHair, "AllHair-244");
  assert.equal(p.detailed.bangs, fromTemplate("kestrel").detailed.bangs);
  assert.equal(p.detailed.streaks, fromTemplate("kestrel").detailed.streaks);
  assert.equal(p.detailed.strands, fromTemplate("kestrel").detailed.strands);
  assert.equal(p.detailed.studioLight, original.detailed.studioLight);
  assert.equal(p.values.eyeSize, v.values.eyeSize);
  assert.equal(p.detailed.hairMotion, "off");
  assert.equal(p.detailed.motion, false);
  assert.equal(p.detailed.skinColor, original.detailed.skinColor);
  assert.equal(p.preserveFullBody, true);
  assert.equal(p.name, "Mika");
  assert.deepEqual(p.shading, original.shading);
  assert.deepEqual(p.wear, original.wear);
  p.detailed.values.waist++;
  p.detailed.makeup.lashes = "fine";
  assert.deepEqual(fromTemplate("vesper"), v);
  validate(p, lib);
  for (const id of ["elio", "momo", "nox"])
    assert.throws(() => applyTacticalPreset(fromTemplate(id), "Clothes", "vesper"), /Incompatible/);
  assert.throws(() => applyTacticalPreset(p, "Face", "mika"), /Incompatible/);
});

test("Tactical outfits replace old gear, sides and garment maps while preserving native face maps", () => {
  const p = fromTemplate("iona");
  p.textures = { 3: "face", 23: "shirt", "Tops-147.0": "hood" };
  p.tints[7] = "#4a3540";
  p.tints[27] = "#442244";
  p.textureLayouts = { "Tops-147": 2 };
  p.pairs = { AccessoryArm: "AccessoryArm-Combat" };
  for (const id of ["kestrel", "vesper", "iona"]) {
    const expected = fromTemplate(id);
    applyTacticalPreset(p, "Clothes", id);
    validate(p, lib);
    assert.deepEqual(p.wear, expected.wear);
    assert.deepEqual(p.sides, expected.sides);
    assert.deepEqual(p.tints, { 7: "#4a3540", ...expected.tints });
    assert.deepEqual(p.textures, { 3: "face" });
    assert.equal(p.pairs, undefined);
    assert.equal(p.textureLayouts, undefined);
    assert.equal(p.hat, expected.hat);
    assert.equal(p.headpiece, expected.headpiece);
    assert.equal(p.comms, expected.comms);
    assert.equal(p.detailed.iris, "wisteria");
  }
});

test("Sculpted bangs extend the fitted mesh with independent tips and keep the guide reusable", async () => {
  for (const { id } of tacticalTemplates) {
    const p = fromTemplate(id), cut = p.locks.AllHair;
    const guide = await loadGuide(cut, load);
    const original = instance(guide, p.values), before = structuredClone(original);
    assert.equal(sculptFringe(original, 0), false);
    assert.deepEqual(original.pos, before.pos);
    assert.equal(sculptFringe(original, 1), true);
    assert.equal(original.parts.length, before.parts.length + 3);
    assert.ok(original.index.length > before.index.length);
    assert.ok(original.pos.every(Number.isFinite));
    assert.ok(original.index.every(i => 3 * i < original.pos.length));
    assert.ok(original.pos.subarray(0, before.pos.length).some((x, i) => Math.abs(x - before.pos[i]) > 0.01));
    for (const part of original.parts.slice(-3)) {
      const source = before.parts.find(p => p.name + " split" === part.name);
      const a = part.start / 3, b = a + part.length * part.stride / 3, s = source.start / 3;
      assert.deepEqual(original.uv.slice(2 * a, 2 * b), before.uv.slice(2 * s, 2 * (s + b - a)));
      const triangles = original.index.filter(i => i >= a && i < b);
      assert.ok(triangles.length > 24 && triangles.length % 3 === 0);
      for (let k = a; k < b; k++)
        assert.ok(Math.abs(Math.hypot(...original.normal.subarray(k * 3, k * 3 + 3)) - 1) < 0.0001);
    }
    assert.deepEqual(instance(guide, p.values).pos, before.pos);
    assert.deepEqual(guide.uv, before.uv);
    assert.deepEqual(guide.index, before.index);
    assert.deepEqual(guide.parts, before.parts);
  }
  assert.equal(sculptFringe({ id: "Bald" }, 1), false);
});

test("Eye and lip contours preserve shared blink and speech endpoints across portrait designs", () => {
  const initial = new Float32Array([0.03, 1.405, 0.06, 0.03, 1.385, 0.06, 0.05, 1.395, 0.06,
    0.005, 1.344, 0.067, 0.005, 1.34, 0.067, 0.014, 1.342, 0.061]);
  function sculpt(eye, mouth, eyeContour, lipContour) {
    const pos = initial.slice(), normals = new Float32Array(pos.length);
    const close = new Float32Array(pos.length);
    for (const i of [1, 4]) close[i] = 1.39 - pos[i];
    for (const i of [10, 13]) close[i] = 1.342 - pos[i];
    for (let i = 2; i < pos.length; i += 3) normals[i] = 1;
    const rig = { eye, pos, targets: { close, alias: close }, sync() {}, indices: () => [0, 1, 2, 3, 4, 5] };
    contourFace(rig, normals, 0, 0, { eyeContour, lipContour, mouth });
    for (const i of [0, 9])
      for (let c = i; c < i + 3; c++) assert.ok(Math.abs(pos[c] + close[c] - pos[c + 3] - close[c + 3]) < 1e-6);
    return pos;
  }
  const feline = sculpt("Feline", "murmur", 100, 0), soft = sculpt("Soft", "lilt", 100, 100);
  const firm = sculpt("Almond", "resolve", 0, 100);
  assert.deepEqual(feline.slice(9), initial.slice(9));
  assert.deepEqual(firm.slice(0, 9), initial.slice(0, 9));
  assert.ok(feline[7] > soft[7] + 0.002);
  assert.ok(soft[16] > firm[16] + 0.001);
  assert.ok(soft[11] > initial[11] && soft[14] > initial[14]);
});

test("Portrait irises preserve independent catchlights and dye on both eyes", () => {
  const samples = new Set();
  for (const id of ["saffron", "cinder", "wisteria"]) {
    const design = irises.find(d => d.id === id);
    const base = paintEye(design, false, null, 1);
    const dyed = paintEye(design, false, "#04b7b7", 1);
    const male = paintEye(design, true, null, 1);
    for (const center of [256, 768]) {
      const rgb = eye => pixel(eye.iris, center + 57, 280);
      assert.notDeepEqual(rgb(base), rgb(dyed));
      for (const eye of [base, male]) {
        assert.equal(eye.iris.data[4 * (259 * 1024 + center) + 3], 255);
        assert.ok(eye.light.data.some((v, i) => v && i % 4 === 3 && Math.abs((i >> 2) % 1024 - center) < 125));
      }
    }
    samples.add(pixel(base.iris, 313, 280).join(","));
    for (let k = 3; k < base.light.data.length; k += 4) assert.equal(base.light.data[k], dyed.light.data[k]);
  }
  assert.equal(samples.size, 3);
});

test("Eyelid taper preserves a shared blink seam with face sculpt off", () => {
  const pos = new Float32Array([0.03, 1.405, 0.06, 0.03, 1.385, 0.06, 0.05, 1.395, 0.06, 0, 1.342, 0.06]);
  const normals = new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]);
  const blink = new Float32Array(pos.length);
  blink[1] = 1.39 - pos[1];
  blink[4] = 1.39 - pos[4];
  const mouth = pos.slice(9);
  contourFace({ pos, targets: { blink, wink: blink }, sync() {}, indices: () => [0, 1, 2] }, normals, 0, 1);
  assert.ok(pos[1] - pos[4] > 0.01 && pos[1] - pos[4] < 0.017);
  assert.ok(Math.abs(pos[1] + blink[1] - pos[4] - blink[4]) < 0.000001);
  assert.deepEqual(pos.slice(9), mouth);
  assert.ok(normals.every(Number.isFinite));
});

test("Vector iris tints both eyes without moving the separate reflections", () => {
  const vector = irises.find(r => r.id === "vector");
  const { iris, light } = paintEye(vector);
  const blue = paintEye(vector, false, "#2485fa");
  const male = paintEye(vector, true);
  for (const center of [256, 768]) {
    const offset = 4 * (center + 259 * iris.width);
    assert.equal(iris.data[offset + 3], 255);
    assert.notDeepEqual(pixel(iris, center + 55, 290), pixel(blue.iris, center + 55, 290));
    for (const reflection of [light, male.light])
      assert.ok(reflection.data.some((v, i) => v > 0 && i % 4 === 3 &&
        Math.abs((i >> 2) % reflection.width - center) < 128));
  }
  // A small secondary glint picks up the iris tint. Coverage stays fixed.
  const sameMask = (a, b) => {
    for (let i = 3; i < a.data.length; i += 4)
      if (a.data[i] !== b.data[i]) return false;
    return true;
  };
  assert.ok(sameMask(light, blue.light));
  assert.ok(!sameMask(male.light, light));
});

test("Detailed hair follows the cut unless a project explicitly selects a strength", () => {
  for (const body of ["Female", "Male"]) assert.equal(detailedSettings(body, {}).hairMotion, "auto");
  for (const row of fullCuts.values()) {
    const motion = hairMotionFor(row.id);
    assert.ok(["natural", "expressive", "dynamic"].includes(motion), row.id);
    assert.equal(motion, fullCuts.get(row.parent).motion);
    for (const fixed of ["off", "subtle", "natural", "expressive", "dynamic"])
      assert.equal(hairMotionFor(row.id, fixed), fixed);
  }
  assert.equal(hairMotionFor("Rimor"), "dynamic");
  assert.equal(hairMotionFor("Ella"), "expressive");
  assert.equal(hairMotionFor("Yvette-Proto"), "natural");
  assert.equal(hairMotionFor("AllHair-217"), "natural"); // Braided crop has a free tail.
  assert.equal(hairMotionFor("Bald"), "off");
});

test("Retired Anime cuts resolve on open without altering Classic or losing manual settings", () => {
  for (const [old, id] of [
    ["AllHair-9ea8c7a9062d1391", "AllHair-a5e131cedde06917"],
    ["AllHair-6663486c46780d87", "AllHair-9d94523aea539770"],
    ["AllHair-7bd28acb70063242", "AllHair-9d94523aea539770"],
    ["AllHair-99d0f2bc1a95ccf2", "AllHair-9d94523aea539770"],
    ["AllHair-a521431fa87c7624", "AllHair-d8ef7bb1655122d1"],
  ]) {
    const p = detailedStarter("Yvette-Proto");
    p.locks = { AllHair: old };
    Object.assign(p.detailed, { hairMotion: "subtle", tips: "Pink", saturation: 76 });
    assert.ok(!fullCuts.has(old) && fullCuts.has(id));
    assert.equal(hairMotionFor(old), hairMotionFor(id));
    assert.equal(detailedRender(p, "Female").locks.AllHair, id);
    const next = normalizeHair(p);
    validate(next, lib);
    assert.deepEqual(next, { ...p, locks: { AllHair: id } });
    assert.equal(p.locks.AllHair, old);
    assert.equal(normalizeHair(next), next);
    const classic = { ...p, build: "Sculpt" };
    assert.equal(normalizeHair(classic), classic);
  }
});

test("Anime loads just the selected guide, retries a failed read and shares the in-flight request", async () => {
  let reads = 0;
  const read = async (path) => {
    assert.equal(path, "detailed/hair/Ella.bin");
    if (!reads++) throw Error("Interrupted load");
    return load(path);
  };
  await assert.rejects(loadGuide("Ella", read), /Interrupted load/);
  const [a, b] = await Promise.all([loadGuide("Ella", read), loadGuide("Ella", read)]);
  assert.equal(a, b);
  assert.equal(reads, 2);
  assert.ok(a.paint.reflection && a.paint.depth.some((n) => n >= 72), "Missing reflected light palette");
  assert.ok(a.paint.line.data.some((n) => n > 0));
  assert.equal(a.reflection[0], 137);
  await assert.rejects(loadGuide("Rimor", () => load("detailed/hair/Ella.bin")), /Mismatched Anime/);
});

test("Detailed designs resolve to the same menus and previews used by the fitting worker", () => {
  for (const [key, rows] of Object.entries(designs)) {
    if (key !== "eye")
      assert.deepEqual(
        rows.map((r) => r.id),
        menus[key].map((r) => r.id),
      );
    for (const row of rows)
      for (const sex of ["F", "M"]) {
        const name = sex + "-" + key + "-" + row.id;
        assert.ok(existsSync("public/library/detailed/face/" + name + ".webp"), name);
        if (key === "eye" && row.id !== "base") assert.ok(existsSync("public/library/detailed/" + sex + "-" + row.id + ".bin"));
      }
  }
  const main = [...fullCuts.values()];
  assert.ok(main.length >= 60);
  assert.equal(new Set(main.map((c) => c.label)).size, main.length);
  for (const cut of main) {
    assert.equal(cut.id, cut.parent);
    for (const ext of [".webp", ".bin"]) assert.ok(existsSync("public/library/detailed/hair/" + cut.id + ext), cut.id);
  }
  for (const options of [
    { values: { bust: 701 } },
    { values: { tone: 51 } },
    { iris: "unknown" },
    { mouth: "parted" },
    { tips: "unknown" },
    { reach: 1.1 },
    { saturation: -1 },
    { hairMotion: "unsafe" },
    { skinColor: "#dd22" },
    { skinColor: 52 },
    { makeup: null },
    { makeup: { lashes: "unknown" } },
    { makeup: { lower: "constructor" } },
    { makeup: { liner: [] } },
    { makeup: { blushColor: "pink" } },
    { makeup: { lipstick: "gloss" } },
    { makeup: { shadowStrength: 101 } },
    { makeup: { underEye: 2.5 } },
  ])
    assert.throws(() => detailedSettings("Female", options, lib.hair));
  assert.throws(() => detailedSettings("Male", { values: { bust: 100 } }));
});

function inspect(model, motion) {
  const { doc } = model;
  const vrm = doc.extensions.VRMC_vrm;
  assert.equal(doc.asset.extras.mazatBuild, detailed);
  assert.equal(doc.asset.extras.mazatStyle, "Anime");
  assert.ok(doc.asset.extras.mazatAnime);
  assert.ok(vrm.expressions.preset.blink.morphTargetBinds.length);
  const springs = doc.extensions.VRMC_springBone.springs;
  assert.equal(
    springs.some((s) => s.name === "Mazat_L_Thigh"),
    motion,
  );
  assert.equal(
    springs.some((s) => s.name === "Mazat_R_Seat"),
    motion,
  );
  for (const s of springs) for (const j of s.joints) assert.ok(doc.nodes[j.node]);
  for (const s of doc.skins) assert.equal(doc.accessors[s.inverseBindMatrices].count, s.joints.length);
  for (const m of doc.meshes)
    for (const q of m.primitives) {
      const a = q.attributes;
      assert.ok(doc.materials[q.material]);
      for (const id of Object.values(a)) assert.equal(doc.accessors[id].count, doc.accessors[a.POSITION].count);
      for (const id of [a.NORMAL, a.POSITION]) {
        if (id == null) continue;
        const data = stream(model, id),
          bounds = doc.accessors[id];
        let valid = true;
        for (let i = 0; i < data.length; i++)
          if (
            !Number.isFinite(data[i]) ||
            (bounds.min && (data[i] < bounds.min[i % 3] || data[i] > bounds.max[i % 3]))
          )
            valid = false;
        assert.ok(valid, "invalid vertex or bounds at accessor " + id);
      }
    }
}

// Long Layers used to leave a row of nearly rigid vertices between moving
// rows. The four joint slots were filled by tiny shoulder and spine shares.
// Check the weights actually serialized, both on initial fit and after edits.
function assertFreeLengths(model) {
  const { node, delta, scale } = scalpFrame(model);
  const { nodes, skins, meshes } = model.doc;
  const joints = skins[node.skin].joints.map((i) => nodes[i].name.startsWith("Mazat_Hair_Fall"));
  const attrs = meshes[node.mesh].primitives[0].attributes;
  const pos = stream(model, attrs.POSITION);
  const ids = stream(model, attrs.JOINTS_0), weights = stream(model, attrs.WEIGHTS_0);
  let tips = 0;
  for (let i = 0; i < pos.length / 3; i++) {
    if (pos[i * 3 + 1] > delta[1] + 1.15 * scale || pos[i * 3 + 2] > delta[2] - 0.045 * scale) continue;
    let moving = 0;
    for (let k = 4 * i; k < 4 * i + 4; k++) if (joints[ids[k]]) moving += weights[k];
    assert.ok(moving > 0.1, "Pinned hair tip at vertex " + i);
    tips++;
  }
  assert.ok(tips > 100, "Missing free lengths");
}

test("Tactical detail controls are opt-in on old projects and bounded", () => {
  for (const key of [...contourKeys, "proportions", "anatomy", "silhouette", "faceSculpt", "lidTaper", "eyeContour", "lipContour", "featureInk", "strands", "streaks", "bangs", "studioLight", "illustration"]) {
    assert.equal(detailedSettings("Female", {})[key], 0);
    for (const bad of [-1, 0.5, 101, NaN, "50"])
      assert.throws(() => detailedSettings("Female", { [key]: bad }), /Invalid Anime detail/);
    for (const t of tacticalTemplates) assert.ok(fromTemplate(t.id).detailed[key] > 0);
  }
  const legacy = fromTemplate("mika");
  for (const key of [...contourKeys, "proportions", "anatomy", "silhouette", "faceSculpt", "lidTaper", "eyeContour", "lipContour", "featureInk", "strands", "streaks", "bangs", "studioLight", "illustration"]) delete legacy.detailed[key];
  assert.equal(matchingTemplate(legacy), "mika");
  const p = fromTemplate("iona");
  assert.equal(shadingFor(p).illustration, p.detailed.illustration);
  assert.equal(shadingFor(p).studioLight, p.detailed.studioLight);
  p.shading.preset = "Simple";
  assert.equal(shadingFor(p).studioLight, undefined);
  assert.equal(shadingFor(p).illustration, undefined);
});

test("Illustration changes the paint and light response without changing the animated meshes", async () => {
  const p = fromTemplate("kestrel");
  const legacy = structuredClone(p);
  delete legacy.detailed.illustration;
  // Use the same source, guide and face settings to exercise both caches.
  const a = await exportModel(legacy);
  const b = await exportModel(p);
  const off = await exportModel({ ...legacy, detailed: { ...legacy.detailed, illustration: 0 } });
  assert.equal(a.doc.asset.extras.mazatHybrid.illustration, undefined);
  assert.equal(b.doc.asset.extras.mazatHybrid.illustration, p.detailed.illustration);
  assert.deepEqual(a.doc.extensions.VRMC_vrm.expressions, b.doc.extensions.VRMC_vrm.expressions);
  assert.deepEqual(a.doc.extensions.VRMC_springBone, b.doc.extensions.VRMC_springBone);
  const prims = model => model.doc.meshes.flatMap(m => m.primitives);
  const before = prims(a), after = prims(b);
  assert.equal(before.length, after.length);
  for (const [i, q] of before.entries()) {
    for (const [key, accessor] of Object.entries(q.attributes)) {
      const prior = stream(a, accessor), next = stream(b, after[i].attributes[key]);
      assert.equal(prior.length, next.length);
      assert.ok(prior.every((v, k) => v === next[k]), key);
    }
  }
  for (const role of ["_Face_00_SKIN", "_EyeIris_", "_EyeHighlight_", "_EyeWhite_", "_FaceBrow_",
    "_FaceEyeline_", "_Hair_00_HAIR", "_Body_00_SKIN"]) {
    const index = a.doc.materials.findIndex(m => m.name.includes(role));
    assert.ok(index >= 0, role);
    const source = imageAt(a, index), painted = imageAt(b, index);
    assert.notEqual(Buffer.compare(source, painted), 0, role);
    assert.equal(Buffer.compare(source, imageAt(off, index)), 0, role + " restored");
    if (role.includes("SKIN") || role.includes("HAIR")) {
      const material = model => model.doc.materials[index].extensions.VRMC_materials_mtoon;
      assert.ok(material(b).shadingToonyFactor > material(a).shadingToonyFactor);
      if (role !== "_Face_00_SKIN") assert.ok(material(b).matcapFactor[0] < material(a).matcapFactor[0]);
      const oldImage = decode(source), newImage = decode(painted);
      if (oldImage.channels === 4)
        for (let k = 3; k < oldImage.data.length; k += 4)
          if (oldImage.data[k] !== newImage.data[k]) assert.fail(role + " changed coverage");
    }
  }
});

test("Lower body controls isolate the waist, pelvis and thighs and preserve the centreline", () => {
  const point = (x, y, z, settings) => {
    const p = [x, y, z];
    sculptCurves(p, settings);
    return p;
  };
  const all = Object.fromEntries(contourKeys.map(key => [key, 100]));
  const off = Object.fromEntries(contourKeys.map(key => [key, 0]));
  const checks = [
    ["waistTaper", [0.09, 1.016, 0], ([x]) => x < 0.084],
    ["hipCurve", [0.155, 0.907, 0], ([x]) => x > 0.165],
    ["gluteLift", [0.083, 0.823, -0.14], ([, y, z]) => y > 0.831 && z < -0.166],
    ["thighSweep", [0.17, 0.661, 0.051], ([x, , z]) => x > 0.18 && z > 0.055],
  ];
  for (const [key, [x, y, z], test] of checks) {
    const result = point(x, y, z, { [key]: 100 });
    assert.ok(test(result), key);
    assert.deepEqual(point(-x, y, z, { [key]: 100 }), [-result[0], result[1], result[2]]);
    assert.deepEqual(point(x, y, z, off), [x, y, z]);
    assert.deepEqual(point(x, y, z, {}), [x, y, z]);
    // Adjacent fields overlap. Removing one should subtract only its
    // own contribution, even when the other three are at full strength.
    const full = point(x, y, z, all), rest = point(x, y, z, { ...all, [key]: 0 });
    for (const [i, v] of [x, y, z].entries())
      assert.ok(Math.abs((full[i] - rest[i]) - (result[i] - v)) < 1e-9, key);
  }
  for (const xyz of [[0.1, 0.505, 0.05], [0.13, 1.18, 0.05]])
    assert.deepEqual(point(...xyz, all), xyz);
  assert.equal(point(0, 0.82, -0.11, all)[0], 0);
  for (const y of [0.59, 0.66, 0.72, 0.76])
    assert.equal(point(0.008, y, -0.043, all)[0], 0.008, "inner thigh clearance");
});

test("Lower body volume keeps the knee fixed, bridges skirts and moves a mount as one piece", () => {
  const p = [0.21, 0.82, 0, -0.21, 0.82, 0, 0.094, 0.8, -0.16, 0.11, 0.65, 0.1,
    0.008, 0.65, 0, 0.1, 0.505, 0.05, 0.093, 1.02, 0];
  const before = p.slice();
  expandLower(p, 0);
  assert.deepEqual(p, before);
  expandLower(p, 100);
  assert.ok(p[0] > 0.23 && p[0] === -p[3]);
  assert.ok(p[8] < -0.19 && p[11] > 0.115);
  assert.ok(p[12] > 0.007);
  assert.deepEqual(p.slice(15), before.slice(15));
  const skirt = [0, 0.8, -0.17];
  expandLower(skirt, 100, { mat: { extras: { mazatFabric: { skirt: true } } } });
  assert.ok(skirt[2] < -0.2);

  const clip = [0.19, 0.84, -0.08, 0.22, 0.9, -0.13];
  const initial = clip.slice();
  expandLower(clip, 100, { rigid: [[0, 2]] });
  assert.ok(clip[0] > initial[0] + 0.01);
  for (let k = 0; k < 3; k++)
    assert.ok(Math.abs((clip[k] - clip[k + 3]) - (initial[k] - initial[k + 3])) < 1e-10);
});

test("Lower body fit takes in stretch fabric without dragging a seam or an unmatched vertex", () => {
  const skin = { POSITION: [0.18, 0.8, 0.07], NORMAL: [1, 0, 0] };
  const panel = [0.195, 0.8, 0.073, 0.183, 0.8, 0.07, 0.19, 0.8, 0.07];
  const before = panel.slice();
  snugShell(panel, skin, [0, 0, -1], 100);
  assert.ok(panel[0] > 0.184 && panel[0] < 0.19);
  assert.deepEqual(panel.slice(1), before.slice(1));
  assert.deepEqual(skin.POSITION, [0.18, 0.8, 0.07]);
});

test("Figure proportions move the fitted body, joints and face together while keeping the feet planted", async () => {
  const p = fromTemplate("vesper");
  let refit;
  const full = await exportModel(p, f => { refit = f; });
  const preview = (detailed) => refit({ settings: detailed, ...p.values });
  // A length edit needs a full reload because the face and the whole rig
  // move. Local anatomy edits can still use the wardrobe fitting preview.
  assert.equal(await preview({ ...p.detailed, proportions: 0 }), undefined);
  const settings = { ...p.detailed, anatomy: 0 };
  const { patch } = await preview(settings);
  const smooth = await exportModel({ ...p, detailed: settings });
  const old = await exportModel({ ...p, detailed: { ...settings, proportions: 0 } });
  const parts = (m, name) => m.doc.meshes[m.doc.nodes.find(n => n.name === name && n.mesh != null).mesh].primitives;
  const body = full.doc.nodes.find(n => n.name === "Body" && n.mesh != null).mesh;
  const changed = new Set();
  for (const [i, q] of parts(full, "Body").entries()) {
    const a = stream(full, q.attributes.POSITION);
    const b = stream(smooth, parts(smooth, "Body")[i].attributes.POSITION);
    assert.deepEqual(patch.geometry[body][i].attributes.position, b);
    const mat = full.doc.materials[q.material];
    if (a.some((v, k) => Math.abs(v - b[k]) > 0.001))
      changed.add(mat.extras?.mazatFabric?.slot ?? mat.name);
  }
  assert.ok(changed.has("Tops") && changed.has("Bottoms"));
  const bone = (m, name) => m.doc.extensions.VRMC_vrm.humanoid.humanBones[name].node;
  // Use the authored node hierarchy for the rest pose. The legacy rig's
  // stored inverse binds differ from those coordinates by a few microns.
  function worldPose({ doc }) {
    const world = [];
    function visit(id, parent) {
      const n = doc.nodes[id];
      const m = new Matrix4().compose(new Vector3(...(n.translation ?? [0, 0, 0])),
        new Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new Vector3(...(n.scale ?? [1, 1, 1])));
      world[id] = m.premultiply(parent);
      for (const child of n.children ?? []) visit(child, m);
    }
    for (const root of doc.scenes[doc.scene ?? 0].nodes) visit(root, new Matrix4());
    return world;
  }
  const world = worldPose(full), baseline = worldPose(old);
  const rest = (m, name) => new Vector3().setFromMatrixPosition((m === full ? world : baseline)[bone(m, name)]);
  for (const side of ["left", "right"]) {
    const was = k => rest(old, side + k);
    const now = k => rest(full, side + k);
    assert.ok(now("Foot").distanceTo(was("Foot")) < 1e-5);
    assert.ok(now("LowerLeg").y > was("LowerLeg").y + 0.05);
    assert.ok(now("UpperLeg").y > was("UpperLeg").y + 0.11);
    assert.ok(Math.abs(now("Hand").x) > Math.abs(was("Hand").x) + 0.1);
  }
  const head = rest(full, "head"), original = rest(old, "head");
  const ratio = 1 - 0.09 * settings.proportions / 100;
  const face = m => surface(m, "F", "Feline", new Map());
  const a = face(full), b = face(old);
  for (const key of ["Fcl_EYE_Close", "Fcl_MTH_A"]) {
    for (let i = 0; i < a.pos.length; i++) {
      const k = i % 3;
      const end = a.pos[i] + a.targets[key][i] - head.getComponent(k);
      const was = b.pos[i] + b.targets[key][i] - original.getComponent(k);
      if (Math.abs(end - was * ratio) > 0.00001) assert.fail("Expression endpoint drift in " + key);
    }
  }
  const identity = new Matrix4();
  for (const skin of full.doc.skins) {
    const matrices = bindMatrices(full, skin);
    for (const [i, joint] of skin.joints.entries()) {
      const check = new Matrix4().fromArray(matrices, 16 * i).premultiply(world[joint]);
      assert.ok(check.elements.every((v, j) => Math.abs(v - identity.elements[j]) < 1e-5));
    }
  }
});

test("Tactical sculpt fits clothing live, rebases expressions and binds additional hair in the VRM", async () => {
  const p = fromTemplate("vesper");
  let refit;
  const full = await exportModel(p, f => { refit = f; });
  inspect(full, true);
  assertFreeLengths(full);
  const hair = full.doc.nodes.find(n => n.name === "Hair");
  const { attributes: a, indices } = full.doc.meshes[hair.mesh].primitives[0];
  const guide = await loadGuide(p.locks.AllHair, load);
  const normal = stream(full, a.NORMAL), weights = stream(full, a.WEIGHTS_0), joints = stream(full, a.JOINTS_0);
  assert.ok(normal.length > guide.pos.length);
  assert.ok(stream(full, indices).every(i => 3 * i < normal.length));
  for (let i = guide.pos.length / 3; i < normal.length / 3; i++) {
    assert.ok(Math.abs(Math.hypot(...normal.subarray(3 * i, 3 * i + 3)) - 1) < 0.0001);
    assert.ok(joints.subarray(4 * i, 4 * i + 4).every(j => j < full.doc.skins[hair.skin].joints.length));
    assert.ok(Math.abs(weights.subarray(4 * i, 4 * i + 4).reduce((a, b) => a + b, 0) - 1) < 0.0001);
  }
  assert.equal(full.doc.asset.extras.mazatHybrid.studioLight, p.detailed.studioLight);
  const settings = { ...p.detailed, silhouette: 0 };
  const preview = detailed => refit({ settings: detailed, ...p.values });
  for (const key of ["lidTaper", "eyeContour", "lipContour", "featureInk", "strands", "streaks", "bangs"])
    assert.equal(await preview({ ...settings, [key]: 0 }), undefined, key);
  assert.equal(await preview({ ...settings, illustration: 0 }), undefined);
  const { patch } = await preview(settings);
  const zero = await exportModel({ ...p, detailed: {
    ...settings, faceSculpt: 0, lidTaper: 0, eyeContour: 0, lipContour: 0, bangs: 0, featureInk: 0, studioLight: 0, strands: 0, streaks: 0, illustration: 0,
  } });
  assert.equal(zero.doc.asset.extras.mazatHybrid.studioLight, undefined);
  const r = surface(full, "F", "Feline", new Map()), original = surface(zero, "F", "Feline", new Map());
  assert.ok(r.pos.some((v, i) => Math.abs(v - original.pos[i]) > 0.002));
  for (const key of ["Fcl_EYE_Close", "Fcl_MTH_A"]) {
    assert.ok(r.targets[key].every(Number.isFinite));
    assert.ok(r.targets[key].some((v, i) => Math.abs(v - original.targets[key][i]) > 0.0001));
  }
  const body = full.doc.nodes.find(n => n.name === "Body").mesh;
  let moved = false;
  for (const [i, piece] of patch.geometry[body].entries()) {
    const after = piece.attributes.position;
    const positions = model => stream(model, model.doc.meshes[body].primitives[i].attributes.POSITION);
    const before = positions(full), rebuilt = positions(zero);
    assert.equal(after.length, rebuilt.length);
    assert.ok(after.every((v, j) => v === rebuilt[j]), "refit positions differ from export");
    if (full.doc.materials[piece.material].extras?.mazatFabric?.slot === "Bottoms")
      moved ||= after.some((v, j) => Math.abs(v - before[j]) > 0.004);
  }
  assert.ok(moved, "clothing must follow a contour-only edit");

  // A warm wardrobe cache must still refit when only one local slider moves.
  const shorts = patch.geometry[body].findIndex(piece =>
    full.doc.materials[piece.material].extras?.mazatFabric?.slot === "Bottoms");
  for (const key of ["hipCurve", "gluteLift", "lowerVolume", "lowerFit"]) {
    // Choose the farther endpoint so a subtle starting value still gives a measurable change.
    const edit = await preview({ ...settings, [key]: settings[key] < 50 ? 100 : 0 });
    const before = patch.geometry[body][shorts].attributes.position;
    const after = edit.patch.geometry[body][shorts].attributes.position;
    assert.ok(after.some((v, j) => Math.abs(v - before[j]) > 0.005), key);
    if (key === "lowerFit") {
      const parts = patch.geometry[body];
      for (const [i, q] of parts.entries()) {
        const mat = full.doc.materials[q.material];
        const a = q.attributes.position, b = edit.patch.geometry[body][i].attributes.position;
        if (mat.name.includes("_Body_00_SKIN")) assert.equal(a.findIndex((x, j) => x !== b[j]), -1);
        if (["AccessoryWaist", "AccessoryLeg"].includes(mat.extras?.mazatFabric?.slot))
          assert.ok(a.some((x, j) => Math.abs(x - b[j]) > 0.002), mat.name);
      }
    }
  }
});

test("Detailed wardrobe, custom face and dye survive save and live fitting matches the VRM", async () => {
  const p = detailedStarter("Yvette-Proto");
  p.locks = { AllHair: "AllHair-246" };
  p.wear.Tops = "Tops-009";
  delete p.tints["Tops-028.0"];
  p.hair = "Blue";
  Object.assign(p.detailed, {
    eye: "feline",
    iris: "opal",
    mouth: "smile",
    brow: "dawn",
    saturation: 97,
    tips: "Red",
    reach: 0.37,
    preset: "Hourglass",
  });
  const snapshot = structuredClone(p);
  let preview;
  const start = await exportModel(p, (fn) => {
    preview = fn;
  });
  assert.deepEqual(p, snapshot);
  inspect(start, true);
  assertFreeLengths(start);
  Object.assign(p.detailed.values, { bust: 700, lift: 24, waist: -23, hips: 60 });
  p.values.hairLength = 79;
  p.values.hairVolume = 32;
  const { patch } = await preview({ settings: p.detailed, ...p.values });
  const rebuilt = await exportModel(JSON.parse(JSON.stringify(p)));
  inspect(rebuilt, true);
  assertFreeLengths(rebuilt);
  const tag = rebuilt.doc.asset.extras.mazatHair;
  assert.equal(tag.style, "AllHair-246");
  assert.equal(tag.motion, "expressive");
  assert.equal(p.detailed.hairMotion, "auto");
  assert.equal(await preview({ settings: { ...p.detailed, hairMotion: "off" }, ...p.values }), undefined);
  const roots = (m) => m.doc.nodes.filter((n) => n.name?.startsWith("Mazat_Hair_"));
  assert.ok(roots(start).length);
  assert.deepEqual(roots(start), roots(rebuilt));
  assert.equal(tag.saturation, 97);
  assert.equal(tag.tips, "Red");
  assert.equal(tag.reach, 0.37);
  const hair = rebuilt.doc.nodes.find((n) => n.name === "Hair");
  const mat = rebuilt.doc.materials[rebuilt.doc.meshes[hair.mesh].primitives[0].material];
  assert.ok(mat.extensions.VRMC_materials_mtoon.outlineWidthFactor > 0);
  const attrs = { position: "POSITION", normal: "NORMAL", skinWeight: "WEIGHTS_0", skinIndex: "JOINTS_0" };
  for (const [mesh, pieces] of Object.entries(patch.geometry)) {
    const prims = rebuilt.doc.meshes[mesh].primitives;
    assert.equal(pieces.length, prims.length);
    for (const [i, piece] of pieces.entries()) {
      assert.equal(piece.material, prims[i].material);
      for (const [key, attr] of Object.entries(attrs)) {
        if (prims[i].attributes[attr] == null) continue;
        const expected = stream(rebuilt, prims[i].attributes[attr]);
        const actual = piece.attributes[key];
        assert.equal(actual.length, expected.length);
        assert.equal(
          actual.findIndex((v, j) => v !== expected[j]),
          -1,
          key,
        );
      }
    }
  }
});

test("Detailed supports a bald full-body export and does not add secondary body motion on Male", async () => {
  const p = detailedStarter("Rimor");
  p.preserveFullBody = true;
  p.detailed.preset = "Muscular";
  p.locks = { AllHair: "Bald" };
  const m = await exportModel(p);
  inspect(m, false);
  assert.equal(m.doc.asset.extras.mazatHair, undefined);
  assert.ok(!m.doc.extensions.VRMC_springBone.springs.some((s) => /Hair/.test(s.name)));
  const visible = m.doc.meshes.flatMap((o) => o.primitives.map((q) => m.doc.materials[q.material].name));
  assert.ok(visible.every((name) => !/_HairBack_|_HAIR\b/.test(name)));
});

test("Detailed closed hoods tuck long locks and follow both the skull and shoulders", async () => {
  for (const [base, outerwear] of [
    ["Yvette-Proto", "Outerwear-Ghillie"],
    ["Rimor", "Outerwear-Rain"],
  ]) {
    const p = detailedStarter(base);
    p.locks = { AllHair: "AllHair-246" };
    p.wear.Outerwear = outerwear;
    p.detailed.motion = false;
    p.values.hairLength = 100;
    p.values.hairVolume = 100;
    const model = await exportModel(p);
    inspect(model, false);
    const { doc } = model;
    assert.ok(!doc.extensions.VRMC_springBone.springs.some((s) => s.name === "Bust"));
    const body = doc.nodes.find((n) => n.name === "Body");
    const fabric = doc.meshes[body.mesh].primitives.find(
      (q) => doc.materials[q.material].extras?.mazatFabric?.key === outerwear + ".0",
    );
    const joints = stream(model, fabric.attributes.JOINTS_0);
    const weight = stream(model, fabric.attributes.WEIGHTS_0);
    const bones = doc.extensions.VRMC_vrm.humanoid.humanBones;
    const joint = (key) => doc.skins[body.skin].joints.indexOf(bones[key].node);
    const head = joint("head"),
      chest = joint("upperChest");
    let blend = false,
      rigid = false;
    for (const i of new Set(stream(model, fabric.indices))) {
      const w = (k) => {
        for (let j = 4 * i; j < 4 * i + 4; j++) if (joints[j] === k) return weight[j];
        return 0;
      };
      if (w(head) === 1) rigid = true;
      if (w(head) > 0.1 && w(chest) > 0.3) blend = true;
    }
    assert.ok(rigid && blend, outerwear + " needs a rigid crown and a blended neck");
    const hair = doc.nodes.find((n) => n.name === "Hair");
    const q = doc.meshes[hair.mesh].primitives[0];
    const positions = stream(model, q.attributes.POSITION);
    const heights = [...new Set(stream(model, q.indices))].map((i) => positions[3 * i + 1]);
    // The full-length curtain normally extends well past the shoulders.
    // In a sealed hood it has to stay entirely inside the upper garment.
    assert.ok(Math.min(...heights) > (base === "Rimor" ? 1.4 : 1.22));
  }
});

test("Anime retains Base eyes and exports the AAA lighting data separately from Simple", async () => {
  assert.deepEqual(Object.keys(shaderChoices), ["Toon", "Simple", "AAA Anime", "Manga"]);
  assert.equal(shadingFor({ shading: { preset: "Toon" } }).preset, "Flat");
  assert.deepEqual(shadingFor({ shading: { preset: "Simple" } }), shadingFor({ shading: { preset: "Anime" } }));
  assert.ok(designs.eye.some(e => e.id === "base"));
  const p = fromTemplate("mika");
  p.detailed.eye = "base";
  const aaaModel = await exportModel(p);
  const simpleModel = await exportModel({ ...p, shading: { preset: "Simple" } });
  const { doc } = aaaModel, simple = simpleModel.doc;
  assert.equal(exportShader(doc), "AAA Anime");
  assert.equal(exportShader(simple), "Simple");
  assert.equal(doc.asset.extras.mazatHybrid.version, 1);
  assert.equal(simple.asset.extras.mazatHybrid, undefined);
  assert.deepEqual(doc.asset.extras.mazatAnime, simple.asset.extras.mazatAnime);
  assert.deepEqual(doc.extensions.VRMC_springBone, simple.extensions.VRMC_springBone);
  const materials = doc.meshes.flatMap(m => m.primitives.map(p => doc.materials[p.material]));
  const toon = re => materials.find(m => re.test(m.name)).extensions.VRMC_materials_mtoon;
  const face = toon(/_Face_\d+_SKIN/);
  const hair = toon(/_Hair_.*_HAIR/i);
  const body = toon(/_Body_\d+_SKIN/);
  const cloth = materials.find(m => m.extras?.mazatFabric?.slot === "Tops").extensions.VRMC_materials_mtoon;
  const imageName = t => doc.images[doc.textures[t.index].source].name;
  assert.match(imageName(face.shadingShiftTexture), /facial accents/);
  assert.match(imageName(hair.matcapTexture), /hair light/);
  assert.match(imageName(hair.rimMultiplyTexture), /lock reflectance/);
  // Compaction can renumber textures. Compare the actual line weights, not the indices.
  const mask = hairMask(aaaModel);
  assert.equal(Buffer.compare(mask, hairMask(simpleModel)), 0, "AAA Anime lost the cut's line weights");
  const { data, channels } = decode(mask);
  // MToon samples green. A grayscale image supplies the same value to RGB.
  const channel = channels < 3 ? 0 : 1;
  assert.ok(data.some((v, i) => i % channels === channel && v < 32), "Missing suppressed edges");
  assert.ok(data.some((v, i) => i % channels === channel && v > 192), "Missing strong outlines");
  assert.match(imageName(body.matcapTexture), /skin edge/);
  assert.match(imageName(cloth.matcapTexture), /textile edge/);
  assert.ok(body.outlineWidthFactor > 0);
  assert.ok(!simple.images.some(img => img.name?.startsWith("AAA Anime")));
  const head = doc.meshes.find(m => m.primitives.some(p => /_Face_\d+_SKIN/.test(doc.materials[p.material].name)));
  const skin = head.primitives.find(p => /_Face_\d+_SKIN/.test(doc.materials[p.material].name));
  assert.ok(head.primitives.every(p => p === skin || p.attributes.NORMAL !== skin.attributes.NORMAL));
});

test("Detailed alternate shading presets keep their export labels without the Anime lighting pass", async () => {
  const p = detailedStarter("Yvette-Proto");
  for (const preset of ["Flat", "Hoyo", "Manga"]) {
    p.shading = { preset };
    const { doc } = await exportModel(p);
    assert.equal(doc.asset.extras.mazatBuild, detailed);
    assert.equal(doc.asset.extras.mazatStyle, preset);
    assert.equal(doc.asset.extras.mazatAnime, undefined);
    assert.equal(doc.asset.extras.mazatHair.fringe, undefined);
    assert.ok(doc.materials.some((m) => m.extensions?.VRMC_materials_mtoon));
  }
});

test("Detailed makeup presets are editable, sparse and independent of skin tone", () => {
  assert.deepEqual(makeupSettings(), makeupDefaults);
  assert.deepEqual(makeupInk(makeupDefaults, "F"), { lashColor: "#301820", linerColor: "#1b0d12" });
  assert.deepEqual(makeupInk({ lashColor: "#ff0088" }, "M"), { lashColor: "#ff0088", linerColor: "#8f004c" });
  assert.equal(makeupInk({ linerColor: "#274b70" }, "M").linerColor, "#274b70");
  for (const look of Object.values(looks)) {
    const m = makeupSettings(look.makeup);
    const p = detailedStarter("Yvette-Proto");
    Object.assign(p.detailed, { skinColor: "#82AcBF", makeup: look.makeup });
    p.lip = look.lip;
    validate(p, lib);
    const saved = JSON.parse(JSON.stringify(p));
    assert.deepEqual(detailedSettings("Female", saved.detailed).makeup, m);
    assert.equal(saved.detailed.skinColor, "#82AcBF");
    assert.ok(!Object.hasOwn(look.makeup, "skinColor"));
  }
});

test("Detailed shadow follows both outer corners and fades completely at zero strength", () => {
  // Isolate the painted shape from asymmetry already present on a character.
  const skin = faceImage(1024, 1024);
  const rig = {
    sex: "F", prim: { skin: { material: 0 } }, changed: new Map(),
    get: () => skin,
    assign: (name, texture) => assert.equal(texture, skin),
  };
  for (const shadow of Object.keys(cosmeticChoices.shadow)) {
    if (shadow === "none") continue;
    skin.data.fill(220);
    const makeup = makeupSettings({ shadow, shadowStrength: 0, shadowColor: "#8d304b" });
    applyMakeup(rig, { makeup });
    assert.ok(skin.data.every((v) => v === 220), shadow + " at zero");
    applyMakeup(rig, { makeup: { ...makeup, shadowStrength: 75 } });
    for (const [x, y] of [[729, 531], [758, 537], [704, 593]]) {
      assert.deepEqual(pixel(skin, x, y), pixel(skin, 1023 - x, y), shadow);
      assert.ok(pixel(skin, x, y)[1] < pixel(skin, 610, 550)[1] - 20, shadow);
    }
    assert.deepEqual(pixel(skin, 699, 630), [220, 220, 220], shadow + " on cheek");
  }
});

function textureBytes({ doc: d, binary }, ref) {
  const texture = d.textures[ref.index];
  const view = d.bufferViews[d.images[texture.source].bufferView];
  const at = view.byteOffset ?? 0;
  return binary.subarray(at, at + view.byteLength);
}
function materialImage(model, material) {
  return image(textureBytes(model, material.pbrMetallicRoughness.baseColorTexture));
}
function hairMask(model) {
  const { doc } = model;
  const node = doc.nodes.find(n => n.name === "Hair" && n.mesh != null);
  const prim = doc.meshes[node.mesh].primitives[0];
  const t = doc.materials[prim.material].extensions.VRMC_materials_mtoon;
  assert.equal(t.outlineWidthMode, "worldCoordinates");
  assert.ok(t.outlineWidthFactor > 0);
  assert.ok(t.outlineWidthMultiplyTexture, "Missing selective hair outlines in " + exportShader(doc));
  return textureBytes(model, t.outlineWidthMultiplyTexture);
}
function hairSprings(model) {
  const { doc: d } = model;
  const ext = d.extensions.VRMC_springBone;
  const active = ext.springs.filter((s) => s.name.startsWith("Mazat_Hair_"));
  const node = d.nodes.find((n) => n.name === "Hair" && n.mesh != null);
  const skin = d.skins[node.skin];
  const attrs = d.meshes[node.mesh].primitives[0].attributes;
  const indices = stream(model, attrs.JOINTS_0);
  const weights = stream(model, attrs.WEIGHTS_0);
  const bound = new Set();
  for (let i = 0; i < indices.length; i++) {
    assert.ok(indices[i] < skin.joints.length);
    if (weights[i]) bound.add(skin.joints[indices[i]]);
  }
  for (const s of active) {
    assert.ok(s.joints.length >= 2);
    assert.ok(s.joints.slice(0,-1).some((j) => bound.has(j.node)), s.name);
    assert.ok(!s.colliderGroups || s.colliderGroups.length);
    for (const i of s.colliderGroups ?? []) assert.ok(ext.colliderGroups[i]);
  }
  assert.ok(!ext.springs.some((s) => s.name === "Hair"));
  return active;
}

test("Anime ponytails keep the crown under a cap and the same silhouette with motion off", async () => {
  const p = detailedStarter("Yvette-Proto");
  p.locks = { AllHair: "AllHair-218" };
  p.hat = "cap";
  Object.assign(p.values, { hairLength: 100, hairVolume: 100 });
  const auto = await exportModel(p);
  const { node, joint, delta, scale } = scalpFrame(auto);
  const attrs = auto.doc.meshes[node.mesh].primitives[0].attributes;
  const pos = stream(auto, attrs.POSITION);
  const joints = stream(auto, attrs.JOINTS_0), weights = stream(auto, attrs.WEIGHTS_0);
  const skin = auto.doc.skins[node.skin];
  const tails = skin.joints.map((n) => /^Mazat_Hair_.*Tail/.test(auto.doc.nodes[n].name));
  let covered = 0, free = 0;
  for (let i = 0, k = 0; i < pos.length; i += 3, k += 4) {
    const insideCap = pos[i + 1] >= delta[1] + 1.532 * scale;
    if (insideCap) covered++;
    for (let j = k; j < k + 4; j++) {
      if (weights[j] < 1e-5) continue;
      if (insideCap) assert.equal(joints[j], joint);
      else if (tails[joints[j]]) free++;
    }
  }
  assert.ok(covered > 100 && free > 100);
  p.detailed.hairMotion = "off";
  const still = await exportModel(p);
  assert.equal(hairSprings(still).length, 0);
  const hair = scalpFrame(still).node;
  assert.deepEqual(pos, stream(still, still.doc.meshes[hair.mesh].primitives[0].attributes.POSITION));
});

test("the agent example exports its documented resolved motion and keeps auto editable", async () => {
  const { body, ...recipe } = JSON.parse(readFileSync("examples/anime-detailed.json"));
  assert.equal(body, "Female");
  const p = Object.assign(detailedStarter("Yvette-Proto"), recipe);
  validate(p, lib);
  const model = await exportModel(p);
  assert.equal(p.detailed.hairMotion, "auto");
  assert.equal(model.doc.asset.extras.mazatStyle, "Anime");
  assert.equal(hairSprings(model).length, 9);
  assert.deepEqual(detailedHairReport(model.doc), { resolved: "expressive", chains: 9 });
  assert.equal(detailedHairReport({ asset: { extras: { mazatBuild: "Sculpt" } } }), null);
  const external = {
    asset: { extras: { mazatBuild: "AnimeDetailed", mazatHair: { motion: "untrusted metadata" } } },
    extensions: { VRMC_springBone: { springs: [{ name: "Body" }, { name: 123 }] } },
  };
  assert.deepEqual(detailedHairReport(external), { resolved: null, chains: 0 });
});

test("Detailed Auto bakes the same spring joints and weights as a fixed strength in the VRM", async () => {
  const p = detailedStarter("Rimor");
  const cut = p.locks.AllHair;
  const auto = await exportModel(p);
  assert.equal(p.detailed.hairMotion, "auto");
  assert.equal(auto.doc.asset.extras.mazatHair.motion, "dynamic");
  const fixed = JSON.parse(JSON.stringify(p));
  fixed.detailed.hairMotion = "dynamic";
  const explicit = await exportModel(fixed);
  const springs = hairSprings(auto);
  assert.ok(springs.length);
  assert.deepEqual(springs, hairSprings(explicit));
  function weights(m) {
    const node = m.doc.nodes.find((n) => n.name === "Hair" && n.mesh != null);
    return stream(m, m.doc.meshes[node.mesh].primitives[0].attributes.WEIGHTS_0);
  }
  assert.deepEqual(weights(auto), weights(explicit));
  fixed.detailed.hairMotion = "natural";
  const saved = await exportModel(fixed);
  assert.equal(saved.doc.asset.extras.mazatHair.motion, "natural");
  assert.notDeepEqual(hairSprings(saved), springs);
  assert.notDeepEqual(weights(saved), weights(auto));
  p.locks.AllHair = "AllHair-239";
  const tied = await exportModel(p);
  assert.equal(tied.doc.asset.extras.mazatHair.motion, "natural");
  assert.equal(hairSprings(tied).filter((s) => s.name.includes("_Tail")).length, 2);
  assert.equal(p.detailed.hairMotion, "auto");
  assert.equal(fixed.locks.AllHair, cut);
});

test("Detailed VRM carries the skin, lid ink and cosmetics without changing expressions or drape", async () => {
  const p = detailedStarter("Rimor");
  p.shading = { preset: "Simple" }; // Inspect the raw skin swatch before AAA warmth.
  p.detailed.skinColor = "#b57459";
  p.detailed.hairMotion = "off";
  p.locks = { AllHair: "AllHair-239" };
  p.facePaint = "freckles";
  const before = await exportModel(p);
  assert.equal(hairSprings(before).length, 0);
  const base = surface(before, "M", "Sharp", new Map());
  const b = before.doc.materials.find((m) => m.name.includes("_Body_00_SKIN"));
  assert.deepEqual(pixel(materialImage(before, b), 359, 822), [181,116,89]);
  assert.deepEqual(pixel(base.get("skin"), 512, 512), [181,116,89]);
  p.detailed.makeup = { ...looks.flash.makeup, markSide: "right" };
  p.detailed.hairMotion = "expressive";
  p.lip = looks.flash.lip;
  const after = await exportModel(p);
  inspect(after, false);
  const springs = hairSprings(after);
  assert.equal(springs.filter((s) => s.name.includes("_Tail")).length, 2);
  const face = surface(after, "M", "Sharp", new Map());
  assert.deepEqual(face.pos, base.pos);
  assert.deepEqual(face.targets.Fcl_EYE_Close, base.targets.Fcl_EYE_Close);
  assert.deepEqual(face.get("iris").data, base.get("iris").data);
  assert.ok(!Buffer.from(face.get("lash").data).equals(base.get("lash").data));
  const a = face.get("skin"), old = base.get("skin");
  for (const [x, y] of [[700, 510], [700, 647], [310, 624], [508, 781]])
    assert.notDeepEqual(pixel(a,x,y), pixel(old,x,y), "missing pigment at " + x + "," + y);
  assert.deepEqual(pixel(a, 512, 512), pixel(old, 512, 512));
  const pos = (m) => {
    const hair = m.doc.nodes.find((n) => n.name === "Hair");
    return stream(m, m.doc.meshes[hair.mesh].primitives[0].attributes.POSITION);
  };
  assert.deepEqual(pos(after), pos(before));
});
