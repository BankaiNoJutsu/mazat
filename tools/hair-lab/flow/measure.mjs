// Compare skinning profiles on matched turns of the actual VRM rig.
// Values are in mm. Use the same fixed camera-independent depth shell
// as the fit test. A hit can be a real intersection or a narrow gap
// between torso and arm, so check the worst frame from the side too.
import { Vector3 } from "three";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { folder } from "../render.mjs";
import { cut } from "../planes/design.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { shell, sampleSuit } from "../../../src/detailed/hair/base/shell.js";
import { stream } from "../../../src/fit.js";
import { mesh } from "../finish/export.mjs";
import { lockStudy } from "../cases.mjs";
export function rest(name, version = "cel", dye = "honey") {
  assert.ok(["tails", "layers"].includes(name), "Use a draped study cut");
  const { h } = cut(name);
  const model = readAvatar(readFileSync(resolve(folder, "vrm", version + "-" + name + "-" + dye + ".vrm")));
  const primitive = mesh(model.doc);
  const attr = (k) => stream(model, primitive.attributes[k]);
  const indices = stream(model, primitive.indices);
  assert.equal(indices.length, h.faces.length);
  assert.ok(indices.every((v, i) => v === h.faces[i]));
  const pos = attr("POSITION"),
    joints = attr("JOINTS_0"),
    weights = attr("WEIGHTS_0");
  const node = model.doc.nodes.find((n) => n.name === "Hair" && n.mesh !== undefined);
  const bones = model.doc.skins[node.skin].joints.map((n) => model.doc.nodes[n].name);
  const moving =
    name === "tails"
      ? /^(ribbon |windward )/
      : /^(train |float |soft lining|thread |spill |outer fall |mantle |ripple)/;
  const parts = h.parts.filter((p) => moving.test(p.name));
  return { name, h, parts, pos, joints, weights, bones, model };
}
export function posed(a, p, j, w, q = new Float32Array(p.length), ids) {
  const n = ids ? ids.length : p.length / 3;
  for (let i = 0; i < n; i++) {
    const v = ids ? ids[i] : i,
      k = 3 * v,
      x = p[k],
      y = p[k + 1],
      z = p[k + 2];
    let u = 0,
      b = 0,
      c = 0;
    for (let t = v * 4; t < v * 4 + 4; t++) {
      const f = w[t];
      if (!f) continue;
      const m = a[j[t]];
      u += f * (m[0] * x + m[4] * y + m[8] * z + m[12]);
      b += f * (m[1] * x + m[5] * y + m[9] * z + m[13]);
      c += f * (m[2] * x + m[6] * y + m[10] * z + m[14]);
    }
    q[k] = u * 1000;
    q[k + 1] = b * 1000;
    q[k + 2] = c * 1000;
  }
  return q;
}
function same(points, q) {
  for (const [i, id] of [80, 500, 1150].entries())
    for (let k = 0; k < 3; k++) {
      const delta = Math.abs(points[i][k] * 1000 - q[id * 3 + k]);
      assert.ok(delta < 0.003, "Sample " + id + " differed by " + delta + " mm from the VRM");
    }
}
const length = (p, a, b) =>
  Math.sqrt((p[a] - p[b]) ** 2 + (p[a + 1] - p[b + 1]) ** 2 + (p[a + 2] - p[b + 2]) ** 2);
