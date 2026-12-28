import assert from "node:assert/strict";
import { camera } from "./camera.mjs";
import { area, dir, initial, select } from "./files.mjs";
import { lockStudy } from "../cases.mjs";
import { renderStrips } from "../strips.mjs";

assert.ok(lockStudy);
const args = process.argv.slice(2);
await renderStrips({
  args,
  dir,
  keys: select(Object.keys(area), args),
  camera,
  editions: (key) => [initial(key), "smooth", "shape"],
});
