// A silhouette check for the two studies that should cover the ears.
// Work in head space so moving the camera or the whole body cannot
// hide a breakthrough in an otherwise continuous side panel.
import { Matrix4 } from "three";
import assert from "node:assert/strict";
import { stream } from "../../../src/fit.js";
import { posed } from "../flow/measure.mjs";
import { frame, screen, raster } from "./project.mjs";

function template(rig, az, side) {
  const view = frame(az * side, 0),
    node = rig.doc.nodes.find((n) => n.mesh === 0);
  const p = rig.doc.meshes[0].primitives.find((p) =>
    /_Face_.*_SKIN/.test(rig.doc.materials[p.material].name),
  );
  const geom = {
    pos: stream(rig, p.attributes.POSITION),
    index: stream(rig, p.indices),
    parts: [{ start: 0 }],
  };
  const weights = stream(rig, p.attributes.WEIGHTS_0),
    joints = stream(rig, p.attributes.JOINTS_0);
  const xlimit = Math.max(...Array.from(geom.index, (i) => side * geom.pos[3 * i]));
  const ear = Array.from(new Set(geom.index)).filter((i) => side * geom.pos[3 * i] > 0.857 * xlimit);
  for (const i of ear) {
    assert.equal(rig.doc.nodes[rig.doc.skins[node.skin].joints[joints[4 * i]]].name, "J_Bip_C_Head");
    assert.equal(weights[4 * i], 1);
  }
  const g = screen(geom, view);
  const r = ear.map((i) => g.x[i]),
    y = ear.map((i) => g.y[i]);
  const box = {
    left: Math.min(...r) - 1,
    top: Math.max(...y) + 1,
    width: Math.ceil(Math.max(...r) - Math.min(...r)) + 3,
    height: Math.ceil(Math.max(...y) - Math.min(...y)) + 3,
    scale: 1,
  };
  const { front } = raster(g, box);
  const probe = [];
  for (let i = 0; i < front.length; i++) {
    const right = box.left + (i % box.width);
    const x = view.depth(1, 1500, 0) * front[i] + view.right(1, 1500, 0) * right;
    if (Number.isFinite(x) && side * x > 0.857 * xlimit * 1000) probe.push(i);
  }
  assert.ok(probe.length > 10);
  return { probe, view, box, front, side };
}

export function survey(rig, m, guide, takes, az = 90) {
  const sides = [-1, 1].map((side) => template(rig, az, side));
  const skin = m.doc.skins[m.doc.nodes.find((n) => n.name === "Hair" && n.skin != null).skin];
  const head = skin.joints.findIndex((i) => m.doc.nodes[i].name === "J_Bip_C_Head");
  const all = screen({ ...guide, pos: m.pos }, frame(az, 0));
  const minY = 1500 + Math.min(...sides.map(({ box }) => box.top - box.height)) - 118;
  const index = [];
  for (let j = 0; j < all.index.length; j += 3) {
    const a = all.index[j],
      b = all.index[j + 1],
      c = all.index[j + 2];
    if (Math.max(m.pos[3 * a + 1], m.pos[3 * b + 1], m.pos[3 * c + 1]) * 1000 >= minY) index.push(a, b, c);
  }
  all.index = new Uint32Array(index);
  const active = [...new Set(index)],
    buf = new Float32Array(m.pos.length);
  const inv = new Matrix4(),
    joint = new Matrix4();
  const result = [];
  for (const { clip, rows } of takes) {
    for (const { i, a } of rows) {
      inv.fromArray(a[head]).invert();
      const basis = a.map((v) => (v ? joint.fromArray(v).premultiply(inv).toArray() : null));
      posed(basis, m.pos, m.joints, m.weights, buf, active);
      for (const { probe, view, box, front, side } of sides) {
        for (const id of active) {
          const x = buf[3 * id],
            y = buf[3 * id + 1],
            z = buf[3 * id + 2];
          all.x[id] = view.right(x, y, z);
          all.y[id] = view.up(x, y, z);
          all.z[id] = view.depth(x, y, z);
        }
        const map = raster(all, box);
        let count = 0,
          clearance = Infinity;
        const owners = {};
        for (const j of probe) {
          const d = map.front[j] - front[j];
          if (d < 0) {
            const name = guide.parts[map.part[j]]?.name || "none";
            owners[name] = (owners[name] || 0) + 1;
            count++;
          }
          clearance = Math.min(d, clearance);
        }
        result.push({ clip, i, side, count, owners, clearance, total: probe.length });
      }
    }
  }
  return result;
}
