// Save small groups of stills rather than tens of thousands of site
// assets. The first word is the offset to the first WebP. Subsequent
// offsets include the end, so no image ever needs to be transcoded.
import { resolve } from "node:path";
import { createHash } from "node:crypto";
import { readFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { decode } from "fast-png";
import assert from "node:assert/strict";
import { stage, folder } from "../render.mjs";
import { tones, path } from "./build.mjs";
import { align, modes, views } from "./view.mjs";
import { selection, all } from "./list.mjs";
import { round } from "../cases.mjs";

export const art = resolve(folder, "plates");
export const sets = modes.flatMap((mode) =>
  Array.from({ length: mode === "match" ? 1 : Math.ceil(views[mode].length / 6) }, (_, i) => ({
    id: mode + i,
    mode,
    start: i * 6,
    len: mode === "match" ? views[mode].length : 6,
  })),
);
export const versions = ["mixed", "stock"];
export const ids = [...versions.flatMap((v) => tones.map((t) => v + "-" + t)), "labels"];
export const filename = (key, id, s) => resolve(art, key, id + "-" + s + ".bin");
export const indexFile = (key, id) => resolve(art, key, id + ".json");
export const labelSize = [416, 468];
const width = 832,
  height = 936;

export function encode(chunks) {
  const header = Buffer.alloc(4 * (chunks.length + 1));
  let cursor = header.length;
  header.writeUInt32LE(cursor);
  for (const [i, c] of chunks.entries()) header.writeUInt32LE((cursor += c.length), 4 * (i + 1));
  return Buffer.concat([header, ...chunks], cursor);
}
export function decodeGroup(buf) {
  const total = buf.readUInt32LE(0) / 4 - 1;
  assert.ok(total === 6 || total === 7);
  assert.equal(buf.readUInt32LE(4 * total), buf.length);
  return Array.from({ length: total }, (_, i) => {
    const start = buf.readUInt32LE(i * 4),
      end = buf.readUInt32LE(i * 4 + 4);
    assert.ok(start < end);
    return buf.subarray(start, end);
  });
}
function labels(b64) {
  const png = decode(Buffer.from(b64, "base64"));
  const { channels, data } = png;
  const n = png.width * png.height;
  const out = Buffer.allocUnsafe(n * 3);
  let at = 0;
  // One run per label change. iOS color management never sees a label.
  for (let j = 0; j < n; ) {
    const v = data[j * channels];
    let stop = j + 1;
    while (stop < n && data[stop * channels] === v && stop - j < 65535) stop++;
    out[at] = v;
    out.writeUInt16LE(stop - j, at + 1);
    at += 3;
    j = stop;
  }
  return out.subarray(0, at);
}
export function unpack(bytes) {
  const output = new Uint8Array(labelSize[0] * labelSize[1]);
  let j = 0;
  for (let i = 0; i < bytes.length; i += 3) {
    const end = j + bytes.readUInt16LE(i + 1);
    output.fill(bytes[i], j, end);
    j = end;
  }
  assert.equal(j, output.length);
  return output;
}
export function hashOf(...bufs) {
  const hash = createHash("sha256");
  for (const b of bufs) hash.update(b);
  return hash.digest("hex").slice(0, 16);
}
export function fingerprint(key, id, camera) {
  const name = id === "labels" ? "mixed-honey" : id;
  const [v, t] = name.split("-");
  return hashOf(
    "collection-1",
    readFileSync(path(key, v, t) + ".vrm"),
    JSON.stringify(camera),
    id === "labels" ? readFileSync(resolve(folder, key + ".json")) : "",
  );
}
async function render(run, key, requested, reuse) {
  mkdirSync(resolve(art, key), { recursive: true });
  const camera = await align(run, key);
  const rows = JSON.parse(readFileSync(resolve(folder, key + ".json"))).rows;
  for (const id of requested) {
    const fn = indexFile(key, id),
      hash = fingerprint(key, id, camera);
    if (
      reuse &&
      existsSync(fn) &&
      JSON.parse(readFileSync(fn)).hash === hash &&
      sets.every((s) => existsSync(filename(key, id, s.id)))
    )
      continue;
    const mask = id === "labels",
      [v, t] = mask ? ["mixed", "honey"] : id.split("-");
    const model = [v, key, t].join("-");
    console.time(key + " " + id);
    await run("load", {
      id: model,
      width: mask ? labelSize[0] : width,
      height: mask ? labelSize[1] : height,
      ss: mask ? 1 : 2,
    });
    const cache = new Map();
    const stats = { hash, camera, parts: {} };
    for (const s of sets) {
      const chunks = [];
      for (let i = s.start; i < s.start + s.len; i++) {
        const view = camera[s.mode][i];
        const token = JSON.stringify(view);
        if (!cache.has(token)) {
          const buf = mask
            ? labels(await run("lockIds", { view, rows }))
            : Buffer.from(await run("frame", { ...view, quality: 0.927 }), "base64");
          if (!mask) assert.ok(buf.toString("ascii", 8, 12) === "WEBP" && buf.length > 2000, model + " " + s.id);
          cache.set(token, buf);
        }
        chunks.push(cache.get(token));
      }
      const data = encode(chunks);
      stats.parts[s.id] = { bytes: data.length, id: hashOf(data) };
      writeFileSync(filename(key, id, s.id), data);
    }
    if (id === "mixed-studio") {
      await run("load", { id: model, width: 208, height: 162, ss: 2 });
      const [y, z, r] = camera.head[0].focus;
      const thumb = await run("frame", { az: 23, pitch: 3, focus: [y + 0.02, z, r * 0.866], quality: 0.93 });
      writeFileSync(resolve(art, key, "thumb.webp"), Buffer.from(thumb, "base64"));
    }
    writeFileSync(fn, JSON.stringify(stats));
    console.timeEnd(key + " " + id);
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert.equal(round, "05");
  const args = process.argv.slice(2);
  const keys = args.includes("--all") ? all : selection(args);
  const target = ids.filter((id) => args.includes(id) || args.includes("--" + id.split("-")[0]));
  await stage(async (run) => {
    for (const key of keys) await render(run, key, target.length ? target : ids, args.includes("--reuse"));
  });
}
