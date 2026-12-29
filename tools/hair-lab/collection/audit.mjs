// Verify exported VRMs themselves, independent of the review camera.
// Compare with the unchanged control. A chain can have the correct name
// and still do nothing if no vertex retained its joint after rebinding.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { mesh } from "../finish/export.mjs";
import { out, metrics, character, exportCut } from "../export.mjs";
import { selection, catalog } from "./list.mjs";
import { round } from "../cases.mjs";
import { path, tones, prepare, compile } from "./build.mjs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";

export function rigAudit(bytes) {
  const rig = readAvatar(bytes),
    { doc } = rig,
    geo = mesh(doc),
    attr = geo.attributes;
  const node = doc.nodes.find((n) => n.name === "Hair" && n.skin != null);
  const joints = doc.skins[node.skin].joints;
  const names = joints.map((j) => doc.nodes[j].name);
  const j = stream(rig, attr.JOINTS_0),
    w = stream(rig, attr.WEIGHTS_0);
  const peak = new Float64Array(names.length);
  for (let i = 0; i < w.length; i++) peak[j[i]] = Math.max(peak[j[i]], w[i]);
  const springs = (doc.extensions.VRMC_springBone?.springs || []).filter((s) => s.name?.startsWith("Mazat_Hair_"));
  const active = [],
    idle = [],
    empty = [];
  for (const s of springs) {
    assert.ok(s.joints.length >= 2, "Empty spring " + s.name);
    for (const link of s.joints) {
      assert.ok(doc.nodes[link.node], "Missing spring node " + s.name);
      for (const field of ["stiffness", "dragForce", "hitRadius", "gravityPower"]) {
        if (field in link) assert.ok(Number.isFinite(link[field]) && link[field] >= 0, s.name + " invalid " + field);
      }
      if ("dragForce" in link) assert.ok(link.dragForce <= 1, "Invalid drag " + s.name);
    }
    const list = s.joints.slice(0, -1).map((link) => {
      const i = joints.indexOf(link.node);
      assert.ok(i >= 0, "Unbound joint " + s.name);
      if (!(peak[i] > 0.00001)) empty.push(names[i].slice(11));
      return peak[i];
    });
    (list.some((n) => n > 0.00001) ? active : idle).push(s.name.slice(11));
  }
  const normals = stream(rig, attr.NORMAL);
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
    assert.ok(Math.abs(len - 1) < 0.005, "Invalid hair normal at " + i / 3);
  }
  const hash = createHash("sha256");
  for (const accessor of [...Object.values(attr), geo.indices]) hash.update(stream(rig, accessor));
  return { active, idle, empty, fingerprint: hash.digest("hex"), info: doc.asset.extras.mazatHair };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(round, "05", "Set MAZAT_HAIR_STUDY=05");
  const args = process.argv.slice(2),
    list = selection(args);
  // An untouched editor control can round a few floats differently when
  // compiled after dozens of cuts. Recheck such controls byte for byte in
  // an independent editor process. The Mixed path must pass on the first run.
  if (args[0] === "--stock-only") {
    const [, key, tone] = args;
    assert.ok(tones.includes(tone) && catalog[key]);
    const control = Buffer.from(await exportCut(character(key, tone)));
    assert.ok(readFileSync(path(key, "stock", tone) + ".vrm").equals(control), "Stale control " + key + " " + tone);
    process.exit(0);
  }
  const summary = {
    styles: 0,
    variants: 0,
    stock: 0,
    mixed: 0,
    automatic: 0,
    directed: 0,
    forehead: 0,
    directedForehead: 0,
    validation: [],
  };
  for (const key of list) {
    const versions = {};
    const draft = args.includes("--rebuild") ? prepare(key) : null;
    for (const v of ["stock", "mixed"]) {
      let previous;
      for (const t of args.includes("--colors") ? tones : ["honey"]) {
        const bytes = readFileSync(path(key, v, t) + ".vrm");
        if (draft) {
          const p = character(key, t);
          const fresh = v === "mixed" ? await compile(draft, p) : await exportCut(p);
          if (!bytes.equals(Buffer.from(fresh))) {
            if (v === "stock") {
              execFileSync(process.execPath, [fileURLToPath(import.meta.url), "--stock-only", key, t], {
                windowsHide: true,
                stdio: "inherit",
              });
              console.warn("Control matched only in isolation", key, t);
            } else {
              const prior = rigAudit(bytes),
                next = rigAudit(fresh);
              console.error(
                "Out of date",
                key,
                v,
                t,
                prior.fingerprint === next.fingerprint ? "same mesh" : "different mesh",
              );
              process.exitCode = 1;
            }
          }
        }
        const r = rigAudit(bytes),
          m = metrics(bytes);
        if (v === "mixed") {
          assert.equal(r.info.profile, catalog[key].base);
          assert.equal(r.info.recipe.variant, "mixed");
        }
        assert.equal(r.active.length + r.idle.length, m.chains);
        if (previous) assert.equal(previous, r.fingerprint, "Color changed geometry " + key + " " + t);
        previous = r.fingerprint;
        if (t === "honey") versions[v] = { ...r, triangles: m.triangles };
      }
    }
    const { stock, mixed } = versions;
    const lost = stock.active.filter((name) => !mixed.active.includes(name));
    assert.deepEqual(
      [...mixed.active, ...mixed.idle].sort(),
      [...stock.active, ...stock.idle].sort(),
      key + " spring identity changed",
    );
    assert.equal(mixed.active.length + mixed.idle.length, stock.active.length + stock.idle.length);
    assert.equal(mixed.empty.length, 0, key + " unweighted spring links " + mixed.empty.join(", "));
    if (mixed.idle.length || lost.length) console.log(key, "empty:", mixed.idle.join(","), "lost:", lost.join(","));
    const { rows, reports } = JSON.parse(readFileSync(resolve(out, key + ".json")));
    const n = rows.filter((r) => r.directed).length;
    assert.equal(mixed.info.recipe.directed, n);
    assert.equal(mixed.info.recipe.locks, rows.length);
    assert.ok(reports.every((r) => r.faces.thin > 0 && r.faces.area > 0 && r.blend > 0 && r.score.peak < 32.01));
    summary[catalog[key].alt ? "variants" : "styles"]++;
    summary.directed += n;
    summary.automatic += rows.length - n;
    summary.forehead += rows.filter((r) => r.zone === "fringe").length;
    summary.directedForehead += rows.filter((r) => r.zone === "fringe" && r.directed).length;
    summary.stock += stock.triangles;
    summary.mixed += mixed.triangles;
    summary.validation.push({ key, stock, mixed, lost });
    if (draft) console.log("Rebuilt", key);
  }
  const { validation, ...result } = summary;
  console.log(JSON.stringify(result));
  writeFileSync(
    resolve(out, args.includes("--rebuild") ? "rebuilt-audit.json" : "rig-audit.json"),
    JSON.stringify(summary, null, 2),
  );
  if (validation.some((r) => r.lost.length)) process.exitCode = 1;
}
