// Follow a fixed material point on the supporting lock. Re-picking the
// nearest surface on every frame would conceal a strand sliding sideways.
import { Vector3, Triangle } from "three";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { mesh } from "../finish/export.mjs";
import { stage, folder } from "../render.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { cut } from "../planes/design.mjs";

const vec = () => new Vector3();
const vtx = (p, i, j) => (p.start + p.stride * j) / 3 + i;
const add = (p, ids, last = p.n) => {
  for (let j = 0; j <= last; j++) for (let i = 0; i <= p.m; i++) ids.add(vtx(p, i, j));
};
function positions(ids) {
  const at = new Map(ids.map((v, i) => [v, i * 3]));
  return (row) => (v) => vec().fromArray(row, at.get(v));
}
function faces(stroke, ix, point) {
  const { m, n, back } = stroke.section.el;
  const result = [];
  for (let row = 0; row < n; row++)
    for (let i = 0; i < m * 2; i++) {
      const offset = stroke.start + row * (m + back) * 6 + 3 * i;
      const indices = Array.from(ix.subarray(offset, offset + 3));
      const surface = new Triangle(...indices.map(point));
      if (surface.getArea() > 0.0001) result.push({ surface, indices });
    }
  return result;
}
function contact(vertex, candidates, point) {
  const p = point(vertex),
    q = vec(),
    bary = vec();
  let best = null;
  for (const { surface, indices } of candidates) {
    surface.closestPointToPoint(p, q);
    const mm = p.distanceTo(q);
    if (mm >= (best?.mm ?? Infinity) || !surface.getBarycoord(q, bary)) continue;
    best = { vertex, indices, bary: bary.toArray(), mm };
  }
  assert.ok(best && Number.isFinite(best.mm));
  return best;
}
// Report displacement in the moving triangle's local frame, in mm.
// A rigid head turn should give zero drift even for an embedded root.
function relative({ vertex, indices, bary }, point) {
  const [a, b, c] = indices.map(point);
  const center = a.clone().multiplyScalar(bary[0]).addScaledVector(b, bary[1]).addScaledVector(c, bary[2]);
  const u = b.sub(a).normalize(),
    n = vec().crossVectors(u, c.sub(a)).normalize(),
    v = vec().crossVectors(n, u);
  const d = point(vertex).sub(center);
  return new Vector3(d.dot(u), d.dot(v), d.dot(n));
}
async function track(run, key) {
  const { h } = cut(key);
  const id = (flow && ["tails", "layers"].includes(key) ? follow + "-" : "cel-") + key + "-honey";
  const model = readAvatar(readFileSync(resolve(folder, "vrm", id + ".vrm")));
  const ix = stream(model, mesh(model.doc).indices);
  assert.ok(
    ix.length === h.faces.length && ix.every((i, k) => h.faces[k] === i),
    "Stale geometry order on " + key,
  );
  await run("load", { id, width: 256, height: 256, ss: 1 });
  const ids = new Set(),
    pairs = [];
  for (const [label, s] of h.strokes)
    if (s.parent) {
      const parent = h.strokes.get(s.parent),
        child = s.section.el;
      const roots = new Set();
      add(child, roots, Math.max(1, Math.floor(child.n * 0.24)));
      for (const v of roots) ids.add(v);
      add(parent.section.el, ids);
      pairs.push({ label, parent, roots });
    }
  const [points] = await run("pointsInMotion", { ids: [...ids] });
  const bind = positions([...ids])(points);
  const active = new Set();
  const landmarks = pairs.map(({ label, parent, roots }) => {
    const surface = faces(parent, ix, bind);
    const pins = [...roots].map((v) => contact(v, surface, bind));
    for (const pin of pins) {
      pin.rest = relative(pin, bind);
      active.add(pin.vertex);
      for (const v of pin.indices) active.add(v);
      assert.ok(Math.abs(pin.rest.length() - pin.mm) < 0.0001);
    }
    return { label, pins };
  });
  const frames = 120;
  const rest = positions([...active]);
  const series = await run("pointsInMotion", { ids: [...active], frames });
  return landmarks.map(({ label, pins }) => {
    const pts = pins.length;
    let peak = -1,
      frame = null;
    for (const [i, data] of series.entries()) {
      const p = rest(data);
      for (const pin of pins) {
        const ds = relative(pin, p).distanceTo(pin.rest);
        assert.ok(Number.isFinite(ds));
        pin.peak = Math.max(pin.peak || 0, ds);
        if (ds > peak) {
          peak = ds;
          frame = i;
        }
      }
    }
    const nearest = Math.min(...pins.map((q) => q.mm)),
      gap = Math.max(...pins.map((q) => q.mm));
    // Keep the broad root metric separate from the closest surface samples.
    // Neither is an estimate of the width of a visible gap.
    const near = pins.filter((p) => p.mm <= 1);
    const closePeak = near.length ? Math.max(...near.map((p) => p.peak)) : null;
    const str = (n) => n.toFixed(3);
    console.log(
      key,
      label,
      pts,
      "samples, initial distance",
      str(nearest),
      "-",
      str(gap),
      "mm · peak slip",
      str(peak),
      "mm @",
      frame,
      "· within 1 mm",
      near.length,
      str(closePeak ?? 0),
    );
    return {
      key,
      label,
      frames,
      pts,
      nearest,
      gap,
      peak,
      frame,
      near: near.length,
      closePeak,
      pins: pins.map(({ vertex, indices, bary, mm, peak }) => ({ vertex, indices, bary, mm, peak })),
    };
  });
}
assert.ok(lockStudy, "Use the Lab 03 exports");
const follow = process.argv.includes("--stride") ? "stride" : "flow";
const flow = follow === "stride" || process.argv.includes("--flow");
const output = [];
await stage(async (run) => {
  for (const k of flow ? ["tails", "layers"] : cuts) output.push(...(await track(run, k)));
});
assert.equal(output.length, flow ? 12 : 20, "Check all custom joins");
assert.ok(output.every((r) => r.frames === 120 && r.pts > 0));
writeFileSync(
  resolve(
    folder,
    flow ? (follow === "stride" ? "flow/stride-contacts.json" : "flow/contacts.json") : "contacts.json",
  ),
  JSON.stringify(output, null, 2),
);
console.log(
  output.length,
  "tips,",
  output.reduce((n, t) => n + t.pts * t.frames, 0),
  "root samples.",
);
