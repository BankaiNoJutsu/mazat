// All strengths, threshold, warmth, outline and light power are percentages.
// The scene light lives in the project. Surface settings are standard VRM 1 MToon.
export const shadowColors = {
  Slate: "#82899f",
  Lilac: "#9986be",
  Iris: "#7980bd",
  Ocean: "#6495b2",
  Jade: "#769d93",
  Rose: "#bb7888",
  Clay: "#b9826b",
  Graphite: "#858585",
};
const light = { azimuth: 31, elevation: 41, intensity: 100 };
// Preserve pre-rename project IDs. New recipes use the same names as the picker.
export const shaderChoices = { Toon: "Flat", Simple: "Anime", "AAA Anime": "AAA Anime", Manga: "Manga" };
export function shaderName(id) {
  return Object.keys(shaderChoices).find((name) => shaderChoices[name] === id) ?? id;
}
// mazatStyle stays "Anime" for both finishes so older importers still
// enable the garment pass. Report the visible finish in agent handoffs.
export function exportShader(doc, recipe) {
  const extra = doc.asset.extras;
  if (extra?.mazatBuild === "PS2") return "PS2";
  if (extra?.mazatHybrid?.version === 1) return "AAA Anime";
  if (typeof extra?.mazatShader === "string" && Object.hasOwn(shaderChoices, extra.mazatShader))
    return extra.mazatShader;
  if (typeof extra?.mazatStyle === "string" && Object.hasOwn(presets, extra.mazatStyle))
    return shaderName(extra.mazatStyle);
  return shaderName(recipe && shadingFor(recipe)?.preset) || "Embedded MToon";
}
export const celPreset = (id) => ["Anime", "Simple", "AAA Anime"].includes(id);
export const presets = {
  Flat: {
    skin: 0,
    hair: 0,
    clothing: 0,
    color: shadowColors.Graphite,
    warmth: 0,
    threshold: 38,
    outline: 75,
    ...light,
  },
  Anime: {
    skin: 36,
    hair: 60,
    clothing: 65,
    color: shadowColors.Slate,
    warmth: 12,
    threshold: 55,
    outline: 100,
    ...light,
  },
  Hoyo: {
    skin: 54,
    hair: 100,
    clothing: 96,
    color: shadowColors.Lilac,
    warmth: 28,
    threshold: 53,
    outline: 90,
    ...light,
  },
  Manga: {
    skin: 60,
    hair: 100,
    clothing: 95,
    color: "#141414",
    warmth: 0,
    threshold: 54,
    outline: 158,
    ...light,
  },
};
// Same starting light and wardrobe response as Simple. Skin and hair have
// separate, calibrated palettes and extra maps in the AAA finish.
presets["AAA Anime"] = { ...presets.Anime };
export const visiblePresets = Object.fromEntries(
  Object.entries(shaderChoices).map(([name, id]) => [name, presets[id]]),
);
export const ranges = {
  skin: ["Skin", 0, 100],
  hair: ["Hair", 0, 100],
  clothing: ["Clothing", 0, 100],
  warmth: ["Warmth", -100, 100],
  threshold: ["Cel threshold", 0, 100],
  outline: ["Outline thickness", 0, 200],
  azimuth: ["Direction", -180, 180, "°"],
  elevation: ["Elevation", -90, 90, "°"],
  intensity: ["Intensity", 0, 200],
};
export function shadingFor(p) {
  const s = p.shading;
  if (s === undefined && p.base === "import") return null;
  if (s !== undefined && (!s || typeof s !== "object" || Array.isArray(s)))
    throw Error("Invalid shading settings.");
  const id = s?.preset ?? "Anime";
  const preset = id === "Illustrated" ? "Hoyo" :
    typeof id === "string" && Object.hasOwn(shaderChoices, id) ? shaderChoices[id] : id;
  if (typeof preset !== "string" || !Object.hasOwn(presets, preset))
    throw Error("Unknown shading preset.");
  for (const [key, value] of Object.entries(s || {})) {
    if (key === "preset") continue;
    if (
      key === "color" &&
      typeof value === "string" &&
      /^#[\da-f]{6}$/i.test(value)
    )
      continue;
    if (
      !Object.hasOwn(ranges, key) ||
      !Number.isFinite(value) ||
      value < ranges[key][1] ||
      value > ranges[key][2]
    )
      throw Error("Invalid shading control: " + key);
  }
  const settings = { ...presets[preset], ...s, preset };
  // Use the same light response for interactive edits and the saved VRM.
  if (p.build === "AnimeDetailed" && preset === "AAA Anime") {
    if (p.detailed?.studioLight) settings.studioLight = p.detailed.studioLight;
    if (p.detailed?.illustration) settings.illustration = p.detailed.illustration;
  }
  return settings;
}
export function setLight(key, settings) {
  const { azimuth, elevation, intensity } = settings ?? light;
  const a = (azimuth * Math.PI) / 180,
    e = (elevation * Math.PI) / 180;
  key.position.set(
    Math.sin(a) * Math.cos(e),
    Math.sin(e),
    Math.cos(a) * Math.cos(e),
  );
  key.intensity = (1.85 * intensity) / 100;
}
function region(name) {
  if (/_(Face|Body)_\d+_SKIN|^(face|body|skin)$|\bskin\b/i.test(name))
    return "skin";
  if (/hair/i.test(name)) return "hair";
  if (
    /_CLOTH|outfit|shirt|pants|jacket|dress|boots|shoes|accessor|cloth|fabric|skirt/i.test(
      name,
    )
  )
    return "clothing";
}
// Keep the original slider scale on saved projects. Calibrate the default
// Slate palette to the Anime study, with headroom for stronger shadows.
function animeShade(tint, channel, strength, palette = [0.175, 0.207, 0.294], anchor = presets.Anime.clothing / 100) {
  const neutral = [130, 137, 159][channel] / 255 +
    presets.Anime.warmth / 100 * [0.22, -0.045, -0.22][channel];
  const target = palette[channel];
  const value = Math.min(1, target * (tint / neutral) ** 2.2);
  return strength < anchor
    ? 1 - (1 - value) * strength / anchor
    : value * (1 - 0.8 * (strength - anchor) / (1 - anchor));
}

