import { Matrix4, Quaternion, Vector3 } from "three";

// Relocate joints in world space, then recover parent-local translations
// through the original rotations. Preserve the VRM humanoid and skin weights.
export function retarget(model, map, bodyScale) {
  const { doc, binary } = model;
  const vrm = doc.extensions.VRMC_vrm;
  const bones = vrm.humanoid.humanBones;
  const world = [], original = [],
    isHead = new Set();
  function visit(i, parent, head) {
    const n = doc.nodes[i];
    head ||= i === bones.head.node;
    if (head) isHead.add(i);
    const local = new Matrix4().compose(
      new Vector3(...(n.translation ?? [0, 0, 0])),
      new Quaternion(...(n.rotation ?? [0, 0, 0, 1])),
      new Vector3(...(n.scale ?? [1, 1, 1])),
    );
    const old = parent.clone().multiply(local);
    original[i] = old;
    const [x, y, z] = old.elements.slice(12, 15);
    const next = head
      ? map.head(
          x,
          y,
          z,
          i === bones.leftEye?.node || i === bones.rightEye?.node,
        )
      : map.body(x, y, z);
    world[i] = old.clone().setPosition(...next);
    for (const c of n.children ?? []) visit(c, old, head);
  }
  for (const root of doc.scenes[doc.scene ?? 0].nodes)
    visit(root, new Matrix4(), false);
  for (const [i, n] of doc.nodes.entries()) {
    if (!world[i]) continue;
    if (n.children?.length) {
      const inverse = world[i].clone().invert();
      for (const c of n.children)
        doc.nodes[c].translation = new Vector3()
          .setFromMatrixPosition(world[c])
          .applyMatrix4(inverse)
          .toArray();
    }
  }
  for (const i of doc.scenes[doc.scene ?? 0].nodes)
    doc.nodes[i].translation = world[i].elements.slice(12, 15);
  for (const skin of doc.skins) {
    const a = doc.accessors[skin.inverseBindMatrices],
      v = doc.bufferViews[a.bufferView];
    const data = new Float32Array(
      binary.buffer,
      binary.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0),
      a.count * 16,
    );
    skin.joints.forEach((i, j) =>
      world[i]
        .clone()
        .invert()
        .toArray(data, j * 16),
    );
  }
  const spring = doc.extensions.VRMC_springBone;
  const scale = (i) => (isHead.has(i) ? map.headScale : bodyScale);
  for (const collider of spring?.colliders ?? []) {
    const shape = collider.shape.sphere ?? collider.shape.capsule;
    const k = scale(collider.node);
    for (const field of ["offset", "tail"]) {
      if (!shape[field]) continue;
      if (map.collider) {
        // A capsule can span a joint whose two ends move by different amounts.
        const i = collider.node;
        const p = new Vector3(...shape[field]).applyMatrix4(original[i]);
        shape[field] = new Vector3(...map.collider(p.x, p.y, p.z)).applyMatrix4(world[i].clone().invert()).toArray();
      } else shape[field] = shape[field].map((v) => v * k);
    }
    if (shape.radius) shape.radius *= k;
  }
  for (const group of spring?.springs ?? [])
    for (const j of group.joints) if (j.hitRadius) j.hitRadius *= scale(j.node);
  if (vrm.lookAt?.offsetFromHeadBone)
    vrm.lookAt.offsetFromHeadBone = vrm.lookAt.offsetFromHeadBone.map(
      (v) => v * map.headScale,
    );
}
