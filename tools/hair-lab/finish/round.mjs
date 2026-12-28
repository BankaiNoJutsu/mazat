// Keep the earlier finish review reproducible and its files read-only
// when using the same viewer for a geometry comparison.
import { samples as finishes } from "./export.mjs";
export const planes = process.argv.includes("--planes");
export const args = process.argv.slice(2).filter((x) => x !== "--planes");
export const study = planes ? "planes" : "finish";
export const samples = planes ? ["stock", "matte", "planes"] : finishes;
export const labels = planes ? ["Current", "Matte", "Lab 04"] : ["Lab 03", "Matte", "Satin"];
export const title = planes ? "Hair Lab 04" : "Hair finishes";
export const code = planes ? "planes-04" : "finish-03";
