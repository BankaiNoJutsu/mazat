// Inspect the skin from brow to jaw in head space. Exclude scalp
// attachments and ears. The ears have a separate silhouette survey.
import { Matrix4, Vector3 as V } from "three";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { scalpFrame } from "../../../src/detailed/hair/wear.js";
import { draped, crosses } from "../flow/crossing.mjs";
import { posed } from "../flow/measure.mjs";
import { readTakes, model } from "../stack/travel.mjs";
import { targets } from "./profiles.mjs";
import { cut } from "../planes/design.mjs";
import { area, initial, select, file, dir } from "./files.mjs";

export function bounds(a, b, c, box = {}) {
  for (const i of ["x", "y", "z"]) {
    box[i] = Math.min(a[i], b[i], c[i]);
    box[i + "1"] = Math.max(a[i], b[i], c[i]);
  }
  return box;
}
function tree(f) {
  const b = {};
  for (const i of ["x", "y", "z"]) {
    b[i] = Math.min(...f.map((v) => v[i]));
    b[i + "1"] = Math.max(...f.map((v) => v[i + "1"]));
  }
  if (f.length <= 5) {
    b.faces = f;
    return b;
  }
  const axis = ["x", "y", "z"].sort((i, j) => b[j + "1"] - b[j] - (b[i + "1"] - b[i]))[0];
  f.sort((a, b) => a[axis] - b[axis]);
  const half = f.length >> 1;
  b.left = tree(f.slice(0, half));
  b.right = tree(f.slice(half));
  return b;
}
const collides = (a, b) =>
  a.x1 >= b.x && b.x1 >= a.x && a.y1 >= b.y && b.y1 >= a.y && a.z1 >= b.z && b.z1 >= a.z;
function test(node, a, b, c, box) {
  if (!collides(node, box)) return false;
  if (node.faces) {
    for (const f of node.faces) if (collides(f, box) && crosses(a, b, c, f.a, f.b, f.c)) return true;
    return false;
  }
  return test(node.left, a, b, c, box) || test(node.right, a, b, c, box);
}
export function contactDepth(body, ray, to, box, hit) {
  const visit = (node) => {
    if (!collides(node, box)) return;
    if (node.faces) {
      for (const f of node.faces) {
        if (!collides(f, box)) continue;
        if (ray.intersectTriangle(f.a, f.b, f.c, false, hit)) to = Math.min(to, hit.distanceTo(ray.origin));
      }
    } else {
      visit(node.left);
      visit(node.right);
    }
  };
  visit(body);
  return to;
}
export function facial(rig) {
  const { doc } = rig;
  const { scale, delta } = scalpFrame(rig);
  const p = doc.meshes[0].primitives.find((p) => /_Face_.*_SKIN/.test(doc.materials[p.material].name));
  const pos = stream(rig, p.attributes.POSITION),
    ix = stream(rig, p.indices);
  const pts = Array.from({ length: pos.length / 3 }, (_, i) =>
    new V().fromArray(pos, i * 3).multiplyScalar(1000),
  );
  const triangles = [];
  for (let j = 0; j < ix.length; j += 3) {
    const a = pts[ix[j]],
      b = pts[ix[j + 1]],
      c = pts[ix[j + 2]];
    const av = new V()
      .add(a)
      .add(b)
      .add(c)
      .divideScalar(3)
      .sub(new V(...delta).multiplyScalar(1000))
      .divideScalar(scale);
    if (av.z < 23 || av.y > 1552 || Math.abs(av.x) > 82) continue;
    triangles.push(bounds(a, b, c, { a, b, c }));
  }
  if (triangles.length < 400) throw Error("Not enough surface to inspect");
  return tree(triangles);
}
export function scanFace(h, body, m, takes, selectPart) {
  const parts = h.parts.filter((p) => selectPart(p.name));
  const hair = draped({ h, parts });
  const indices = Array.from(new Set(hair.flatMap((f) => [f.a, f.b, f.c])));
  const weights = m.weights,
    joints = m.joints;
  const pos = new Float32Array(m.pos.length);
  const a = new V(),
    b = new V(),
    c = new V(),
    box = {};
  const skin = m.doc.skins[m.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const head = skin.joints.findIndex((i) => m.doc.nodes[i].name === "J_Bip_C_Head");
  const world = new Matrix4(),
    local = new Matrix4();
  const hits = {},
    frames = [];
  for (const take of takes)
    for (const frame of take.rows) {
      const inv = world.fromArray(frame.a[head]).invert();
      const basis = frame.a.map((mat) => (mat ? local.fromArray(mat).premultiply(inv).toArray() : null));
      posed(basis, m.pos, joints, weights, pos, indices);
      let count = 0;
      for (const face of hair) {
        a.fromArray(pos, 3 * face.a);
        b.fromArray(pos, 3 * face.b);
        c.fromArray(pos, 3 * face.c);
        if (a.y > body.y1 && b.y > body.y1 && c.y > body.y1) continue;
        if (a.z < body.z && b.z < body.z && c.z < body.z) continue;
        if (test(body, a, b, c, bounds(a, b, c, box))) {
          const k = face.owner;
          hits[k] = (hits[k] || 0) + 1;
          count++;
        }
      }
      if (count) frames.push({ label: take.label, frame: frame.i, count });
    }
  return { hits, frames };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  for (const key of select(Object.keys(area), args)) {
    const h = cut(key).h,
      rig = readAvatar(readFileSync(file("joined", key, "honey"))),
      body = facial(rig);
    const source = model(key, "joined");
    const takes = readTakes(key, source, "joined");
    if (args.includes("--quick"))
      for (const t of takes) if (t.label !== "kick_25") t.rows = t.rows.filter((r, i) => i % 17 === 0);
    const results = { base: source.hash, checked: takes.reduce((n, t) => n + t.rows.length, 0) };
    const selected = select(["before", "smooth", "shape", "auto"], args);
    for (const ver of selected) {
      const m = model(key, ver === "before" ? initial(key) : ver);
      const value = scanFace(h, body, m, takes, (n) => targets(key, n, "smooth"));
      const { hits, frames } = value;
      console.log(
        key,
        ver,
        frames.length,
        JSON.stringify(hits),
        JSON.stringify(frames.sort((a, b) => b.count - a.count)[0]),
      );
      results[ver] = { ...value, hash: m.hash };
    }
    writeFileSync(
      resolve(
        dir,
        "face-" + key + (args.includes("--quick") || selected.length !== 4 ? "-partial" : "") + ".json",
      ),
      JSON.stringify(results),
    );
  }
}
