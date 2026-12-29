// Small, read-only suggestions for a brief. Keep IDs and dye keys tied to the
// actual fitted catalog. Only the fields in "set" belong to a character.
import tags from "../src/asset-tags.json" with { type: "json" };
import { traits } from "../src/traits.js";
import { canSeparate, defaultSide } from "../src/sides.js";
import { project } from "../src/catalog.js";
import { designs, fullCuts } from "../src/detailed/settings.js";
import { looks } from "../src/detailed/cosmetics.js";
import { dyeOptions } from "../src/wardrobe.js";
import { catalogRows, labelFor, matchingRows, normalize, pieceArgs, previewPath } from "./pieces.mjs";

const vocabulary = new Set(Object.values(tags).flat().map(normalize));

const suffixes = new Map([
  ["hair", ["hair"]], ["hairstyle", ["hair"]], ["makeup", ["makeup"]],
  ["eyes", ["eye", "iris"]], ["irises", ["iris"]], ["iris", ["iris"]],
  ["glasses", ["eyewear"]], ["sunglasses", ["eyewear"]], ["eyewear", ["eyewear"]],
  ["earrings", ["earrings"]], ["headpiece", ["headpiece"]],
  ["eyebrows", ["brow"]], ["brows", ["brow"]], ["mouth", ["mouth"]],
]);
const aliases = {
  crossedPins: ["hair pins", "hairpins", "hair clip", "hair clips", "bobby pins"],
  orbitClip: ["hair clip", "hair clips", "hairclip", "hairclips", "barrette"],
  ribbonBow: ["hair bow", "hair bows", "hair ribbon"],
  laceRibbons: ["hair ribbons", "ribbon ties", "hair bows"],
  sunwing: ["hair ornament", "hair pin"],
  workshopGoggles: ["raised goggles", "pilot goggles"],
  headphones: ["headset", "head phones"],
  stud: ["stud earrings", "ear studs"], hoop: ["hoop earrings", "small hoops"],
  large: ["hoop earrings", "large hoops"], cuff: ["ear cuff", "earcuffs"],
  constellation: ["ear studs", "piercing"],
};
const sideInfo = (key, id) => canSeparate(key, id) ? { sideKey: key, defaultSide: defaultSide(id) } : {};

// On a miss, try the item name in a phrase such as "navy hoodie" or
// "long brown hair". Never relax tag intersections or guess the requested color.
function closestName(words, rows, garments) {
  const kinds = suffixes.get(words.at(-1));
  const terms = kinds ? words.slice(0, -1) : words;
  const options = kinds ? rows.filter(row => kinds.includes(row.kind)) : garments;
  for (let end = terms.length; end > 0; end--) {
    for (let start = Math.max(0, end - 5); start < end; start++) {
      const matched = terms.slice(start, end).join(" ");
      const choices = options.filter(x => (" " + normalize(x.label) + " ").includes(" " + matched + " "));
      if (choices.length) return { matched, choices };
    }
    if (!kinds) break;
  }
  return { choices: [] };
}

export function findArgs(args) {
  const terms = [];
  while (args.length && !args[0].startsWith("--")) terms.push(args.shift());
  if (args.some(a => a.startsWith("--") && !["--body", "--slot"].includes(a)))
    throw Error('Use --find hoodie "Long layers" [--body Female|Male] [--slot Tops]');
  const { body, slot } = pieceArgs(args);
  return { terms, body, slot };
}

