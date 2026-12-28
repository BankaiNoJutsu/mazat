// Resolve a still-image mark to the named sections in the saved VRM.
// All processing stays local. The phone only stores fractions of a still.
// A near-silhouette hit can be a neighbouring sheet or a line drawn just
// outside the physical surface, so include a small neighbourhood too.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { contours } from "../stack/contours.mjs";
import { where } from "../fold/ink.mjs";
import { address } from "./address.mjs";
import { mapDome, restHit } from "./dome.mjs";
import { cut as revised } from "../planes/design.mjs";
import { draft } from "../salon/index.mjs";
import { readAvatar } from "../../../src/avatar.js";
import { stream } from "../../../src/fit.js";
process.env.MAZAT_HAIR_STUDY = "03";
const { stage, angles, folder } = await import("../render.mjs");
const { cuts, stem } = await import("../cases.mjs");
const planes = process.argv.includes("--planes"),
  cel = process.argv.includes("--cel"),
  layer = process.argv.includes("--layer");
if ([cel, planes, layer].filter(Boolean).length > 1) throw Error("Select one study");
const args = process.argv.slice(2).filter((x) => x !== "--layer" && x !== "--planes" && x !== "--cel");
function readMarks() {
  if (args.length === 4) {
    const [key, view, x, y] = args;
    return [
      {
        key,
        view: Number(view),
        spot: { x: Number(x), y: Number(y) },
        version: layer ? "layer" : cel ? "cel" : planes ? "planes" : "study",
        text: "Single point",
      },
    ];
  }
  if (args.length === 1 && args[0] !== "--help") {
    const data = JSON.parse(readFileSync(resolve(args[0]), "utf8").replace(/^\ufeff/, ""));
    if (!["locks-03", "planes-04", "cel-05", "layer-06"].includes(data.study) || !Array.isArray(data.styles))
      throw Error("Choose a Hair Lab 03, 04, 05 or 06 feedback export.");
    return data.styles.flatMap((s) =>
      s.notes
        .filter((row) => row.spot && row.key === s.key)
        .map((row) => {
          if (data.study === "locks-03") return { ...row, version: "study" };
          if (
            !(
              data.study === "layer-06"
                ? ["layer", "cel"]
                : data.study === "cel-05"
                  ? ["cel", "planes"]
                  : ["planes", "matte"]
            ).includes(row.look) ||
            !["close", "full"].includes(row.zoom) ||
            !Number.isInteger(row.view) ||
            row.view < 0 ||
            row.view > 6
          )
            throw Error("Invalid marked view");
          return { ...row, version: row.look, view: row.view + (row.zoom === "full" ? 52 : 59) };
        }),
    );
  }
  console.log('node tools/hair-lab/strands/locate.mjs "/path/to/Mazat-hair-lab-locks-03.json"');
  console.log("node tools/hair-lab/strands/locate.mjs curve 60 .439 .444");
  console.log(
    "For a copied mark use --planes for Lab 04, --cel for Lab 05 or --layer for Lab 06. Use view id and fractions after Mark.",
  );
  return [];
}
const marks = readMarks();
for (const {
  key,
  view,
  spot: { x, y },
} of marks) {
  if (
    !cuts.includes(key) ||
    !Number.isInteger(view) ||
    !angles[view] ||
    ![x, y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
  )
    throw Error("Invalid cut, view or mark.");
}
if (!marks.length) console.log("No marks to locate.");
else
  await stage(async (run) => {
    for (const key of cuts)
      for (const version of ["study", "matte", "planes", "cel", "layer"]) {
        const notes = marks.filter((n) => n.key === key && n.version === version);
        if (!notes.length) continue;
        // All swatches share the mesh. Confirm the order of the indexed
        // triangles against the local recipe before attributing a stroke.
        const id = version === "study" ? stem(key, true) : version + "-" + key + "-honey",
          { h } =
            version === "layer" || version === "cel" || version === "planes" ? revised(key) : draft(key);
        const model = readAvatar(readFileSync(resolve(folder, "vrm", id + ".vrm")));
        const node = model.doc.nodes.find((n) => n.name === "Hair" && n.mesh != null);
        const primitive = model.doc.meshes[node.mesh].primitives[0];
        const indices = stream(model, primitive.indices);
        if (indices.length !== h.faces.length || !indices.every((x, i) => x === h.faces[i]))
          throw Error(
            "The mesh has changed since the gallery was rendered. Use its original checkout and exports.",
          );
        await run("load", { id, width: 800, height: 900, ss: 1 });
        const uv = stream(model, primitive.attributes.TEXCOORD_0);
        const section = ([name, index, face, , , , x, y]) => {
          if (!name.startsWith("Hair") || indices[face * 3] !== index) return null;
          const part = h.parts.find((p) => p.start <= index * 3 && p.start + p.stride * p.length > index * 3);
          if (!part) return null;
          const row = Math.floor((index * 3 - part.start) / part.stride);
          return {
            name: part.name,
            row,
            rows: part.n,
            point: address(part, uv, x, y),
            position: restHit(h, uv, face, x, y),
          };
        };
        for (const { view, spot, text } of notes) {
          const x = spot.x * 800,
            y = spot.y * 900;
          const points = [
            [0, 0],
            [-4, 0],
            [4, 0],
            [0, -4],
            [0, 4],
            [-8, -8],
            [8, -8],
            [8, 8],
            [-8, 8],
          ].map(([i, j]) => [x + i, y + j]);
          const hits = await run("inspect", { view: angles[view], points });
          const central = hits[0].length ? section(hits[0][0]) : null;
          const neighbours = new Set(hits.map((arr) => arr.length && section(arr[0])?.name).filter(Boolean));
          if (central) neighbours.delete(central.name);
          console.log(
            "\n" +
              key +
              " / " +
              version +
              " / view " +
              view +
              " / " +
              Math.round(x) +
              ", " +
              Math.round(y) +
              " px · " +
              String(text).replace(/[\x00-\x1f]/g, " "),
          );
          if (central) {
            console.log("Hit", central.name, "· row", central.row, "of", central.rows);
            if (central.point) {
              const { v, r, inside } = central.point;
              console.log(
                "Brush coordinates · along",
                v.toFixed(4),
                "across",
                r.toFixed(4),
                inside ? "lining" : "outside",
              );
            }
            if (central.position?.[1] > (key === "tails" ? 1421 : 1484))
              console.log(
                "Crown coordinates ·",
                mapDome(...central.position)
                  .map((x) => x.toFixed(1))
                  .join(" "),
                "mm",
              );
            const lock = h.strokes.get(central.name);
            if (lock) {
              if (lock.parent) console.log("Follows", lock.parent);
              console.log(
                "Edit with node tools/hair-lab/sketch.mjs " +
                  key +
                  (version === "layer"
                    ? " --layer"
                    : version === "cel"
                      ? " --cel"
                      : version === "planes"
                        ? " --planes"
                        : version === "matte"
                          ? " --matte"
                          : "") +
                  ' "lock=' +
                  central.name +
                  '" width=.94',
              );
            } else console.log("Sheet or lining in tools/hair-lab/strands/" + key + ".mjs");
            if (version === "layer" && central.point && !central.point.inside) {
              const behind = new Set(
                hits[0]
                  .map(section)
                  .filter(Boolean)
                  .map((s) => s.name),
              );
              for (const [over, lock, , , lip, shade, start, , , end] of contours[key]) {
                if (
                  (lock !== central.name || central.point.v < start || central.point.v > end) &&
                  over !== central.name
                )
                  continue;
                if (over === central.name && !behind.has(lock) && !neighbours.has(lock)) continue;
                console.log(
                  "Check overlap with node tools/hair-lab/sketch.mjs " +
                    key +
                    ' --layer "lock=' +
                    lock +
                    '" "over=' +
                    over +
                    '" lip=' +
                    lip +
                    " shade=" +
                    (0.9 * shade).toFixed(3),
                );
              }
            }
            if ((version === "layer" || version === "cel") && central.point && !central.point.inside) {
              const { v, r } = central.point;
              const location = where(key, central.name, v);
              if (location) {
                const safe = (n) => Math.min(1, Math.max(0, n)).toFixed(5);
                console.log("Current crease crosses", safe(location.across), "at this length.");
                console.log(
                  "Try moving it to the mark with node tools/hair-lab/sketch.mjs " +
                    key +
                    " --" +
                    version +
                    ' "lock=' +
                    central.name +
                    '" at=' +
                    safe(v) +
                    " across=" +
                    safe(r) +
                    " span=.15 tone=inlay",
                );
              }
            }
          } else console.log("Center missed the hair. Hit", hits[0][0]?.[0] || "background");
          if (neighbours.size) console.log("Nearby", [...neighbours].join(", "));
        }
      }
  });
