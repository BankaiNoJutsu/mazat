// Bake AAA Anime into the same VRM that goes to the viewport and the exporter.
// Only Mazat rigs have the face layout and head-space coordinates used here.
import { contourKeys } from "./settings.js";
import { bodyLight } from "./skin-light.js";
import { reflect } from "./reflect.js";
import { decode, encode } from "fast-png";
import { stream } from "../fit.js";
import { shadeMaterial } from "../shading.js";

const clamp = (x) => Math.max(0, Math.min(1, x));
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
const gaussian = (x) => Math.exp(-x * x);
const srgb = (x) =>
  x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055;
const byte = (x) => Math.round(255 * clamp(x));
const pi = Math.PI;
const bind = (index) => ({ index, texCoord: 0 });

const staticMaps = new Map();
function cached(key, n, channels, f) {
  if (!staticMaps.has(key)) staticMaps.set(key, generated(n, channels, f));
  return staticMaps.get(key);
}

function generated(n, channels, f) {
  const data = new Uint8Array(n * n * channels);
  let k = 0;
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const v = f((i + 0.5) / n, (j + 0.5) / n);
      if (channels === 1) data[k++] = byte(v);
      else for (let a of v) data[k++] = byte(srgb(a));
    }
  return encode({ width: n, height: n, channels, depth: 8, data });
}

// Hue and saturation stay in the base maps, so unlit and MToon clients
// agree on the complexion. Keep alpha, beauty marks and existing UVs.
const warmed = new WeakMap();
function warmSkin(source, portrait, body) {
  const cached = warmed.get(source);
  if (!body && cached?.portrait === portrait) return cached.result;
  const { data, channels, width, height } = decode(source);
  if (channels < 3 || !(data instanceof Uint8Array)) return source;
  for (let i = 0; i < data.length; i += channels) {
    const r = data[i],
      g = data[i + 1],
      b = data[i + 2];
    // A small, warm lift with a shoulder at the brightest tones.
    const amount = smooth(6, 32, r - b) * smooth(12, 50, r);
    data[i] = Math.min(
      255,
      Math.round(r + amount * Math.min(r * 0.043, (255 - r) * 0.94)),
    );
    data[i + 1] = Math.min(255, Math.round(g * (1 + 0.016 * amount)));
    data[i + 2] = Math.min(255, Math.round(b * (1 - 0.002 * amount)));
  }
  if (body) bodyLight(body.model, body.prim, { data, width, height, channels }, body.studio, body.ink, body.contours);
  if (portrait) portraitLight(data, width, height, channels, portrait);
  const result = encode({ width, height, data, channels, depth: 8 });
  if (!body) warmed.set(source, { portrait, result });
  return result;
}

// Keep the light accents on the original face atlas. The outer cheek
// grades into warm shadow and the bridge, lower lid and lip catch light.
// Work relative to the local skin color so deeper complexions keep their hue.
function portraitLight(data, width, height, channels, amount) {
  for (let y = Math.floor(0.34 * height); y < 0.89 * height; y++) {
    const v = (y + 0.5) / height;
    for (let x = Math.floor(0.21 * width); x < 0.79 * width; x++) {
      const u = Math.abs((x + 0.5) / width - 0.5);
      const spot = (cx, cy, rx, ry) => gaussian((u - cx) / rx) * gaussian((v - cy) / ry);
      const edge = smooth(0.145, 0.265, u) * smooth(0.29, 0.246, u) * smooth(0.34, 0.49, v) * smooth(0.89, 0.77, v);
      const socket = spot(0.142, 0.519, 0.084, 0.044);
      const cheek = spot(0.167, 0.628, 0.066, 0.033);
      const shade = 0.135 * edge + 0.13 * socket + 0.19 * spot(0, 0.671, 0.015, 0.007) +
        0.12 * spot(0, 0.787, 0.031, 0.007) + 0.073 * spot(0.011, 0.651, 0.009, 0.019);
      const light = 0.31 * spot(0, 0.648, 0.006, 0.004) + 0.074 * spot(0, 0.625, 0.016, 0.025) +
        0.26 * spot(0.011, 0.766, 0.007, 0.0028) + 0.23 * spot(0.158, 0.61, 0.011, 0.0037) +
        0.055 * spot(0.134, 0.661, 0.061, 0.036);
      const k = (y * width + x) * channels;
      for (let c = 0; c < 3; c++) {
        const base = data[k + c];
        const shadow = shade * [0.65, 1.1, 0.91][c] + cheek * [-0.021, 0.093, 0.064][c];
        const value = base - base * shadow + (255 - 0.73 * base) * light;
        data[k + c] = Math.round(Math.min(255, base + (value - base) * amount));
      }
    }
  }
}

