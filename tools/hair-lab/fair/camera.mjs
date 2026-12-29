// Share the exact shot definitions with the feedback picker. A close-up
// always uses the same set of original vertices, even on a revised mesh.
import assert from "node:assert/strict";
import { shots } from "../stack/camera.mjs";
import { area, initial } from "./files.mjs";

export function sections(h, names) {
  return names.map((name) => {
    const stroke = h.strokes.get(name + " 1");
    const { m, n, back } = stroke.section.el;
    const width = 6 * (m + back),
      start = stroke.start;
    const end = start + width * n;
    assert.ok(end <= h.faces.length);
    return { start, end, visible: start + width * Math.floor(n * 0.36) };
  });
}

export async function aimAtLocks(run, key, h, angles) {
  const indices = h.faces.length;
  const range = sections(h, area[key]);
  await run("load", { id: initial(key) + "-" + key + "-honey", width: 800, height: 900, ss: 1 });
  const points = [];
  for (const { visible: start, end } of range)
    points.push(...(await run("inspectSection", { indices, start, end })));
  const cameras = [];
  for (const az of angles)
    cameras.push(await run("frameSection", { points, az, pitch: 4, pad: key === "layers" ? 1.19 : 1.31 }));
  return cameras;
}

export const camera = (key) =>
  shots(key).map((v) => {
    const { id } = v.scene;
    const scale = key === "shag" ? 1.139 : 1;
    const long = key === "layers";
    const pitch = id === "turn" ? v.pitch : id === "kick" ? -5 : id === "punch" ? -2 : 4;
    const span = scale * (long ? 0.454 : 0.379) * (id === "turn" ? 1 : 1.113);
    const offset = long ? -0.041 : 0;
    const base = [0, 0, 0];
    // Recover tracked head center, then frame the cheek of the new proof.
    base[0] = v.focus[0] + v.scene.drop + offset;
    base[1] = v.focus[1] + v.scene.back + 0.032;
    base[2] = span;
    const yaw = id === "turn" ? v.az - v.scene.az + 31 : id === "kick" ? -16 : id === "punch" ? 47 : 68;
    return { ...v, focus: base, pitch, az: yaw };
  });
