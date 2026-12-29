// One silent movie contains all three passes. Cropping it to the selected
// column gives an exact frame match on a phone, including during scrubbing.
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, renameSync } from "node:fs";
import { resolve } from "node:path";
import assert from "node:assert/strict";
import { freezes } from "../stack/freezes.mjs";
import { shots } from "../stack/camera.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { stage, folder } from "../render.mjs";
import { samples, planes, study, args, cel, joined } from "./round.mjs";

const width = 640,
  height = 720,
  fps = 30;
let frames = 4 * fps;
const temp = resolve(folder, cel ? study + "-takes" : planes ? "plane-takes" : "light-takes"),
  target = resolve(folder, study, "motion");
assert.ok(lockStudy && args.every((x) => cuts.includes(x) || x === "--proof"));
for (const dir of [temp, target]) mkdirSync(dir, { recursive: true });
const portrait = {
  shag: [1.676, -0.025, 0.433],
  layers: [1.444, -0.025, 0.392],
  curve: [1.414, -0.024, 0.37],
  tails: [1.433, -0.036, 0.43],
};
let angles = Array.from({ length: frames }, (_, i) => {
  const t = i / fps,
    phase = (Math.PI * 2 * i) / frames;
  return {
    mode: "head",
    az: -18 * Math.sin(phase),
    pitch: 2 + 5.5 * (1 - Math.cos(phase)),
    file: "png",
    time: t,
    step: i ? 1 / fps : 0,
  };
});
const chosen = cuts.filter((x) => args.includes(x));
const keyframes = angles.filter((_, i) => i % 10 === 0);
const opts = ["-nostdin", "-loglevel", "error", "-y", "-hide_banner"];
const runEncoder = (args) =>
  spawn("ffmpeg", [...opts, ...args], { stdio: ["pipe", "ignore", "inherit"], windowsHide: true });
async function render(run, id) {
  const file = resolve(temp, id + ".mp4");
  if (!joined) await run("load", { id, width, height, ss: 2 });
  const encoder = runEncoder([
    "-f",
    "image2pipe",
    "-vcodec",
    "png",
    "-framerate",
    String(fps),
    "-i",
    "pipe:0",
    "-an",
    "-c:v",
    "libx264",
    "-threads",
    "4",
    "-crf",
    "0",
    "-preset",
    "ultrafast",
    "-pix_fmt",
    "yuv444p",
    file,
  ]);
  const done = once(encoder, "exit");
  let peak = 0;
  try {
    for (const [i, v] of angles.entries()) {
      if (joined && v.i === 0) {
        await run("load", { id, width, height, ss: 2 });
        if (v.clip) await run("cue", { clip: v.clip });
      }
      const frame = await run(v.clip ? "stepClip" : "frame", v);
      if (i % 10 === 0) {
        const { peak: motion } = await run("displacement");
        peak = Math.max(peak, motion);
      }
      if (!encoder.stdin.write(Buffer.from(frame, "base64"))) await once(encoder.stdin, "drain");
    }
  } finally {
    encoder.stdin.end();
  }
  assert.equal((await done)[0], 0, "Frame encoding failed");
  assert.ok(peak > 0.01, "Missing hair motion");
  return { file, peak };
}
await stage(async (run) => {
  for (const cut of chosen.length ? chosen : cuts) {
    if (joined) {
      angles = shots(cut);
      frames = angles.length;
    } else for (const view of angles) view.focus = portrait[cut];
    for (const version of planes ? samples : [samples.at(-1)]) {
      const id = version + "-" + cut + "-inlay";
      await run("load", { id, width, height, ss: 1 });
      const check = [];
      if (joined) {
        for (const clip of new Set(angles.map((s) => s.clip))) {
          const views = angles.filter((s) => s.clip === clip);
          await run("load", { id, width, height, ss: 1 });
          const result = await run(clip ? "clipBounds" : "measure", { views, stride: 1 });
          check.push(...result);
          const peak = Math.max(...result.map((b) => b[3]));
          console.log(
            id,
            clip,
            "top",
            peak,
            result.findIndex((b) => b[3] === peak),
          );
          if (args.includes("--proof")) {
            const v = views[views[0].scene.frame];
            await run("load", { id, width: 384, height: 432, ss: 1 });
            await run("motionBasis", { clip, frames: [v.i] });
            const { writeFileSync } = await import("node:fs");
            writeFileSync(
              resolve(temp, id + "-" + v.scene.id + ".png"),
              Buffer.from(await run("frame", { ...v, time: 1, step: 0 }), "base64"),
            );
          }
        }
      } else check.push(...(await run("measure", { views: angles, stride: 1 })));
      const top = Math.max(...check.map((b) => b[3]));
      console.log(id, "closest to top", (0.5 * (1 - top) * 100).toFixed(1) + "%");
      if (joined && args.includes("--proof")) continue;
      if (args.includes("--proof")) {
        await run("load", { id, width: 236, height: 266, ss: 2 });
        const proof = await run("proof", { views: keyframes, cols: 4 });
        const { writeFileSync } = await import("node:fs");
        writeFileSync(
          resolve(temp, (planes ? version + "-" : "") + cut + ".png"),
          Buffer.from(proof, "base64"),
        );
      } else assert.ok(top < 0.95, "Reframe top of " + id);
    }
    if (args.includes("--proof")) continue;
    const clips = [];
    for (const kind of samples) clips.push(await render(run, [kind, cut, "inlay"].join("-")));
    if (!planes)
      assert.ok(
        clips.every((c) => Math.abs(c.peak - clips[0].peak) < 1e-5),
        "The clips cannot share a pose",
      );
    if (cel && !joined)
      assert.ok(Math.abs(clips[1].peak - clips[2].peak) < 1e-5, "The paint pass changed the motion");
    const strip = resolve(temp, cut + ".mp4");
    execFileSync(
      "ffmpeg",
      [
        ...opts,
        ...clips.flatMap((c) => ["-i", c.file]),
        "-filter_complex",
        "hstack=inputs=3,format=yuv420p",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-threads",
        "6",
        "-crf",
        "14",
        "-g",
        "15",
        "-movflags",
        "+faststart",
        strip,
      ],
      { windowsHide: true },
    );
    const meta = JSON.parse(
      execFileSync("ffprobe", ["-v", "error", "-of", "json", "-show_streams", strip], { windowsHide: true }),
    );
    assert.equal(meta.streams.length, 1);
    const stream = meta.streams[0];
    assert.equal(stream.codec_name, "h264");
    assert.equal(stream.width, 3 * width);
    assert.equal(stream.height, height);
    assert.equal(+stream.nb_frames, frames);
    assert.ok(Math.abs(+stream.duration - frames / fps) < 0.00001);
    renameSync(strip, resolve(target, cut + ".mp4"));
    if (joined)
      freezes(
        cut,
        clips.map((c) => c.file),
      );
    console.log(cut, frames, "synced frames", clips.map((c) => c.peak.toFixed(3)).join(" / "), "mm sample");
  }
});
