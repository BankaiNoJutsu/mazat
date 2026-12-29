// The time reported by an H.264 decoder can agree with a bookmark
// while the pixels shown on a seek are from the next frame. Export
// indexed stills from the lossless lanes for picking and frame steps.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { timeline } from "./scenes.mjs";
import { cuts, lockStudy } from "../cases.mjs";
import { folder } from "../render.mjs";

export function freezes(key, clips) {
  const target = resolve(folder, "joined", "frames");
  mkdirSync(target, { recursive: true });
  const count = timeline(key).reduce((n, m) => n + m.count, 0);
  assert.ok(lockStudy && cuts.includes(key) && clips.length === 3);
  execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-loglevel",
      "error",
      "-hide_banner",
      "-y",
      ...clips.flatMap((file) => ["-i", file]),
      "-filter_complex",
      "hstack=inputs=3:shortest=1,format=yuv420p",
      "-an",
      "-c:v",
      "libwebp",
      "-quality",
      "92",
      "-compression_level",
      "2",
      "-fps_mode",
      "passthrough",
      "-start_number",
      "0",
      resolve(target, key + "-%d.webp"),
    ],
    { windowsHide: true },
  );
  let size = 0;
  for (let i = 0; i < count; i++) {
    const path = resolve(target, key + "-" + i + ".webp");
    const length = statSync(path).size;
    assert.ok(length > 0, path);
    size += length;
  }
  console.log(key, count, "freeze frames,", Math.round(size / count / 1024), "KiB per pause");
}
if (resolve(process.argv[1] ?? "") === fileURLToPath(import.meta.url)) {
  for (const key of cuts)
    freezes(
      key,
      ["stock", "layer", "joined"].map((kind) =>
        resolve(folder, "joined-takes", kind + "-" + key + "-inlay.mp4"),
      ),
    );
}
