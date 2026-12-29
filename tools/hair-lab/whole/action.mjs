// Track the head with the motion matrices from each exported rig, then
// render every lane with identical framing and two spring steps per frame.
import assert from "node:assert/strict";
import { Matrix4, Vector3 } from "three";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync, writeFileSync } from "node:fs";
import { stage } from "../render.mjs";
import { mesh } from "../finish/export.mjs";
import { posed } from "../flow/measure.mjs";
import { windowOf } from "../flow/activities.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { cuts, wholeStudy, catalog } from "../cases.mjs";
import { dir, vrm, choices, code } from "./export.mjs";
import { editions } from "./views.mjs";
import { draw } from "./cut.mjs";
import { renderStrips } from "../strips.mjs";

export function timeline() {
  let start = 0;
  return [
    ["turn", "Turn", null, 24],
    ["jump", "Jump", "studio-222", 35],
    ["kick", "Kick", "studio-225", 18],
    ["punch", "Punch", "studio-229", 7],
  ].map(([id, label, clip, frame]) => {
    const count = windowOf(clip).count;
    const item = { id, label, clip, count, start, frame };
    start += count;
    return item;
  });
}
export function skin(key, v, t = "honey") {
  const rig = readAvatar(readFileSync(resolve(vrm, code(v, key, t) + ".vrm")));
  const { doc } = rig;
  const hair = mesh(doc),
    attr = (k) => stream(rig, hair.attributes[k]);
  const bones = doc.skins[doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin].joints;
  const names = bones.map((i) => doc.nodes[i].name);
  const head = names.indexOf("J_Bip_C_Head");
  assert.ok(head >= 0);
  return {
    rig,
    hair,
    names,
    head,
    indices: stream(rig, hair.indices),
    pos: attr("POSITION"),
    j: attr("JOINTS_0"),
    w: attr("WEIGHTS_0"),
  };
}
const fov = Math.tan((Math.PI * 19) / 360);
const vec = () => new Vector3();
function aim(key, sample, head, scene, camera) {
  const { i, hair } = sample,
    man = catalog[key].male;
  const { id, count, clip } = scene;
  const p = new Vector3(...(man ? [0, 1.672, -0.027] : [0, 1.425, -0.033])).applyMatrix4(
    new Matrix4().fromArray(hair.a[head]),
  );
  const yaw =
    id === "turn"
      ? 21 - 29 * Math.sin((i * 2 * Math.PI) / count)
      : id === "jump"
        ? 126
        : id === "kick"
          ? -23
          : 48;
  const pitch = id === "turn" ? 2 + 4 * (1 - Math.cos((i * 2 * Math.PI) / count)) : id === "jump" ? 8 : -3;
  const long = key === "hime" && id === "jump";
  const drop = long ? 0.18 : key === "wolf" ? 0.021 : key === "side" ? 0.01 : 0;
  const back = long ? 0.054 : key === "side" ? 0.018 : 0;
  const scale = long ? 0.74 : man ? 0.409 : key === "side" ? 0.466 : 0.385;
  const view = {
    i,
    clip,
    scene,
    az: yaw,
    pitch,
    centerX: p.x,
    focus: [p.y - drop, p.z - back, scale],
    time: i / 30,
    step: i ? 1 / 30 : 0,
    file: "png",
  };
  if (camera) {
    const framing = id === "jump" ? camera.full : camera.head;
    const target = new Vector3(0,framing[0],framing[1]).applyMatrix4(new Matrix4().fromArray(hair.a[head]));
    view.centerX=target.x;
    view.focus=[target.y,target.z,framing[2]];
    if (id === "turn") view.az = 20 + 180 * (1 - Math.cos(2 * Math.PI * i / count));
  }
  return view;
}
// Solve the minimum framing at the actual film aspect, including depth.
// The long cut has both portrait shots and one head-to-ends shot.
function extent(q, { az, pitch, centerX, focus: [y, z], scene }, key, ox, camera) {
  const a = (az * Math.PI) / 180,
    b = (pitch * Math.PI) / 180;
  const c = Math.cos(a),
    s = Math.sin(a),
    f = Math.cos(b),
    g = Math.sin(b);
  let needed = 0;
  for (let k = 0; k < q.length; k += 3) {
    if (key === "hime" && scene.id !== "jump" && ox[k + 1] < 1.302) continue;
    if(camera && scene.id !== "jump" && ox[k+1] < camera.head[0] - .396 * camera.head[2]) continue;
    const dx = q[k] * 0.001 - centerX,
      dy = q[k + 1] * 0.001 - y,
      dz = q[k + 2] * 0.001 - z;
    const x = dx * c - dz * s,
      depth = dx * s + dz * c;
    needed = Math.max(
      needed,
      2 * (Math.max(Math.abs(x) * 1.125, Math.abs(f * dy - g * depth)) / 0.942 + fov * (f * depth + g * dy)),
    );
  }
  return needed;
}
function edgeQA(locks) {
  const edges = [];
  for (const {
    section: { el: p },
  } of locks.values())
    for (const offset of [0, 3 * p.m]) {
      edges.push({
        indices: Array.from({ length: p.length }, (_, j) => p.start + offset + p.stride * j),
        key: p.name,
        area: p.ink.region,
      });
    }
  const a = vec(),
    b = vec(),
    d = vec(),
    e = vec();
  const peaks = new Map(),
    zone = new Map();
  return {
    add(q, frame) {
      for (const { indices, key, area } of edges) {
        a.fromArray(q, indices[0]);
        b.fromArray(q, indices[1]);
        d.subVectors(b, a).normalize();
        let worst = 1;
        for (let i = 2; i < indices.length; i++) {
          a.fromArray(q, indices[i]);
          e.subVectors(a, b).normalize();
          worst = Math.min(worst, d.dot(e));
          d.copy(e);
          b.copy(a);
        }
        const angle = (Math.acos(Math.min(1, Math.max(-1, worst))) * 180) / Math.PI;
        assert.ok(Number.isFinite(angle));
        if ((peaks.get(key)?.angle ?? 0) < angle) peaks.set(key, { key, angle, frame });
        zone.set(area, Math.max(zone.get(area) ?? 0, angle));
      }
    },
    results: () => ({
      byRegion: Object.fromEntries(zone),
      peaks: [...peaks.values()].sort((a, b) => b.angle - a.angle),
    }),
  };
}
export const shotFile = (key) => resolve(dir, "shots-" + key + ".json");
export async function track(run, key, { versions = editions, model: draft, camera, file = shotFile(key), onFrame } = {}) {
  const shots = [],
    stats = {},
    num = timeline().reduce((n, r) => n + r.count, 0);
  const { h } = draft ?? draw(key);
  const extra = Array(num).fill(0);
  for (const v of versions) {
    const model = skin(key, v);
    const { head, pos, j, w } = model;
    const check = versions[0] !== v ? edgeQA(h.strokes) : null;
    let peak = 0;
    for (const scene of timeline()) {
      const { clip, count } = scene;
      await run("load", { id: code(v, key, "honey"), width: 320, height: 360, ss: 1 });
      const frames = Array.from({ length: count }, (_, i) => i);
      const batch = await run("motionBasis", { frames, clip });
      assert.equal(batch.length, count);
      const q = new Float32Array(pos.length);
      for (const sample of batch) {
        const { i, hair } = sample,
          t = scene.start + i;
        const view = aim(key, sample, head, scene, camera);
        if (!shots[t]) shots[t] = view;
        const fixed = shots[t];
        assert.ok(
          Math.abs(view.focus[0] - fixed.focus[0]) < 1e-4 && Math.abs(view.centerX - fixed.centerX) < 1e-4,
        );
        posed(hair.a, pos, j, w, q);
        assert.ok(q.every(Number.isFinite));
        for (const [n, id] of [80, 500, 1150].entries()) {
          const err = vec()
            .fromArray(q, id * 3)
            .distanceTo(vec().fromArray(hair.points[n]).multiplyScalar(1000));
          assert.ok(err < 0.003, "Skinning disagrees with Three.js");
        }
        extra[t] = Math.max(extra[t], extent(q, fixed, key, pos, camera));
        onFrame?.(v, t, q, fixed, model);
        const m = new Matrix4().fromArray(hair.a[head]);
        const a = vec(),
          b = vec();
        for (let k = 0; k < pos.length; k += 39) {
          peak = Math.max(
            peak,
            a.fromArray(q, k).distanceTo(b.fromArray(pos, k).applyMatrix4(m).multiplyScalar(1000)),
          );
        }
        check?.add(q, t);
      }
    }
    assert.ok(peak > 0.015 && peak < 600, "Unexpected motion " + peak);
    stats[v] = { peak, ...check?.results() };
    console.log(
      key,
      v,
      "poses",
      num,
      "max move vs head",
      peak.toFixed(2),
      "mm",
      JSON.stringify(stats[v].byRegion),
    );
  }
  for (const { start, count } of timeline()) {
    const span = Math.max(shots[start].focus[2], ...extra.slice(start, start + count));
    assert.ok(span < 1.4, "Camera exceeded portrait range");
    for (let i = start; i < start + count; i++) shots[i].focus[2] = span;
  }
  writeFileSync(file, JSON.stringify({ shots, stats }));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  assert.ok(
    wholeStudy && args.every((k) => [...cuts, "--track", "--film", "--proof", "--reuse"].includes(k)),
  );
  const keys = choices(cuts, args);
  if (!args.includes("--film"))
    await stage(async (run) => {
      for (const key of keys) await track(run, key);
    });
  if (!args.includes("--track"))
    await renderStrips({
      args,
      keys,
      dir,
      editions: () => editions,
      camera: (k) => JSON.parse(readFileSync(shotFile(k))).shots,
    });
}
