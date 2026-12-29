import assert from "node:assert/strict";
import fs from "node:fs";

// By default this is a read-only reproducibility check. --stage writes a
// separate candidate set for visual review, never the live library.
export function accessoryBake(name, library) {
  const stage = process.argv.includes("--stage");
  const dir = stage ? "exports/" + name + "/" : "public/library/pieces/";
  if (stage) fs.mkdirSync(dir + "zones", { recursive: true });
  function emit(file, bytes) {
    if (stage) fs.writeFileSync(dir + file, bytes);
    else if (!fs.readFileSync(dir + file).equals(Buffer.from(bytes)))
      throw Error("Changed " + file);
  }
  function finish(catalog, tags) {
    if (stage) {
      const names = Object.fromEntries(catalog.map(r => [r.id, [r.label]]));
      for (const [key, data] of Object.entries({ catalog, tags, names }))
        emit(key + ".json", JSON.stringify(data, null, 2) + "\n");
      return;
    }
    const installed = JSON.parse(fs.readFileSync(dir + "index.json"));
    for (const row of catalog) {
      assert.deepEqual(installed.find(r => r.id === row.id), row);
      for (const { map } of row.parts) assert.equal(library.solar[map], "pieces/" + map);
    }
  }
  return { emit, finish };
}
