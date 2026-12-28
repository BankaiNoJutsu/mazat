// Compare the same neighbouring locks at three angles. Keep the pose,
// camera and paint. Reveal the supporting piece in the final pass.
import { readFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { cuts, lockStudy } from "../cases.mjs";
import { stage, save, folder } from "../render.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
import { mesh } from "../finish/export.mjs";
import { cut } from "../planes/design.mjs";
const selection = {
  curve: {
    upper: ["cheek crescent 1", "cheek quill 1", "temple bevel 1"],
    lower: ["short return 1"],
    angles: [46, 17, 76],
    pad: 1.076,
  },
  shag: {
    upper: ["nape diagonal"],
    lower: ["low keel", "chop 1 0", "chop -1 0"],
    angles: [180, 149, 210],
    pad: 1.176,
  },
  layers: {
    upper: ["left sweep", "silver lip"],
    lower: ["wing near brow", "line of part"],
    angles: [-14, -45, 13],
    pad: 1.093,
  },
  tails: {
    upper: ["cheek wing 1", "cheek feather 1"],
    lower: ["side bend 1"],
    angles: [39, 9, 70],
    pad: 1.142,
  },
};
assert.ok(lockStudy, "Set study 03");
const test = process.argv.find((v) => v.startsWith("--trial="))?.slice(8);
const joined = process.argv.includes("--joined");
if (joined)
  Object.assign(selection, {
    shag: {
      upper: ["wing 1"],
      lower: ["lower wing 1", "chop 1 3", "outer leaf 1 2"],
      angles: [83, 55, 106],
      pad: 1.094,
    },
    layers: { upper: ["inner turn 1"], lower: ["outer fall 1", "train 8"], angles: [75, 52, 99], pad: 1.127 },
    tails: { upper: ["ribbon reprise 1"], lower: ["ribbon arc 3 1"], angles: [136, 161, 111], pad: 1.115 },
  });
const variants = test ? [test] : joined ? ["layer", "joined"] : ["cel", "layer"];
const dest = resolve(folder, test ? "stack/peel" : joined ? "joined/method" : "layer/method");
mkdirSync(dest, { recursive: true });
await stage(async (run) => {
  for (const key of cuts) {
    const { upper, lower, angles, pad } = selection[key];
    const { h } = cut(key);
    // Some parts are supporting sheets and do not have a sculpt handle.
    const range = (name) => {
      const p = h.parts.find((p) => p.name === name);
      if (!p) throw Error("Unknown layer " + name);
      const start = p.start / 3,
        end = start + (p.stride * p.length) / 3;
      const a = h.faces.findIndex((i) => i >= start && i < end),
        b = h.faces.findLastIndex((i) => i >= start && i < end) + 1;
      assert.ok(
        a >= 0 && b > a && !(a % 3) && !(b % 3) && h.faces.slice(a, b).every((i) => i >= start && i < end),
      );
      return [a, b];
    };
    const under = lower.map(range),
      all = upper
        .map(range)
        .concat(under)
        .sort((a, b) => a[0] - b[0]);
    const indices = h.faces.length,
      cameras = [];
    for (const version of variants) {
      const id = version + "-" + key + "-honey";
      const asset = readAvatar(readFileSync(resolve(folder, "vrm", id + ".vrm")));
      const ix = stream(asset, mesh(asset.doc).indices);
      assert.ok(ix.length === indices && ix.every((x, i) => x === h.faces[i]));
      await run("load", { id, width: 768, height: 864, ss: 2 });
      if (!cameras.length) {
        const points = [];
        for (const [start, end] of all)
          points.push(...(await run("inspectSection", { indices, start, end })));
        for (const az of angles) cameras.push(await run("frameSection", { points, az, pitch: 3, pad }));
      }
      for (const [mode, parts] of [
        ["context", null],
        ["join", all],
        ["piece", under],
      ]) {
        if (parts) await run("peel", { indices, parts });
        for (const [i, camera] of cameras.entries())
          save(
            resolve(dest, ["lock", key, version, mode, i].join("-") + ".webp"),
            await run("frame", camera),
          );
      }
      console.log("Checked exposed and covered surfaces", id);
    }
  }
});
