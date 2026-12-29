import { Bone, Group, Quaternion, Vector3, MathUtils } from "three";

// Animate in a neutral T-pose frame. The rig retains each bone's bind
// rotation, parent space and inverse bind matrix from the imported file.
export function humanoid(skeleton, nodes, root) {
  const humanBones = Object.create(null),
    normalizedHumanBones = Object.create(null);
  const bindings = new Map(),
    neutral = new Group();
  neutral.name = "Pose";
  root.add(neutral);
  for (const [id, { node }] of Object.entries(skeleton.humanBones)) {
    const bone = nodes[node];
    if (!bone) throw Error("Missing humanoid bone " + id);
    humanBones[id] = { node: bone };
    const control = new Bone();
    control.name = "Pose_" + id;
    normalizedHumanBones[id] = { node: control };
    const frame = bone.parent?.getWorldQuaternion(new Quaternion()) ?? new Quaternion();
    bindings.set(bone, {
      id,
      bone,
      control,
      frame,
      inverse: frame.clone().invert(),
      rest: bone.quaternion.clone(),
      pos: new Vector3(),
      original: bone.position.clone(),
    });
  }
  for (const binding of bindings.values()) {
    const { bone, control, pos } = binding;
    let p = bone.parent;
    while (p && !bindings.has(p)) p = p.parent;
    bone.getWorldPosition(pos);
    if (p) pos.sub(p.getWorldPosition(new Vector3()));
    control.position.copy(pos);
    (bindings.get(p)?.control ?? neutral).add(control);
  }
  const hips = bindings.get(humanBones.hips?.node);
  function update() {
    for (const { bone, control, frame, inverse, rest } of bindings.values()) {
      bone.quaternion.copy(inverse).multiply(control.quaternion).multiply(frame).multiply(rest);
    }
    if (hips) {
      hips.control.getWorldPosition(hips.bone.position);
      hips.bone.parent?.worldToLocal(hips.bone.position);
    }
  }
  function resetNormalizedPose() {
    for (const { control, pos } of bindings.values()) {
      control.quaternion.identity();
      control.position.copy(pos);
    }
  }
  function resetRawPose() {
    for (const { bone, rest, original } of bindings.values()) {
      bone.quaternion.copy(rest);
      bone.position.copy(original);
    }
  }
  function getNormalizedPose() {
    const pose = {};
    for (const { id, control, pos } of bindings.values()) {
      const value = { rotation: control.quaternion.toArray() };
      if (!pos.equals(control.position))
        value.position = control.position.clone().sub(pos).toArray();
      pose[id] = value;
    }
    return pose;
  }
  function setNormalizedPose(pose) {
    for (const [id, move] of Object.entries(pose)) {
      const b = bindings.get(humanBones[id]?.node);
      if (!b) continue;
      if (move.rotation) b.control.quaternion.fromArray(move.rotation);
      if (move.position) b.control.position.fromArray(move.position).add(b.pos);
    }
  }
  return {
    humanBones,
    normalizedHumanBones,
    normalizedHumanBonesRoot: neutral,
    update,
    getNormalizedBoneNode: (id) => normalizedHumanBones[id]?.node ?? null,
    getRawBoneNode: (id) => humanBones[id]?.node ?? null,
    resetNormalizedPose,
    resetRawPose,
    getNormalizedPose,
    setNormalizedPose,
    autoUpdateHumanBones: true,
  };
}

const axis = (name) =>
  new Vector3().setComponent("XYZ".indexOf(name.slice(-1)), name.startsWith("Negative") ? -1 : 1);
