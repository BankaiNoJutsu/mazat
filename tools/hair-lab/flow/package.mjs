import { copyFileSync, statSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { folder } from "../render.mjs";
import { lockStudy } from "../cases.mjs";
import assert from "node:assert/strict";
const path = resolve(folder, "flow", "review");
assert.ok(lockStudy);
const expected = [];
for (const key of ["tails", "layers"])
  for (const view of ["back", "side", "join"])
    for (const ext of ["mp4", "jpg"]) expected.push(key + "-" + view + "." + ext);
for (const f of expected) assert.ok(statSync(resolve(path, f)).size > 0);
function copy(root, names) {
  for (const file of names) {
    copyFileSync(resolve(root, file), resolve(path, file));
    expected.push(file);
  }
}
copy(fileURLToPath(new URL(".", import.meta.url)), ["index.html", "motion.css", "motion.js"]);
copy(resolve(folder, "cel"), ["_headers", "fawn.svg", "inter.woff2", "inter-license.txt"]);
assert.deepEqual(readdirSync(path).sort(), expected.sort());
console.log("Review", expected.length, "files", path);
