import catalog from "../cuts.json" with { type: "json" };
export { catalog };
export const defaultScalp = "Base-Default";
export const all = new Map(catalog.map((x) => [x.id, x]));
export const byId = (id) => {
  const x = all.get(id);
  if (!x) throw Error("Unknown full hairstyle " + id);
  return x;
};
export { current as raw } from "./bridge/source.js";
