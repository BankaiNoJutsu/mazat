// A depth range can include the space between an arm and a sleeve.
// Count real, non-coplanar mesh crossings on a single animation frame.
import { decode } from "fast-png";
import { viewData } from "../finish/export.mjs";
import assert from "node:assert/strict";
import { Ray, Vector3, Triangle } from "three";
import { stream } from "../../../src/fit.js";
import { posed } from "./measure.mjs";
const vec = () => new Vector3();
const ray = new Ray(),
  hit = vec();
// The halter shares a cutout base with long sleeves. In the VRM many
// triangles over the arms are fully transparent. Sample coverage at
// the crossing in the original texture, using glTF's top-left origin.
const maps = new WeakMap();
function coverage(model, p) {
  if (maps.has(p)) return maps.get(p);
  const mat = model.doc.materials[p.material];
  if (mat.alphaMode !== "MASK") return null;
  const tex = mat.pbrMetallicRoughness.baseColorTexture;
  const { doc } = model;
  const { sampler, source } = doc.textures[tex.index];
  const t = tex.extensions?.KHR_texture_transform;
  assert.ok(
    !t?.rotation &&
      !tex.texCoord &&
      !t?.texCoord &&
      (t?.offset ?? []).every((x) => x === 0) &&
      (t?.scale ?? []).every((x) => x === 1),
  );
  assert.equal(doc.samplers[sampler].wrapS, 10497);
  assert.equal(doc.samplers[sampler].wrapT, 10497);
  const { data, width, height, channels, depth } = decode(viewData(model, doc.images[source].bufferView));
  assert.ok(channels === 4 && depth === 8);
  const cutoff = (255 * (mat.alphaCutoff ?? 0.5)) / (mat.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1);
  const uv = stream(model, p.attributes.TEXCOORD_0),
    ix = stream(model, p.indices);
  const a = (x, y) =>
    data[4 * ((((y % height) + height) % height) * width + (((x % width) + width) % width)) + 3];
  const bary = vec();
  function visible(f) {
    if (!Triangle.getBarycoord(hit, f.a, f.b, f.c, bary)) return false;
    const { k } = f;
    const at = (t) =>
      uv[2 * ix[k] + t] * bary.x + uv[2 * ix[k + 1] + t] * bary.y + uv[2 * ix[k + 2] + t] * bary.z;
    const u = at(0) * width - 0.5,
      v = at(1) * height - 0.5,
      x = Math.floor(u),
      y = Math.floor(v),
      dx = u - x,
      dy = v - y;
    return (
      (a(x, y) * (1 - dx) + a(x + 1, y) * dx) * (1 - dy) +
        (a(x, y + 1) * (1 - dx) + a(x + 1, y + 1) * dx) * dy >=
      cutoff
    );
  }
  maps.set(p, visible);
  return visible;
}
function pierces(a, b, u, v, w, f) {
  const dir = ray.direction.subVectors(b, a),
    length = dir.length();
  if (length < 1e-6) return false;
  dir.multiplyScalar(1 / length);
  ray.origin.copy(a);
  if (!ray.intersectTriangle(u, v, w, false, hit)) return false;
  const d = hit.distanceTo(a);
  return d > 1e-6 && d < length - 1e-6 && (!f?.visible || f.visible(f));
}
export function crosses(a, b, c, u, v, w, f) {
  return (
    pierces(a, b, u, v, w, f) ||
    pierces(b, c, u, v, w, f) ||
    pierces(c, a, u, v, w, f) ||
    pierces(u, v, a, b, c, f) ||
    pierces(v, w, a, b, c, f) ||
    pierces(w, u, a, b, c, f)
  );
}
const cell = 18;
const index = (x, y, z) => x + y * 4096 + z * 16777216;
function bounds(t, a, b, c) {
  t.x = Math.min(a.x, b.x, c.x);
  t.u = Math.max(a.x, b.x, c.x);
  t.y = Math.min(a.y, b.y, c.y);
  t.v = Math.max(a.y, b.y, c.y);
  t.z = Math.min(a.z, b.z, c.z);
  t.w = Math.max(a.z, b.z, c.z);
  t.xmin = Math.floor(t.x / cell);
  t.xmax = Math.floor(t.u / cell);
  t.ymin = Math.floor(t.y / cell);
  t.ymax = Math.floor(t.v / cell);
  t.zmin = Math.floor(t.z / cell);
  t.zmax = Math.floor(t.w / cell);
}
function person(model, matrices) {
  const { doc } = model,
    node = doc.nodes.find((q) => q.name === "Body" && q.mesh != null);
  const names = doc.skins[node.skin].joints.map((i) => doc.nodes[i].name);
  const grid = new Map();
  for (const primitive of doc.meshes[node.mesh].primitives) {
    const material = doc.materials[primitive.material].name;
    if (!/Body_|_CLOTH/i.test(material)) continue;
    const visible = coverage(model, primitive);
    const attr = (k) => stream(model, primitive.attributes[k]);
    const joints = attr("JOINTS_0"),
      weights = attr("WEIGHTS_0");
    const pts = posed(matrices, attr("POSITION"), joints, weights);
    const vertices = Array.from({ length: pts.length / 3 }, (_, i) => vec().fromArray(pts, 3 * i));
    const ix = stream(model, primitive.indices);
    for (let k = 0; k < ix.length; k += 3) {
      const a = vertices[ix[k]],
        b = vertices[ix[k + 1]],
        c = vertices[ix[k + 2]];
      const f = { a, b, c, k, visible, seen: -1 };
      bounds(f, a, b, c);
      const v = ix[k] * 4;
      let pick = v;
      for (let j = 1; j < 4; j++) if (weights[v + j] > weights[pick]) pick = v + j;
      f.group = /_CLOTH/i.test(material)
        ? material.split(" ·")[0]
        : names[joints[pick]].replace("J_Bip_", "");
      for (let z = f.zmin; z <= f.zmax; z++)
        for (let y = f.ymin; y <= f.ymax; y++)
          for (let x = f.xmin; x <= f.xmax; x++) {
            const id = index(x, y, z),
              bucket = grid.get(id);
            if (bucket) bucket.push(f);
            else grid.set(id, [f]);
          }
    }
  }
  return grid;
}
export function draped(m) {
  const faces = m.h.faces;
  const owner = [];
  for (const p of m.parts)
    for (let i = p.start; i < p.start + p.stride * p.length; i += 3) owner[i / 3] = p.name;
  const samples = [];
  // Follow every triangle from the start of the selected drape through the tips.
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i],
      b = faces[i + 1],
      c = faces[i + 2];
    if (!owner[a] || !owner[b] || !owner[c]) continue;
    samples.push({ a, b, c, owner: owner[a] });
  }
  return samples;
}
export function tester(m, body, faces = draped(m)) {
  const grid = person(m.model, body);
  const t = {},
    p = vec(),
    q = vec(),
    r = vec();
  let call = 0;
  function crossing() {
    const mark = ++call;
    for (let z = t.zmin; z <= t.zmax; z++)
      for (let y = t.ymin; y <= t.ymax; y++)
        for (let x = t.xmin; x <= t.xmax; x++) {
          const bucket = grid.get(index(x, y, z));
          if (!bucket) continue;
          for (const f of bucket) {
            if (f.group === "C_Head") continue; // Deliberate attachments to the scalp.
            if (f.seen === mark) continue;
            f.seen = mark;
            if (f.x > t.u || f.u < t.x || f.y > t.v || f.v < t.y || f.z > t.w || f.w < t.z) continue;
            if (crosses(p, q, r, f.a, f.b, f.c, f)) return f.group;
          }
        }
    return null;
  }
  return (coords, onHit) => {
    const groups = {},
      locks = {};
    let count = 0;
    for (const { a, b, c, owner } of faces) {
      p.fromArray(coords, 3 * a);
      q.fromArray(coords, 3 * b);
      r.fromArray(coords, 3 * c);
      bounds(t, p, q, r);
      const group = crossing();
      if (group) {
        count++;
        onHit?.(a, b, c, owner, group);
        groups[group] = (groups[group] || 0) + 1;
        locks[owner] = (locks[owner] || 0) + 1;
      }
    }
    return { count, groups, locks };
  };
}
