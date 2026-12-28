import { seatTips } from "./shoulders.js";
import { dyeFor } from "./dye.js";
import { buildCut, lookSettings } from "./styles.js";
import { number } from "./catalog.js";
import { dimensions } from "./sculpt.js";
import { layWaves } from "./flow/rest.js";
import { laySilk } from "./rest.js";
import { layEnds } from "./flow/loose-pass1.js";
import { rig, settle } from "./base/drape.js";
import { cap } from "./base/scalp.js";
import { bounds } from "../../fit.js";
import { png } from "./base/ink.js";
import { byId, defaultScalp } from "./base/catalog.js";
export function crown(locks, values) {
  const style = buildCut(locks);
  if (!style) throw Error("Unsupported Detailed hairstyle: " + locks.AllHair);
  return dimensions(style, values);
}
export const croppedNape = new Set([
  0, 1, 4, 5, 6, 7, 9, 10, 17, 2, 3, 8, 16, 11, 12, 13, 14, 15, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30,
  31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59,
]);
export function taper(locks = {}) {
  if (locks.AllHair && croppedNape.has(number(byId(locks.AllHair)))) return true;
  return (
    /^AllHair-(high-short|afro-short|caesar|ivy|quiff|neat|79e95dc780163479|curtains)$|^Tio$/.test(locks.AllHair) ||
    locks.Back === "Back-325"
  );
}
// Open parts above the brow need a slightly higher hairline. Move the
// existing tapered roots under the fringe without erasing the temple
// layer needed between the ear pieces.
function windowSize(o) {
  if (!o?.AllHair) return 0;
  return (
    {
      12: 62,
      13: 85,
      14: 79,
      20: 49,
      24: 78,
      25: 63,
      26: 71,
      27: 81,
      28: 62,
      30: 45,
      33: 77,
      34: 36,
      35: 72,
      36: 47,
      40: 86,
      42: 68,
      32: 38,
      43: 35,
      44: 57,
      46: 39,
      47: 31,
      49: 29,
      52: 49,
      55: 36,
      59: 50,
    }[number(byId(o.AllHair))] || 0
  );
}
// Follow the upper rim of the ear on pulled-back cuts. Keep the original
// feathered contour by compressing the ends of the existing scalp paint.
// The area behind the ear stays skin when viewed from a low angle.
function earLine(locks) {
  return (
    locks?.AllHair &&
    [
      0, 1, 2, 3, 7, 8, 9, 16, 17, 21, 25, 30, 32, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 54, 55, 56, 57, 58,
      59,
    ].includes(number(byId(locks.AllHair)))
  );
}
// Include every shape choice in keyScalp. Two cuts can use the
// same dye, template and raised hairline but differ at the nape.
function scalpProfile(o) {
  const index = o?.AllHair ? number(byId(o.AllHair)) : -1;
  const wing =
    index === 14
      ? 137
      : index === 24
        ? 110
        : index === 25
          ? 87
          : index === 26
            ? 125
            : index === 20
              ? 51
              : index === 30
                ? 66
                : index === 34 || index === 55
                  ? 69
                  : index === 59
                    ? 72
                    : index === 40
                      ? 26
                      : index === 44
                        ? 87
                        : index === 46
                          ? 63
                          : 0;
  return [
    wing,
    index === 51,
    index === 25,
    index === 4 || index === 5,
    index === 9 ? 1 : [2, 3, 8].includes(index) ? 2 : 0,
  ];
}
function behindEar(pic, highTies, closeTemple) {
  const a = new Uint32Array(pic.data.buffer);
  for (let i = 0; i < 1024; i++) {
    const d = Math.abs(i - 511.5),
      t = Math.max(0, Math.min(1, (d - 295) / 46));
    // The centre of Twin Tails turns up a little sooner than the
    // two side gathers. Let the scalp finish inside those live roots.
    if (highTies && d < 297) {
      const amount = Math.round(22 * Math.exp(-(((d - 168) / 82) ** 2)));
      if (amount)
        for (let y = 662; y < 813; y++) {
          const q = y + Math.round(amount * Math.min(1, (y - 662) / 65));
          a[y * 1024 + i] = a[q * 1024 + i];
        }
    }
    if (!t) continue;
    const top = closeTemple ? 258 : 387;
    const blend = t * t * (3 - 2 * t),
      scale = 1 + blend * (closeTemple ? 1.57 : 1.37);
    for (let y = top + 1; y < 645; y++) {
      const q = Math.round(top + (y - top) * scale);
      a[y * 1024 + i] = q < 836 ? a[q * 1024 + i] : 0;
    }
  }
  return pic;
}
function recess(pic, d, wing = 0) {
  if (!d) return pic;
  const a = new Uint32Array(pic.data.buffer);
  for (let i = 256 - wing; i < 768 + wing; i++) {
    const fx = Math.min(1, Math.max(0, (254 + wing - Math.abs(i - 512)) / (92 + wing * 0.52)));
    const rise = Math.round(d * fx * fx * (3 - 2 * fx));
    if (!rise) continue;
    for (let j = 326; j >= 68; j--) {
      const v = j * 1024 + i,
        r = Math.round(rise * Math.min(1, (326 - j) / 63));
      a[v] = r > j ? 0 : a[v - 1024 * r];
    }
  }
  return pic;
}
export function hairline(color, locks, saturation = 0) {
  if (locks && !Object.values(locks).some(Boolean))
    return { width: 4, height: 4, channels: 4, data: new Uint8Array(64) };
  const pic = cap(defaultScalp, color, taper(locks), dyeFor(saturation));
  const [wing, highTies, closeTemple, closeFade, tuck] = scalpProfile(locks);
  if (tuck) {
    // The two inward-curving tapers meet under the short brushed back.
    // Make the same small cut-out on both hidden sides of the nape.
    const rgba = new Uint32Array(pic.data.buffer);
    for (let i = 0; i < 1024; i++) {
      const center = tuck === 1 ? 172 : 244,
        rad = tuck === 1 ? 54 : 39,
        top = tuck === 1 ? 607 : 505;
      const rise = Math.round((tuck === 1 ? 114 : 151) * Math.exp(-(((Math.abs(i - 511.5) - center) / rad) ** 2)));
      if (!rise) continue;
      for (let j = top; j < 813; j++)
        rgba[j * 1024 + i] = rgba[(j + Math.round(rise * Math.min(1, (j - top) / 60))) * 1024 + i];
    }
  }
  if (closeFade) {
    // The coil dome carries its own close fade. Keep the undercoat
    // inside the new, sculpted hairline even at minimum volume.
    const rgba = new Uint32Array(pic.data.buffer);
    for (let i = 0; i < 1024; i++) {
      const dx = (i - 511.5) / 290,
        axis = Math.sqrt(Math.max(0, 1 - dx * dx));
      const y0 = Math.floor(459 - 295 * axis),
        y1 = Math.ceil(459 + 267 * axis);
      for (let j = 0; j < y0; j++) rgba[j * 1024 + i] = 0;
      for (let j = y1; j < 1024; j++) rgba[j * 1024 + i] = 0;
    }
    return pic;
  }
  return recess(earLine(locks) ? behindEar(pic, highTies, closeTemple) : pic, windowSize(locks), wing);
}
const linear = (x) => (x <= 10 ? x / 3294.6 : ((x / 255 + 0.055) / 1.055) ** 2.4);
export function settings(color, paint, saturation) {
  const style = lookSettings(color);
  if (saturation)
    style.outlineColorFactor = dyeFor(saturation)(color).edge.map((x) => linear(Math.max(4, x * 0.78)));
  if (paint.parts?.[0]?.ink?.direct) style.outlineWidthFactor = 0.00119;
  return style;
}
export function scalpFrame(model) {
  const d = model.doc,
    scalp = bounds(model, /_HairBack_/),
    node = d.nodes.find((n) => n.name === "Hair" && n.mesh != null);
  const joint = d.skins[node.skin].joints.findIndex((k) => d.nodes[k].name === "J_Bip_C_Head");
  if (joint < 0) throw Error("Missing head joint");
  const scale = scalp.max[0] / 0.0961,
    delta = [0, scalp.max[1] - scale * 1.658, scalp.min[2] + 0.139 * scale];
  const shoulders = ["R", "L"].map((side) =>
    d.skins[node.skin].joints.findIndex((k) => d.nodes[k].name === "J_Bip_" + side + "_Shoulder"),
  );
  return rig(model, { node, joint, scale, delta, scalp, shoulders });
}
export function fit(mesh, frame, staticHead = false) {
  const { pos, uv, normal, index } = mesh,
    { scale, delta, joint } = frame;
  mesh.attach = { scale, delta };
  const n = pos.length / 3,
    skinIndex = new Uint16Array(n * 4),
    skinWeight = new Float32Array(n * 4);
  for (let j = 0; j < n; j++) {
    skinIndex[j * 4] = joint;
    skinWeight[j * 4] = 1;
  }
  if (!staticHead && mesh.flow === "silk" && !frame.layer) laySilk(mesh, frame, skinIndex, skinWeight);
  else if (!staticHead && mesh.flow === "waves" && !frame.layer) {
    layWaves(mesh, frame, skinIndex, skinWeight);
  } else if (!staticHead) {
    // Hair above the tie and the pulled-back nape belong to the skull.
    // Only the free lengths should respond to a collar.
    let parts = mesh.parts;
    if (mesh.flow === "twist")
      parts = parts.filter((p) =>
        /^(wave fringe|outer fall|right tendril|left ribbon|right edge|loose side)/.test(p.name),
      );
    settle({ ...mesh, parts }, frame, skinIndex, skinWeight);
    if (mesh.flow === "twist") {
      layEnds(mesh, frame, skinIndex, skinWeight);
      // The original loose ends drop weights below 1e-6. Put back the
      // missing fraction proportionally, exactly as glTF does on import.
      // Joint and drape assignments stay intact. Never add a bone here.
      for (let j = 0; j < skinWeight.length; j += 4) {
        const sum = skinWeight[j] + skinWeight[j + 1] + skinWeight[j + 2] + skinWeight[j + 3];
        if (sum === 1) continue;
        if (!Number.isFinite(sum) || sum <= 0) throw Error("Missing weight on twist " + j / 4);
        for (let k = j; k < j + 4; k++) skinWeight[k] /= sum;
      }
    }
  }
  if (!staticHead) seatTips(mesh, frame, skinIndex, skinWeight);
  for (let i = 0; i < pos.length; i++) pos[i] = pos[i] * scale + delta[i % 3];
  return { position: pos, normal, uv, index, skinIndex, skinWeight };
}
// MToon samples green for outline width. Grayscale gives every color
// channel the same weight, including when the VRM is reopened elsewhere.
const strokes = new WeakMap();
export function strokeTexture(d, m, line, write) {
  const toon = m.extensions?.VRMC_materials_mtoon;
  if (!line || !toon) return;
  if (!strokes.has(line)) strokes.set(line, png(line));
  const bytes = strokes.get(line);
  const index = d.bufferViews.push({ byteOffset: write(bytes), buffer: 0, byteLength: bytes.length }) - 1;
  const source = d.images.push({ name: "Mazat hair line weight", mimeType: "image/png", bufferView: index }) - 1;
  const sampler = d.samplers.push({ minFilter: 9729, magFilter: 9729, wrapS: 33071, wrapT: 33071 }) - 1;
  toon.outlineWidthMultiplyTexture = { index: d.textures.push({ source, sampler }) - 1 };
}
