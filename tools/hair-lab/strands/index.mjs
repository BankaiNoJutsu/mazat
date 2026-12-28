import { curve } from "./curve.mjs";
import { shag } from "./shag.mjs";
import { layers } from "./layers.mjs";
import { tails } from "./tails.mjs";

export const workshop = { curve, shag, layers, tails };
export const settings = {
  curve: { tuck: [0, 1, 0.88], scallop: [0, 1, 0.78], length: [-12, 23, 0] },
  shag: { sweep: [0, 1, 0.82], turn: [0.08, 1, 0.87], trail: [-12, 17, 0] },
  layers: { swoop: [0.16, 1, 0.87], curl: [0.17, 1, 0.88], flare: [0.3, 1.03, 0.96] },
  tails: { lift: [-31, 9, 0], arc: [0.12, 1.11, 0.91], kick: [0, 1, 0.78] },
};
export const cuffs = { curve: 1402, shag: 1417, layers: 997, tails: 1000 };
export const newCut = (name) => Object.hasOwn(workshop, name);
