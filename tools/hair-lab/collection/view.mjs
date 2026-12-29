import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { catalog } from "./list.mjs";
import { folder, plates } from "../render.mjs";
const fov = Math.tan((19 * Math.PI) / 360);
export const modes = ["head", "full", "fringe", "detail", "match"];
export const views = {
  head: Array.from({ length: 24 }, (_, i) => [i * 15, 1]),
  full: Array.from({ length: 24 }, (_, i) => [i * 15, 1]),
  fringe: [
    [-75, 1],
    [-60, 1],
    [-45, 1],
    [-30, 1],
    [-15, 1],
    [0, 1],
    [15, 1],
    [30, 1],
    [45, 1],
    [60, 1],
    [75, 1],
    [0, 36],
  ],
  detail: [
    [0, 55],
    [180, 86],
    [180, 40],
    [180, -29],
    [45, -19],
    [315, -19],
  ],
  match: plates,
};
export function frame(key) {
  const man = catalog[key].male;
  const shift = man ? 0.1196 - 0.04997 * 1.12 : 0;
  const ratio = man ? 1.12 : 1;
  const y0 = shift + 1.427 * ratio;
  const buffers = ["stock", "mixed"]
    .map((v) => resolve(folder, "vrm", v + "-" + key + "-honey.vrm"))
    .filter(existsSync);
  const bounds = buffers.map((file) => {
    const b = readFileSync(file);
    const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
    const p = g.nodes.find((n) => n.name === "Hair" && n.mesh != null);
    return g.accessors[g.meshes[p.mesh].primitives[0].attributes.POSITION];
  });
  const hi = Math.max(...bounds.map((b) => b.max[1]));
  const lo = Math.min(shift + 1.232 * ratio, ...bounds.map((b) => b.min[1] - 0.031 * ratio));
  const yFull = (lo + hi + 0.023 * ratio) / 2;
  const zFull = Math.min(-0.026, ...bounds.map(({ max, min }) => ((min[2] + max[2]) / 2) * 0.81));
  const top = hi - y0;
  const head = [
    y0 + Math.max(0, top - 0.138 * ratio) * 0.52,
    -0.029 * ratio,
    Math.max(0.359 * ratio, 0.238 * ratio + top * 0.91),
  ];
  const crown = [shift + 1.46 * ratio, -0.043 * ratio, 0.391 * ratio];
  const fringe = [shift + 1.452 * ratio, 0.052 * ratio, 0.258 * ratio];
  const nape = [shift + 1.369 * ratio, -0.067 * ratio, 0.351 * ratio];
  const full = [yFull, zFull, Math.max(0.421 * ratio, (hi - lo + 0.044 * ratio) * 1.074)];
  // Both sides of a comparison share the maximum required span.
  const list = () =>
    Object.fromEntries(
      Object.entries(views).map(([mode, entries]) => [
        mode,
        entries.map(([az, pitch], i) => {
          const focus =
            (mode === "match" && i === 5) || (mode === "detail" && i === 1) || (mode === "detail" && i === 2)
              ? crown
              : mode === "detail" && i === 3
                ? nape
                : mode === "full"
                  ? full
                  : mode === "fringe"
                    ? fringe
                    : head;
          return { az, pitch, focus };
        }),
      ]),
    );
  return { modes: list(), head, full, fringe, nape, crown };
}
export async function align(run, key, versions = ["stock", "mixed"]) {
  const cam = frame(key);
  for (const v of versions) {
    if (!existsSync(resolve(folder, "vrm", v + "-" + key + "-honey.vrm"))) continue;
    await run("load", { id: v + "-" + key + "-honey", width: 240, height: 270, ss: 1 });
    for (let i = 0; i < 3; i++) {
      const ranges = await run("measure", { views: cam.modes.full, stride: 1 });
      const peak = Math.max(...ranges.flat().map(Math.abs));
      if (peak < 0.943) break;
      cam.full[2] *= peak / 0.93;
      if (i === 2) throw Error("Cannot frame " + key);
    }
  }
  return cam.modes;
}
export const proofViews = (m) => [
  m.head[0],
  m.head[3],
  m.head[6],
  m.head[9],
  m.head[12],
  m.head[15],
  m.head[18],
  m.head[21],
  m.detail[1],
  m.detail[3],
  m.full[2],
  m.full[13],
];
