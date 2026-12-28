// Keep the earlier finish review reproducible and its files read-only
// when using the same viewer for a geometry comparison.
import { samples as finishes } from "./export.mjs";
export const cel = process.argv.includes("--cel");
export const planes = cel || process.argv.includes("--planes");
if (cel && process.argv.includes("--planes")) throw Error("Select only one gallery");
export const args = process.argv.slice(2).filter((x) => !["--planes", "--cel"].includes(x));
export const study = cel ? "cel" : planes ? "planes" : "finish";
export const samples = cel ? ["stock", "planes", "cel"] : planes ? ["stock", "matte", "planes"] : finishes;
export const labels = cel
  ? ["Current", "Lab 04", "Cel"]
  : planes
    ? ["Current", "Matte", "Lab 04"]
    : ["Lab 03", "Matte", "Satin"];
export const title = cel ? "Hair Lab 05" : planes ? "Hair Lab 04" : "Hair finishes";
export const code = cel ? "cel-05" : planes ? "planes-04" : "finish-03";