// Lighting field authored for Mazat's face UVs. At each point, estimate
// the azimuth where that cheek should enter shadow from either direction.
// The bisector gives the local light normal. The common part of the two
// offsets is encoded in a small shift mask. Everything moves with the rig.
function field(x, y) {
  const a = Math.abs(x);
  const width =
    1.38 +
    0.12 * gaussian((y - 0.603) / 0.084) +
    0.255 * gaussian((y - 0.77) / 0.115);
  const shape =
    0.044 * gaussian((a - 0.112) / 0.08) * gaussian((y - 0.524) / 0.052) -
    0.03 * gaussian((a - 0.092) / 0.077) * gaussian((y - 0.62) / 0.054) +
    0.014 * gaussian((a - 0.066) / 0.082) * gaussian((y - 0.72) / 0.05);
  const side =
    0.158 * gaussian((a - 0.009) / 0.0105) * gaussian((y - 0.654) / 0.016);
  const turn =
    pi *
    (x * width +
      Math.sign(x) * smooth(0, 0.065, a) * shape +
      Math.sign(x) * smooth(0, 0.007, a) * side);
  const tilt =
    0.055 * gaussian((y - 0.32) / 0.17) -
    0.028 * gaussian((y - 0.71) / 0.125) -
    0.13 * gaussian(a / 0.014) * gaussian((y - 0.668) / 0.007);
  return [
    Math.sin(turn) * Math.cos(tilt),
    Math.sin(tilt),
    Math.cos(turn) * Math.cos(tilt),
  ];
}
function shift(u, v) {
  const x = Math.abs(u - 0.5);
  const oval = (x0, y0, w, h) =>
    gaussian((x - x0) / w) * gaussian((v - y0) / h);
  const socket = 0.14 * oval(0.105, 0.512, 0.075, 0.03);
  const bridge = 0.68 * oval(0.007 - (v - 0.655) * 0.43, 0.655, 0.006, 0.01);
  const tip = 0.67 * oval(0.004, 0.667, 0.012, 0.005);
  const lower = 0.23 * oval(0, 0.787, 0.031, 0.006);
  return clamp(socket + bridge + tip + lower) ** 0.81;
}
function faceNormals(model, add, prim) {
  const { doc } = model,
    A = prim.attributes;
  const uv = stream(model, A.TEXCOORD_0);
  const nn = stream(model, A.NORMAL).slice();
  const indices = stream(model, prim.indices);
  for (const i of new Set(indices)) {
    const x = uv[i * 2] - 0.5,
      v = uv[i * 2 + 1],
      j = i * 3;
    const wgt =
      (1 - smooth(0.202, 0.288, Math.abs(x))) *
      smooth(0.09, 0.26, v) *
      (1 - smooth(0.802, 0.89, v));
    if (!wgt) continue;
    const N = field(x, v);
    for (let a = 0; a < 3; a++) nn[j + a] += wgt * (N[a] - nn[j + a]);
    const inv = 1 / Math.hypot(nn[j], nn[j + 1], nn[j + 2]);
    for (let a = 0; a < 3; a++) nn[j + a] *= inv;
  }
  // The source accessor is shared by eyes, lips and brows. Only the face
  // primitive references this duplicate. Keep all morph & skin data intact.
  const bufferView = add(new Uint8Array(nn.buffer), { target: 34962 });
  A.NORMAL =
    doc.accessors.push({
      name: "Hybrid • cheek light field",
      bufferView,
      componentType: 5126,
      count: nn.length / 3,
      type: "VEC3",
    }) - 1;
}
// A soft, cool crest at the top and outer sides of the hair. The hue
// darkens toward the ears. Keep the central reflected light very narrow.
function crest(u, v) {
  const x = 2 * u - 1,
    y = 1 - 2 * v,
    r = Math.hypot(x, y);
  const edge = smooth(0.908, 1.012, r) ** 1.27;
  const up = smooth(-0.02, 0.94, y);
  const weight = (0.16 + 0.84 * up) * edge;
  const gloss =
    gaussian((y - 0.32 + 0.048 * x * x) / 0.235) *
    smooth(0.83, 0.33, Math.abs(x - 0.23)) *
    smooth(0.91, 0.7, r) *
    (0.14 + 0.86 * smooth(-0.46, 0.29, x));
  return [
    0.527 * weight + 0.058 * gloss,
    0.736 * weight + 0.051 * gloss,
    0.997 * weight + 0.082 * gloss,
  ];
}
function fabric(u, v) {
  const x = 2 * u - 1,
    y = 1 - 2 * v,
    r = Math.hypot(x, y);
  const rim = smooth(0.917, 1.012, r) ** 1.3 * smooth(-0.19, 0.74, y);
  return [0.104 * rim, 0.218 * rim, 0.363 * rim];
}
const mt = (m) => m.extensions?.VRMC_materials_mtoon;
// A large warm softbox and narrow blue kicker. Encode them as standard
// view-dependent MToon matcaps for both the viewport and VRM players.
function studioMap(base, skin, amount) {
  return (u, v) => {
    const x = 2 * u - 1, y = 1 - 2 * v;
    const r = Math.hypot(x, y);
    const soft = gaussian((x - 0.31) / 0.34) * gaussian((y - 0.24) / 0.54);
    const strip = gaussian((x + 0.69 - y * 0.13) / 0.097) * gaussian((y - 0.1) / 0.71);
    const rim = smooth(0.72, 0.98, r) * smooth(-0.77, 0.18, y);
    const key = soft * (skin ? 0.068 : 0.021);
    const cool = (rim * 0.075 + strip * 0.039) * (skin ? 0.63 : 1);
    return base(u, v).map((a, i) => a + amount * (key * [1, 0.82, 0.72][i] + cool * [0.44, 0.69, 1][i]));
  };
}
export function hybrid(model, shading, changes, chunks, length, imageAt, project = {}) {
  const overrides = project.textures ?? {};
  const studio = (shading.studioLight || 0) / 100;
  const ink = (shading.illustration || 0) / 100;
  const { doc } = model;
  const extra = (doc.asset.extras ??= {});
  function add(data, more = {}) {
    const pad = -length & 3;
    if (pad) chunks.push(new Uint8Array(pad));
    length += pad;
    const id =
      doc.bufferViews.push({
        buffer: 0,
        byteOffset: length,
        byteLength: data.byteLength,
        ...more,
      }) - 1;
    chunks.push(data);
    length += data.byteLength;
    return id;
  }
  let sampler;
  function texture(label, png) {
    sampler ??=
      (doc.samplers ??= []).push({
        magFilter: 9729,
        minFilter: 9987,
        wrapS: 33071,
        wrapT: 33071,
      }) - 1;
    const name = "AAA Anime • " + label;
    const bufferView = add(png);
    const source =
      doc.images.push({ name, bufferView, mimeType: "image/png" }) - 1;
    return doc.textures.push({ source, sampler, name }) - 1;
  }
  const active = doc.meshes.flatMap((mesh) => mesh.primitives);
  const mats = [
    ...new Set(active.map((prim) => doc.materials[prim.material])),
  ].filter((m) => m && mt(m));
  const contours = contourKeys.some(key => project.detailed?.[key]) && project.detailed;
  const skin = mats.filter((m) => /_(Face|Body)_\d+_SKIN/.test(m.name));
  for (const m of skin) {
    const i = doc.materials.indexOf(m);
    const png = changes.get(i) ?? imageAt(model, i);
    const portrait = m.name.includes("_Face_") && !overrides[i] && !overrides.face ? studio * (1 - 0.79 * ink) : 0;
    const body = (studio || ink) && project.detailed?.sex === "F" && m.name.includes("_Body_") &&
      !overrides[i] && !overrides.body &&
      { model, prim: active.find(p => p.material === i), studio, ink, contours };
    if (png?.[0] === 137) changes.set(i, warmSkin(png, portrait, body));
  }
  // Keep at most the last adjustable matcap per surface. Dragging a
  // slider should not retain a new PNG for every intermediate value.
  function litMap(key, base) {
    if (!studio) return cached(key, 192, 3, base);
    const slot = key + "-studio";
    const last = staticMaps.get(slot);
    if (last?.studio === studio) return last.png;
    const png = generated(192, 3, studioMap(base, key === "skin", studio));
    staticMaps.set(slot, { studio, png });
    return png;
  }
  let veil;
  for (const m of skin) {
    const t = mt(m),
      face = m.name.includes("_Face_");
    if (ink) {
      const dye = face ? [0.20, 0.039, 0.054] : [0.16, 0.044, 0.054];
      t.outlineColorFactor = dye.map((v, i) => v * ink + (1 - ink) * (t.outlineColorFactor?.[i] ?? 0));
      t.outlineLightingMixFactor = 0;
    }
    if (!face) {
      // Preserve the outline as the shoulder or arm turns away.
      veil ??= texture(
        "skin edge",
        litMap("skin", (u, v) =>
          fabric(u, v).map((k, i) => k * [0.66, 0.44, 0.38][i]),
        ),
      );
      t.matcapTexture = bind(veil);
      t.matcapFactor = Array(3).fill(1 - ink * 0.93);
      t.rimLightingMixFactor = 0.9;
    }
    if (face) {
      const prim = active.find((p) => doc.materials[p.material] === m);
      faceNormals(model, add, prim);
      t.shadingShiftTexture = {
        ...bind(texture("facial accents", cached("face", 512, 1, shift))),
        scale: (-0.092 - studio * 0.21) * (1 - ink * 0.82),
      };
    }
  }
  let gloss, edge;
  for (const m of mats) {
    const t = mt(m);
    if (/_Hair_.*_HAIR/i.test(m.name)) {
      gloss ??= texture("hair light", cached("hair", 256, 3, crest));
      t.matcapTexture = bind(gloss);
      // Only the complete hairstyles have individually unwrapped locks.
      if (extra.mazatHair) {
        const map = model.hairReflection ?? reflect(
          model,
          active.filter((p) => doc.materials[p.material] === m),
        );
        t.rimMultiplyTexture = bind(texture("lock reflectance", map));
      }
      t.matcapFactor = Array(3).fill(1 - ink * 0.88);
      t.parametricRimColorFactor = [0.051, 0.046, 0.074].map(c => c * (1 + studio * 1.9) * (1 - ink * 0.89));
      t.parametricRimFresnelPowerFactor = 1;
      t.parametricRimLiftFactor = 1;
      t.rimLightingMixFactor = 0.74;
      // Tint the existing outline. Keep the cut's width mask so mesh
      // overlaps don't draw extra lines across the painted strands.
      const c = extra.mazatHair?.color || "#34313f";
      const light = smooth(
        87,
        240,
        (parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16)) * 0.5,
      );
      t.outlineColorFactor = [
        0.016 + 0.057 * light,
        0.01 + 0.021 * light,
        0.024 + 0.009 * light,
      ];
      t.outlineLightingMixFactor = 0;
      t.outlineWidthMode = "worldCoordinates";
      shadeMaterial(m, shading);
      if (m.normalTexture) m.normalTexture.scale = 0.14;
    }
    if (m.extras?.mazatFabric?.slot) {
      edge ??= texture("textile edge", litMap("fabric", fabric));
      t.matcapTexture = bind(edge);
      t.matcapFactor = Array(3).fill(1 - ink * 0.74);
      t.rimLightingMixFactor = 0.77;
    }
  }
  // Keep the original Anime style tag so production kit readers retain
  // garment grouping, perimeter outlines and the directional shadow pass.
  extra.mazatHybrid = {
    version: 1, name: "AAA Anime", source: "Anime",
    ...(studio && { studioLight: shading.studioLight }),
    ...(ink && { illustration: shading.illustration }),
  };
  return length;
}
