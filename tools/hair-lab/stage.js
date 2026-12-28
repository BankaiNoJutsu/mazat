// The gallery only ships pixels. Render the actual saved VRM through the
// standard Mazat kit here, with one light rig and one camera per angle pair.
import * as T from "three";
import { VRMUtils } from "@pixiv/three-vrm";
import { loadMazat, studioPass } from "../../src/integration/loader.mjs";

const collection = new URLSearchParams(location.search).get("collection");
const modelPath =
  "/exports/" + (["hair-lab-02", "hair-lab-03"].includes(collection) ? collection : "hair-lab") + "/vrm/";
const out = document.createElement("canvas");
const ctx = out.getContext("2d", { alpha: false });
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.setClearColor(0, 0);
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(19, 1, 0.01, 20);
let state;
const radians = T.MathUtils.degToRad;
function pose(t = 0) {
  const { vrm } = state;
  const joint = (key) => vrm.humanoid.getNormalizedBoneNode(key);
  for (const s of ["left", "right"]) joint(s + "UpperArm").rotation.z = (s === "left" ? -1 : 1) * 1.19;
  const pulse = (start, duration) => {
    const f = T.MathUtils.clamp((t - start) / duration, 0, 1);
    return Math.sin(Math.PI * f) ** 2;
  };
  const a = pulse(0.12, 1.48),
    b = pulse(1.44, 1.31),
    c = pulse(2.5, 0.85);
  joint("head").rotation.set(-0.12 * a + 0.14 * b - 0.17 * c, 0.62 * a - 0.55 * b, -0.105 * a + 0.14 * b);
  joint("neck").rotation.y = 0.14 * (a - b);
  joint("chest").rotation.set(0.03 * (a + b), 0.28 * a - 0.235 * b, 0.06 * (b - a));
  joint("hips").position.copy(state.rest);
  joint("hips").position.y += 0.011 * (a + c) - 0.008 * b;
  vrm.expressionManager.setValue("blink", pulse(1.16, 0.153) + pulse(2.46, 0.153));
}
function reset() {
  const { vrm } = state;
  pose();
  vrm.humanoid.update();
  vrm.scene.updateMatrixWorld(true);
  vrm.springBoneManager?.reset();
  vrm.update(0);
}
async function load({ id, width, height, ss = 2 }) {
  if (state) {
    state.pass.dispose();
    scene.clear();
    VRMUtils.deepDispose(state.vrm.scene);
  }
  renderer.setSize(width * ss, height * ss, false);
  out.width = width;
  out.height = height;
  const { vrm, lights } = await loadMazat(id, modelPath);
  scene.add(vrm.scene, ...lights);
  const pass = studioPass(renderer, scene, vrm, lights[1]);
  if (!pass || !vrm.springBoneManager) throw Error("Missing AAA Anime pass or springs");
  state = { id, vrm, lights, pass, rest: vrm.humanoid.getNormalizedBoneNode("hips").position.clone() };
  reset();
  state.joints = Array.from(vrm.springBoneManager.joints)
    .filter((j) => /^Mazat_Hair_/.test(j.bone.name))
    .map(({ bone }) => ({ bone, rest: bone.quaternion.clone() }));
  // A hat adds primitives under the same glTF node. Three turns this
  // into a group and keeps the first primitive as the hair surface.
  let hair;
  vrm.scene.getObjectByName("Hair")?.traverse((o) => {
    if (!hair && o.isSkinnedMesh) hair = o;
  });
  if (!hair) throw Error("Missing skinned hair for " + id);
  state.hair = hair;
  const { skinIndex, skinWeight } = hair.geometry.attributes;
  const longBones = hair.skeleton.bones.map((b) => /^Mazat_Hair_Fall/.test(b.name));
  state.lower = new Uint8Array(skinIndex.count);
  for (let i = 0; i < skinIndex.count; i += 4)
    for (let k = 0; k < 4; k++) {
      if (longBones[skinIndex.getComponent(i, k)] && skinWeight.getComponent(i, k) > 0.01) state.lower[i] = 1;
    }
  return {
    model: id,
    head: vrm.humanoid.getRawBoneNode("head").getWorldPosition(new T.Vector3()).toArray(),
    hair: !!hair,
  };
}
// Shared cameras for each current / study pair. Do not fit the two
// silhouettes independently. Allow for the full spring arc on the long cuts.
const portrait = {
  full: [1.309, -0.03, 0.605],
  part: [1.46, -0.022, 0.355],
  top: [1.462, -0.04, 0.369],
  head: [1.43, -0.024, 0.352],
  nape: [1.384, -0.038, 0.382],
};
const gatheredPortrait = {
  full: [1.406, -0.04, 0.446],
  part: [1.456, -0.052, 0.39],
  top: [1.456, -0.058, 0.406],
  head: [1.433, -0.048, 0.39],
  nape: [1.425, -0.051, 0.429],
};
const shortPortrait = { full: [1.387, -0.023, 0.433] };
const longPortrait = { full: [1.258, -0.03, 0.73] };
const framing = {
  bun: gatheredPortrait,
  coronet: gatheredPortrait,
  sweep: shortPortrait,
  bob: shortPortrait,
  shag: shortPortrait,
  curve: { ...shortPortrait, head: [1.412, -0.024, 0.352] },
  layers: longPortrait,
  fringe: longPortrait,
  tails: {
    full: [1.231, -0.045, 0.762],
    head: [1.433, -0.036, 0.43],
    top: [1.463, -0.048, 0.512],
    part: [1.46, -0.022, 0.402],
  },
};
function aim({ az = 0, pitch = 0, mode = "full", time = 0, step = 0, focus, centerX = 0 }) {
  const { id, vrm, pass } = state;
  if (step) {
    for (let k = 1; k <= 2; k++) {
      pose(time - step + (step * k) / 2);
      vrm.update(step / 2);
    }
  } else if (time === 0) reset();
  // Only the second field names a cut. An edit can be called “sweep” on a bun.
  const cut = id.split("-")[1];
  const [y, z, scale] = focus || framing[cut]?.[mode] || portrait[mode];
  const man = !focus && (cut === "sweep" || cut === "shag");
  const target = man ? 0.1196 + (y - 0.04997) * 1.12 : y;
  const a = radians(az),
    b = radians(pitch),
    d = (0.5 * scale * (man ? 1.12 : 1)) / Math.tan(radians(camera.fov) / 2);
  camera.aspect = out.width / out.height;
  camera.position.set(
    centerX + d * Math.sin(a) * Math.cos(b),
    target + d * Math.sin(b),
    z + d * Math.cos(a) * Math.cos(b),
  );
  camera.lookAt(centerX, target, z);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}
