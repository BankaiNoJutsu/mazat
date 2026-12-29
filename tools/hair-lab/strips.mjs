// Crop one H.264 strip on the device. All three clips always share one
// presentation timestamp. Use lossless intermediates for exact paused frames.
import { createHash } from "node:crypto";
import { once } from "node:events";
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync, spawn } from "node:child_process";
import assert from "node:assert/strict";
import { stage, save, folder } from "./render.mjs";
const file = (ver, key, tone) => resolve(folder, "vrm", [ver, key, tone].join("-") + ".vrm");
export async function renderStrips({ args, dir, keys, camera, editions, stills = true }) {
  const source = resolve(dir, "lanes"),
    dest = resolve(dir, "motion");
  const width = 608,
    height = 684;
  for (const path of [source, dest]) mkdirSync(path, { recursive: true });
  const opts = ["-nostdin", "-hide_banner", "-loglevel", "error", "-y"];
  async function lane(run, key, version, views) {
    const id = [version, key, "honey"].join("-");
    const path = resolve(source, id + ".mp4"),
      label = path + ".txt";
    const hash = createHash("sha256")
      .update(readFileSync(file(version, key, "honey")))
      .update(JSON.stringify({ views, width, height }))
      .digest("hex");
    const proof = args.includes("--proof");
    if (
      !proof &&
      args.includes("--reuse") &&
      existsSync(path) &&
      existsSync(label) &&
      readFileSync(label, "utf8") === hash
    )
      return path;
    const encoder =
      !proof &&
      spawn(
        "ffmpeg",
        [
          ...opts,
          "-f",
          "image2pipe",
          "-vcodec",
          "png",
          "-framerate",
          "30",
          "-i",
          "pipe:0",
          "-an",
          "-c:v",
          "libx264",
          "-threads",
          "3",
          "-crf",
          "0",
          "-preset",
          "ultrafast",
          "-pix_fmt",
          "yuv444p",
          path,
        ],
        { stdio: ["pipe", "ignore", "inherit"], windowsHide: true },
      );
    const done = encoder && once(encoder, "exit");
    try {
      for (const v of views) {
        if (!v.i) {
          await run("load", { id, width, height, ss: 2 });
          if (v.clip) await run("cue", { clip: v.clip });
        }
        const frame = await run(v.clip ? "stepClip" : "frame", v);
        if (proof) {
          if (v.i === v.scene.frame || v.i % 12 === 0 || v.i === v.scene.count - 1)
            save(resolve(source, id + "-" + v.scene.id + "-" + v.i + ".png"), frame);
        } else if (!encoder.stdin.write(Buffer.from(frame, "base64"))) await once(encoder.stdin, "drain");
      }
    } finally {
      if (encoder) encoder.stdin.end();
    }
    if (!proof) {
      assert.equal((await done)[0], 0, "Lane did not encode");
      writeFileSync(label, hash);
    }
    console.log(id, views.length, "frames");
    return path;
  }

  await stage(async (run) => {
    for (const key of keys) {
      const views = camera(key),
        lanes = [];
      for (const version of args.includes("--proof") ? [editions(key).at(-1)] : editions(key))
        lanes.push(await lane(run, key, version, views));
      if (args.includes("--proof")) continue;
      const names = lanes.flatMap((file) => ["-i", file]);
      const stack = [
        ...opts,
        ...names,
        "-filter_complex",
        "hstack=inputs=" + lanes.length + ":shortest=1,format=yuv420p",
        "-an",
      ];
      const out = resolve(dest, key + ".mp4");
      execFileSync(
        "ffmpeg",
        [
          ...stack,
          "-c:v",
          "libx264",
          "-preset",
          "medium",
          "-threads",
          "5",
          "-crf",
          "16",
          "-g",
          "12",
          "-movflags",
          "+faststart",
          out,
        ],
        { windowsHide: true },
      );
      assert.ok(statSync(out).size < 24e6);
      if(!stills) {console.log(key,"video",statSync(out).size);continue;}
      execFileSync(
        "ffmpeg",
        [
          ...stack,
          "-c:v",
          "libwebp",
          "-quality",
          "93",
          "-compression_level",
          "2",
          "-fps_mode",
          "passthrough",
          "-start_number",
          "0",
          resolve(dest, key + "-%d.webp"),
        ],
        { windowsHide: true },
      );
      for (let i = 0; i < views.length; i++)
        assert.ok(statSync(resolve(dest, key + "-" + i + ".webp")).size > 100);
      console.log(key, "video", statSync(out).size);
    }
  });
}