export function rig(name, frames, step = 2, clip) {
  assert.ok(lockStudy);
  const m = rest(name),
    { model, pos, joints, weights, parts } = m;
  const data = JSON.parse(readFileSync(resolve(folder, "flow", (clip ? name + "-" + clip : name) + ".json")));
  assert.ok(data.length === 120 && data.every((x, i) => x.i === i), "Record a complete turn first");
  const series = [];
  for (const { i, hair, body } of data.filter((s) => !frames || frames.includes(s.i))) {
    const check = posed(hair.a, pos, joints, weights);
    same(hair.points, check);
    const depth = shell(step);
    let first = true;
    sampleSuit(model, { scale: 1, delta: [0, 0, 0] }, depth.add, (p, j, w) => {
      const points = posed(body.a, p, j, w);
      if (first) same(body.points, points);
      first = false;
      return points;
    });
    series.push({ i, depth, a: hair.a, body: body.a });
  }
  const tests = [],
    ids = [];
  for (const part of parts) {
    const { start, stride, n } = part;
    for (let r = 0; r <= n; r++)
      for (let k = 0; k < stride; k += 3) {
        const off = start + r * stride + k;
        ids.push(off / 3);
        if (r === 0) continue;
        const long = length(pos, off, off - stride) * 1000;
        if (long >= 4.5) tests.push({ off, stride, long, label: part.name });
      }
  }
  return { ...m, tests, ids, series };
}
export function inspect({ series, pos, joints, weights, tests, ids, parts }) {
  const p = new Float32Array(pos.length),
    out = [];
  const surfaces = new Map();
  for (const part of parts)
    for (let k = part.start; k < part.start + part.length * part.stride; k += 3) surfaces.set(k, part.name);
  const links = tests.map(({ off, stride, label }) => ({
    off,
    stride,
    label,
    long: length(pos, off, off - stride) * 1000,
  }));
  for (const { i, a, depth } of series) {
    posed(a, pos, joints, weights, p, ids);
    let sum = 0,
      num = 0,
      peak = 0,
      compressed = 1,
      longest,
      label,
      crushed = 0,
      wide = 0;
    let hits = 0,
      reach = 0,
      poking = 0,
      closest = null,
      who = null,
      through = 0;
    for (const v of ids) {
      const k = v * 3,
        x = p[k],
        y = p[k + 1],
        z = p[k + 2];
      if (y > 1340 || y < 850) continue;
      const j = depth.index(x, y);
      if (j < 0 || depth.fore[j] <= depth.aft[j]) continue;
      const overlap = z - depth.aft[j];
      if (overlap > reach) {
        reach = overlap;
        closest = v;
        who = surfaces.get(k);
      }
      if (overlap > 3) hits++;
      if (overlap > 0 && z < depth.fore[j]) poking++;
      if (z >= depth.fore[j]) through++;
    }
    for (const { off, stride, long, label: name } of links) {
      const ratio = length(p, off, off - stride) / long;
      if (ratio > peak) {
        peak = ratio;
        label = name;
        longest = off / 3;
      }
      if (ratio < compressed) compressed = ratio;
      sum += (1 - ratio) ** 2;
      num++;
      if (ratio > 1.25) wide++;
      if (ratio < 0.75) crushed++;
    }
    out.push({
      i,
      peak,
      compressed,
      label,
      longest,
      crushed,
      wide,
      rms: Math.sqrt(sum / num),
      hits,
      poking,
      through,
      reach,
      closest,
      who,
    });
  }
  return out;
}
export function bending(m) {
  const { series, pos, joints, weights, parts } = m;
  const v = (p, k) => new Vector3().fromArray(p, k);
  const best = [];
  let weighted = 0,
    total = 0;
  for (const part of parts) {
    const centers = (q) => {
      const { start, stride, n } = part;
      const list = [];
      for (let j = 0; j <= n; j++) {
        const p = new Vector3();
        for (let i = 0; i < stride; i += 3) p.add(v(q, start + j * stride + i));
        list.push(p.multiplyScalar(3 / stride));
      }
      return list;
    };
    const angles = (list) =>
      list.slice(1, -1).map(
        (q, i) =>
          (q
            .clone()
            .sub(list[i])
            .angleTo(list[i + 2].clone().sub(q)) *
            180) /
          Math.PI,
      );
    const initial = angles(centers(pos));
    const p = new Float32Array(pos.length),
      used = Array.from({ length: (part.stride * part.length) / 3 }, (_, i) => part.start / 3 + i);
    let worst = 0,
      info = null;
    for (const { i, a } of series) {
      posed(a, pos, joints, weights, p, used);
      const c = centers(p),
        turns = angles(c);
      for (let k = 0; k < turns.length; k++) {
        if (c[k + 1].y < 1052 || c[k + 1].y > 1451) continue;
        const add = turns[k] - initial[k];
        weighted += add * add;
        total++;
        if (add > worst) {
          worst = add;
          info = [part.name, i, Math.round(c[k + 1].y), Math.round(initial[k]), Math.round(turns[k])];
        }
      }
    }
    if (info) best.push({ worst, info });
  }
  best.sort((a, b) => b.worst - a.worst);
  return { rms: Math.sqrt(weighted / total), peak: best[0].worst, max: best[0].info, top: best.slice(0, 4) };
}
export function report(rows) {
  const max = (k) => rows.reduce((a, b) => (a[k] > b[k] ? a : b));
  const total = (k) => rows.reduce((a, b) => a + b[k], 0);
  const round = (x) => +x.toFixed(3);
  return {
    rms: round(Math.sqrt(rows.reduce((s, r) => s + r.rms ** 2, 0) / rows.length)),
    peak: round(max("peak").peak),
    short: round(Math.min(...rows.map((f) => f.compressed))),
    stretched: total("wide"),
    crushed: total("crushed"),
    hits: total("hits"),
    through: total("through"),
    maxDepth: round(max("reach").reach),
    frame: max("reach").reach > 0 ? max("reach").i : null,
  };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const summaries = {};
  for (const key of ["tails", "layers"]) {
    const m = rig(key);
    const result = {};
    for (const version of ["cel", "flow"]) {
      // The exported files have the same skeleton, index order and springs.
      // Only the selected parts of the hair receive the new weights.
      const current = version === "cel" ? m : { ...m, ...rest(key, version) };
      assert.deepEqual(m.bones, current.bones);
      assert.deepEqual(m.model.doc.skins, current.model.doc.skins);
      const rows = inspect(current);
      const { rms, peak, max } = bending(current);
      const length = report(rows);
      result[version] = {
        length,
        angle: { rms, peak, max },
        frames: rows.length,
        edges: m.tests.length,
        sections: m.parts.length,
      };
      console.log(
        key,
        version,
        rows.length,
        "frames",
        m.parts.length,
        "locks",
        m.tests.length,
        "edges/frame",
        length,
        "bend",
        rms.toFixed(2),
        peak.toFixed(2),
        max,
      );
    }
    const { cel: a, flow: b } = result;
    assert.ok(a.frames === 120 && b.frames === 120 && b.edges > 0);
    assert.ok(b.angle.peak < a.angle.peak && b.angle.rms < a.angle.rms, "Sharper bends on " + key);
    assert.ok(b.length.peak < a.length.peak && b.length.rms < a.length.rms, "More stretching on " + key);
    assert.equal(b.length.hits, 0, "Check the turn at frame " + b.length.frame);
    summaries[key] = result;
  }
  writeFileSync(resolve(folder, "flow", "analysis.json"), JSON.stringify(summaries, null, 2));
}
