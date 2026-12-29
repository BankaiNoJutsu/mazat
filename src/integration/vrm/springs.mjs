import { Matrix4, Quaternion, Vector3 } from "three";

// VRMC_springBone 1.0. Keep two successive tail positions in each chain's
// center frame. Gravity, contact and fixed-length constraints use world units.
function collider({ node, shape }, nodes) {
  const bone = nodes[node],
    spec = shape.sphere ?? shape.capsule;
  if (!bone || !spec) throw Error("Missing spring collider");
  const start = new Vector3().fromArray(spec.offset ?? [0, 0, 0]);
  const end = spec.tail && new Vector3().fromArray(spec.tail);
  const origin = new Vector3(),
    axis = new Vector3(),
    delta = new Vector3();
  return (tip, thickness) => {
    delta.subVectors(tip, origin.copy(start).applyMatrix4(bone.matrixWorld));
    if (end) {
      axis.copy(end).applyMatrix4(bone.matrixWorld).sub(origin);
      const t = delta.dot(axis) / (axis.lengthSq() || 1);
      delta.addScaledVector(axis, -Math.max(0, Math.min(1, t)));
    }
    const min = (spec.radius ?? 0) + thickness;
    if (delta.lengthSq() >= min * min) return false;
    const d = delta.length();
    if (d > 0) tip.addScaledVector(delta, (min - d) / d);
    else tip.y += min;
    return true;
  };
}

export function springRig(doc, nodes) {
  const ext = doc.extensions?.VRMC_springBone;
  if (!ext?.springs?.length) return null;
  const volumes = (ext.colliders ?? []).map((c) => collider(c, nodes));
  const groups = (ext.colliderGroups ?? []).map((g) => g.colliders.map((i) => volumes[i]));
  const joints = new Set();
  const points = new Map();
  for (const spring of ext.springs) {
    const center = nodes[spring.center];
    const obstacles = [...new Set((spring.colliderGroups ?? []).flatMap((i) => groups[i] ?? []))];
    if (center && !points.has(center)) points.set(center, new Matrix4());
    for (let k = 0; k < spring.joints.length - 1; k++) {
      const settings = spring.joints[k];
      const bone = nodes[settings.node],
        child = nodes[spring.joints[k + 1].node];
      if (!bone || !child) throw Error("Missing spring joint");
      const rest = bone.quaternion.clone(),
        transform = bone.matrix.clone();
      const offset = bone.worldToLocal(child.getWorldPosition(new Vector3()));
      if (!offset.lengthSq()) continue;
      joints.add({
        bone,
        child,
        rest,
        transform,
        center,
        obstacles,
        offset,
        axis: offset.clone().normalize(),
        tail: new Vector3(),
        prior: new Vector3(),
        target: new Vector3(),
        stiffness: settings.stiffness ?? 1,
        drag: settings.dragForce ?? 0.4,
        radius: settings.hitRadius ?? 0,
        gravity: new Vector3()
          .fromArray(settings.gravityDir ?? [0, -1, 0])
          .multiplyScalar(settings.gravityPower ?? 0),
      });
    }
  }
  const pos = new Vector3(),
    current = new Vector3(),
    next = new Vector3(),
    aim = new Vector3();
  const frame = new Matrix4(),
    rotation = new Quaternion();
  function centers() {
    for (const [node, inv] of points) inv.copy(node.matrixWorld).invert();
  }
  function reset() {
    for (const j of joints) {
      j.bone.quaternion.copy(j.rest);
      j.bone.updateWorldMatrix(false, true);
    }
    centers();
    for (const j of joints) {
      j.tail.setFromMatrixPosition(j.child.matrixWorld);
      if (j.center) j.tail.applyMatrix4(points.get(j.center));
      j.prior.copy(j.tail);
    }
  }
  function update(dt, scene) {
    if (!(dt > 0)) {
      scene?.updateMatrixWorld(true);
      return;
    }
    // Snapshot the animated targets before solving. A parent spring can
    // rotate the next anchor during this step. Use its distance to the
    // incoming target for the integration, keeping the bind offsets intact.
    for (const j of joints) j.target.setFromMatrixPosition(j.child.matrixWorld);
    scene?.updateMatrixWorld(true);
    centers();
    for (const j of joints) {
      const { bone, center, prior, tail } = j;
      frame.copy(j.transform);
      if (bone.parent) frame.premultiply(bone.parent.matrixWorld);
      pos.setFromMatrixPosition(frame);
      aim.copy(j.offset).applyMatrix4(frame).sub(pos);
      const length = pos.distanceTo(j.target);
      if (!length) continue;
      current.copy(tail);
      next.copy(prior);
      if (center) {
        current.applyMatrix4(center.matrixWorld);
        next.applyMatrix4(center.matrixWorld);
      }
      next
        .subVectors(current, next)
        .multiplyScalar(1 - j.drag)
        .add(current)
        .addScaledVector(aim.normalize(), dt * j.stiffness)
        .addScaledVector(j.gravity, dt);
      next.sub(pos).setLength(length).add(pos);
      for (const project of j.obstacles) {
        if (project(next, j.radius)) next.sub(pos).setLength(length).add(pos);
      }
      prior.copy(tail);
      tail.copy(next);
      if (center) tail.applyMatrix4(points.get(center));
      const direction = next.applyMatrix4(frame.invert()).normalize();
      bone.quaternion.copy(j.rest).multiply(rotation.setFromUnitVectors(j.axis, direction));
      bone.updateWorldMatrix(false, true);
    }
  }
  reset();
  return joints.size ? { joints, reset, update } : null;
}
