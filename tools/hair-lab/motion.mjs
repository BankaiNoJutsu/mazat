import { longCuts, catalog, controls, cuts, stem } from "./cases.mjs";
import { stage, folder } from "./render.mjs";
import { resolve } from "node:path";
import { mkdirSync, writeFileSync, renameSync } from "node:fs";
import { spawn } from "node:child_process";
import { once } from "node:events";
const dest = resolve(folder, "gallery", "motion");
mkdirSync(dest, { recursive: true });
const args = process.argv.slice(2);
const select = Object.keys(catalog).filter((k) => args.includes(k));
const fps = 30,
  duration = 8,
  count = fps * duration;
const width = 720,
  height = 810;
await stage(async (run) => {
  for (const study of args.includes("--study")
    ? [true]
    : args.includes("--stock")
      ? [false]
      : [false, true]) {
    for (const key of study ? cuts : controls) {
      if (select.length && !select.includes(key)) continue;
      const id = stem(key, study);
      const file = resolve(dest, id + ".mp4"),
        tmp = resolve(folder, id + ".tmp.mp4");
      await run("load", { id, width, height });
      const encoder = spawn(
        "ffmpeg",
        [
          "-nostdin",
          "-hide_banner",
          "-loglevel",
          "error",
          "-y",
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
          "6",
          "-crf",
          "16",
          "-preset",
          "medium",
          "-pix_fmt",
          "yuv420p",
          "-movflags",
          "+faststart",
          tmp,
        ],
        { stdio: ["pipe", "ignore", "inherit"], windowsHide: true },
      );
      const done = once(encoder, "exit");
      let peak = 0,
        fall = 0;
      try {
        for (let i = 0; i < count; i++) {
          const t = i / fps;
          const image = await run("frame", {
            az: 153 + (360 * i) / count,
            pitch: 4 + 6 * Math.cos((t * Math.PI) / 4),
            file: "png",
            time: t % 4,
            step: i ? 1 / fps : 0,
          });
          if (i % 6 === 0) {
            const sample = await run("displacement");
            peak = Math.max(peak, sample.peak);
            fall = Math.max(fall, sample.fall);
          }
          if (!encoder.stdin.write(Buffer.from(image, "base64"))) await once(encoder.stdin, "drain");
        }
      } finally {
        encoder.stdin.end();
      }
      if ((await done)[0] !== 0) throw Error("FFmpeg failed for " + id);
      if (!Number.isFinite(peak) || peak < 0.01) throw Error("Inactive springs on " + id);
      if (study && longCuts.has(key) && !(fall > 0.01)) throw Error("Inactive lower lengths on " + id);
      renameSync(tmp, file);
      const info = {
        id,
        frames: count,
        fps,
        peakSampleMm: +peak.toFixed(2),
        lowerSampleMm: +fall.toFixed(2),
      };
      writeFileSync(resolve(folder, "vrm", id + ".motion.json"), JSON.stringify(info));
      console.log(info);
    }
  }
});
