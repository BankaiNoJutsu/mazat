// Skin the unmodified and shaped edges through the same recorded poses.
// Spring simulation depends on the rig; reuse requires exact rig equality.
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { Vector3 as V } from "three";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { cut } from "../planes/design.mjs";
import { model, readTakes } from "../stack/travel.mjs";
import { survey } from "../stack/ear.mjs";
import { posed } from "../flow/measure.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { area, initial, dir, file, select } from "./files.mjs";
import { targets } from "./profiles.mjs";

const argv = process.argv.slice(2);
const keys = select(Object.keys(area), argv);
const vec = () => new V();
const a = vec(),
  b = vec(),
  c = vec(),
  d = vec(),
  e = vec(),
  f = vec();
function angle(p, row) {
  let peak = 0,
    change = 0,
    worst;
  for (const edge of row) {
    a.fromArray(p, edge[0]);
    b.fromArray(p, edge[1]);
    d.subVectors(b, a).normalize();
    for (let j = 2; j < edge.length; j++) {
      c.fromArray(p, edge[j]);
      e.subVectors(c, b).normalize();
      const angle = (Math.atan2(f.crossVectors(d, e).length(), d.dot(e)) * 180) / Math.PI;
      if (angle > peak) {
        peak = angle;
        worst = j - 1;
      }
      if (j > 2) change += (a.distanceTo(f) * 180) / Math.PI;
      a.copy(f);
      d.copy(e);
      b.copy(c);
    }
  }
  return { peak, change, worst };
}

export function report(key, h, m, takes) {
  const rows = [...h.strokes].flatMap(([name, stroke]) => {
    if (!targets(key, name, "smooth")) return [];
    const { start, stride, n, m: last } = stroke.section.el;
    const rails = [0, last].map((col) =>
      Array.from({ length: n + 1 }, (_, j) => start + stride * j + 3 * col),
    );
    return [{ name, rails, stats: [], still: angle(m.pos, rails) }];
  });
  const ids = [...new Set(rows.flatMap((row) => row.rails.flat()).map((a) => a / 3))];
  const head = m.doc.skins[
    m.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin
  ].joints.findIndex((i) => m.doc.nodes[i].name === "J_Bip_C_Head");
  const rest = vec(),
    point = vec();
  const buf = new Float32Array(m.pos.length);
  for (const { label, rows: frames } of takes)
    for (const { i, a } of frames) {
      posed(a, m.pos, m.joints, m.weights, buf, ids);
      for (const item of rows) {
        const off = item.rails[0].at(-1);
        rest.fromArray(m.pos, off);
        const [x, y, z] = rest.toArray(),
          mat = a[head];
        rest
          .set(
            x * mat[0] + y * mat[4] + z * mat[8] + mat[12],
            x * mat[1] + y * mat[5] + z * mat[9] + mat[13],
            x * mat[2] + y * mat[6] + z * mat[10] + mat[14],
          )
          .multiplyScalar(1000);
        const swing = point.fromArray(buf, off).distanceTo(rest);
        item.stats.push({ ...angle(buf, item.rails), i, label, swing });
      }
    }
  return rows.map(({ name, stats, still }) => {
    stats.sort((a, b) => a.peak - b.peak);
    const worst = stats.at(-1);
    const mean = stats.reduce((s, r) => s + r.change, 0) / stats.length;
    const p95 = stats[Math.floor(0.95 * stats.length)].peak;
    assert.ok(Number.isFinite(mean + p95 + worst.peak));
    const rms = Math.sqrt(stats.reduce((s, r) => s + r.swing * r.swing, 0) / stats.length);
    return { name, rest: still.peak, mean, p95, worst, rms };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  for (const key of keys) {
    const h = cut(key).h;
    const base = model(key, "joined");
    const takes = readTakes(key, base, "joined");
    const frames = takes.reduce((n, t) => n + t.rows.length, 0);
    console.log(key, frames, "frames from", takes.length, "takes");
    const guide = h.finish();
    const reportData = { key, frames, takes: takes.length, versions: {}, base: base.hash };
    const selected = select(["before", "smooth", "shape", "auto"], argv);
    for (const ver of selected) {
      const version = ver === "before" ? initial(key) : ver;
      const trial = model(key, version);
      assert.deepEqual(trial.index, base.index);
      for (const prop of ["nodes", "skins", "extensions"])
        assert.deepEqual(trial.doc[prop], base.doc[prop], prop);
      const rows = report(key, h, trial, takes);
      const worst = rows.slice().sort((a, b) => b.worst.peak - a.worst.peak)[0];
      const main = rows.find((r) => r.name === area[key][0] + " 1");
      const ears = [];
      console.log(
        version,
        "worst",
        worst.name,
        worst.worst.peak.toFixed(2),
        worst.worst.label,
        worst.worst.i,
        "main",
        ...[main.rest, main.p95, main.worst.peak].map((r) => r.toFixed(1)),
      );
      if (!argv.includes("--skip-ears") && ["curve", "layers"].includes(key) && ver !== "before") {
        const rig = readAvatar(readFileSync(file(version, key, "honey")));
        for (const az of [40, 65, 90, 115, 140]) {
          const samples = survey(rig, trial, guide, takes, az);
          const max = samples.reduce((w, e) => (e.count > w.count ? e : w));
          const hits = samples.filter((r) => r.count > 0).length;
          ears.push({
            az,
            checked: samples.length,
            hits,
            peak: max.count,
            clearance: Math.min(...samples.map((v) => v.clearance)),
          });
          console.log(
            "   ears",
            az,
            hits,
            "visible /",
            samples.length,
            "peak",
            max.count,
            JSON.stringify(max.owners),
          );
        }
      }
      reportData.versions[version] = { rows, ears, hash: trial.hash };
    }
    writeFileSync(
      resolve(
        dir,
        "animation-" +
          key +
          (argv.includes("--skip-ears") || selected.length !== 4 ? "-partial" : "") +
          ".json",
      ),
      JSON.stringify(reportData),
    );
  }
