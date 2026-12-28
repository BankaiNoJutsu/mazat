// Inspect the re-opened meshes and compare the actual fitted surfaces.
// Guide, Auto and Mixed share one topology. Current is a separate VRM.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { stream } from "../../../src/fit.js";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { inspector, selfCross } from "../fair/guard.mjs";
import { measure } from "../fair/locks.mjs";
import { wholeStudy, cuts } from "../cases.mjs";
import { draw } from "./cut.mjs";
import { skin, timeline, shotFile } from "./action.mjs";
import { tones, dir } from "./export.mjs";
import { data, editions } from "./views.mjs";

assert.ok(wholeStudy, "Set MAZAT_HAIR_STUDY=04");
const quick = process.argv.includes("--quick");
const colors = quick ? ["honey"] : tones;
const equal = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
const at = (arr, p) => arr.subarray(p.start, p.start + p.stride * p.length);
const dimension = { POSITION: 3, NORMAL: 3, TEXCOORD_0: 2, JOINTS_0: 4, WEIGHTS_0: 4 };
function fields({ rig, hair }) {
  const attrs = {};
  for (const k of Object.keys(dimension)) attrs[k] = stream(rig, hair.attributes[k]);
  return attrs;
}
function valid(m, base) {
  const { doc } = m.rig;
  const n = m.pos.length / 3;
  const hair = doc.materials[m.hair.material];
  assert.ok(hair.extensions?.VRMC_materials_mtoon);
  assert.ok(doc.extensions.VRMC_springBone.springs.some((s) => s.name?.startsWith("Mazat_Hair_")));
  const lists = fields(m);
  for (const [name, size] of Object.entries(dimension)) {
    const x = lists[name];
    assert.equal(x.length, n * size);
    assert.ok(x.every(Number.isFinite));
    if (base) assert.ok(equal(base[name], x), "Color changed " + name);
  }
  assert.ok(m.indices.length % 3 === 0 && m.indices.every((i) => i >= 0 && i < n));
  assert.ok(m.j.every((x) => x < m.names.length));
  assert.ok(m.w.every((x) => x >= 0 && x <= 1));
  for (let i = 0; i < n; i++) {
    const u = i * 4;
    assert.ok(Math.abs(m.w[u] + m.w[u + 1] + m.w[u + 2] + m.w[u + 3] - 1) < 1e-5, "Invalid weights");
    const normal = lists.NORMAL.subarray(i * 3, i * 3 + 3);
    assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-4, "Bad normal");
  }
  return lists;
}
function fitted(m, raw, auto, h, record, v) {
  const { scale, delta } = scalpFrame(m.rig);
  const origin = new Vector3(...delta);
  const occupied = new Set();
  assert.ok(equal(m.indices, raw.indices));
  assert.equal(m.pos.length, h.pos.length);
  assert.equal(h.strokes.size, record.rows.length);
  assert.equal(record.reports.length, h.strokes.size);
  let worst = 0;
  for (const [idx, row] of record.rows.entries()) {
    const { start, end, name, zone, directed } = row;
    const stroke = h.strokes.get(name);
    assert.equal(stroke.start, start);
    assert.equal(stroke.end, end);
    const p = stroke.section.el;
    assert.equal(p.ink.region, zone);
    const result = record.reports[idx];
    assert.ok(result.name === name && result.blend === 1 && row.blend === 1 && result.displacement > 0, name);
    assert.equal(result.kind === "fit", !directed);
    for (let j = start; j < end; j++) {
      const q = m.indices[j] * 3;
      assert.ok(q >= p.start && q < p.start + p.length * p.stride);
      assert.ok(!occupied.has(j));
      occupied.add(j);
    }
    assert.ok(!equal(at(raw.pos, p), at(m.pos, p)), "Unfitted guide " + name);
    if (v === "mixed")
      assert.equal(!equal(at(auto.pos, p), at(m.pos, p)), directed, "Wrong set of directed locks " + name);
    const grid = Array.from({ length: p.length }, (_, i) =>
      Array.from({ length: p.stride / 3 }, (_, q) => {
        const k = p.start + i * p.stride + 3 * q;
        const anchor = (k / 3 - q) * 4,
          vertex = (k / 3) * 4;
        for (let j = 0; j < 4; j++) {
          assert.equal(m.j[vertex + j], m.j[anchor + j]);
          assert.equal(m.w[vertex + j], m.w[anchor + j]);
          if (!m.w[vertex + j]) continue;
          const bone = m.names[m.j[vertex + j]];
          if (zone === "fringe") assert.ok(["J_Bip_C_Head", "Mazat_Hair_Front_0"].includes(bone), name);
          if (zone === "tail" && m.j[vertex + j] !== m.head) {
            const side = name.startsWith("petal -1 ") ? "R" : "L";
            assert.ok(bone.startsWith("Mazat_Hair_" + side + "_Tail0_"), "Cross-bound tail " + name);
          }
        }
        return new Vector3()
          .fromArray(m.pos, k)
          .sub(origin)
          .multiplyScalar(1000 / scale);
      }),
    );
    for (const ring of grid) assert.ok(ring[0].distanceTo(ring.at(-1)) < 0.001, "Split seam " + name);
    const test = inspector(h, stroke)(grid);
    assert.ok(
      test.outward > 0 && test.reverse > 0 && test.area > 1e-8 && test.thin > 1e-4,
      "Invalid faces " + name,
    );
    assert.equal(selfCross(h, stroke, grid), undefined, "Crossed lock " + name);
    const { peak } = measure(grid, p.m);
    assert.ok(peak < 25, "Abrupt curve " + name);
    worst = Math.max(worst, peak);
  }
  return worst;
}
function motion(k, rows) {
  const { shots, stats } = JSON.parse(readFileSync(shotFile(k)));
  const length = timeline().reduce((a, b) => a + b.count, 0);
  assert.equal(shots.length, length);
  for (const shot of shots) {
    assert.ok([shot.az, shot.pitch, shot.centerX, ...shot.focus].every(Number.isFinite));
    assert.ok(shot.focus[2] > 0.1 && shot.focus[2] < 1.4);
  }
  let peak = 0;
  for (const [v, s] of Object.entries(stats)) {
    assert.ok(s.peak > 1 && s.peak < 500);
    if (v === "stock") continue;
    assert.deepEqual(s.peaks.map((p) => p.key).sort(), rows.map((r) => r.name).sort());
    for (const r of s.peaks) {
      assert.ok(r.frame >= 0 && r.frame < length && r.angle < 26, k + " " + v + " " + JSON.stringify(r));
      peak = Math.max(peak, r.angle);
    }
  }
  if (!quick) {
    const path = resolve(dir, "motion", k + ".mp4");
    const { streams } = JSON.parse(
      execFileSync(
        "ffprobe",
        [
          "-v",
          "error",
          "-count_frames",
          "-show_entries",
          "stream=nb_read_frames,codec_name,width,height,r_frame_rate",
          "-of",
          "json",
          path,
        ],
        { windowsHide: true },
      ),
    );
    assert.equal(streams.length, 1);
    const s = streams[0];
    assert.ok(
      s.codec_name === "h264" && s.width === 3 * 608 && s.height === 684 && s.r_frame_rate === "30/1",
    );
    assert.equal(+s.nb_read_frames, length);
  }
  return peak;
}
let tested = 0,
  sum = 0,
  lead = 0,
  bangs = 0,
  front = 0;