export function constraints(doc, nodes) {
  const byTarget = new Map(),
    ordered = [],
    pending = new Set();
  for (const [i, n] of doc.nodes.entries()) {
    const spec = n.extensions?.VRMC_node_constraint?.constraint;
    if (!spec) continue;
    const params = spec.roll ?? spec.aim ?? spec.rotation;
    const source = nodes[params.source],
      target = nodes[i];
    if (!target || !source) throw Error("Invalid node constraint");
    const rest = target.quaternion.clone(),
      inv = source.quaternion.clone().invert();
    const a = spec.roll
      ? axis(params.rollAxis)
      : spec.aim
        ? axis(params.aimAxis).applyQuaternion(rest)
        : null;
    const tmp = new Quaternion(),
      delta = new Quaternion(),
      x = new Vector3(),
      y = new Vector3();
    function solve() {
      if (spec.aim) {
        source.getWorldPosition(x);
        target.getWorldPosition(y);
        if (target.parent) x.sub(y).applyQuaternion(target.parent.getWorldQuaternion(tmp).invert());
        else x.sub(y);
        if (x.lengthSq() < 1e-15) return;
        delta.setFromUnitVectors(a, x.normalize()).multiply(rest);
      } else if (spec.roll) {
        // Extract just the twist, expressed about the destination's rest axis.
        tmp.copy(rest).invert().multiply(source.quaternion).multiply(inv).multiply(rest);
        x.set(tmp.x, tmp.y, tmp.z).projectOnVector(a);
        delta.set(x.x, x.y, x.z, tmp.w).normalize().premultiply(rest);
      } else delta.copy(rest).multiply(inv).multiply(source.quaternion);
      target.quaternion.copy(rest).slerp(delta, params.weight ?? 1);
    }
    byTarget.set(target, { solve, source, aim: !!spec.aim });
  }
  function visit(node) {
    const task = byTarget.get(node);
    if (!task || task.done) return;
    if (pending.has(task)) throw Error("Cyclic node constraints");
    pending.add(task);
    // Rotation and roll are local. Aim reads both world positions.
    if (task.aim) {
      for (let p = task.source.parent; p; p = p.parent) visit(p);
      for (let p = node.parent; p; p = p.parent) visit(p);
    } else visit(task.source);
    pending.delete(task);
    task.done = true;
    ordered.push(task.solve);
  }
  for (const node of byTarget.keys()) visit(node);
  return ordered.length
    ? {
        update() {
          for (const solve of ordered) solve();
        },
      }
    : null;
}

export function gaze(spec, body, face) {
  if (!spec) return null;
  const head = body.getRawBoneNode("head"),
    unit = MathUtils.DEG2RAD;
  if (!head) return null;
  const eyes = ["leftEye", "rightEye"].map((k) => body.getNormalizedBoneNode(k));
  const offset = new Vector3().fromArray(spec.offsetFromHeadBone ?? [0, 0, 0]),
    world = new Vector3(),
    origin = new Vector3(),
    q = new Quaternion();
  const rest = head.getWorldQuaternion(new Quaternion());
  const limit = (n, r, scale) =>
    Math.min(1, Math.abs(n) / (r?.inputMaxValue || 90)) * (r?.outputScale ?? scale);
  function lookAt(point) {
    head.getWorldQuaternion(q).invert();
    world
      .copy(point)
      .sub(head.localToWorld(origin.copy(offset)))
      .applyQuaternion(q)
      .applyQuaternion(rest);
    view.yaw = Math.atan2(world.x, world.z) / unit;
    view.pitch = Math.atan2(-world.y, Math.hypot(world.x, world.z)) / unit;
  }
  function apply() {
    const { yaw, pitch } = view,
      expression = spec.type === "expression";
    const w = expression ? 1 : 10;
    const v = limit(pitch, pitch < 0 ? spec.rangeMapVerticalUp : spec.rangeMapVerticalDown, w);
    const outer = limit(yaw, spec.rangeMapHorizontalOuter, w);
    if (expression) {
      face.setValue("lookLeft", yaw > 0 ? outer : 0);
      face.setValue("lookRight", yaw < 0 ? outer : 0);
      face.setValue("lookDown", pitch > 0 ? v : 0);
      face.setValue("lookUp", pitch < 0 ? v : 0);
    } else {
      const inner = limit(yaw, spec.rangeMapHorizontalInner, w);
      const outerEye = yaw > 0 ? 0 : 1;
      for (let i = 0; i < 2; i++)
        eyes[i]?.rotation.set(
          Math.sign(pitch) * unit * v,
          Math.sign(yaw) * unit * (i === outerEye ? outer : inner),
          0,
          "YXZ",
        );
    }
  }
  let active = false;
  const view = {
    target: null,
    autoUpdate: true,
    yaw: 0,
    pitch: 0,
    lookAt,
    reset() {
      view.yaw = view.pitch = 0;
      active = false;
      apply();
    },
    update() {
      if (view.autoUpdate && view.target) lookAt(view.target.getWorldPosition(world));
      const moving = !!(view.target || view.yaw || view.pitch);
      if (moving || active) apply();
      active = moving;
    },
  };
  return view;
}
