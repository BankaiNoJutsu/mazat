import { catalog, controls, cuts, looks, stem } from "./cases.mjs";
import { angles, base, folder } from "./render.mjs";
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
const revision = "pilot-01";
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
  const thumb = { waves: 2, pony: 8, braid: 10, bun: 15 }[k];
  webp(present(dest, "shots", stem(k, true) + "-" + thumb + ".webp"), "scale=288:-2", "thumbs/" + k);
  for (const [i, g] of Object.keys(checks).entries()) {
    const input = present(folder, "gear", "check-" + k + "-" + g + ".png");
    webp(input, "crop=360:404:" + [0, 360, 720, 0][i] + ":0", "method/" + k + "-" + g);
  }
  for (const prefix of ["option", "study"]) present(dest, "method", prefix + "-" + k + ".webp");
}
for (const file of ["index.html", "review.js", "feedback.js", "review.css"]) {
  copyFileSync(fileURLToPath(new URL("./gallery/" + file, import.meta.url)), resolve(dest, file));
}
for (const [src, file] of [
  ["src/marks/fawn.svg", "fawn.svg"],
  ["node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "inter.woff2"],
  ["node_modules/@fontsource-variable/inter/LICENSE", "inter-license.txt"],
])
  copyFileSync(resolve(base, src), resolve(dest, file));
const data = {
  revision,
  catalog: Object.fromEntries(Object.entries(catalog).map(([k, { title, source }]) => [k, { title, source }])),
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
