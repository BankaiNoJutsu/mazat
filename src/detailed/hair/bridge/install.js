import { clearHairSprings, springHair } from "../motion.js";
import { prepareEdges } from "../cuts/edge.js";
import { dressMode } from "../base/drape.js";
import { materialRole } from "../../../avatar.js";
import { facePicture, imprint } from "../base/fringe-light.js";
import { syncBounds, stream } from "../../../fit.js";
import { presets, surface, celPreset } from "../../../shading.js";
import { byId as byCut } from "../base/catalog.js";
import { crown, scalpFrame, fit, hairline, settings, strokeTexture } from "../wear.js";
import { prepare } from "../base/bridge/source.js";
import { dyeFor } from "../dye.js";
import { clamp } from "../base/curves.js";
import { paintMap, paintColor } from "../color.js";
import { atlas, png } from "../base/ink.js";

// gLTF attributes are shared on several rigs. Allocate new bindings rather
// than rewriting the slots of any other surface or facial morph.
function attach(model, data, material, line) {
  const { doc: d, binary } = model;
  let offset = binary.length;
  const chunks = [[0, binary]];
  function attr(field, arr, type, width) {
    offset = (offset + 3) & ~3;
    const view = {
      buffer: 0,
      byteOffset: offset,
      byteLength: arr.byteLength,
      ...(type === "MAT4" ? {} : { target: field === "indices" ? 34963 : 34962 }),
    };
    const a = {
      bufferView: d.bufferViews.push(view) - 1,
      byteOffset: 0,
      count: arr.length / width,
      type,
      componentType: arr instanceof Float32Array ? 5126 : arr instanceof Uint32Array ? 5125 : 5123,
    };
    if (field === "POSITION") syncBounds(a, arr);
    chunks.push([offset, new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength)]);
    offset += arr.byteLength;
    return d.accessors.push(a) - 1;
  }
  const q = {
    material,
    attributes: {
      POSITION: attr("POSITION", data.position, "VEC3", 3),
      NORMAL: attr("NORMAL", data.normal, "VEC3", 3),
      TEXCOORD_0: attr("TEXCOORD_0", data.uv, "VEC2", 2),
      JOINTS_0: attr("JOINTS_0", data.skinIndex, "VEC4", 4),
      WEIGHTS_0: attr("WEIGHTS_0", data.skinWeight, "VEC4", 4),
    },
    indices: attr("indices", data.index, "SCALAR", 1),
  };
  if (data.hairBind) data.skin.inverseBindMatrices = attr("hairBind", data.hairBind, "MAT4", 16);
  strokeTexture(d, d.materials[material], line, (bytes) => {
    const at = (offset + 3) & ~3;
    chunks.push([at, bytes]);
    offset = at + bytes.byteLength;
    return at;
  });
  const out = new Uint8Array((offset + 3) & ~3);
  for (const [i, arr] of chunks) out.set(arr, i);
  model.binary = out;
  d.buffers[0].byteLength = out.length;
  return q;
}

