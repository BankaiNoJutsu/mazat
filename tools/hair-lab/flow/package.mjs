import { copyFileSync, readFileSync, writeFileSync, statSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import { trials, variants } from "./shots.mjs";
import assert from "node:assert/strict";

const action = process.argv.includes("--stride");
const path = resolve(folder, action ? "stride" : "flow", "review");
const root = fileURLToPath(new URL(".", import.meta.url));
assert.ok(lockStudy);
const expected = [];
const views = action ? [...new Set(trials.map((s) => s.view))] : ["back", "side", "join"];
for (const key of ["tails", "layers"])
  for (const view of views) for (const ext of ["mp4", "jpg"]) expected.push(key + "-" + view + "." + ext);
for (const f of expected) assert.ok(statSync(resolve(path, f)).size > 0, "Build " + f + " first");
function copy(from, names) {
  for (const file of names) {
    copyFileSync(resolve(from, file), resolve(path, file));
    expected.push(file);
  }
}
function create(file, content) {
  writeFileSync(resolve(path, file), content);
  expected.push(file);
}
if (action) {
  const rows = ["activities", "additional"].flatMap((f) =>
    JSON.parse(readFileSync(resolve(folder, "flow", f + ".json"))),
  );
  const data = trials.map(({ key, view, label, clip, frame, count, hint }) => {
    const sides = variants.map((version) =>
      rows.find((row) => row.clip === clip && row.version === version && row.key === key),
    );
    assert.ok(
      sides.every((s) => s?.frames === count && s.history.length === count),
      "Missing results on " + view,
    );
    return {
      key,
      view,
      label,
      frame,
      count,
      hint,
      bands: sides.map(({ history }) => history.map((n) => (n ? "1" : "0")).join("")),
    };
  });
  create("actions.js", "window.mazatStride = " + JSON.stringify(data) + ";\n");
  const html = readFileSync(resolve(root, "index.html"), "utf8");
  create(
    "index.html",
    html
      .replace(
        '    <script src="motion.js"',
        '    <script src="actions.js" defer></script>\n    <script src="motion.js"',
      )
      .replaceAll("Hair in motion", "Hair in action")
      .replace("Matched head turns", "Matched movement")
      .replace("Lab 05 and Flow", "Flow and Stride"),
  );
} else copy(root, ["index.html"]);
copy(root, ["motion.css", "motion.js"]);
copy(resolve(folder, "cel"), ["_headers", "fawn.svg", "inter.woff2", "inter-license.txt"]);
assert.deepEqual(readdirSync(path).sort(), expected.sort());
console.log("Review", expected.length, "files", path);