export async function findAssets({ terms, body, slot = "" }) {
  if (!terms.length || terms.some(t => !normalize(t)))
    throw Error('Give one or more names or tags, e.g. --find "Peach tea" "Long layers" jeans --body Female');
  const clothes = (await catalogRows()).filter(x => x.parts);
  const hair = [...fullCuts.values()].filter(c => !c.alt);
  const face = body?.[0];
  const rows = [];
  if (!slot || slot.toLowerCase() === "allhair") {
    for (const { id, label, motion } of hair) {
      const set = id.startsWith("AllHair-") ? { locks: { AllHair: id } } : { style: id, locks: {} };
      rows.push({ kind: "hair", id, label, set, autoMotion: motion, preview: "detailed/hair/" + id + ".webp" });
    }
    rows.push({ kind: "hair", id: "Bald", label: "Bald", set: { locks: { AllHair: "Bald" } } });
  }
  if (!slot) {
    for (const [key, variants] of Object.entries(designs))
      for (const { id, name } of variants)
        rows.push({ kind: key, id, label: name, set: { detailed: { [key]: id } },
          preview: face && `detailed/face/${face}-${key}-${id}.webp` });
    for (const [id, { name, makeup, lip }] of Object.entries(looks))
      rows.push({ kind: "makeup", id, label: name, set: { detailed: { makeup }, lip },
        preview: face && `detailed/makeup/${face}-looks-${id}.webp` });
  }
  for (const [kind, slots] of Object.entries({
    eyewear: ["eyewear", "facegear"], headpiece: ["headpiece", "headpieces", "hair accessories"], earrings: ["earrings"],
  })) {
    if (slot && !slots.includes(slot.toLowerCase())) continue;
    for (const [value, label] of Object.entries(traits[kind])) {
      const id = kind + "-" + value;
      rows.push({ kind, id, label, set: { [kind]: value }, ...sideInfo(kind, value), preview: "pieces/" + id + ".webp" });
    }
  }
  const garment = x => ({
    label: labelFor(x, body), set: { wear: { [x.slot]: x.id } },
    ...sideInfo(x.slot, x.id),
    primary: dyeOptions(x)[0]?.key,
    preview: previewPath(x.id, body),
  });
  let byName;
  const results = terms.map(query => {
    const term = normalize(query)
      .replace(/\beye ?patch(?:es)?\b/g, "eyepatch")
      .replace(/\beye ?glasses\b/g, "glasses")
      .replace(/\bsun glasses\b/g, "sunglasses");
    const words = term.split(" ");
    const byTag = words.every(w => vocabulary.has(w));
    const tagged = id => {
      const key = id === "InnerTop-003" && body === "Male" ? id + "-male" : id;
      return words.every(w => tags[key]?.some(t => normalize(t) === w));
    };
    const candidates = byTag ? clothes.filter(x => tagged(x.id)) : clothes;
    let choices = rows.filter(r => byTag ? tagged(r.id) : normalize(r.label).includes(term) || normalize(r.id) === term ||
      (Object.hasOwn(traits, r.kind) && (normalize(r.set[r.kind]) === term ||
        aliases[r.set[r.kind]]?.includes(term) || term === r.kind ||
        (r.kind === "headpiece" && term === "hair accessories"))));
    choices.push(...matchingRows(candidates, { query: byTag ? "" : query, slot, body }).map(garment));
    let matched;
    if (!choices.length && !byTag && words.length > 1) {
      byName ??= matchingRows(clothes, { slot, body }).map(garment);
      ({ choices, matched } = closestName(words, rows, byName));
    }
    const name = matched ?? term;
    choices.sort((a, b) =>
      Number(normalize(b.label) === name) - Number(normalize(a.label) === name) ||
      (byTag ? Number(Object.hasOwn(traits, a.kind)) - Number(Object.hasOwn(traits, b.kind)) : 0));
    return {
      query, total: choices.length,
      choices: choices.slice(0, 5).map(({ id, kind, ...choice }) => choice),
      ...(matched && { matched, hint: "Partial name match. Check the preview and set colors separately." }),
      ...(!choices.length && { hint: "Try a shorter name, another slot, or --list for separate controls such as hat." }),
    };
  });
  const wear = body && project(body === "Male" ? "Rimor" : "Yvette-Proto", true).wear;
  return {
    ...(results.some(r => r.choices.some(c => c.sideKey)) && {
      sides: "Use sides[sideKey] = left, right or both from the wearer's view. Set pairs[sideKey] to a different ID from the same slot for the opposite side.",
    }),
    use: "Merge set fields by key. Include baseLayers in new wear and use primary as a tints key. Face designs and motion need AnimeDetailed. Keep hairMotion on auto to follow the cut. Previews are relative to public/library/. Narrow by slot for more matches.",
    ...(wear && { baseLayers: { InnerTop: wear.InnerTop, InnerBottom: wear.InnerBottom } }),
    results,
  };
}
