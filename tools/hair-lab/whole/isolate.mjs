// Select a visible surface from the mask, or look up even a buried
// underlayer in the index. Every thumbnail is the same hair primitive,
// filtered by index range. Use one camera for the draft and both fits.
import { Vector3, Box3 } from "three";
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import { mesh } from "../finish/export.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { cuts, wholeStudy } from "../cases.mjs";
import { stage, save } from "../render.mjs";
import { choices, output, code, vrm } from "./export.mjs";
import { solo, viewSizes, soloAngles, data, groups } from "./views.mjs";
import { paint } from "./paint.mjs";
import { draw } from "./cut.mjs";

export const versions = ["draft", "auto", "mixed"];
export const targets = (rows) => [
  ...groups(rows),
  ...rows.map((r, i) => ({ id: String(i), zone: r.zone, ids: [i], single: true, directed: r.directed })),
];

function load(key, v) {
  const raw = readAvatar(readFileSync(resolve(vrm, code(v, key, "honey") + ".vrm")));
  return stream(raw, mesh(raw.doc).attributes.POSITION);
}
const vec = (xyz, off) => new Vector3().fromArray(xyz, off);

// Pick the outward normal averaged over the body of a stroke. Above
// the ear this faces the temple. A swept bang usually faces forward.
function yaw(p, pos) {
  const sum = new Vector3();
  for (let j = Math.ceil(p.n * 0.215); j <= Math.floor(p.n * 0.735); j++) {
    const i = p.start + p.stride * j;
    const across = vec(pos, i + p.m * 3).sub(vec(pos, i));
    const along = vec(pos, i + p.stride).sub(vec(pos, i - p.stride));
    sum.add(across.cross(along));
  }
  const a = p.start + Math.floor(p.n * 0.56) * p.stride;
  const point = vec(pos, a).lerp(vec(pos, a + p.m * 3), 0.5);
  const outward = new Vector3(point.x, 0, point.z + 0.03);
  if (sum.dot(outward) < 0) sum.negate();
  if (sum.x ** 2 + sum.z ** 2 < 1e-12) sum.copy(outward);
  return (Math.atan2(sum.x, sum.z) * 180) / Math.PI;
}
function shots({ ids, az, single, zone }, parts, layers) {
  const pieces = ids.map((i) => parts[i]);
  const direction = az ?? yaw(pieces[0], layers.at(-1));
  const pitch = single ? 6 : zone === "crest" ? 32 : zone === "nape" ? -8 : 6;
  const box = new Box3(),
    pt = new Vector3(),
    vw = new Vector3();
  return soloAngles.map((offset) => {
    const a = ((direction + offset) * Math.PI) / 180,
      b = (pitch * Math.PI) / 180;
    const front = new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b));
    const x = new Vector3(Math.cos(a), 0, -Math.sin(a));
    const y = front.clone().cross(x);
    box.makeEmpty();
    for (const p of pieces)
      for (const pos of layers) {
        for (let k = p.start; k < p.start + p.length * p.stride; k += 3) {
          pt.fromArray(pos, k);
          box.expandByPoint(vw.set(pt.dot(x), pt.dot(y), pt.dot(front)));
        }
      }
    const center = box.getCenter(new Vector3()),
      size = box.getSize(new Vector3());
    const c = x.multiplyScalar(center.x).addScaledVector(y, center.y).addScaledVector(front, center.z);
    const span = Math.max(size.x * 1.125, size.y) * 1.21 + size.z * Math.tan((19 * Math.PI) / 360);
    assert.ok(span > 0.015 && span < 1.8, "Bad lock camera");
    return { centerX: c.x, focus: [c.y, c.z, span], az: direction + offset, pitch };
  });
}
export async function draft(key) {
  const plan = draw(key);
  plan.recipe = {
    base: "study-04",
    finish: key,
    variant: "draft",
    floor: plan.meta.floor,
    locks: plan.book.length,
    directed: 0,
  };
  await output(key, "draft", "honey", paint(plan));
}
async function isolate(run, key, args) {
  const { h } = draw(key);
  const { rows } = data(key);
  const parts = rows.map((r) => h.strokes.get(r.name).section.el);
  const layers = versions.map((v) => load(key, v));
  const cameras = targets(rows)
    .filter(
      (t) =>
        !args.includes("--proof") ||
        ["fringe", "cheek"].includes(t.id) ||
        [rows.findIndex((r) => r.zone === "fringe" && r.directed), rows.length - 1].includes(+t.id),
    )
    .map((t) => ({ ...t, shots: shots(t, parts, layers) }));
  const [width, height] = viewSizes.close;
  for (const v of versions) {
    const id = code(v, key, "honey");
    await run("load", { id, width, height, ss: 2 });
    let count = 0;
    for (const { id: label, ids, shots: views, single, directed } of cameras) {
      if (v === "mixed" && single && !directed) continue;
      await run("peel", { indices: h.faces.length, parts: ids.map((i) => [rows[i].start, rows[i].end]) });
      for (const [i, view] of views.entries()) {
        const dest = resolve(solo, [v, key, label, i].join("-") + ".webp");
        save(dest, await run("frame", view));
        count++;
      }
    }
    console.log(key, v, count, "isolated views");
  }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const args = process.argv.slice(2);
  assert.ok(wholeStudy && args.every((k) => [...cuts, "--proof"].includes(k)));
  mkdirSync(solo, { recursive: true });
  const keys = choices(cuts, args);
  for (const key of keys) await draft(key);
  await stage(async (run) => {
    for (const key of keys) await isolate(run, key, args);
  });
}
