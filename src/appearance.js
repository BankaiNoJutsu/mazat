import { findModel } from "./catalog.js";
import { contourKeys, detailed, designs } from "./detailed/settings.js";
import { bodyKeys } from "./physiques.js";
import { fromTemplate, templates } from "./templates.js";

export const groups = {
  Face: ["eyeSize", "spacing", "tilt", "browHeight", "browAngle", "jaw", "chin", "nose", "mouth"],
  Hair: ["hairLength", "hairVolume"],
  Body: bodyKeys,
  Clothes: [],
};

export const gearFields = [
  "eyewear", "eyewearColors", "eyewearSide", "covering", "coveringColors",
  "hat", "hatColors", "optics", "opticsRaised", "comms", "earrings", "earringsColors",
  "earringsPairColors", "headpiece", "headpieceColors", "headpiecePairColors",
  "headpieceFit", "headpiecePairFit", "sides", "pairs", "wear", "patterns", "textureLayouts",
];

export const tacticalTemplates = templates.filter((item) => item.collection === "tactical");

const sections = {
  Body: { detail: ["preset", "values", "silhouette", "proportions", "anatomy", ...contourKeys] },
  Face: { detail: [...Object.keys(designs), "makeup", "faceSculpt", "lidTaper", "eyeContour", "lipContour", "featureInk"], fields: ["eyeColor", "lip", "browColor"] },
  Hair: { detail: ["tips", "reach", "saturation", "shine", "fringe", "strands", "streaks", "bangs"], fields: ["hair", "locks"] },
  Clothes: { fields: gearFields },
};

function copyFields(target, source, keys) {
  for (const key of keys) {
    if (Object.hasOwn(source, key)) target[key] = source[key];
    else delete target[key];
  }
}

// The editor passes an undoable draft. Copy just the visible style, leaving
// custom skin, motion choices, export options and other tabs alone.
export function applyTacticalPreset(p, tab, id) {
  if (p.build !== detailed || findModel(p.base)?.body !== "Female" ||
      !Object.hasOwn(sections, tab) || !tacticalTemplates.some((t) => t.id === id))
    throw Error("Incompatible tactical preset");
  const source = fromTemplate(id);
  const { fields, detail } = sections[tab];
  if (fields) copyFields(p, source, fields);
  if (detail) copyFields(p.detailed ??= {}, source.detailed, detail);
  if (tab === "Face" || tab === "Hair") copyFields(p.values, source.values, groups[tab]);
  if (tab === "Clothes") {
    // Anime always composes on the same female starter. Fitted garments
    // start after its 23 native materials. Never reapply a removed item's
    // legacy numeric map to a different garment at the same offset.
    for (const key of ["tints", "textures"]) {
      const base = Object.entries(p[key]).filter(([index]) => Number(index) < 23);
      p[key] = { ...Object.fromEntries(base), ...source[key] };
    }
  }
}
