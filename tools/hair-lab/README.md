# Mazat hair lab

This is an internal test of making several hairstyles from one set of guide curves. Run it from the repository root. Nothing in the editor, templates or public catalog imports this folder.

## Review

Open `exports/hair-lab/gallery/index.html` after building. The gallery works offline with its whole folder intact. To share a review, serve just the `gallery` folder on a static host. The exported characters and the diagnostic files stay outside it.

- Drag a portrait or use the arrows to rotate both models. Choose Full, Close-up or Motion. The part, crown, high back and nape views are all available in expanded mode.
- On a phone, expand a still and hold **Hold to compare** to see the other render at the same size. Desktop shortcuts include 1–4 for the styles and Space for comparison in a single view.
- Use **Study details** or the link under a style to compare a single design change. The same panel includes clothing and headwear tests.
- Try the four colors. Motion uses Honey. Pause, scrub or use the arrow keys, then write a note to bookmark a frame.
- Choose **Keep**, **Revise** or **Prefer current** per style. **Review notes** copies feedback or downloads JSON for all four styles, including unreviewed ones. Changes stay in the browser. Copy or save before closing if storage is blocked. Notes are separate on different origins and for different study revisions.

| Experiment | Current comparison | Change tested |
| --- | --- | --- |
| Loose Waves | Loose Waves | Reduce the wave amplitude |
| Low Pony | Low Pony | Raise the tie 61 mm in guide space |
| Braided Ponytail | Loose Braids or Low Pony | Reduce crossings while keeping both ties |
| Coiled Bun | Coiled Bun | Reduce coil size to 82% |

There is no single braided ponytail in the comparison catalog. Loose Braids shows how Mazat draws a braid. Low Pony gives the closer overall silhouette.

## Rebuild

Use Node 24, Chrome with WebGL 2 and FFmpeg with ffprobe, H.264 and WebP support. The scripts use the repository's Playwright and Vite dependencies. Set `MAZAT_BROWSER` to another installed Chromium channel if needed. Keep about 1.5 GB free beyond the checkout and dependencies for intermediate renders and models.

```sh
npm ci
node tools/hair-lab/build.mjs
```

Add `--full` to check the wardrobe categories touching the head or shoulders on both body rigs. Add `--webkit` for an extra mobile layout, motion and review pass if Playwright WebKit is installed. The default includes a smaller wardrobe sample and the same four gear tests per style. Renders go under the ignored `exports/hair-lab` directory. Rerunning updates the same outputs.

For a single cut after an initial build, run these commands in order. Substitute `waves`, `pony`, `braid` or `bun`. Rebuild all four after changing the shared base.

```sh
node tools/hair-lab/export.mjs --study pony
node tools/hair-lab/render.mjs --study pony
node tools/hair-lab/motion.mjs --study pony
node tools/hair-lab/study.mjs pony
node tools/hair-lab/fit-check.mjs --gear pony
node tools/hair-lab/gear.mjs pony
node tools/hair-lab/assemble.mjs
node tools/hair-lab/verify.mjs
node tools/hair-lab/test-gallery.mjs
node tools/hair-lab/preview.mjs
```

For a quick angle sheet, use `node tools/hair-lab/render.mjs --proof --study pony honey` after exporting. For UI edits alone, run `node tools/hair-lab/assemble.mjs --ui`. Change the study revision in `assemble.mjs` before publishing a replacement batch with different geometry.

## Authoring

1. `roots.mjs` lays down a fitted scalp, a single offset part and the face-framing locks. `guides.mjs` describes seven back sections and validates the controls. Width, length, bend and direction are authored per section.
2. `groom.mjs` leaves the sections loose, tensions them into a ponytail, groups them into three interwoven bundles or winds them into a coil. `finish.mjs` adds bands and the bound ends. Measurements are in millimeters on the neutral guide head.
3. `ink.mjs` paints broad continuous sweeps in head space. The strokes converge toward the fastening. Local shading follows the weave and coil. A baked MToon width texture favors visible edges over buried seams.
4. `session.mjs` redirects one import inside the export process. `mount.mjs` supplies each mesh to Mazat's usual garment fit, skinning and VRM export. A low band keeps its upper rows anchored to the head. The free lengths fade into the normal shoulder drape and spring weights.
5. `stage.js` loads the saved VRMs through Mazat's Three.js integration. The gallery ships stills and silent MP4s. It needs no WebGL renderer or hair simulation at review time.

The shared front is intentional. The test asks whether a character keeps the same identity as the back is gathered or released. The tools do not add a haircut workflow to character creation. A pilot VRM contains the finished mesh and `asset.extras.mazatHair` identifies the study, construction settings and source motion profile. The pilot IDs have no editor catalog registration. Keep these files as review artifacts.

## Checks and limits

- `verify.mjs` compares each control to a direct editor export byte for byte, checks skinned buffers, MToon outlines, VRM spring bindings and the elastic attachment, and checks MP4 metadata. All four experimental cuts stay below 30,000 hair triangles each.
- `study.mjs` checks the shared fringe vertex positions across the four styles and their single-control variants before draping.
- `motion.mjs` renders eight seconds at 30 fps. It measures a sample of vertices with and without hair spring rotations in the same pose. Each long cut also needs a moving lower section.
- `fit-check.mjs` tests default length and volume and all four extremes. The independent clothing shell flags more than one hair vertex over 3 mm inside a garment below the head. Hoods and packs intentionally enclose hair. These cases get buffer checks and representative visual examples. A resting fit check cannot rule out clipping in every animation.
- `test-gallery.mjs` covers local files, mobile and desktop views, scrubbing, frame bookmarks, blocked storage and feedback export. An optional HTTPS gallery URL tests the shared copy.
- The measured outputs cover Mazat's Three.js viewer. This experiment has no other engine-specific validation or timing study of authoring productivity.
