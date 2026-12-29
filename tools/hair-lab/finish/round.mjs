// Reuse the earlier review UI while keeping each set of files and notes separate.
import { samples as finishes } from "./export.mjs";
const modes = ["joined", "layer", "cel", "planes"];
const flags = modes.filter((k) => process.argv.includes("--" + k));
if (flags.length > 1) throw Error("Select only one gallery");
export const args = process.argv.slice(2).filter((k) => !flags.includes(k.slice(2)) || !k.startsWith("--"));
export const study = flags[0] ?? "finish";
export const joined = study === "joined";
export const layer = joined || study === "layer";
export const cel = layer || study === "cel";
export const planes = cel || study === "planes";
const rounds = {
  joined: [["stock", "layer", "joined"], ["Current", "Lab 06", "Lab 07"], "Hair Lab 07", "joined-07"],
  layer: [["stock", "cel", "layer"], ["Current", "Lab 05", "Layered"], "Hair Lab 06", "layer-06"],
  cel: [["stock", "planes", "cel"], ["Current", "Lab 04", "Cel"], "Hair Lab 05", "cel-05"],
  planes: [["stock", "matte", "planes"], ["Current", "Matte", "Lab 04"], "Hair Lab 04", "planes-04"],
  finish: [finishes, ["Lab 03", "Matte", "Satin"], "Hair finishes", "finish-03"],
};
export const [samples, labels, title, code] = rounds[study];