function frame(options) {
  const { file = "webp", quality = 0.948 } = options;
  aim(options);
  if (options.sun) state.pass.update(null, new T.Vector3(...options.sun));
  state.pass.render(camera);
  if (options.sun) state.pass.update();
  const w = out.width,
    h = out.height;
  const bg = ctx.createRadialGradient(w * 0.47, h * 0.46, 0, w * 0.47, h * 0.46, h * 0.74);
  bg.addColorStop(0, "#666372");
  bg.addColorStop(1, "#383946");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(renderer.domElement, 0, 0, w, h);
  return out.toDataURL("image/" + file, quality).split(",")[1];
}
function proof({ views, cols }) {
  const sheet = document.createElement("canvas");
  sheet.width = out.width * cols;
  sheet.height = out.height * Math.ceil(views.length / cols);
  const c = sheet.getContext("2d");
  views.forEach((v, i) => {
    frame(v);
    c.drawImage(out, (i % cols) * out.width, Math.floor(i / cols) * out.height);
  });
  return sheet.toDataURL("image/png").split(",")[1];
}
// A colored sliver can be skin, a shadow, or an inside face. Inspect the
// actual triangle hit by a pixel so fit changes stay local to the lock.
function inspect({ view, points, depth = 3 }) {
  // Picking uses the deformed mesh and camera only. Skip rasterization.
  aim(view);
  const ray = new T.Raycaster();
  return points.map(([x, y]) => {
    ray.setFromCamera(new T.Vector2((2 * x) / out.width - 1, 1 - (2 * y) / out.height), camera);
    const hits = ray.intersectObject(state.vrm.scene);
    return hits
      .slice(0, depth)
      .map(({ object, point, face, faceIndex, uv }) => [
        object.name,
        face.a,
        faceIndex,
        ...point.toArray().map((n) => Math.round(n * 10000) / 10),
        uv?.x,
        uv?.y,
      ]);
  });
}
function measure({ views, stride = 3 }) {
  const mesh = state.hair;
  const position = new T.Vector3();
  return views.map((view) => {
    aim(view);
    const box = new T.Box3();
    for (let i = 0; i < mesh.geometry.attributes.position.count; i += stride)
      box.expandByPoint(mesh.getVertexPosition(i, position).applyMatrix4(mesh.matrixWorld).project(camera));
    return [box.min.x, box.max.x, box.min.y, box.max.y].map((n) => +n.toFixed(3));
  });
}
// Evaluate identical skinning twice. Restoring only the hair spring
// rotations leaves the character animation in place for the second sample.
function displacement() {
  const { vrm, joints } = state;
  if (!joints.length) throw Error("No hair spring bones in this export");
  const mesh = state.hair;
  const n = mesh.geometry.attributes.position.count;
  const point = new T.Vector3();
  const before = new Float32Array(n * 3);
  vrm.scene.updateMatrixWorld(true);
  for (let i = 0; i < n; i += 4) mesh.getVertexPosition(i, point).toArray(before, i * 3);
  for (const j of joints) {
    j.current = j.bone.quaternion.clone();
    j.bone.quaternion.copy(j.rest);
    j.bone.updateMatrix();
  }
  vrm.scene.updateMatrixWorld(true);
  let peak = 0,
    fall = 0;
  const p = new T.Vector3();
  for (let i = 0; i < n; i += 4) {
    mesh.getVertexPosition(i, point);
    const delta = point.distanceTo(p.fromArray(before, i * 3));
    peak = Math.max(peak, delta);
    if (state.lower[i]) fall = Math.max(fall, delta);
  }
  for (const j of joints) {
    j.bone.quaternion.copy(j.current);
    j.bone.updateMatrix();
  }
  vrm.scene.updateMatrixWorld(true);
  return { peak: 1000 * peak, fall: 1000 * fall };
}
// One paired sheet per trial. Keep both portraits at the same resolution
// and one full avatar in memory, even when the source VRMs are large.
async function diptych({ ids, views, title }) {
  const width = 312,
    height = 351,
    cols = 3,
    pad = 14,
    top = 58;
  const sheet = document.createElement("canvas");
  sheet.width = cols * (width * 2 + pad) + pad;
  sheet.height = top + Math.ceil(views.length / cols) * (height + pad);
  const c = sheet.getContext("2d");
  c.fillStyle = "#141419";
  c.fillRect(0, 0, sheet.width, sheet.height);
  c.fillStyle = "white";
  c.font = "600 23px system-ui";
  c.fillText(title, pad, 37);
  c.textAlign = "end";
  c.fillStyle = "#efc28f";
  c.fillText("Default   /   Edit", sheet.width - pad, 37);
  for (const [j, id] of ids.entries()) {
    await load({ id, width, height });
    for (const [i, view] of views.entries()) {
      frame(view);
      c.drawImage(
        out,
        pad + (i % cols) * (width * 2 + pad) + width * j,
        top + Math.floor(i / cols) * (height + pad),
      );
    }
  }
  return sheet.toDataURL("image/png").split(",")[1];
}
// Named lock ranges refer to the actual skinned VRM index buffer. Crop
// using the union of both variants so a change in width stays visible.
function inspectSection({ start, end, indices, hide = false }) {
  const mesh = state.hair;
  if (
    !mesh.geometry.index ||
    mesh.geometry.index.count !== indices ||
    start >= end ||
    start < 0 ||
    end > indices
  )
    throw Error("Invalid hair section");
  if (hide) {
    state.vrm.scene.traverse((o) => {
      if (!o.isMesh) return;
      const target = o === mesh || o.geometry === mesh.geometry;
      o.visible = target;
      if (target) o.geometry.setDrawRange(start, end - start);
    });
  }
  aim({ az: 0 });
  const p = new T.Vector3(),
    points = [];
  const used = new Set(mesh.geometry.index.array.slice(start, end));
  for (const i of used) points.push(mesh.getVertexPosition(i, p).applyMatrix4(mesh.matrixWorld).toArray());
  return points;
}
// Render disjoint named locks from a reloaded VRM. The comparison uses
// the same camera as the complete view. Preserve original index order for
// subsequent passes and affect only this in-memory instance.
function peel({ indices, parts }) {
  const { geometry } = state.hair;
  if (indices !== geometry.index?.count || !parts.length) throw Error("Missing cut");
  const a = geometry.index;
  state.original ??= a.array.slice();
  let at = 0;
  for (const [begin, end] of parts) {
    if (begin < 0 || end > indices || begin >= end || begin % 3 || end % 3) throw Error("Invalid layer");
    a.array.set(state.original.subarray(begin, end), at);
    at += end - begin;
  }
  a.needsUpdate = true;
  geometry.setDrawRange(0, at);
  state.vrm.scene.traverse((o) => {
    if (o.isMesh) o.visible = o.geometry === geometry;
  });
}
function frameSection({ points, az, pitch = 0, pad = 1.26 }) {
  const a = radians(az),
    b = radians(pitch);
  const f = new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
  const x = new T.Vector3(Math.cos(a), 0, -Math.sin(a));
  const y = f.clone().cross(x);
  const limits = new T.Box3();
  for (const p of points) {
    const v = new T.Vector3(...p);
    limits.expandByPoint(new T.Vector3(v.dot(x), v.dot(y), v.dot(f)));
  }
  const mid = limits.getCenter(new T.Vector3()),
    dims = limits.getSize(new T.Vector3());
  const c = x.multiplyScalar(mid.x).addScaledVector(y, mid.y).addScaledVector(f, mid.z);
  const span =
    Math.max(dims.y, (dims.x * out.height) / out.width) * pad + dims.z * Math.tan(radians(camera.fov) / 2);
  if (!Number.isFinite(span) || !span) throw Error("Empty section");
  return { az, pitch, focus: [c.y, c.z, span], centerX: c.x };
}
// Sample actual animated positions without stopping, rendering or resetting springs between frames.
function pointsInMotion({ ids, frames = 1 }) {
  const { hair, vrm } = state;
  if (!ids.every((i) => Number.isInteger(i) && i >= 0 && i < hair.geometry.attributes.position.count))
    throw Error("Invalid tracked vertex");
  const p = new T.Vector3();
  return Array.from({ length: frames }, (_, i) => {
    aim({ time: i / 30, step: i ? 1 / 30 : 0 });
    vrm.scene.updateMatrixWorld(true);
    const result = [];
    for (const id of ids)
      hair
        .getVertexPosition(id, p)
        .applyMatrix4(hair.matrixWorld)
        .multiplyScalar(1000)
        .toArray(result, result.length);
    return result;
  });
}
// Pose matrices let the rig check try many weight distributions against
// exactly the same spring state without re-running the browser solver.
async function motionBasis({ frames, clip }) {
  const step = clip ? await (await import("./flow/play.js")).exercise(state, clip) : null;
  const { hair, vrm } = state;
  let body;
  vrm.scene.getObjectByName("Body").traverse((o) => {
    if (o.isSkinnedMesh && !body) body = o;
  });
  const bind = new T.Matrix4();
  const get = (mesh) => {
    const a = mesh.skeleton.bones.map((bone, i) => {
      bind
        .copy(mesh.matrixWorld)
        .multiply(mesh.bindMatrixInverse)
        .multiply(bone.matrixWorld)
        .multiply(mesh.skeleton.boneInverses[i])
        .multiply(mesh.bindMatrix);
      return bind.toArray();
    });
    // Retain independent sample points from Three's built-in path.
    const points = [80, 500, 1150].map((i) =>
      mesh.getVertexPosition(i, new T.Vector3()).applyMatrix4(mesh.matrixWorld).toArray(),
    );
    return { a, points };
  };
  const samples = [];
  for (let i = 0; i <= Math.max(...frames); i++) {
    if (step) step(i);
    else aim({ time: i / 30, step: i ? 1 / 30 : 0 });
    if (!frames.includes(i)) continue;
    vrm.scene.updateMatrixWorld(true);
    samples.push({ i, hair: get(hair), body: get(body) });
  }
  return samples;
}
// Capture a selected frame of the same motion used in the fit checks.
async function cue({ clip }) {
  state.stepClip = await (await import("./flow/play.js")).exercise(state, clip);
  state.clip = clip;
  state.index = 0;
}
function stepClip({ i, clip, ...options }, extent = false) {
  if (clip !== state.clip || !state.stepClip || i !== state.index)
    throw new Error("Expected the next frame of " + clip);
  state.stepClip(state.index++);
  state.vrm.scene.updateMatrixWorld(true);
  // A nonzero time and no step keep the current pose when aiming.
  const view = { ...options, time: 1, step: 0 };
  return extent ? measure({ views: [view], stride: 1 })[0] : frame(view);
}
async function clipBounds({ views }) {
  await cue(views[0]);
  return views.map((v) => stepClip(v, true));
}
window.study = {
  cue,
  stepClip,
  clipBounds,
  motionBasis,
  pointsInMotion,
  inspectSection,
  peel,
  frameSection,
  load,
  frame,
  proof,
  inspect,
  measure,
  displacement,
  diptych,
};
