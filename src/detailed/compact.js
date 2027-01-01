import { fitProportions } from "./proportions.js";
import { readAvatar, packAvatar } from "../avatar.js";
import { stream, syncBounds } from "../fit.js";

// Refit changes the normals as well as positions. Donor geometry may carry
// optional min/max on any stream. Replace stale vector bounds and clear
// unused joint slots before handing the skin to strict glTF importers.
export function finishSkin(model, updateBounds = true) {
  const { doc: d } = model;
  const streams = new Map();
  for (const mesh of d.meshes)
    for (const { attributes: a } of mesh.primitives) {
      if (a.JOINTS_0 == null || a.WEIGHTS_0 == null) continue;
      if (!streams.has(a.JOINTS_0)) streams.set(a.JOINTS_0, new Set());
      streams.get(a.JOINTS_0).add(a.WEIGHTS_0);
    }
  for (const [index, list] of streams) {
    if (list.size !== 1) continue;
    const joints = stream(model, index),
      weights = stream(model, [...list][0]);
    for (let i = 0; i < weights.length; i++) if (!weights[i]) joints[i] = 0;
    const a = d.accessors[index];
    delete a.min;
    delete a.max;
  }
  if (!updateBounds) return;
  for (const [i, a] of d.accessors.entries()) {
    if (a.type === "VEC3" && (a.min || a.max) && !a.sparse && a.bufferView != null) syncBounds(a, stream(model, i));
  }
}

// Prune superseded surfaces and wardrobe atlases after fitting. Retain the
// original material slots so custom PNGs and tints still address the same IDs.
export function compact(input, settings) {
  const model = readAvatar(input);
  const { doc: d, binary } = model;
  const allowed = [
    "VRMC_springBone",
    "VRMC_vrm",
    "VRMC_materials_mtoon",
    "KHR_texture_transform",
    "KHR_materials_unlit",
    "VRMC_node_constraint",
  ];
  if ((d.extensionsUsed || []).some((n) => !allowed.includes(n)) || d.buffers.length !== 1) return input;
  function subset(field, visit) {
    const links = [],
      used = new Set();
    function ref(obj, key) {
      if (obj?.[key] == null) return;
      if (!d[field]?.[obj[key]]) throw Error("Invalid " + field + " index " + obj[key]);
      used.add(obj[key]);
      links.push([obj, key, obj[key]]);
    }
    visit(ref);
    if (field === "materials") {
      d.materials = d.materials.map((m, i) => (used.has(i) ? m : { name: "Unused " + i }));
      return;
    }
    if (!links.length) {
      delete d[field];
      return;
    }
    const slots = new Map(),
      kept = [];
    for (const [i, x] of d[field].entries()) if (used.has(i)) slots.set(i, kept.push(x) - 1);
    for (const [t, k, i] of links) t[k] = slots.get(i);
    d[field] = kept;
  }
  const vrm = d.extensions.VRMC_vrm,
    materials = () => d.meshes.flatMap((o) => o.primitives);
  if (vrm.firstPerson?.meshAnnotations)
    vrm.firstPerson.meshAnnotations = vrm.firstPerson.meshAnnotations.filter((x) => d.nodes[x.node]?.mesh != null);
  subset("materials", (ref) => {
    for (const p of materials()) ref(p, "material");
    for (const list of Object.values(vrm.expressions || {}))
      for (const expr of Object.values(list))
        for (const key of ["materialColorBinds", "textureTransformBinds"])
          for (const binding of expr[key] ?? []) ref(binding, "material");
  });
  subset("textures", (ref) => {
    function visit(node) {
      if (node && typeof node === "object")
        for (const [key, item] of Object.entries(node)) {
          if (/texture$/i.test(key) && item?.index != null) ref(item, "index");
          else visit(item);
        }
    }
    visit(d.materials);
  });
  subset("samplers", (ref) => {
    for (const t of d.textures ?? []) ref(t, "sampler");
  });
  subset("images", (ref) => {
    for (const t of d.textures ?? []) ref(t, "source");
    ref(vrm.meta, "thumbnailImage");
  });
  subset("accessors", (ref) => {
    for (const p of materials()) {
      ref(p, "indices");
      for (const attributes of [p.attributes, ...(p.targets ?? [])])
        for (const key in attributes) ref(attributes, key);
    }
    for (const s of d.skins) ref(s, "inverseBindMatrices");
    for (const a of d.animations ?? [])
      for (const sp of a.samplers) {
        ref(sp, "input");
        ref(sp, "output");
      }
  });
  // Body light and hair maps use the original rig's landmarks. Adjust the
  // fitted rig after those bakes, before computing final accessor bounds.
  fitProportions(model, settings);
  finishSkin(model);
  subset("bufferViews", (ref) => {
    for (const a of d.accessors) {
      ref(a, "bufferView");
      ref(a.sparse?.indices, "bufferView");
      ref(a.sparse?.values, "bufferView");
    }
    for (const a of d.images ?? []) ref(a, "bufferView");
  });
  const chunks = [];
  let length = 0;
  for (const v of d.bufferViews) {
    const pad = -length & 3,
      start = v.byteOffset || 0;
    if (pad) chunks.push(new Uint8Array(pad));
    chunks.push(binary.subarray(start, start + v.byteLength));
    v.byteOffset = length += pad;
    length += v.byteLength;
  }
  return packAvatar(d, chunks, length);
}
