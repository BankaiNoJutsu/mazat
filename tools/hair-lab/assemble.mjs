import { round, lockStudy, salonStudy, catalog, controls, cuts, looks, stem } from "./cases.mjs";
import { angles, base, folder, plates } from "./render.mjs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { existsSync, statSync, readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const dest = resolve(folder, "gallery");
const stat = {};
function present(...parts) {
  const p = resolve(...parts);
  if (!existsSync(p) || !statSync(p).size) throw Error("Missing gallery input " + p);
  return p;
}
const checks = { cap: "Cap & fleece", gear: "Helmet & armor", pack: "Rucksack", hood: "Ghillie hood" };
const revision = lockStudy ? "locks-03" : salonStudy ? "salon-02" : "pilot-01";
const studyData = { round };
if (salonStudy) {
  const { details } = await import(lockStudy ? "./strands/experiments.mjs" : "./salon/experiments.mjs");
  studyData.details = details;
  studyData.plates = plates;
  for (const [k, c] of Object.entries(catalog)) {
    Object.assign(details[k], { plate: c.plate, pigment: c.pigment, muse: c.muse });
  }
  // Keep the optional stills in an external review directory. No
  // paths, meshes or texture sources go into the gallery manifest.
  const repo = process.env.MAZAT_HAIR_REFS;
  studyData.hasRefs = !!repo;
  if (repo) {
    const refs = resolve(dest, "refs");
    mkdirSync(refs, { recursive: true });
    for (const { file } of Object.values(details))
      for (const scale of ["", "c"])
        for (let n = 0; n < 7; n++) {
          const shot = file + "-" + scale + n + ".webp";
          copyFileSync(present(repo, "Phone", "refs", shot), resolve(refs, shot));
        }
    if (!lockStudy)
      for (const shot of ["Welt0.jpg", "Welt2.jpg"])
        copyFileSync(present(repo, "study", shot), resolve(refs, shot));
  }
}
for (const dir of ["thumbs", "method"]) mkdirSync(resolve(dest, dir), { recursive: true });
for (const pilot of [false, true])
  for (const k of pilot ? cuts : controls) {
    for (const tone of Object.keys(looks)) {
      const id = stem(k, pilot, tone);
      for (let n = 0; n < angles.length; n++) present(dest, "shots", id + "-" + n + ".webp");
      if (tone !== "honey") continue;
      present(dest, "motion", id + ".mp4");
      const { triangles, chains } = JSON.parse(readFileSync(present(folder, "vrm", id + ".json")));
      stat[id.slice(0, -6)] = { triangles, chains };
    }
  }
function webp(input, filter, output) {
  const target = resolve(dest, output + ".webp");
  if (process.argv.includes("--ui") && existsSync(target)) return;
  execFileSync(
    "ffmpeg",
    ["-hide_banner", "-y", "-loglevel", "error", "-i", input, "-vf", filter, "-quality", "93", target],
    { windowsHide: true },
  );
}
for (const k of cuts) {
  const thumb = salonStudy ? 59 + catalog[k].plate : { waves: 2, pony: 8, braid: 10, bun: 15 }[k];
  webp(
    present(dest, "shots", stem(k, true, salonStudy ? "studio" : "honey") + "-" + thumb + ".webp"),
    "scale=288:-2",
    "thumbs/" + k,
  );
  for (const [i, g] of Object.keys(checks).entries()) {
    const input = present(folder, "gear", "check-" + k + "-" + g + ".png");
    if (salonStudy) {
      for (let j = 0; j < 4; j++)
        webp(input, "crop=360:404:" + j * 360 + ":0", "method/" + k + "-" + g + (j ? "-" + j : ""));
    } else webp(input, "crop=360:404:" + [0, 360, 720, 0][i] + ":0", "method/" + k + "-" + g);
  }
  if (lockStudy) {
    for (const shape of ["round", "carved"])
      for (const scope of ["piece", "context"])
        for (const j of [0, 1, 2]) present(dest, "method", ["lock", k, shape, scope, j].join("-") + ".webp");
  }
  if (salonStudy) {
    for (const [control, , , , angles, scale] of studyData.details[k].probes)
      for (const n of angles)
        present(
          dest,
          "method",
          "option-" + k + "-" + control + "-" + (n >= 48 || scale === "full" ? n : 24 + n) + ".webp",
        );
  } else for (const prefix of ["option", "study"]) present(dest, "method", prefix + "-" + k + ".webp");
}
for (const file of ["index.html", "review.js", "feedback.js", "review.css"]) {
  copyFileSync(fileURLToPath(new URL("./gallery/" + file, import.meta.url)), resolve(dest, file));
}
if (salonStudy) {
  for (const f of [
    "salon.js",
    "salon.css",
    ...(lockStudy ? ["locks.js", "locks.css", "marks.js", "marks.css"] : []),
  ])
    copyFileSync(fileURLToPath(new URL("./gallery/" + f, import.meta.url)), resolve(dest, f));
  const html = resolve(dest, "index.html");
  writeFileSync(
    html,
    readFileSync(html, "utf8")
      .replace("<title>Mazat · Hair lab</title>", "<title>Mazat · Hair lab " + round + "</title>")
      .replace(
        '<script defer src="review.js">',
        '<link rel="stylesheet" href="salon.css" />\n    <script defer src="salon.js"></script>\n    ' +
          (lockStudy
            ? '<link rel="stylesheet" href="locks.css" />\n    <script defer src="locks.js"></script>\n    <link rel="stylesheet" href="marks.css" />\n    <script defer src="marks.js"></script>\n    '
            : "") +
          '<script defer src="review.js">',
      ),
  );
}
for (const [src, file] of [
  ["src/marks/fawn.svg", "fawn.svg"],
  ["node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "inter.woff2"],
  ["node_modules/@fontsource-variable/inter/LICENSE", "inter-license.txt"],
])
  copyFileSync(resolve(base, src), resolve(dest, file));
const data = {
  ...studyData,
  revision,
  catalog: Object.fromEntries(
    Object.entries(catalog).map(([k, { title, source }]) => [k, { title, source }]),
  ),
  cuts,
  looks,
  checks,
  stats: stat,
};
writeFileSync(resolve(dest, "data.js"), "window.HAIR_STUDY = " + JSON.stringify(data) + ";\n");
writeFileSync(
  resolve(dest, "_headers"),
  "/*\n  X-Robots-Tag: noindex, nofollow, noarchive\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n",
);
console.log("Gallery ready at", resolve(dest, "index.html"));
