// Paired original accessories. Follows the field kit's skinned mesh format,
// the utility armband's profile, and the racing set's three fabric channels.
// From a checkout, run the optional SVG install described in limb-art.mjs.
// node tools/bake-limb-accessories.mjs --stage builds under exports/.
// Without --stage it compares generated files against the installed library.
import fs from "node:fs";
import { accessoryBake } from "./accessory-bake.mjs";
import { loadRig } from "../src/rig.js";
import { limbMesh, limbRig } from "./limb-mesh.mjs";
import { atlas, paint } from "./limb-art.mjs";
import { velocity, tempo, orbit, kite, regent, beacon, aegis, relay, drop, aster, pulse } from "./limb-designs.mjs";

const items = [
  ["AccessoryArm-Velocity", "Racing sleeves", velocity,
    ["#292a39", "#f69720", "#f9eee0"], ["Cool", "Sporty", "Streetwear", "Neutral"]],
  ["AccessoryArm-Tempo", "Athletic wrist wraps", tempo,
    ["#eee5d9", "#364054", "#f86644"], ["Rugged", "Sporty", "Neutral"]],
  ["AccessoryArm-Orbit", "Chronograph watch", orbit,
    ["#26374b", "#b2c5cb", "#39deb8"], ["Cool", "Sporty", "Futuristic", "Neutral", "Detailed"]],
  ["AccessoryArm-Kite", "Bell sleeves", kite,
    ["#383150", "#fff3df", "#edae53"], ["Elegant", "Fantasy", "Traditional", "Feminine", "Statement"]],
  ["AccessoryBand-Regent", "Filigree armlet", regent,
    ["#d69a4b", "#402c48", "#38cebf"], ["Elegant", "Fantasy", "Feminine", "Detailed"]],
  ["AccessoryBand-Beacon", "Utility armband", beacon,
    ["#2e3042", "#f67238", "#e2ecf6"], ["Cool", "Streetwear", "Workwear", "Neutral", "Detailed"]],
  ["AccessoryShoulder-Aegis", "Segmented pauldrons", aegis,
    ["#384459", "#b0c3ce", "#42d9d3"], ["Cool", "Futuristic", "Fantasy", "Neutral", "Statement"]],
  ["AccessoryLeg-Relay", "Angled thigh harness", relay,
    ["#303043", "#f58b24", "#b1b9c8"], ["Cool", "Edgy", "Streetwear", "Neutral"]],
  ["AccessoryLeg-Drop", "Thigh utility pouch", drop,
    ["#37415a", "#282734", "#eba442"], ["Rugged", "Tactical", "Streetwear", "Neutral", "Detailed"]],
  ["AccessoryLeg-Aster", "Ribbon garter", aster,
    ["#472d4f", "#c98cae", "#f7c170"], ["Cute", "Elegant", "Fantasy", "Feminine", "Detailed"]],
  ["AccessoryLeg-Pulse", "Streamlined shin guards", pulse,
    ["#25283b", "#f2e7d3", "#d9573c"], ["Cool", "Sporty", "Futuristic", "Neutral"]],
];
const load = (file) => new Uint8Array(fs.readFileSync("public/library/" + file));
const lib = JSON.parse(new TextDecoder().decode(load("index.json")));
const rigs = {};
for (const rig of ["Astrid", "Rimor"])
  rigs[rig] = limbRig(await loadRig(lib, load, rig), rig === "Rimor");
const { emit, finish } = accessoryBake("limb-accessories", lib);
const rows = [], tags = {};
for (const [id, label, design, palette, keywords] of items) {
  const part = { map: id + ".png" };
  const zone = { key: id + ".0", file: "zones/" + part.map };
  const { map, regions } = atlas(design.name, palette);
  emit(part.map, map);
  emit(zone.file, regions);
  for (const [key, rig] of Object.entries(rigs)) {
    const { buffer, ...info } = limbMesh(rig, paint, design);
    const file = id + "-0" + key + ".bin";
    emit(file, buffer);
    part[key] = { file, ...info };
  }
  const dyes = ["primary", "secondary", "tertiary"].map((key, i) =>
    ({ key: zone.key + "." + key, color: palette[i] }));
  rows.push({ id, slot: id.split("-")[0], label, layers: [], mask: [], parts: [part], dyes, zone });
  tags[id] = keywords;
  console.log(id, part.Astrid.n, "vertices", part.Astrid.count / 3, "triangles");
}
finish(rows, tags);
