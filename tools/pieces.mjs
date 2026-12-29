import { prints, printCuts } from "../src/patterns.js";
import { canSeparate, defaultSide } from "../src/sides.js";
import { clothes } from "../src/pieces.js";
import { bald, hairChoice, hairStyle } from "../src/hair.js";
import {
  wardrobeCatalog,
  defaultTints,
  fitFor,
  fits,
  garmentName,
  surfaces,
  finishes,
  dyeOptions,
  cutName,
} from "../src/wardrobe.js";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const maleTank = (id, body) => id === "InnerTop-003" && body === "Male";
export const labelFor = (x, body) => maleTank(x.id, body) ? "Ribbed tank" : cutName(x);
const finishLabel = (x, body) => maleTank(x.id, body) ? "Ribbed tank" : garmentName(x);
export const previewPath = (id, body) =>
  "pieces/" + id + (maleTank(id, body) ? "-male" : "") + ".webp";
const preview = (id, body) => id === bald ? null :
  path.join(root, "public/library", previewPath(id, body));

export async function catalogRows() {
  let raw;
  try {
    raw = await readFile(path.join(root, "public/library/pieces/index.json"), "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    throw Error("Missing public/library/pieces/index.json. Use the full Mazat folder with its matching public/library for fitted assets.");
  }
  return wardrobeCatalog(JSON.parse(raw));
}

export const normalize = text => text.toLowerCase().replace(/[-_\s]+/g, " ").trim();

const accessoryNames = {
  "AccessoryArm-Orbit": ["wristwatch", "wrist watch"],
  "AccessoryArm-Velocity": ["detached sleeves", "arm sleeves"],
  "AccessoryArm-Kite": ["detached sleeves", "flared sleeves"],
  "AccessoryWaist-Jacket": ["tied jacket", "waist jacket", "jacket tied at waist", "jacket tied around waist"],
  "AccessoryWaist-Transit": ["hip pouch", "waist pouch", "belt bag"],
  "AccessoryWaist-Orbit": ["waist chain"],
  "AccessoryCharm-Star": ["waist charm", "star charm"],
  "AccessoryCharm-Token": ["waist charm", "key tag"],
  "AccessoryCharm-Fox": ["waist charm"],
};

// Both agent searches share the editor's normalized slots, labels, finishes
// and body filters, including pieces with legacy filenames.
export function matchingRows(entries, { slot = "", body, query = "" }) {
  const needle = normalize(query);
  const category = Object.entries(clothes).find(([, label]) => normalize(label) === normalize(slot))?.[0] ?? slot;
  const ranked = [];
  for (const x of entries) {
    if (x.hidden || (category && x.slot.toLowerCase() !== category.toLowerCase()) || !fits(x, body)) continue;
    const labels = x.parts
      ? [labelFor(x, body), garmentName(x)]
      : [hairStyle(x).label, hairStyle(x).group, x.label];
    const score = x.id.toLowerCase() === query.toLowerCase() ? 0
      : labels.some(name => name && normalize(name).includes(needle)) || accessoryNames[x.id]?.includes(needle) ? 1
      : normalize(x.id).includes(needle) ? 2
      : x.parts && surfaces(x).some(m => normalize(m.label).includes(needle)) ? 3
      : null;
    if (score !== null) ranked.push({ x, score });
  }
  ranked.sort((a, b) => a.score - b.score || hairStyle(a.x).order - hairStyle(b.x).order);
  const seen = new Set();
  return ranked.map(r => r.x).filter((x) => {
    const id = x.parts ? (x.family ?? x.id) : hairChoice(x).ids[0];
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export async function listPieces({ slot = "", body, query = "", offset = 0, compact = false } = {}) {
  const entries = await catalogRows();
  entries.push({ id: bald, slot: "AllHair", label: bald });
  const found = matchingRows(entries, { slot, body, query });
  const page = found.slice(offset, offset + 24);
  return {
    slots: [...new Set(entries.map((x) => x.slot))],
    total: found.length,
    nextOffset: offset + page.length < found.length ? offset + page.length : null,
    ...(found.length ? {} : { hint: "Try one broader search term or browse the slot without a query. Check the thumbnail before choosing a nearby cut." }),
    items: page.map((x) => ({
      id: x.id,
      label: x.parts ? labelFor(x, body) : hairStyle(x).label,
      slot: x.slot,
      ...(compact
        ? { ...(x.parts && { finish: finishLabel(x, body) }) }
        : x.parts
        ? {
            fit: fitFor(x),
            ...(canSeparate(x.slot, x.id) && { sides: ["left", "right", "both"], defaultSide: defaultSide(x.id) }),
            defaultTints: defaultTints(x),
            materials: surfaces(x),
            dyes: dyeOptions(x),
            patterns: printCuts.includes(x.id) ? Object.keys(prints) : undefined,
            finishes: finishes(entries, x, body).map((r) => ({
              id: r.id,
              label: finishLabel(r, body),
              preview: preview(r.id, body),
              dyes: dyeOptions(r),
              materials: surfaces(r),
            })),
          }
        : {
            group: hairStyle(x).group,
            aliases: hairStyle(x).ids.filter((id) => id !== x.id),
          }),
      field: x.parts ? "wear" : "locks",
      preview: preview(x.id, body),
    })),
  };
}

export function pieceArgs(args) {
  const options = { compact: true };
  if (args[0] && !args[0].startsWith("--")) options.query = args.shift();
  while (args.length) {
    const flag = args.shift();
    if (flag === "--details") {
      options.compact = false;
      continue;
    }
    if (!["--slot", "--body", "--offset"].includes(flag) || !args[0] || args[0].startsWith("--"))
      throw Error("Use --pieces [query] [--slot Tops] [--body Male|Female] [--offset 24] [--details]");
    options[flag.slice(2)] = args.shift();
  }
  if (options.body && !["Male", "Female"].includes(options.body)) throw Error("Choose Male or Female.");
  if (options.offset !== undefined) {
    options.offset = Number(options.offset);
    if (!Number.isSafeInteger(options.offset) || options.offset < 0) throw Error("Use a non-negative integer offset.");
  }
  return options;
}
