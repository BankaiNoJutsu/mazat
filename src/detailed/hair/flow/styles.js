import { Hair } from "./shape.js";
import { pigment } from "../base/ink.js";
import { updo } from "./updo.js";
import { waves } from "./waves.js";
import { lineUp } from "./close.js";
import { nape } from "./nape.js";
export const ids = [
  "Ella",
  "AllHair-9d94523aea539770",
  "AllHair-6663486c46780d87",
  "AllHair-7bd28acb70063242",
  "AllHair-99d0f2bc1a95ccf2",
];
export const bun = ids[1];
const guides = new Map();
export function updoGuide(locks) {
  const i = ids.indexOf(locks.AllHair);
  if (i === -1) return null;
  const flow = i === 0 ? "waves" : "twist";
  const key = flow;
  if (!guides.has(key)) {
    const hair = new Hair(flow);
    if (i === 0) {
      waves(hair);
      lineUp(hair);
      nape(hair);
    } else updo(hair);
    guides.set(key, hair.finish());
  }
  const guide = guides.get(key);
  // The two cuts share their authored guides across skinning and outfit
  // changes. Poses never write back to those arrays.
  return { ...guide, guide, pos: guide.pos.slice(), normal: guide.normal.slice(), uv: guide.uv.slice() };
}
const srgb = (v) => (v <= 10 ? v / 3294.6 : ((v / 255 + 0.055) / 1.055) ** 2.4);
export function lookSettings(color) {
  const { main, t, edge } = pigment(color);
  return {
    outlineWidthFactor: 0.00093,
    outlineColorFactor: main.map((v, j) => srgb(Math.max(4, edge[j] * 0.78))),
    shadeColorFactor: [0.659 + 0.078 * t, 0.655 + 0.077 * t, 0.758 + 0.056 * t],
  };
}
