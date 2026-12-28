import { angles } from "../render.mjs";
import { catalog } from "../cases.mjs";
import { resolve } from "node:path";
import { dir } from "./export.mjs";
import { readFileSync } from "node:fs";

export const editions = ["stock", "auto", "mixed"];
export const art = resolve(dir, "images");
export const maps = resolve(dir, "ids");
export const solo = resolve(dir, "locks");
export const data = (key, v = "mixed") => JSON.parse(readFileSync(resolve(dir, v + "-" + key + ".json")));
export const viewSizes = { portrait: [896, 1008], close: [720, 810] };
export const fringeAngles = [-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75, 0];
export const soloAngles = [-76, -35, 0, 35, 76];
export const frames = (key) => {
  const isMan = catalog[key].male;
  const y = isMan ? 1.689 : 1.447;
  const span = (key === "hime" ? 0.241 : key === "side" ? 0.253 : 0.261) * (isMan ? 1.12 : 1);
  return [
    ...angles,
    ...fringeAngles.map((az, i) => ({
      az,
      pitch: i === fringeAngles.length - 1 ? 38 : 2,
      focus: [y, i === fringeAngles.length - 1 ? 0.049 : 0.057, span],
    })),
  ];
};
export function groups(rows) {
  const tools = [{ id: "all", title: "All locks", zone: "all", az: 21, ids: rows.map((_, i) => i) }];
  for (const zone of ["fringe", "cheek", "crest", "back", "nape", "tail"]) {
    const ids = rows.flatMap((r, i) => (r.zone === zone ? [i] : []));
    if (!ids.length) continue;
    const az = { fringe: 0, cheek: 0, crest: 5, back: 180, nape: 180, tail: 141 }[zone];
    tools.push({ id: zone, zone, az, ids });
  }
  return tools;
}
