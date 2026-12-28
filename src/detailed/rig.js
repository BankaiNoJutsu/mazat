import { Matrix4, Quaternion, Vector3 } from "three";
function plan(d) {
  const world = [],
    parent = [];
  const bones = d.extensions.VRMC_vrm.humanoid.humanBones;
  function visit(i, p) {
    const n = d.nodes[i],
      m = new Matrix4().compose(
        new Vector3(...(n.translation || [0, 0, 0])),
        new Quaternion(...(n.rotation || [0, 0, 0, 1])),
        new Vector3(...(n.scale || [1, 1, 1])),
      );
    world[i] = p == null ? m : m.premultiply(world[p]);
    parent[i] = p;
    for (const j of n.children || []) visit(j, i);
  }
  for (const i of d.scenes[d.scene ?? 0].nodes) visit(i, null);
  const roots = [],
    moved = new Map();
  function record(i, shift) {
    moved.set(i, shift);
    for (const j of d.nodes[i].children || []) record(j, shift);
  }
  for (const side of ["left", "right"]) {
    for (const [which, key] of ["UpperArm", "UpperLeg"].entries()) {
      const id = bones[side + key].node;
      const sign = Math.sign(world[id].elements[12]);
      const a = world[parent[id]].clone().invert().elements;
      const direction = new Vector3(a[0], a[1], a[2]).multiplyScalar(sign);
      const at = new Vector3(...d.nodes[id].translation);
      const shift = { sign, which };
      record(id, shift);
      roots.push({ id, at, direction, which, key: side + key, sign });
    }
  }
  return { roots, moved };
}
function shiftMatrix(to, source, offset, dx) {
  // For bind transform T(dx)·M, the inverse is inv(M)·T(-dx).
  for (let k = offset; k < offset + 4; k++) to[k + 12] = source[k + 12] - dx * source[k];
}

import { syncBounds } from "../fit.js";

// The detailed surface shares the wardrobe's original rig. Address all
// attachments by name. Hats, hair and other accessories may add their own
// nodes and joints before we reach this stage.
export function rig(model, node, data, motion, offsets, replace) {
  const { doc: d } = model;
  const body = d.skins[node.skin];
  const byName = new Map(d.nodes.map((n, i) => [n.name, i]));
  const original = new Map(data.bones.map((name, i) => [name, i]));
  if (!data.bones.every((name, i) => d.nodes[body.joints[i]]?.name === name))
    throw Error("Choose a fitted starter for Anime.");
  for (const [name, translation] of Object.entries(data.anchors))
    d.nodes[byName.get(name)].translation = translation.slice();
  const group = d.extensions.VRMC_springBone;
  if (group) group.springs = group.springs.filter((s) => s.name !== "Bust");
  if (motion) {
    for (const { name, translation, parent } of motion.nodes) {
      const idx = d.nodes.push({ name, translation: translation.slice() }) - 1;
      byName.set(name, idx);
      (d.nodes[byName.get(parent)].children ??= []).push(idx);
    }
    group.springs.push(
      ...motion.springs.map(({ name, center, joints }) => ({
        name,
        center: byName.get(center),
        joints: joints.map((j) => ({ ...j, node: byName.get(j.node) })),
      })),
    );
    for (const name of motion.extra) body.joints.push(byName.get(name));
  }
  // Reset the stock Athletic rest pose to the detailed rig's rest pose
  // before adding the displacement from the current slider settings.
  const { roots, moved } = plan(d);
  for (const { id, at, direction, which } of roots)
    d.nodes[id].translation = at.addScaledVector(direction, offsets[which]).toArray();
  const seen = new Set();
  for (const skin of d.skins) {
    const id = skin.inverseBindMatrices;
    if (seen.has(id)) continue;
    seen.add(id);
    const a = d.accessors[id],
      v = d.bufferViews[a.bufferView];
    const start = model.binary.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    const result = new Float32Array(skin.joints.length * 16);
    result.set(new Float32Array(model.binary.buffer, start, a.count * 16));
    if (motion && skin === body) result.set(motion.bind, a.count * 16);
    skin.joints.forEach((k, i) => {
      const j = original.get(d.nodes[k].name);
      if (j != null) result.set(data.bind.subarray(j * 16, j * 16 + 16), i * 16);
      const shift = moved.get(k);
      if (shift) shiftMatrix(result, result, i * 16, offsets[shift.which] * shift.sign);
    });
    replace(id, result);
  }
}

// Reuse the accessor IDs so scalp, facial expressions and any skin-backed
// base layers still refer to the right arrays. Reuse buffer space where
// possible. Grow the binary only once, after all typed views were used.
export function buffers(model) {
  const { doc: d, binary } = model;
  let length = binary.byteLength;
  const blocks = [];
  function replace(index, array) {
    const a = d.accessors[index],
      v = d.bufferViews[a.bufferView];
    const stride = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    const at = (a.byteOffset || 0) + (v.byteOffset || 0);
    const oldSize = a.count * stride * { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    if (bytes.byteLength <= oldSize) binary.set(bytes, at);
    else {
      length = (length + 3) & ~3;
      blocks.push([length, bytes]);
      a.bufferView =
        d.bufferViews.push({
          buffer: 0,
          byteOffset: length,
          byteLength: bytes.length,
          ...(v.target ? { target: v.target } : {}),
        }) - 1;
      a.byteOffset = 0;
      length += bytes.byteLength;
    }
    a.count = array.length / stride;
    a.componentType =
      array instanceof Float32Array
        ? 5126
        : array instanceof Uint32Array
          ? 5125
          : array instanceof Uint16Array
            ? 5123
            : 5121;
    if (a.type === "VEC3" && a.min) syncBounds(a, array);
    if (a.type === "SCALAR" && a.min) {
      let lo = Infinity,
        hi = -Infinity;
      for (const i of array) {
        lo = Math.min(lo, i);
        hi = Math.max(hi, i);
      }
      a.min = [lo];
      a.max = [hi];
    }
  }
  function commit() {
    if (!blocks.length) return;
    const out = new Uint8Array((length + 3) & ~3);
    out.set(binary);
    for (const [k, block] of blocks) out.set(block, k);
    model.binary = out;
    d.buffers[0].byteLength = out.length;
  }
  return { replace, commit };
}
