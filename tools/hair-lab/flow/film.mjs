// One silent split clip per angle. Decode and seek one stream on a phone
// so both halves always show exactly the same pose.
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { readFileSync, mkdirSync, copyFileSync } from "node:fs";
import assert from "node:assert/strict";
import { stage, folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import { trials, variants } from "./shots.mjs";
const isStride = process.argv.includes("--stride");
const root = isStride ? "stride" : "flow";
const shots = isStride
  ? JSON.parse(readFileSync(resolve(folder, "flow", "framing.json")))
  : [
      { key: "tails", view: "back", az: 180, pitch: 4, focus: [1.23, -0.045, 0.77], frame: 27 },
      { key: "tails", view: "side", az: 236, pitch: 2, focus: [1.227, -0.064, 0.788], frame: 64 },
      {
        key: "tails",
        view: "join",
        az: 230,
        pitch: 1,
        focus: [1.163, -0.15, 0.336],
        centerX: -0.14,
        frame: 64,
      },
      { key: "layers", view: "side", az: 107, pitch: 3, focus: [1.253, -0.061, 0.776], frame: 27 },
      { key: "layers", view: "back", az: 168, pitch: 5, focus: [1.251, -0.051, 0.77], frame: 64 },
      { key: "layers", view: "join", az: 109, pitch: 4, focus: [1.316, -0.137, 0.396], frame: 26 },
    ];
if (isStride)
  assert.deepEqual(
    shots.map(({ centerX, focus, ...s }) => s),
    trials,
    "Refresh the framing",
  );
const args = process.argv.slice(2).filter((k) => k !== "--stride");
const w = 540,
  h = 684,
  fps = 30;
const temp = resolve(folder, root, "takes"),
  target = resolve(folder, root, "review");
const options = ["-nostdin", "-loglevel", "error", "-y", "-hide_banner"];
const call = (args) => execFileSync("ffmpeg", [...options, ...args], { windowsHide: true });
assert.ok(lockStudy && args.every((a) => shots.some((s) => s.key === a || a === s.key + "-" + s.view)));
for (const d of [temp, target]) mkdirSync(d, { recursive: true });

async function pass(run, id, shot) {
  const views = Array.from({ length: shot.count ?? 120 }, (_, i) => ({
    i,
    ...shot,
    time: i / fps,
    step: i ? 1 / fps : 0,
    file: "png",
  }));
  const file = resolve(temp, id + "-" + shot.view + ".mp4");
  await run("load", { id, width: w, height: h, ss: 1 });
  if (shot.view !== "join") {
    const bounds = await run(isStride ? "clipBounds" : "measure", { views, stride: 1 });
    const extent = Math.max(...bounds.flat().map(Math.abs));
    assert.ok(extent < (isStride ? 0.963 : 0.94), "Reframe " + id + " " + shot.view + " " + extent);
  }
  await run("load", { id, width: w, height: h, ss: 2 });
  if (isStride) await run("cue", { clip: shot.clip });
  const encoder = spawn(
    "ffmpeg",
    [
      ...options,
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
    ],
    { stdio: ["pipe", "ignore", "inherit"], windowsHide: true },
  );
  const done = once(encoder, "exit");
  let peak = 0;
  try {
    for (const [i, view] of views.entries()) {
      const frame = await run(isStride ? "stepClip" : "frame", view);
      if (i % (isStride ? 5 : 20) === 0) peak = Math.max(peak, (await run("displacement")).peak);
      if (!encoder.stdin.write(Buffer.from(frame, "base64"))) await once(encoder.stdin, "drain");
    }
  } finally {
    encoder.stdin.end();
  }
  assert.equal((await done)[0], 0, "Encoder failed");
  assert.ok(peak > 0.01, id + " has no motion");
  console.log(id, shot.view, "peak sampled spring offset", peak.toFixed(2), "mm");
  return file;
}

await stage(async (run) => {
  for (const shot of shots) {
    const { key, view, frame, count = 120 } = shot;
    const name = key + "-" + view;
    if (args.length && !args.includes(key) && !args.includes(name)) continue;
    const sources = [];
    for (const variant of isStride ? variants : ["cel", "flow"])
      sources.push(await pass(run, variant + "-" + key + "-inlay", shot));
    const dest = resolve(temp, name + ".mp4");
    call([
      ...sources.flatMap((file) => ["-i", file]),
      "-filter_complex",
      "hstack=inputs=2,format=yuv420p",
      "-an",
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-threads",
      "6",
      "-crf",
      "13",
      "-g",
      "10",
      "-movflags",
      "+faststart",
      dest,
    ]);
    const meta = JSON.parse(
      execFileSync("ffprobe", ["-v", "error", "-of", "json", "-show_streams", dest], { windowsHide: true }),
    );
    assert.equal(meta.streams.length, 1);
    const [stream] = meta.streams;
    assert.equal(stream.codec_name, "h264");
    assert.equal(+stream.width, w * 2);
    assert.equal(+stream.height, h);
    assert.equal(+stream.nb_frames, count);
    assert.ok(Math.abs(Number(stream.duration) - count / fps) < 0.00001);
    copyFileSync(dest, resolve(target, name + ".mp4"));
    call([
      "-i",
      dest,
      "-vf",
      "select=eq(n\\," + frame + ")",
      "-frames:v",
      "1",
      "-q:v",
      "1",
      resolve(target, name + ".jpg"),
    ]);
    console.log(name, count, "matched frames");
  }
});
