export * from "./base/catalog.js";
import { catalog } from "./base/catalog.js";
// Indices are stable artwork identifiers, independent of gallery sorting.
const cuts = catalog.filter((c) => !c.alt);
export const number = (c) => cuts.findIndex((x) => x.id === c.parent);
