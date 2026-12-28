import { resculpt, bindMatrices, pivots } from "./sculpt.js";
import { stream } from "./fit.js";

// Keep the editor's export model and the loaded Three.js attributes in sync.
// When a loader changes the mapping, fall back to the normal worker rebuild.
export function liveSculpt(gltf, model, source) {
  const { doc } = model,
    vrm = gltf.userData.vrm;
  const body = doc.nodes.find((n) => n.name === "Body");
  const parts = doc.meshes[body.mesh].primitives;
  const geometry = new Map(),
    skeletons = new Map();
  vrm.scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const link = gltf.parser.associations.get(mesh);
    if (link?.meshes === body.mesh && parts[link.primitives])
      geometry.set(mesh.geometry, parts[link.primitives].attributes);
    const skin = doc.nodes.find(
      (n) => n.mesh === link?.meshes && n.skin != null,
    )?.skin;
    if (skin != null) skeletons.set(mesh.skeleton, doc.skins[skin]);
  });
  if (geometry.size !== parts.length || !skeletons.size) return;
  for (const [skel, skin] of skeletons)
    if (skel.boneInverses.length !== skin.joints.length) return;
  return (bodyType, settings) => {
    resculpt(model, source, bodyType, settings);
    for (const [g, a] of geometry) {
      const { position, normal } = g.attributes;
      position.array.set(stream(model, a.POSITION));
      normal.array.set(stream(model, a.NORMAL));
      position.needsUpdate = normal.needsUpdate = true;
      g.computeBoundingBox();
      g.computeBoundingSphere();
    }
    for (const k of pivots) {
      const bone = doc.extensions.VRMC_vrm.humanoid.humanBones[k];
      vrm.humanoid
        .getRawBoneNode(k)
        .position.fromArray(doc.nodes[bone.node].translation);
    }
    for (const [skel, skin] of skeletons) {
      const data = bindMatrices(model, skin);
      skel.boneInverses.forEach((m, i) => m.fromArray(data, i * 16));
    }
    vrm.scene.updateMatrixWorld(true);
    return true;
  };
}

// A drag changes only the visible preview. The worker builds fresh VRM
// bytes for the settled value before Save / Export becomes available.
export function liveDetailed(gltf) {
  const { vrm } = gltf.userData,
    doc = gltf.parser.json;
  const meshes = new Map(),
    skeletons = new Map();
  vrm.scene.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const ref = gltf.parser.associations.get(mesh);
    if (ref?.meshes == null) return;
    const node = doc.nodes.find((n) => n.mesh === ref.meshes && n.skin != null);
    if (!node) return;
    skeletons.set(mesh.skeleton, node.skin);
    if (node.name !== "Body" && node.name !== "Hair") return;
    const material = doc.meshes[ref.meshes].primitives[ref.primitives]?.material;
    meshes.set(mesh.geometry, { mesh: ref.meshes, material });
  });
  return ({ geometry, joints, binds }) => {
    const updates = [];
    for (const [g, { mesh, material }] of meshes) {
      const part = geometry[mesh]?.find((x) => x.material === material);
      if (!part) return false;
      for (const [key, data] of Object.entries(part.attributes)) {
        const a = g.attributes[key];
        if (a?.array?.length !== data.length) return false;
        updates.push([a, data]);
      }
    }
    for (const [skel, i] of skeletons) if (skel.boneInverses.length * 16 !== binds[i]?.length) return false;
    for (const [attr, data] of updates) {
      attr.array.set(data);
      attr.needsUpdate = true;
    }
    for (const g of meshes.keys()) {
      g.computeBoundingBox();
      g.computeBoundingSphere();
    }
    pivots.forEach((k, i) => vrm.humanoid.getRawBoneNode(k).position.fromArray(joints[i]));
    for (const [skel, i] of skeletons) skel.boneInverses.forEach((m, j) => m.fromArray(binds[i], j * 16));
    vrm.scene.updateMatrixWorld(true);
    return true;
  };
}
