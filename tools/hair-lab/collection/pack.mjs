// Publish stills and silent motion clips. Never publish an export, recipe or
// reference mesh, even if one is placed beside the rendered material.
import { resolve, relative, dirname } from "node:path";
import { existsSync, readFileSync, statSync, mkdirSync, copyFileSync, writeFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { all, batches, catalog, selection } from "./list.mjs";
import {
  art,
  ids,
  sets,
  filename,
  indexFile,
  hashOf,
  decodeGroup,
  unpack,
  labelSize,
  fingerprint,
} from "./frames.mjs";
import { timeline } from "../whole/action.mjs";
import { looks, round } from "../cases.mjs";
import { views, frame } from "./view.mjs";
import { createHash } from "node:crypto";
import { base, folder } from "../render.mjs";
import { tones, path } from "./build.mjs";
import { previous } from "./previous.mjs";
const names = {
  Ratio: "Dr. Ratio",
  Miyabi: "Hoshimi Miyabi",
  Ellen: "Ellen Joe",
  Jane: "Jane Doe",
  Ayaka: "Kamisato Ayaka",
  Vivian: "Vivian",
  Evelyn: "Evelyn",
};
const args = process.argv.slice(2),
  ui = args.includes("--ui");
assert.equal(round, "05");
const selected = ui ? [] : args.includes("--all") ? all : selection(args);
const dest = resolve(folder, "site");
mkdirSync(dest, { recursive: true });
const inventory = new Set();
let bytes = 0;
function add(name, from, content) {
  const dst = resolve(dest, name);
  assert.ok(!relative(dest, dst).startsWith("..") && !inventory.has(name), name);
  inventory.add(name);
  mkdirSync(dirname(dst), { recursive: true });
  const size = from ? statSync(from).size : Buffer.byteLength(content);
  assert.ok(size > 0 && size < 24e6, name);
  if (from) {
    if (
      !existsSync(dst) ||
      statSync(dst).size !== size ||
      statSync(dst).mtimeMs < statSync(from).mtimeMs ||
      ((args.includes("--strict") || !name.startsWith("art/")) && !readFileSync(dst).equals(readFileSync(from)))
    )
      copyFileSync(from, dst);
  } else writeFileSync(dst, content);
  bytes += size;
}
for (const name of ["index.html", "review.css", "review.js"]) add(name, resolve(import.meta.dirname, "ui", name));
add("fawn.svg", resolve(base, "src/marks/fawn.svg"));
add("inter.woff2", resolve(base, "node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"));
add("inter-license.txt", resolve(base, "node_modules/@fontsource-variable/inter/LICENSE"));
add(
  "_headers",
  null,
  "/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n  Cache-Control: public, max-age=0, must-revalidate\n/art/*\n  Cache-Control: public, max-age=86400, must-revalidate\n/previous/*\n  Cache-Control: public, max-age=86400, must-revalidate\n/ref/*\n  Cache-Control: public, max-age=604800\n",
);
if (!ui) {
  const lineup = {},
    refs = new Set(),
    clips = timeline().map(({ id, label, count, frame, start }) => ({ id, label, count, frame, start }));
  for (const key of selected) {
    const { title, muse, pigment, alt, parent, batch, base: id } = catalog[key];
    const { rows } = JSON.parse(readFileSync(resolve(folder, key + ".json")));
    const locks = rows.map(({ zone, name, directed }) => ({ zone, name, directed }));
    const film = JSON.parse(readFileSync(resolve(folder, "action", key + ".json")));
    const clip = resolve(folder, "action", "motion", key + ".mp4");
    assert.equal(readFileSync(resolve(folder, "action", key + ".film"), "utf8"), film.hash);
    // A matched sidecar only proves the movie belongs to this set of
    // poses. Verify the camera and VRM inputs as well, including changes
    // to weights that leave the thumbnail looking exactly the same.
    const token = createHash("sha256")
      .update(JSON.stringify(frame(key)))
      .update(readFileSync(resolve(import.meta.dirname, "motion.mjs")));
    for (const v of ["stock", "mixed"]) token.update(readFileSync(path(key, v) + ".vrm"));
    assert.equal(film.hash, token.digest("hex"), key + " stale motion");
    assert.equal(
      film.shots.length,
      clips.reduce((num, x) => num + x.count, 0),
    );
    const root = "art/" + key + "/";
    let camera,
      revision = [];
    let pixels = 0;
    for (const code of ids) {
      const info = JSON.parse(readFileSync(indexFile(key, code)));
      camera ??= info.camera;
      assert.deepEqual(info.camera, camera, key + " camera mismatch");
      assert.equal(info.hash, fingerprint(key, code, camera), key + " stale " + code);
      revision.push(info.hash);
      for (const s of sets) {
        const src = filename(key, code, s.id);
        const data = readFileSync(src);
        assert.equal(info.parts[s.id]?.id, hashOf(data));
        const contents = decodeGroup(data);
        assert.equal(contents.length, s.len);
        if (code === "labels") {
          for (const buf of contents) {
            if (args.includes("--strict"))
              for (const pixel of unpack(buf)) {
                assert.ok(pixel <= 1 + locks.length);
                if (pixel > 1) pixels++;
              }
          }
        } else for (const buf of contents) assert.equal(buf.toString("ascii", 8, 12), "WEBP");
        add(root + code + "-" + s.id + ".bin", src);
      }
    }
    if (args.includes("--strict")) assert.ok(pixels > 100, key);
    add(root + "thumb.webp", resolve(art, key, "thumb.webp"));
    add(root + "turn.mp4", clip);
    const ref = muse.toLowerCase();
    if (!refs.has(ref)) {
      for (const z of ["", "c"])
        for (let i = 0; i < 7; i++) {
          const name = ref + "-" + z + i + ".webp";
          add("ref/" + name, resolve(process.env.MAZAT_HAIR_REFS, "Phone", "refs", name));
        }
      refs.add(ref);
    }
    const meta = (v) => JSON.parse(readFileSync(path(key, v, "honey") + ".json"));
    lineup[key] = {
      title,
      id,
      parent,
      batch,
      alt,
      pigment,
      ref,
      reference: names[muse] || muse,
      locks,
      stock: meta("stock").triangles,
      mixed: meta("mixed").triangles,
      chains: meta("mixed").chains,
      revision: hashOf(...revision, film.hash).slice(0, 10),
    };
  }
  const groups = batches.filter((b) => b.keys.some((k) => lineup[k]));
  for (const b of groups)
    assert.ok(
      b.keys.every((k) => lineup[k]),
      "Only publish complete groups of four",
    );
  const review = {
    version: 11,
    changes: previous(process.env.MAZAT_HAIR_PRIOR, lineup, tones, add),
    groups,
    lineup,
    clips,
    views,
    labelSize,
    tones: Object.fromEntries(tones.map((t) => [t, looks[t].name])),
  };
  add("data.js", null, "window.REVIEW=" + JSON.stringify(review) + ";\n");
  const files = readdirSync(dest, { recursive: true, withFileTypes: true }).filter((d) => !d.isDirectory());
  for (const f of files) {
    const name = relative(dest, resolve(f.parentPath, f.name)).replaceAll("\\", "/");
    assert.ok(f.isFile() && inventory.has(name), "unexpected site file " + name);
  }
  assert.ok(files.length === inventory.size && files.length < 2e4);
}
console.log(
  "Gallery",
  selected.length,
  "styles and variants",
  inventory.size,
  "files",
  Math.round(bytes / 1e6),
  "MB",
);
