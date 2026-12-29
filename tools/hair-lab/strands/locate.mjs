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
import { fan } from "../plait/wrap.mjs";
import { ridge as crownSample } from "../plait/ridge.mjs";
import { stream } from "../../../src/fit.js";
process.env.MAZAT_HAIR_STUDY = "03";
const { stage, angles, folder } = await import("../render.mjs");
const { cuts, stem } = await import("../cases.mjs");
const fairVersions = ["smooth", "form", "shape"];
const flags = [...fairVersions, "crest", "ridge", "joined", "planes", "cel", "layer"];
const requested = flags.filter((name) => process.argv.includes("--" + name));
if (requested.length > 1) throw Error("Select one study");
const version = requested[0] ?? "study";
const args = process.argv.slice(2).filter((x) => x !== "--" + version);
const isCrown = (v) => v === "ridge" || v === "crest";
const versionsByReview = {
  "locks-03": ["study"],
  "planes-04": ["planes", "matte"],
  "cel-05": ["cel", "planes"],
  "layer-06": ["layer", "cel"],
  "joined-07": ["joined", "layer"],
  "crown-08": ["ridge", "crest"],
  "fair-09": ["joined", "crest", ...fairVersions],
};
function readMarks() {
  if (args.length === 4) {
    const [key, view, x, y] = args;
    const movie =
      (version === "joined" || version === "layer" || fairVersions.includes(version)) && /^F\d+$/.test(view);
    return [
      {
        key,
        ...(movie ? { zoom: "film", frame: Number(view.slice(1)) } : { view: Number(view) }),
        spot: { x: Number(x), y: Number(y) },
        version,
        fairStudy: fairVersions.includes(version),
        text: "Single point",
      },
    ];
  }
  if (args.length === 1 && args[0] !== "--help") {
    const data = JSON.parse(readFileSync(resolve(args[0]), "utf8").replace(/^\ufeff/, ""));
    if (!Object.hasOwn(versionsByReview, data.study) || !Array.isArray(data.styles))
      throw Error("Choose a Hair Lab 03 to 09 feedback export.");
    return data.styles.flatMap((s) =>
      s.notes
        .filter((row) => row.spot && row.key === s.key)
        .map((row) => {
          if (data.study === "fair-09") {
            if (
              !versionsByReview[data.study].includes(row.look) ||
              (row.look === "joined" && s.key === "tails")
            )
              throw Error("Unknown Lab 09 version");
            if (row.zoom === "film" || row.zoom === "detail")
              return { ...row, version: row.look, fairStudy: true };
          }
          if (data.study === "locks-03") return { ...row, version: "study" };
          if (data.study === "joined-07" && row.zoom === "film") {
            if (!versionsByReview[data.study].includes(row.look)) throw Error("Unknown motion study");
            return { ...row, version: row.look };
          }
          if (
            !versionsByReview[data.study].includes(row.look) ||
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
    "For a copied mark use --planes for Lab 04, --cel for Lab 05, --layer for Lab 06, --joined for Lab 07, --ridge for Swept or --crest for Tucked. Use the view ID or F+frame and the fractions after Mark.",
  );
  console.log(
    "Lab 09 uses --smooth, --shape and --form (Shaped with original paint). Use the JSON for isolated views.",
  );
  return [];
}
const marks = readMarks();
const films = {};
const custom = marks.some((n) => n.fairStudy) ? await import("../fair/camera.mjs") : null;
if (marks.some((row) => row.zoom === "film")) {
  const { shots } = await import("../stack/camera.mjs");
  for (const key of cuts)
    if (marks.some((row) => row.key === key && row.zoom === "film"))
      films[key] = custom ? custom.camera(key) : shots(key);
}
for (const {
  key,
  view,
  zoom,
  part,
  degree,
  frame,
  version: look,
  spot: { x, y },
} of marks) {
  if (
    !cuts.includes(key) ||
    (isCrown(look) && key !== "tails") ||
    (zoom === "detail"
      ? !custom || !["scene", "group", "solo"].includes(part) || ![-27, 0, 39, 62, 84].includes(degree)
      : zoom === "film"
        ? !Number.isInteger(frame) || !films[key]?.[frame]
        : !Number.isInteger(view) || !angles[view]) ||
    ![x, y].every((v) => Number.isFinite(v) && v >= 0 && v <= 1)
  )
    throw Error("Invalid cut, view or mark.");
}
if (!marks.length) console.log("No marks to locate.");
else
  await stage(async (run) => {
    for (const key of cuts)
      for (const version of ["study", "matte", ...flags]) {
        const notes = marks.filter((n) => n.key === key && n.version === version);
        if (!notes.length) continue;
        // All swatches share the mesh. Confirm the order of the indexed
        // triangles against the local recipe before attributing a stroke.
        const id = version === "study" ? stem(key, true) : version + "-" + key + "-honey",
          { h } = flags.includes(version) ? revised(key) : draft(key);
        const model = readAvatar(readFileSync(resolve(folder, "vrm", id + ".vrm")));
        const node = model.doc.nodes.find((n) => n.name === "Hair" && n.mesh != null);
        const primitive = model.doc.meshes[node.mesh].primitives[0];
        const indices = stream(model, primitive.indices);
        if (indices.length !== h.faces.length || !indices.every((x, i) => x === h.faces[i]))
          throw Error(
            "The mesh has changed since the gallery was rendered. Use its original checkout and exports.",
          );
        const load = () => run("load", { id, width: 800, height: 900, ss: 1 });
        let close, bands;
        if (notes.some((n) => n.zoom === "detail")) {
          const { area } = await import("../fair/files.mjs");
          const degrees = [-27, 0, 39, 62, 84];
          const frames = await custom.aimAtLocks(run, key, h, degrees);
          close = new Map(degrees.map((d, i) => [d, frames[i]]));
          bands = custom.sections(h, area[key]);
        }
        if (fairVersions.includes(version)) {
          const { scalpFrame } = await import("../../../src/detailed/hair/wear.js");
          const { scale, delta } = scalpFrame(model);
          const posed = stream(model, primitive.attributes.POSITION);
          for (let i = 0; i < h.pos.length; i++) h.pos[i] = ((posed[i] - delta[i % 3]) * 1000) / scale;
        }
        await load();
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
        let animated = false;
        for (const { view, spot, text, zoom, frame, part, degree } of notes) {
          // A clip can leave additional bones posed that the stills' head
          // turn reset never touches. Use the same fresh rig as parts.mjs.
          if (animated && zoom !== "film") await load();
          animated = zoom === "film";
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
          let camera = angles[view],
            label = view;
          if (zoom === "film") {
            const v = films[key][frame];
            // Restart the simulation at the beginning of the same take.
            // A nonzero clock preserves the last animated pose during picking.
            await load();
            await run("motionBasis", { clip: v.clip, frames: [v.i] });
            camera = { ...v, time: 1, step: 0 };
            label = "F" + frame + " (" + v.scene.label + " " + (v.i + 1) + "/" + v.scene.count + ")";
          }
          if (zoom === "detail") {
            camera = close.get(degree);
            label = "Locks / " + part + " / " + degree + " degrees";
          }
          let hits = await run("inspect", {
            view: camera,
            points,
            depth:
              zoom === "detail"
                ? 100
                : isCrown(version) ||
                    version === "joined" ||
                    zoom === "film" ||
                    fairVersions.includes(version)
                  ? 12
                  : 3,
          });
          if (zoom === "detail" && part !== "scene") {
            // The exploded view hides the head and other layers. Discard
            // them from the ray, but retain the original triangle numbers.
            const allow = part === "solo" ? bands.slice(0, 1) : bands;
            hits = hits.map((list) =>
              list.filter(
                (h) =>
                  h[0].startsWith("Hair") &&
                  allow.some(({ start, end }) => h[2] * 3 >= start && h[2] * 3 < end),
              ),
            );
          }
          const central = hits[0].length ? section(hits[0][0]) : null;
          const neighbours = new Set(hits.map((arr) => arr.length && section(arr[0])?.name).filter(Boolean));
          if (central) neighbours.delete(central.name);
          console.log(
            "\n" +
              key +
              " / " +
              version +
              " / view " +
              label +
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
            if (
              isCrown(version) ||
              version === "joined" ||
              zoom === "film" ||
              fairVersions.includes(version)
            ) {
              const [, , , x0, y0, z0] = hits[0][0];
              const stack = new Map();
              for (const hit of hits[0]) {
                const part = section(hit)?.name;
                if (!part || stack.has(part)) continue;
                const distance = Math.hypot(hit[3] - x0, hit[4] - y0, hit[5] - z0);
                stack.set(part, distance);
              }
              console.log(
                "Along camera ray",
                Array.from(stack, ([name, d]) => name + " at " + d.toFixed(1) + " mm").join(" → "),
              );
            }
            if (isCrown(version) && central.name === "crown ground" && central.position) {
              const [h, arc, d] = fan(...central.position),
                trace = {};
              crownSample(central.position[1], arc, h, d, version === "crest", trace);
              console.log(
                "Crown pattern",
                "side",
                trace.side,
                "section",
                trace.row,
                "along",
                trace.along.toFixed(4),
                "across",
                trace.across.toFixed(4),
                "front fold",
                trace.fold ?? "none",
                "· tools/hair-lab/plait/ridge.mjs",
              );
              if (neighbours.size) console.log("Nearby", [...neighbours].join(", "));
              continue;
            }
            if (version === "joined" || isCrown(version)) {
              // Hair Lab 07 uses fitted positions and its own sweep beyond
              // the old lock controls. Identify the correct paint recipe.
              const coupled =
                key === "shag" && /^(wing |lower wing |outer leaf -?1 2|chop -?1 3)/.test(central.name);
              if (coupled) console.log("Swept contact · tools/hair-lab/stack/bridge.mjs");
              for (const [over, lock, , , lip, shade] of contours[key]) {
                if ((coupled && over.startsWith("wing ")) || ![lock, over].includes(central.name)) continue;
                console.log("Paint pair", over, "over", lock, "· lip", lip, "mm · shade", shade);
              }
              console.log("Local tone and moving edges · tools/hair-lab/stack/facet.mjs");
              if (neighbours.size) console.log("Nearby", [...neighbours].join(", "));
              continue;
            }
            if (fairVersions.includes(version)) {
              const { targets } = await import("../fair/profiles.mjs");
              const { validate } = await import("../fair/guard.mjs");
              const mode = version === "smooth" ? "smooth" : "shape";
              const guide = targets(key, central.name, mode);
              if (guide) {
                console.log(
                  "Lock profile",
                  validate(guide),
                  JSON.stringify(guide),
                  "· tools/hair-lab/fair/profiles.mjs",
                );
                console.log(
                  "Preview with node tools/hair-lab/sketch.mjs " +
                    key +
                    " --" +
                    mode +
                    ' "lock=' +
                    central.name +
                    '" width=.94',
                );
              } else console.log("Outside the shaped locks. See tools/hair-lab/strands/" + key + ".mjs");
              if (neighbours.size) console.log("Nearby", [...neighbours].join(", "));
              continue;
            }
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
