import { salon } from "./comb.mjs";
import { polish } from "./finish.mjs";
import { bob } from "./bob.mjs";

import { fringe } from "./fringe.mjs";
import { coronet } from "./coronet.mjs";
import { sweep } from "./sweep.mjs";
const designers = { bob, fringe, coronet, sweep };
export const ranges = {
  bob: { swing: [0, 1, 0.83], fringe: [0, 1, 0.81], length: [-10, 18, 0] },
  fringe: { width: [0.7, 1.1, 1], step: [0.42, 1.34, 1], length: [-40, 30, 0] },
  coronet: { roll: [0.75, 1.18, 1], weave: [0.75, 1.1, 1], sweep: [0, 1, 0.85] },
  sweep: { lift: [0, 1, 0.91], wing: [0.42, 1.2, 1], slope: [0.68, 1.14, 1] },
};
export function draft(name, edit = {}) {
  if (!Object.hasOwn(designers, name)) throw Error("Unknown studio design " + name);
  const limits = ranges[name];
  const params = Object.fromEntries(Object.entries(limits).map(([k, a]) => [k, a[2]]));
  for (const [k, v] of Object.entries(edit)) {
    if (!Object.hasOwn(limits, k) || !Number.isFinite(v) || v < limits[k][0] || v > limits[k][1])
      throw Error("Invalid " + name + " control " + k);
    params[k] = v;
  }
  const h = salon(name);
  const draw = designers[name](h, params);
  return {
    h,
    draw,
    recipe: { base: "study-02", finish: name, floor: name === "fringe" ? 1007 : 1391, ...params },
  };
}
export function style(name, edit = {}, tier = 1) {
  const { h, draw, recipe } = draft(name, edit);
  return polish(h, recipe, draw, tier);
}
