// Is a painted contact still close to the same overhang after skinning?
// Measure relative movement of paired material points, removing translation
// and rotation carried by the receiver. A moving head alone must read zero.
import { Vector3, Triangle } from "three";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { cut } from "../planes/design.mjs";
import { folder } from "../render.mjs";
import { mesh } from "../finish/export.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { frame } from "./project.mjs";
import { measure } from "./measure.mjs";
import { contours } from "./contours.mjs";
import { posed } from "../flow/measure.mjs";

const vec = () => new Vector3();
const point = (pos, index) =>
  vec()
    .fromArray(pos, 3 * index)
    .multiplyScalar(1000);
const blend = (pos, stencil) => stencil.reduce((p, [i, w]) => p.addScaledVector(point(pos, i), w), vec());
function chart(guide) {
  const group = guide.parts.map(() => []),
    owners = new Int32Array(guide.pos.length / 3);
  for (const [id, p] of guide.parts.entries())
    owners.fill(id, p.start / 3, (p.start + p.stride * p.length) / 3);
  for (let k = 0; k < guide.index.length; k += 3) {
    const ids = Array.from(guide.index.slice(k, k + 3));
    const tri = new Triangle(...ids.map((i) => point(guide.pos, i)));
    if (tri.getArea() > 1e-6) group[owners[ids[0]]].push({ ids, tri });
  }
  return group;
}
function nearest(surface, target) {
  const hit = vec();
  let best = null,
    min = Infinity;
  for (const { ids, tri } of surface) {
    tri.closestPointToPoint(target, hit);
    const d = hit.distanceToSquared(target);
    if (d >= min) continue;
    const r = tri.getBarycoord(hit, vec());
    if (!r) continue;
    best = ids.map((index, k) => [index, r.getComponent(k)]);
    min = d;
  }
  assert.ok(best);
  return best;
}
// Each UV cell can have either diagonal. Use the actual triangles,
// including mirrored sections and the shortened rows near the tips.
const faceKey = (a, b, c) => [a, b, c].sort((i, j) => i - j).join("/");
function receiver(p, u, v, faces) {
  const a = Math.min(Math.floor(u * p.m), p.m - 1),
    b = Math.min(Math.floor(v * p.n), p.n - 1),
    x = p.m * u - a,
    y = p.n * v - b;
  const s = p.stride / 3,
    k = p.start / 3 + s * b + a;
  const sample = faces.has(faceKey(k, k + 1, k + s + 1))
    ? x > y
      ? [
          [k, 1 - x],
          [k + 1, x - y],
          [k + s + 1, y],
        ]
      : [
          [k, 1 - y],
          [k + s, y - x],
          [k + s + 1, x],
        ]
    : x + y < 1
      ? [
          [k, 1 - x - y],
          [k + 1, x],
          [k + s, y],
        ]
      : [
          [k + 1, 1 - y],
          [k + s + 1, x + y - 1],
          [k + s, 1 - x],
        ];
  assert.ok(faces.has(faceKey(...sample.map((t) => t[0]))), p.name + " has no receiver at " + u + "," + v);
  return sample;
}
export function probes(key, guide, paths = contours[key]) {
  const faces = new Set();
  for (let k = 0; k < guide.index.length; k += 3)
    faces.add(faceKey(guide.index[k], guide.index[k + 1], guide.index[k + 2]));
  const surfaces = chart(guide),
    rows = paths.map(([over, lock, , , width]) => ({ over, lock, width, samples: [] }));
  const map = new Map(rows.map((row) => [row.over + "/" + row.lock, row]));
  measure(key, guide, paths, (h) => {
    if (h.shade < 0.02) return;
    map.get(h.upper + "/" + h.lower).samples.push(h);
  });
  for (const row of rows) {
    // Include visible contacts and some buried points that a pose can reveal.
    const take = (list, max) =>
      list.length <= max
        ? list
        : Array.from({ length: max }, (_, j) => list[Math.floor(((j + 0.5) * list.length) / max)]);
    row.points = [
      ...take(
        row.samples.filter((h) => h.exposed),
        92,
      ),
      ...take(
        row.samples.filter((h) => !h.exposed),
        32,
      ),
    ].map((h) => {
      const view = frame(h.az, h.pitch);
      const aim = new Vector3(h.x, h.y, h.z).addScaledVector(
        new Vector3(view.depth(1, 1500, 0), view.depth(0, 1501, 0), view.depth(0, 1500, 1)),
        h.gap,
      );
      const higher = nearest(surfaces[h.i], aim),
        lower = receiver(guide.parts[h.j], h.u, h.v, faces);
      return { higher, lower, u: h.u, v: h.v, seen: h.exposed, strength: h.shade };
    });
    delete row.samples;
  }
  return rows;
}
// Delta = upper' - lower' - linearPart(lower skin) * (upper - lower).
// Repackage the two barycentric samples into a few coefficients once.
// This avoids storing or rebuilding animated meshes for every pose.
export function difference({ higher, lower }, { pos, weights, joints }) {
  const vector = blend(pos, higher).sub(blend(pos, lower)),
    terms = new Map();
  for (const [sign, points] of [
    [1, higher],
    [-1, lower],
  ]) {
    for (const [index, amount] of points) {
      const base = point(pos, index);
      if (sign < 0) base.add(vector);
      for (let j = index * 4; j < index * 4 + 4; j++) {
        const w = amount * sign * weights[j];
        if (!w) continue;
        const bone = joints[j];
        if (!terms.has(bone)) terms.set(bone, { bone, x: 0, y: 0, z: 0, w: 0 });
        const q = terms.get(bone);
        q.x += w * base.x;
        q.y += w * base.y;
        q.z += w * base.z;
        q.w += w * 1000;
      }
    }
  }
  return [...terms.values()];
}
export function shift(terms, mats) {
  let x = 0,
    y = 0,
    z = 0;
  for (const c of terms) {
    const m = mats[c.bone];
    x += m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12] * c.w;
    y += m[1] * c.x + m[5] * c.y + m[9] * c.z + m[13] * c.w;
    z += m[2] * c.x + m[6] * c.y + m[10] * c.z + m[14] * c.w;
  }
  return Math.sqrt(x * x + y * y + z * z);
}
export function scan(rows, m, takes) {
  const flat = takes.flatMap(({ label, clip, rows }) => rows.map((p) => ({ clip, label, ...p })));
  const at = (list, f) => (list.length ? list[Math.floor((list.length - 1) * f)] : 0);
  return rows.map(({ over, lock, width, points }) => {
    const work = points.map((p) => ({ ...p, terms: difference(p, m) })),
      seen = [],
      all = [];
    let worst = 0,
      place = null;
    for (const { clip, label, i, a } of flat) {
      let peak = 0,
        other = 0;
      for (const { terms, u, v, seen, strength } of work) {
        const d = shift(terms, a);
        if (seen) peak = Math.max(peak, d);
        other = Math.max(other, d);
        if (d > worst) {
          worst = d;
          place = { clip, label, i, u, v, seen, strength };
        }
      }
      seen.push(peak);
      all.push(other);
    }
    for (const x of [seen, all]) x.sort((a, b) => a - b);
    return {
      over,
      lock,
      width,
      count: work.length,
      visible: work.filter((q) => q.seen).length,
      peak: worst,
      at: place,
      shown: at(seen, 1),
      p95: at(seen, 0.95),
      p95all: at(all, 0.95),
      large: all.filter((q) => q > width).length,
    };
  });
}
export function model(key, version = "layer") {
  const id = version + "-" + key + "-honey",
    raw = readFileSync(resolve(folder, "vrm", id + ".vrm")),
    asset = readAvatar(raw);
  const p = mesh(asset.doc),
    attr = (k) => stream(asset, p.attributes[k]);
  const hash = createHash("sha256").update(raw).digest("hex");
  return {
    hash,
    doc: asset.doc,
    pos: attr("POSITION"),
    weights: attr("WEIGHTS_0"),
    joints: attr("JOINTS_0"),
    index: stream(asset, p.indices),
  };
}
export function readTakes(key, m, mode = "layer") {
  const name = mode === "layer" ? key : mode + "-" + key;
  const { hash, takes } = JSON.parse(readFileSync(resolve(folder, "stack", "takes", name + ".json")));
  assert.equal(hash, m.hash, "Re-record the poses for " + key);
  const ids = [80, 500, 1150],
    buf = new Float32Array(m.pos.length);
  for (const take of takes)
    for (const { a, points } of take.rows) {
      posed(a, m.pos, m.joints, m.weights, buf, ids);
      for (const [i, id] of ids.entries())
        for (let j = 0; j < 3; j++)
          assert.ok(Math.abs(buf[3 * id + j] - points[i][j] * 1000) < 0.004, "Skinning mismatch");
    }
  return takes;
}
if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  for (const key of args.length ? args : Object.keys(contours)) {
    const guide = cut(key).h.finish(),
      m = model(key),
      takes = readTakes(key, m);
    assert.ok(m.index.length === guide.index.length && m.index.every((v, i) => v === guide.index[i]));
    const rows = probes(key, guide),
      runs = {};
    for (const v of ["layers", "tails"].includes(key) ? ["layer", "stride"] : ["layer"]) {
      const active = v === "layer" ? m : model(key, v);
      assert.deepEqual(active.doc.skins, m.doc.skins);
      assert.deepEqual(active.doc.extensions.VRMC_springBone, m.doc.extensions.VRMC_springBone);
      const out = scan(rows, active, takes).sort((a, b) => b.p95all - a.p95all);
      runs[v] = out;
      console.log(
        key,
        v,
        out.reduce((n, r) => n + r.count, 0),
        "probes",
        out.filter((r) => r.large > 0).length,
        "pairs exceeding lip at least once",
      );
      for (const r of out.slice(0, 3))
        console.log(
          r.over + " > " + r.lock,
          r.visible + "/" + r.count,
          r.p95all.toFixed(2),
          r.shown.toFixed(2),
          r.peak.toFixed(2),
          r.at?.label,
          r.at?.i,
        );
    }
    writeFileSync(resolve(folder, "stack", key + "-travel.json"), JSON.stringify(runs, null, 2));
  }
}