for (const k of cuts) {
  const { h } = draw(k);
  const { rows } = data(k);
  const models = {};
  for (const v of [...editions, "draft"]) {
    const base = (models[v] = skin(k, v));
    const lists = valid(base);
    tested++;
    if (v === "draft") continue;
    for (const c of colors)
      if (c !== "honey") {
        const other = skin(k, v, c);
        valid(other, lists);
        tested++;
        assert.ok(equal(base.indices, other.indices));
        assert.deepEqual(base.names, other.names);
        assert.deepEqual(base.rig.doc.extensions.VRMC_springBone, other.rig.doc.extensions.VRMC_springBone);
      }
  }
  const { auto, mixed, draft, stock } = models;
  assert.ok(mixed.indices.length < stock.indices.length);
  const rest = Math.max(...["auto", "mixed"].map((v) => fitted(models[v], draft, auto, h, data(k, v), v)));
  const peak = motion(k, rows);
  const count = rows.filter((r) => r.directed).length,
    fringe = rows.filter((r) => r.zone === "fringe");
  sum += rows.length;
  lead += count;
  bangs += fringe.length;
  front += fringe.filter((r) => r.directed).length;
  assert.ok(
    count > 0 && count * 2 < rows.length && fringe.some((r) => r.directed) && fringe.some((r) => !r.directed),
  );
  console.log(
    k,
    rows.length,
    "locks",
    count,
    "directed. Peak edge turn",
    rest.toFixed(1),
    "at rest and",
    peak.toFixed(1),
    "in motion.",
  );
}
console.log(
  tested,
  "VRMs.",
  sum - lead,
  "automatic and",
  lead,
  "directed.",
  bangs,
  "forehead locks including",
  front,
  "directed.",
);