let lastPaint, lastScalp;
function same(x, y) {
  if (!x || x.length !== y.length) return false;
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
  return true;
}
function dyeLocks(mesh, key, tint, shade, tips, reach, saturation, shine) {
  let e = lastPaint;
  // The artist's guide owns the UV islands. Its unposed texture is shared
  // by every fitted copy, even when a jacket moves the free ends.
  if (!e || e.key !== key || !(mesh.guide ? e.guide === mesh.guide : same(e.pos, mesh.pos))) {
    e = lastPaint = {
      key,
      guide: mesh.guide,
      pos: mesh.guide ? null : mesh.pos.slice(),
      paint: paintMap(mesh),
      uv: mesh.uv.slice(),
    };
  } else mesh.uv.set(e.uv);
  const k = [tint, shade, tips, reach, saturation, shine].join(":");
  if (e.k !== k) {
    const strength = 0.26 + 0.74 * clamp(shade / 60, 0, 1.4);
    e.bytes = png(
      e.paint
        ? paintColor(e.paint, tint, strength, shine / 100, tips, reach, saturation, shine)
        : atlas(tint, strength, shine / 100, tips, reach, dyeFor(saturation)),
    );
    e.k = k;
  }
  return e.bytes;
}
// The studio also accepts material-level overrides. Keep their custom RGB
// while using the same hairline crop as the built-in palette.
function scalpMap(locks, color, saturation) {
  const key = JSON.stringify([locks, color, saturation]);
  if (lastScalp?.key !== key) lastScalp = { key, bytes: png(hairline(color, locks, saturation)) };
  return lastScalp.bytes;
}
function sampler(d, m) {
  const tex = d.textures[m.pbrMetallicRoughness.baseColorTexture.index];
  tex.sampler = d.samplers.push({ ...d.samplers[tex.sampler], magFilter: 9729, minFilter: 9987 }) - 1;
}
export async function install(model, p, lib, load, changes, shading, manga) {
  const d = model.doc;
  if (p.locks?.AllHair === "Bald") return clearHairSprings(d);
  const locks = { AllHair: p.locks?.AllHair || p.style };
  const row = byCut(locks.AllHair);
  const { saturation, tips, reach, shine } = p.detailed;
  const color = lib.hair.find((x) => x.label === p.hair);
  const node = d.nodes.find((n) => n.name === "Hair" && n.mesh != null);
  if (!node) throw Error("Missing Detailed hair node.");
  const wig = d.meshes[node.mesh];
  const locksOnly = (q) =>
    materialRole(d.materials[q.material].name) === "hair" && !d.materials[q.material].extras?.ornament;
  const id = wig.primitives.find(locksOnly)?.material;
  const scalp = d.materials.findIndex((o) => o.name.includes("_HairBack_"));
  if (id == null || scalp < 0) throw Error("This starter is missing a full hairstyle material.");
  const frame = scalpFrame(model);
  frame.layer = dressMode(p.wear) || frame.layer;
  // Coiled cuts use the original surface as a construction guide.
  // Reuse the application's loader and keep only the active source.
  if (row.type === "coils") await prepare([row], lib, load);
  await prepareEdges(load);
  const mesh = crown(locks, p.values);
  const arrays = fit(mesh, frame),
    mat = d.materials[id],
    tone = p.tints[id] || color?.color || "#30272e";
  const motion = springHair(model, frame, row, mesh, arrays, p);
  if (!changes) {
    wig.primitives = [attach(model, arrays, id), ...wig.primitives.filter((x) => !locksOnly(x))];
    return;
  }
  const st = shading || { ...presets.Anime, preset: "Anime" };
  const accent = lib.hair.find((x) => x.label === tips)?.color || null;
  const sheet = dyeLocks(mesh, JSON.stringify(locks), tone, st.hair, accent, reach, saturation, shine);
  const q = attach(model, arrays, id, st.preset === "Manga" ? null : lastPaint.paint?.line);
  wig.primitives = [q, ...wig.primitives.filter((x) => !locksOnly(x))];
  sampler(d, mat);
  if (!p.textures[id]) changes.set(id, st.preset === "Manga" ? manga(sheet, mat.name) : sheet);
  if (!p.textures[scalp]) {
    const png = scalpMap(locks, p.tints[scalp] || tone, saturation);
    sampler(d, d.materials[scalp]);
    changes.set(scalp, st.preset === "Manga" ? manga(png, d.materials[scalp].name) : png);
  }
  const m = mat.extensions?.VRMC_materials_mtoon;
  if (m && st.preset !== "Manga" && st.preset !== "AAA Anime") {
    const style = settings(tone, mesh, saturation);
    if (st.preset === "Anime") {
      const defaultSurface = surface(mat.name, { ...presets.Anime, preset: "Anime" });
      m.shadeColorFactor = style.shadeColorFactor.map((c, j) =>
        clamp(c + (m.shadeColorFactor[j] - defaultSurface.shadeColorFactor[j]) * 0.85),
      );
    }
    m.outlineColorFactor = style.outlineColorFactor;
    m.outlineWidthMode = "worldCoordinates";
    m.outlineWidthFactor = (style.outlineWidthFactor * st.outline) / 100;
  }
  d.asset.extras.mazatHair = {
    style: locks.AllHair,
    color: tone,
    motion,
    saturation,
    shine,
    ...(accent ? { tips, reach } : {}),
  };
}

// Run after helmets, face gear and headsets have seated the new silhouette.
// Imported art stays on its original UVs. Recompose from clean source pixels
// each time rather than adding a shadow to an existing painted shadow.
let shadow;
export function fringe(model, p, changes, shading) {
  const d = model.doc,
    tag = d.asset.extras?.mazatHair;
  if (p.base === "import" || !tag || !p.detailed.fringe || (shading && !celPreset(shading.preset))) return;
  const face = facePicture(model);
  if (!face || p.textures?.[face.material] || p.textures?.face) return;
  const frame = scalpFrame(model),
    q = d.meshes[frame.node.mesh].primitives[0];
  const mesh = { pos: stream(model, q.attributes.POSITION), index: stream(model, q.indices) };
  face.bytes = changes.get(face.material) || face.bytes;
  if (!face.bytes || face.bytes[0] !== 137) return;
  const skin = stream(model, face.q.attributes.POSITION);
  const strength = p.detailed.fringe;
  const key = [tag.style, ...frame.delta, frame.scale, strength].join();
  if (
    !shadow ||
    shadow.key !== key ||
    shadow.bytes !== face.bytes ||
    !same(shadow.pos, mesh.pos) ||
    !same(shadow.skin, skin)
  ) {
    const surface = png(imprint(model, frame, mesh, face, strength / 100));
    shadow = { key, bytes: face.bytes, pos: mesh.pos.slice(), skin: skin.slice(), surface };
  }
  changes.set(face.material, shadow.surface);
  tag.fringe = p.detailed.fringe / 100;
}
