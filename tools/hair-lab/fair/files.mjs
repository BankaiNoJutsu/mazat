import { resolve } from "node:path";
import { folder } from "../render.mjs";
export const versions = ["smooth", "form", "shape"];
export const dir = resolve(folder, "fair");
export const initial = (key) => (key === "tails" ? "crest" : "joined");
export const file = (ver, key, tone) => resolve(folder, "vrm", [ver, key, tone].join("-") + ".vrm");
export const select = (values, args, otherwise = values) =>
  values.some((v) => args.includes(v)) ? values.filter((v) => args.includes(v)) : otherwise;

export const area = {
  shag: ["return", "cheek point", "low temple", "scissor"],
  layers: ["silk curl", "silk slip", "inner turn", "temple curl"],
  curve: ["cheek crescent", "cheek quill", "short return", "temple bevel"],
  tails: ["cheek wing", "cheek feather", "side bend", "high petal"],
};
