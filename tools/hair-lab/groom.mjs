import { style } from "./salon/index.mjs";
import { roots, frameFace, combNormals } from "./roots.mjs";
import { sections, arrangement, sectionPath, lengths } from "./guides.mjs";
import { grip, wind, weave } from "./finish.mjs";
import { shade } from "./ink.mjs";

// This is the complete authoring step. No catalog hairstyle meshes are
// input here. Each choice changes how we handle the same seven sections.
export function groom(key, edit = {}, tier = 1) {
  if (["bob", "fringe", "coronet", "sweep"].includes(key)) return style(key, edit, tier);
  const layout = arrangement(key, edit);
  const h = roots(layout.pin);
  frameFace(h);
  const paths = sections.map((lock) => sectionPath(layout, lock));
  if (!layout.loose) {
    for (const { i, shade: side } of sections) {
      h.silk("feed " + i, paths[i], {
        m: 7,
        n: 21,
        back: 3,
        flat: 0.85,
        ink: { role: "feed", side, seed: i, static: true },
      });
    }
    if (key !== "bun") grip(h, layout);
  }
  if (key === "braid") weave(h, layout);
  else if (key === "bun") wind(h, layout);
  else lengths(h, layout, paths);
  combNormals(h);
  const guide = h.finish();
  guide.recipe = { base: "study-01", ...layout.recipe };
  shade(guide, layout, tier);
  return guide;
}