export function surface(name, s, anime = false) {
  const group = region(name);
  if (!s || !group) return;
  const fabric = anime && group === "clothing";
  const strength = s[group] / 100;
  const face = /_Face_\d+_SKIN|^face$/i.test(name);
  const hair = group === "hair" && !/hairback/i.test(name);
  const ink = (s.illustration || 0) / 100;
  const studio = (s.studioLight || 0) / 100 * (1 - ink);
  // A narrower terminator keeps rounded mesh normals from shading every
  // plane. The base maps carry the large areas of painted light and color.
  const fill = face ? 0.54 : hair ? 0.24 : 0.16;
  const hybrid = s.preset === "AAA Anime" && (group === "skin" || hair);
  const palette = hair ? [0.528, 0.48, 0.65] :
    face ? [0.695, 0.395, 0.43] : [0.715, 0.505, 0.51];
  const warm = s.preset === "Manga" ? 0 : s.warmth / 100;
  const shade = (s.preset === "Manga" ? "#141414" : s.color)
    .match(/\w\w/g)
    .map((c, k) => {
      const tint =
        parseInt(c, 16) / 255 +
        [warm * 0.22, -Math.abs(warm) * 0.045, -warm * 0.22][k];
      const channel = Math.min(1, Math.max(0, tint));
      if (hybrid) return animeShade(channel, k, strength, palette, presets.Anime[group] / 100);
      return fabric ? animeShade(channel, k, strength) : 1 - strength * (1 - channel ** 2.2);
    });
  // Raise the light cutoff on skin so the eyes and nose stay readable.
  const shift = 1 - (2 * s.threshold) / 100;
  if (hybrid) {
    const offset = (hair ? -0.095 : face ? 0.018 : 0.031) + ink * (face ? 0.21 : hair ? 0.015 : 0.062);
    const softness = studio * (face ? 0.17 : hair ? 0.29 : 0.49);
    const cutoff = offset - studio * (face ? 0.05 : 0.11) + (presets.Anime.threshold - s.threshold) / 50;
    if (ink) {
      const bounce = hair ? [0.88, 0.87, 1.12] : [1.22, 0.93, 1.07];
      for (let i = 0; i < 3; i++) {
        const lit = shade[i] + fill * (1 - shade[i]);
        shade[i] += ink * (Math.min(1, lit * (1 + (bounce[i] - 1) * Math.min(1, strength * 3))) - shade[i]);
      }
    }
    return {
      shadeColorFactor: shade,
      shadingToonyFactor: (hair ? 0.929 : face ? 0.957 : 0.93) - softness + 0.027 * ink,
      shadingShiftFactor: Math.max(-1, Math.min(1, cutoff)),
      outlineWidthFactor: (hair ? 0.00123 : 0.0008) * (1 - ink * (hair ? 0.09 : 0.22)) * s.outline / 100,
    };
  }
  if (fabric) return {
    shadeColorFactor: shade,
    shadingToonyFactor: 0.984 - 0.32 * studio,
    shadingShiftFactor: shift - studio * 0.06 - 0.145 * (1 - Math.abs(shift)) / 0.9,
    outlineColorFactor: [0.005, 0.004, 0.009],
    outlineWidthFactor: 0.00118 * s.outline / 100,
  };
  return {
    shadeColorFactor: shade,
    shadingToonyFactor: group === "skin" ? 0.9 : 0.965,
    shadingShiftFactor:
      group === "skin" ? shift + 0.24 * (1 - Math.abs(shift)) : shift,
    outlineWidthFactor: (0.0008 * s.outline) / 100,
  };
}
export function shadeMaterial(m, s, anime = false) {
  const t = m.extensions?.VRMC_materials_mtoon;
  const props = surface(m.name || "", s, anime && !!m.extras?.mazatFabric);
  if (s?.preset === "Manga") {
    const pbr = m.pbrMetallicRoughness;
    if (pbr?.baseColorFactor) {
      const [r, g, b, a] = pbr.baseColorFactor,
        v = 0.3 * r + 0.59 * g + 0.11 * b;
      pbr.baseColorFactor = [v, v, v, a];
    }
    m.emissiveFactor = [0, 0, 0];
    if (t) {
      delete t.matcapTexture;
      delete t.rimMultiplyTexture;
      t.parametricRimColorFactor = [0, 0, 0];
      t.outlineColorFactor = [0.002, 0.002, 0.002];
      t.outlineLightingMixFactor = 0;
      if (pbr?.baseColorTexture)
        t.shadeMultiplyTexture = structuredClone(pbr.baseColorTexture);
      if (!props) t.shadeColorFactor = [1, 1, 1];
    }
  }
  if (!t || !props) return;
  if (s.preset === "Hoyo") {
    const strength = s[region(m.name)] / 100;
    t.parametricRimColorFactor = (
      region(m.name) === "skin" ? [0.05, 0.022, 0.014] : [0.093, 0.07, 0.11]
    ).map((v) => v * strength);
    t.parametricRimFresnelPowerFactor = 4.2;
    t.parametricRimLiftFactor = 0;
    t.rimLightingMixFactor = 0.25;
  }
  if (t.outlineWidthMode !== "worldCoordinates")
    delete props.outlineWidthFactor;
  Object.assign(t, props);
}
