# Mazat hair lab

This is an internal hairstyle authoring tool. The editor, templates and public catalog have no dependency on it. Run the commands from the repository root.

## Lab 11 · Mixed collection

The [collection guide](collection/README.md) covers all 60 Anime cuts, the phone review gallery and the export checks. Start there for new work. For the archived studies with five alternate finishes and the original baseline use the historical studio checkout at `32e8821`.

## Lab 10 · Fitting complete hairstyles

**Hime Cut**, **Wolf Cut**, **Curtain Part** and **Side Pony** use the same faces, lighting and cameras across editions. **Current** shows the editor export. **Auto** fits every new stroke. **Mixed** keeps those automatic fits on 135 locks and directs 52 prominent shapes. The 48 forehead locks include 20 directed shapes. The scalp foundation and ties have separate geometry.

- Open **Forehead → Lock map** and tap a piece. Green marks automatic fits and gold marks directed ones. **Inspect locks** includes hidden pieces. Use **On head** to find a good viewing angle. Try `?cut=curtain&view=fringe&map=1` or `?cut=curtain&group=fringe&lock=45` on the gallery.
- Use **Compare** to line up two versions. **Motion** follows each exported rig through the same turn, jump, kick and punch in Honey. The reference tab uses stills with their own framing.
- Notes stay in this browser. Export the JSON from **Review** before leaving, especially if local storage is unavailable.

### Author a complete cut

In `whole/hime.mjs`, `wolf.mjs`, `curtain.mjs` or `side.mjs`, call `lock(zone, name, keys, options)` for every strand. Choose a unique name and a region from `whole/cut.mjs`. Draw in millimeters and start with the automatic fit. When the part, cheek or tip needs a particular silhouette, specify a `lead` profile such as `sweep(...)` from `whole/comb.mjs`. The Auto build ignores those profiles, so the guide and placement stay comparable. Check both edges against the forehead, ear and jaw. Each cross section shares skin weights to avoid bending one edge more sharply than the other.

### Rebuild the review

Use a local Chrome installation, the WebKit build for this checkout's Playwright version, FFmpeg and ffprobe. Point `MAZAT_HAIR_REFS` at the existing local reference gallery root. Its `Phone/refs` directory contains the seven normal and seven close views for each of `miyabi`, `ellen`, `ratio` and `yoimiya`, e.g. `miyabi-0.webp` and `miyabi-c0.webp`.

```powershell
$env:MAZAT_HAIR_STUDY = '04'
$env:MAZAT_HAIR_REFS = 'D:/path/to/reference-gallery'
node --test tools/hair-lab/whole/test.mjs
node tools/hair-lab/whole/export.mjs
node tools/hair-lab/whole/isolate.mjs
node tools/hair-lab/whole/frames.mjs --reuse
node tools/hair-lab/whole/action.mjs --reuse
node tools/hair-lab/whole/verify.mjs
node tools/hair-lab/whole/pack.mjs
node tools/hair-lab/whole/test-view.mjs
python -m http.server 8091 --bind 127.0.0.1 --directory exports/hair-lab-04/whole/site
```

For a quick first look use `node tools/hair-lab/whole/export.mjs curtain --proof`. Use the full commands above before sharing. The packager checks visibility against the picking masks and allows only the review files in `site`. Keep the working VRMs, IDs for editing the source strokes, measurements and reference models local. For UI-only changes to a complete build, `pack.mjs --ui` refreshes the front end. Open the served URL over HTTP so canvas picking works. Clear `MAZAT_HAIR_STUDY` or select the earlier study before running older commands.

## Lab 09 · Shaping custom locks

Start with **Tousled Shag** and **Long Layers** at a three-quarter angle. Switch between **Smooth** and **Shaped**. Open **Locks → Single lock** to judge the edge, **Group** to see how the smaller locks separate and **In place** to see the complete cut. On Shaped, **Original paint** restores the previous shading on the same geometry. **Motion** keeps the clips synchronized. High Pigtails uses the Tucked crown from Lab 08 throughout. The other three cuts start from Lab 07.

Open **Compare automatic fits on sketches and haircuts**. **Sketches** shows four independent strokes with no named profiles or hairstyle-specific paint. In **Edges**, the dotted line traces the original drawing. Rotate the group to check the other side.

**On haircuts** holds the original paint constant. Compare **Original**, **Automatic** and **Directed** on the same face, group or single lock. Automatic uses `fit=auto` on the selected area without individual settings. Directed is Shaped with Original paint enabled. On narrow screens use the three buttons to switch in place.

### Try a new lock

These authoring commands need the normal checkout, dependencies and a local Chrome installation. They work without the earlier gallery exports. Available cuts are `shag`, `layers`, `curve` and `tails`.

```sh
node tools/hair-lab/sketch.mjs layers --shape --locks
node tools/hair-lab/sketch.mjs layers --smooth "lock=silk curl 1" bend=7 twist=12 tone=honey
node tools/hair-lab/sketch.mjs curve --shape "lock=center veil" bend=6 width=.94 fit=auto tone=honey
node tools/hair-lab/sketch.mjs shag --shape tone=honey
node tools/hair-lab/sketch.mjs layers --shape profile=path/to/profiles.json
```

- Start with `--shape fit=auto` for a new stroke. This finds the simplest cubic spline that stays close to the drawing. It tries 4, 6, 8, 10 and 12 control points. Use `fit=arc` for a single sweep or `fit=wave` for a return. Omit `lock=` with a fit to try every editable stroke on a cut.
- Use `--smooth` for an existing contour that only needs small bumps removed. Both Smooth and the automatic fits preserve the root and tip sections. They work on the edges, ridge and underside together. The original triangle count, UVs and seam stay intact. On an assembled cut, nearby surfaces limit movement near the root. This fades toward the tip.
- Use `--shape` alone to see the directed study. It targets 52 front and temple locks across the four cuts, including their smaller strands. These profiles can redirect the tip. A selected lock includes its parent and the parent's attached tips. The left and right sides have separate names.
- For a custom profile, supply one JSON object keyed by the exact names from `--locks`. For instance, `{"silk curl 1":{"fit":"wave","radius":0.05}}` fits one curl. For direct control, see the `exit` direction and optional tip `offset` in millimeters, the return curve `knots` and the child `lane` examples in `fair/profiles.mjs`. The checks in `fair/guard.mjs` reject incompatible fields.
- Compare the sketch and result in `exports/hair-lab-03/sketches/CUT.png`. The left image includes your raw edit and the right shows the finished version. Look in `CUT-locks.json` in that folder for the requested and applied controls, fit strength, worst bend and any fallback. The sketch preview omits the full motion bake. Use the saved gallery exports to judge movement.

### Use a new drawing

For a new hairstyle, draw the whole group with `cutLock` before applying the fit. This lets the brush see its neighbours. In a module under `tools/hair-lab`, use the following after the last stroke and before the mesh is finished, painted or bound.

```js
import { refine } from "./fair/locks.mjs";
import { checkFaces } from "./strands/check-faces.mjs";

const report = refine(h, () => ({ fit: "auto" }));
checkFaces(h);
```

Use a fresh drawing for each build. The fit updates the supplied geometry once every selected lock has passed. Return `undefined` from the selector for locks to leave alone. Return a profile for a particular stroke to direct the sweep. See `fair/examples.mjs` for complete standalone drawings and `fair/profiles.mjs` for the four directed studies.

### Geometry checks

`fair/solve.mjs` controls sudden changes in direction and curvature while holding the first and last section of the supplied path. `fair/locks.mjs` checks the two edges in 3D, remaining length, tip width, triangle area, winding and crossings between distant rows within a lock. It tries other smoothing strengths or a smaller blend when necessary. The console reports fallbacks. If a legal numeric edit would still fold the surface, `fair/sketch.mjs` tries reducing a single control first. If there is no safe fit it rejects the edit before writing the cut. Check the silhouette from multiple angles and review any change to the intended gesture.

```sh
node --test tools/hair-lab/fair/test.mjs
node tools/hair-lab/fair/stress.mjs
```

The first command includes mirrored inputs, pinned sections and bad surface tests. The second exercises six sets of numeric edits over all 127 editable locks. These commands work without a browser or a previous bake.

### Rebuild the review

Build Labs 07 and 08 first, including their VRMs, recorded poses, flow matrices, reference stills and Tucked crown. The gallery reuses those inputs to show the same characters and cameras. From the repository root run the following in PowerShell.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/fair/trial.mjs honey inlay pearl ink dusk studio --sheet
node tools/hair-lab/fair/parts.mjs honey inlay pearl ink dusk studio
node tools/hair-lab/fair/trial.mjs auto honey --sheet
node tools/hair-lab/fair/parts.mjs auto honey
node tools/hair-lab/fair/movie.mjs --reuse
node tools/hair-lab/fair/animation.mjs
node tools/hair-lab/fair/face.mjs
node tools/hair-lab/fair/contact.mjs
node tools/hair-lab/fair/verify.mjs
node tools/hair-lab/fair/pack.mjs
node tools/hair-lab/fair/test-view.mjs --webkit --locate
node tools/hair-lab/strands/locate.mjs path/to/review.json
```

`trial.mjs` exports Smooth, Shaped with original paint (`form`) and Shaped. The baked positions, normals, skin weights and paint use the existing VRM rig. The solver runs during authoring only. The motion build requires FFmpeg. Omit `--reuse` after changing the renderer. Omit `--webkit` if the optional browser is unavailable. `--locate` checks the exported pins on a still, a kick frame and the isolated curl. It also checks which layer is visible where the upper curl crosses the fringe. Use the last command with a real **Review → Download JSON** file.

`verify.mjs` reopens 72 review exports and four automatic fits in Honey, compares the saved surface to a fresh build, checks invariants across six dyes and checks that the face and animation reports belong to the saved VRMs. The face test covers the selected locks from brow to jaw. The separate contact report compares the two longer cuts against the body and clothing. An overhead reach can still put an arm through the hair. Runtime collisions depend on the receiving engine and its setup.

Only `exports/hair-lab-03/fair/site` is the static review. Keep raw models, motion data and reports outside it.

## Lab 08 · High Pigtails

Start on Back. **Lab 07** shows the previous part. **Swept** has a narrow, slightly irregular part. **Tucked** turns some of the larger sections through the center and covers a few of the finer lines. On a phone, hold either new version to see the other, or open **Crown** to remove the tails. In that view, **In cut** restores the hairstyle, **Ties** leaves the attachments visible and **Base** shows the underlying surface. Turn through three angles in Honey. The separate **Reference** tab shows Aria under the reference lighting. The link below the notes reopens the matching angle in Lab 07 for comparison with the editor and the earlier motion tests.

Run Lab 07 first. The steps below need its exports, stills, reference images and VRM motion data. The first command accepts a single treatment and color, such as `crest honey`, for a quick proof. Build both versions with `--all` before packaging.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/plait/draft.mjs --all
node tools/hair-lab/plait/detail.mjs
node tools/hair-lab/plait/check.mjs
node tools/hair-lab/plait/grazing.mjs
node tools/hair-lab/plait/pack.mjs
node tools/hair-lab/plait/test.mjs --webkit
```

Open `exports/hair-lab-03/crown/index.html`. Omit `--webkit` to run the browser checks in Chrome only. The deployable directory is `crown`. Keep VRMs, intermediate renders and reports outside it. For a marked point use the JSON file, or pass the frame number and fractions from the copied note. Use `--ridge` for Swept and `--crest` for Tucked.

```sh
node tools/hair-lab/strands/locate.mjs path/to/Mazat-crown-08.json
node tools/hair-lab/strands/locate.mjs --crest tails 63 .57 .436
```

### Editing the part

- `plait/wrap.mjs` measures progress from the part toward either elastic, plus the angle around that tie. One chart covers the whole cap, including the seam in the UVs. It leaves the dye, outline and underside channels alone.
- In `plait/ridge.mjs` adjust `elbows` for the path of the part and `ribs` for the sections on either side. Each section starts from its own point on the part. `along` places a fine stroke within one section. `swept` paints the four frontmost folds in Tucked. A fold replaces the color inside its edge and casts a single shadow on the exposed side. When two shadows meet, use the stronger one. Keep a narrow transition for antialiasing.
- The earlier cap carried a vertical ripple through a ring of vertices that nearly meet at the top. `plait/apex.mjs` rounds that region and its normals in both new exports. It fades out before the elastic. Both variations share the same triangles, fit, springs and weights. Only their color texture and study label differ.
- `check.mjs` tests section order, continuity around each tie and whether changing the lower paint alters an opaque fold. It also compares the two VRMs in every color. `grazing.mjs` looks for very dark pixels surrounded by Honey on the isolated cap across 108 views. This is a relative check under the study lighting. Inspect the worst images in `exports/hair-lab-03/plait/inspect` before judging the result. A silhouette near another edge can also produce a dark pixel. These stills do not test a new animation rig.

## Lab 07 · Layers in motion

**Current** is the editor export. **Lab 06** is the painted overlap pass. **Lab 07** carries that work onto fitted, moving locks. Start on Tousled Shag in Right or Long Layers in Motion. In Motion, pick an action to pause on a featured moment. Step a single frame, switch versions, or zoom to mark a spot. The three versions share one synchronized clip. After a pause, the viewer fetches one corresponding WebP from the lossless render, so the point you select is independent of the browser’s H.264 seek behavior. The reference column is available with the stills. **Layers** compares the two experiments in Honey at three angles, showing the lock in the cut, the overlapping pieces, and the paint underneath.

Build Lab 06 and Stride first, including their VRMs and the motion matrices from `flow/basis.mjs`. Use the same library checkout for the entire run.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/stack/takes.mjs
node tools/hair-lab/stack/joined.mjs
node tools/hair-lab/stack/takes.mjs --joined
node tools/hair-lab/stack/check.mjs
node tools/hair-lab/stack/drape.mjs
node tools/hair-lab/finish/shots.mjs --joined
node tools/hair-lab/stack/peel.mjs --joined
node tools/hair-lab/finish/motion.mjs --joined
node tools/hair-lab/finish/package.mjs --joined
node tools/hair-lab/finish/test.mjs --joined --webkit
```

Open `exports/hair-lab-03/joined/index.html`. A WebKit installation is optional for local testing. To locate an exported mark or a point from copied notes, use the same meshes, motion takes and camera recipe used to build the viewer.

```sh
node tools/hair-lab/strands/locate.mjs path/to/Mazat-hair-lab-07.json
node tools/hair-lab/strands/locate.mjs --joined shag 61 .59 .48
node tools/hair-lab/strands/locate.mjs --joined layers F185 .466 .51
```

Use the version and the number after **Mark**. For the middle column use `--layer`. A leading F means a zero-based frame in the entire strip. The label in the viewer counts from 1 within the selected move. The locator replays from the start of that action, traces the selected camera ray and lists the first few hair surfaces by depth. A gap along the ray depends on the viewing angle. A mark on an outline can miss the physical surface, so check neighboring hits too.

### What to change

- At a crossing, keep the upper edge clean. End the lower accent underneath it. For a split that crosses several locks, `stack/bridge.mjs` traces one side silhouette on the supporting surfaces. The two overhangs on Tousled Shag use the stronger of their shadows where they meet. Change the side tone and the taper on moving ends in `stack/facet.mjs`.
- If two locks drift apart, check their weights in `stack/binding.mjs` and `stack/contact.mjs`. The first shares a local correction between a pair of short locks. The second constrains changes in the fitted lengths to four existing influences. The initial weights use the Lab 06 head turn and five idle or walking clips. The remaining twelve movements check other poses. The adjustment runs once at authoring time. The result uses ordinary VRM skin weights, color maps and springs.
- Change the ear fit on Long Layers in `stack/brace.mjs`. Settings for the short springs are in `stack/compose.mjs`. Check both a fast change of direction and a slow turn after retuning. A static haircut can score well on drift while losing the motion of its tips.

### What the checks cover

The export check compares all 24 study VRMs to the matching base, including outlines, topology and color variants. The motion test uses one rig and one outfit per cut. `stack/check.mjs` pairs points on the outer and inner surfaces in the authored overlap regions. It uses ten static views of hair alone to select points and measures the change of their spacing in 1,819 poses per cut after removing the motion of the supporting lock. The score is the largest displacement per pose, in millimeters. A point can be hidden in the final shot. This score cannot establish that a shadow is visibly wrong.

`stack/ear.mjs` checks the outer ears of the two cuts designed to cover them, from five directions on each side. `stack/drape.mjs` checks for new frames with body or garment intersections in High Pigtails and Long Layers relative to Stride. The punch and kick can still intersect the moving arm. Both reports stay under `exports/hair-lab-03/stack`. The gallery includes stills and silent video only.

## Lab 06 · Where locks overlap

Compare **Layered** to **Lab 05**. The same four cuts use the same lighting, geometry, outlines and motion as Lab 05. The later Flow and Stride rigs are separate movement studies. Hold an experimental still on a phone to see the other paint at the same angle and color. In **Layers**, turn the pair, lift the upper lock with **Under**, then use **In cut** to see the result in context. This comparison uses Honey to make subtle differences easier to see.

Build on Study 03 and Lab 05 outputs. Use `$env:MAZAT_HAIR_STUDY = "03"` in PowerShell. Run the following from the repository root. WebKit is optional.

```sh
node tools/hair-lab/stack/test.mjs
node tools/hair-lab/stack/export.mjs
node tools/hair-lab/finish/shots.mjs --layer
node tools/hair-lab/stack/peel.mjs
node tools/hair-lab/finish/motion.mjs --layer
node tools/hair-lab/finish/package.mjs --layer
node tools/hair-lab/finish/test.mjs --layer --webkit
```

The offline gallery is `exports/hair-lab-03/layer/index.html`. Generate a diagnostic ID view with `node tools/hair-lab/stack/plates.mjs`. To edit an overlap, locate a phone mark with `node tools/hair-lab/strands/locate.mjs path/to/feedback.json`, or use a copied mark such as `node tools/hair-lab/strands/locate.mjs --layer shag 63 .48 .52`. List the pairs with `node tools/hair-lab/sketch.mjs shag --layer --locks`.

```sh
node tools/hair-lab/sketch.mjs shag --layer "lock=low keel" "over=nape diagonal" lip=6 shade=.3 tone=honey
```

The named lock receives paint. The overhang casts the shape. Lip controls width in millimeters and shade controls darkness. Set either or both. This works alongside the local shape and crease controls in Lab 05. Compare the default with the edit in `exports/hair-lab-03/sketches/shag.png`. To keep an edit, change the matching row in `stack/contours.mjs` and rerun the build.

- `stack/paint.mjs` releases the parent pigment at the exposed split. It keeps the broad tones and draws the main edge once.
- `stack/cover.mjs` projects the actual upper surface from the authored angle. It traces a connected, tapered shadow on the receiving lock, checks depth again at each texel and combines overlapping shadows by taking the strongest. This protects near-flush crossings from dark spots. Check both sides when changing the locks.
- `stack/measure.mjs` estimates the visible area of each stroke in ten views of the neutral hair. It excludes the head and clothes. The exporter compares every VRM buffer with Lab 05 and allows only the base color image to differ. A recipe identifier is recorded in the asset metadata. All paint is baked. It cannot move across the lower lock as the two pieces bend apart. Watch the motion view before approving a long overhang.

## Stride · Arm clearance during movement

This comparison uses the Flow and Stride VRMs in six paired views of each cut. Run and Side are the same run. A tap enlarges one side, holding compares the other, and **Check for clipping** opens a frame strip. Tap a row to visit the next marked frame. The gallery reads only the selected clip. It carries no model or animation data.

Build Flow first. Use these commands for a separate gallery at `exports/hair-lab-03/stride/review/index.html`.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/flow/export.mjs --stride
node tools/hair-lab/fold/contacts.mjs --stride
node tools/hair-lab/flow/basis.mjs --activities
node tools/hair-lab/flow/basis.mjs --more
node tools/hair-lab/flow/activities-check.mjs
node tools/hair-lab/flow/activities-check.mjs --more
node tools/hair-lab/flow/framing.mjs
node tools/hair-lab/flow/film.mjs --stride
node tools/hair-lab/flow/package.mjs --stride
node tools/hair-lab/flow/test.mjs --stride --webkit
```

- `stride.mjs` bends the bundle around the path of the arm. The volumes and heights are hand tuned on Yvette. All locks in a bundle share the bend, including the short subdivisions. Only the outer face-framing locks on Long Layers have an extra clearance at the shoulder. Stride keeps the Flow bones, four weights per vertex and springs. It needs no playback code.
- The pose cache uses two spring updates per 30 fps frame and compares the computed skinning to samples from Three.js. Regenerate after changing outfits, skeletons, springs or animation. Each take is up to four seconds. Walking and running loop. Other actions stop before the first loop. The second set of clips exposed problems in the first fit, so both sets informed the result.
- `activities.json` and `additional.json` in the Flow output folder give the history, peak frame, affected sections and body groups. Counts are per frame with at least one detected crossing, even when hidden. The check tests the edges of triangles on the long hair sections against body and garment triangles in both directions. It samples the glTF alpha mask where they intersect. The scalp, tangencies, coplanar surfaces, hair against hair, intersections between frames and the apparent size of the defect are outside this check.
- On the two study exports, Stride still crosses the arms in the kick and punch. Increasing the permanent offset to avoid every action would change the resting silhouette. These clips are included to show the limit of this fit.

## Flow · High Pigtails and Long Layers

The **Lab 05** side is the Cel export. **Flow** changes the drape of the long sections and the transition between head and shoulder motion. **Detail** on High Pigtails shows the tapered return strand, the new color join and its attached offshoot. Tap either half to enlarge it. Hold the enlarged view to see the other version. **Key pose** pauses on an example. **Copy frame link** includes the cut, angle, frame and selected side. The link to Lab 05 opens the four original comparisons with the editor and references.

Build Study 05 first. These commands create a separate local viewer at `exports/hair-lab-03/flow/review/index.html`. The six pairs are silent H.264 clips. Each clip has one timeline so the halves stay in sync. The source VRMs and diagnostics stay outside the viewer.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/fold/relight.mjs
node tools/hair-lab/flow/export.mjs
node tools/hair-lab/flow/basis.mjs
node tools/hair-lab/flow/measure.mjs
node tools/hair-lab/fold/contacts.mjs
node tools/hair-lab/fold/contacts.mjs --flow
node tools/hair-lab/flow/check.mjs
node tools/hair-lab/flow/film.mjs
node tools/hair-lab/flow/package.mjs
node tools/hair-lab/flow/test.mjs --webkit
node tools/hair-lab/flow/sheet.mjs
```

### Editing an attachment

- Use `flow/pilot.mjs` for the two fits. The profiles are tuned to these Yvette study exports. The shoulder heights and clearances are in millimeters. The first and last weights return to the original rig. The output uses the existing joints and four normalized influences per vertex.
- Use `taperRoot` for the thickness of the buried end. The return strand separates from the larger lock over several rings. Its lighting and pigment come from the supporting surface through `coat` in `flow/export.mjs`.
- Use `profiles.tails.trace` to seat the small split. Set `at` along the parent and `across` across its front, both from 0 to 1. The tool mirrors the coordinate on the opposite side. `depth` is in millimeters under the face and `fade` is the fraction of the child affected by the position change. `atRoot` finds the actual triangle after fitting. The first ring inherits the interpolated skin weights at that point and the rest of the lock retains its own motion. There is no runtime constraint.
- Iterate with `node tools/hair-lab/flow/export.mjs tails honey inlay`, then `node tools/hair-lab/flow/film.mjs tails-join`. Rebuild all colors and clips before sharing. Regenerate the pose cache with `basis.mjs` after any change to animation, rig or source exports.

### Reading the checks

- `fold/relight.mjs` holds the four original cuts and cameras fixed while comparing Lab 04 and Cel with four light directions, three views and two dyes. The PNG sheets stay in `relight/`.
- `flow/analysis.json` measures length changes and **added** bend relative to each version's own rest pose. Length ratios use the same rails selected from the original cut. Bend is measured between successive cross-section centers from 1,052 to 1,451 mm above the origin. The fit check samples draped vertices against a 2 mm depth grid from 850 to 1,340 mm with a 3 mm threshold. An arm in front of the hair can register even when a gap exists. Inspect the paired footage.
- `contacts.json` and `flow/contacts.json` follow fixed points on the parent through 120 frames. The largest relative shifts can be deep inside the hair. `closePeak` restricts the measurement to sampled points originally within 1 mm of the supporting face. Neither metric measures a visible hole.
- These checks cover one controlled head turn on one outfit per style. They do not certify other builds, arbitrary animation, hats or bulky outerwear. Run a separate fit pass before using these changes in production.

## Study 05 · Cel shading and lock joins

**Current** is the editor hairstyle. **Lab 04** and **Cel** use the same custom cut, dye layout, rig, silhouette and outline settings. Cel changes the painted shadows and interior lighting normals. Try **Lock detail** → **Join** on Long Layers to see where the short strand starts. **Isolated** shows the exported pieces without their neighbours. Use **Motion** to compare the same frame. Reference images use different models, cameras and lighting.

Build Study 04 with its controls and reference stills first. Study 05 writes its own gallery to `exports/hair-lab-03/cel/index.html`. The 24 trial VRMs stay outside it under `exports/hair-lab-03/vrm/cel-*.vrm`.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/fold/test.mjs
node tools/hair-lab/fold/export.mjs
node tools/hair-lab/finish/shots.mjs --cel
node tools/hair-lab/strands/compare.mjs --cel
node tools/hair-lab/finish/motion.mjs --cel
node tools/hair-lab/finish/package.mjs --cel
node tools/hair-lab/finish/test.mjs --cel --webkit
```

### Adjust a painted shadow from a review mark

1. Enlarge a **Cel** still, use **Mark a spot** and save the notes. Pass the downloaded JSON to `node tools/hair-lab/strands/locate.mjs path/to/feedback.json`. The locator checks the visible surface and offers a command when the mark lands on an editable crease. For pasted text use `node tools/hair-lab/strands/locate.mjs --cel layers 60 .5426 .603`.
2. List the locks and usable lengths with `node tools/hair-lab/sketch.mjs layers --cel --locks`. A line marked *paint only* accepts crease edits. The remaining named locks also have shape controls.
3. Try `node tools/hair-lab/sketch.mjs layers --cel "lock=silk curl 1" at=.43681 across=.33947 span=.15 tone=inlay`. Inspect `exports/hair-lab-03/sketches/layers.png`. The default appears on the left. The trial leaves the recipe unchanged.
4. Set `at` along the lock from root to tip, inside the listed interval. Set `across` from 0 to 1 to move the shadow to the mark, or `pressure` from 0 to 1.8 to scale the contrast. Combine them if useful. The effect eases away over `span` on either side, from .04 to .4 of the lock length. A mirrored lock keeps its own values.
5. Keep a one-sided edit in the handles passed to `cel()` in `fold/export.mjs`, or edit the shared paths in `fold/paths.mjs` to change both sides. A negative path coordinate measures from the far edge. `fold/join.mjs` samples the nearest supporting surface at the base of each split and fades its shading into the new tip at build time. There is no new shader or simulation requirement.

The export check compares every binary view with Lab 04. Only hair pigment and normals may differ. The tests cover shortened, twisted and resized locks, seam normals, independent edits and unchanged dye and outline channels. For a shape change rebuild the Lab 04 control and repeat its fit checks.

## Study 04 · Sculpted locks

Use **Current** for the editor, **Matte** for the previous cut with quieter highlights and **Lab 04** for new shapes and painted seams. The same dye inputs can appear on different sections. The reference stills have their own cameras and lighting. **Motion** keeps all three renders on one timeline. **Lock detail** compares the same two named sections, main lock and attached tip, on the last two versions. Choose **In cut** to see their neighbours. The pieces are isolated from the exported meshes with their actual shading.

Build Study 03 including its reference stills, then run the finish comparison below. Both controls stay in place. Outputs for this round are in `exports/hair-lab-03/planes`. Open `index.html` there. VRMs and build intermediates stay outside the gallery.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/planes/test.mjs
node tools/hair-lab/planes/export.mjs
node tools/hair-lab/strands/framing.mjs --planes
node tools/hair-lab/finish/shots.mjs --planes
node tools/hair-lab/finish/motion.mjs --planes
node tools/hair-lab/strands/compare.mjs --planes
node tools/hair-lab/fit-check.mjs --planes --full --gear
node tools/hair-lab/gear.mjs --planes
node tools/hair-lab/finish/package.mjs --planes
node tools/hair-lab/finish/test.mjs --planes --webkit
```

### Closing the loop on one lock

1. Enlarge a Matte or Lab 04 still and use **Mark a spot**. Tap a point and optionally type a note. There's room for one mark per version, view and swatch. **Notes** lets you revisit the view or save feedback. A different mark on the same image requires removing the first. Nothing is sent automatically.
2. Use `node tools/hair-lab/strands/locate.mjs path/to/Mazat-hair-lab-04.json`. For text feedback, copy the three numbers after **Mark** into a command such as `node tools/hair-lab/strands/locate.mjs --planes tails 61 .422 .587`. The Matte and original Lab 03 meshes share the same positions, so omit the flag for either. Check the visible hit and nearby locks. Mesh order must match the retained VRM.
3. Prototype a revision with `node tools/hair-lab/sketch.mjs tails --planes "lock=ear return 1" trim=.12 tone=honey`. Use `--matte` for the previous cut. Changing a value keeps the other local edits. A trim shortens the guide from the end while keeping its point. Inspect the paired render before editing the recipe.
4. Use `planes/design.mjs` for lock edits and the profiles shared by layered sheets. Underlaps can be pushed beneath specific neighbours with `strands/tuck.mjs`. Each ring moves as one and retains its opening. For strokes crossing several locks, use the millimetre coordinates from the locator in `planes/combs.mjs`. A single chart unwraps the top of the head with the forehead toward positive Y. For individual facets use the reported across and along fractions in `planes/graphic.mjs`. These lines bake into the existing material. The shader, outline interface and rig are unchanged.

The test checks for reversed front triangles at the sampled controls, seated roots and deterministic poses. The export step compares the non-hair meshes and the rig, materials and spring definitions against Matte. See the limits at the end before judging fit.

## Study 03 · Custom locks

The four new cuts use independent lock shapes, secondary tips and color placement. There are no editor controls or runtime brush code. Current and Experiment use the same character, light, camera and dye inputs. The **Accent** swatch adds the same second dye to both versions so you can compare its placement. Motion and lock studies use **Honey**.

| New cut | Key | Cut controls | Featured lock | Visual reference |
| --- | --- | --- | --- | --- |
| Curved Bob | `curve` | `tuck`, `scallop`, `length` | `cheek crescent 1` | Jane Doe |
| Tousled Shag | `shag` | `sweep`, `turn`, `trail` | `leading sweep` | Lighter |
| Long Layers | `layers` | `swoop`, `curl`, `flare` | `silk curl 1` | Vivian |
| High Pigtails | `tails` | `lift`, `arc`, `kick` | `ribbon reprise 1` | Aria |

### Compare and review

- **Lock study** shows the earlier rounded brush and the sculpted brush on the same featured guide. **Lock only** isolates the actual triangles in each exported VRM, including the attached tip on the sculpted side. **In the cut** shows how the whole set of locks works together. Shading includes contact with neighbouring pieces. Tap either image to enlarge it, then tap again to switch. Notes are separate for each framing and angle.
- For a precise issue on the experimental cut, open **Mark a spot** below the votes. Tap to place or reposition the marker. Close and repeat for a second spot. Bookmarks restore the original image and point. A marker can have an optional note. **Review notes** exports the frame, swatch and normalized position in JSON. The gallery makes no uploads.
- Use **Reference** to compare with the selected still on a phone. Desktop also has **All three**. Reference lighting, model proportions and framing differ. **Compare 3 edits** shows three separate changes to the recipe, with the unedited design on the left in each case.

### Rebuild and iterate

Follow the dependencies under Study 02. Allow about 3 GB for a complete build with intermediate VRMs and diagnostics. In PowerShell use the following commands.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/build.mjs --full --webkit
```

Open `exports/hair-lab-03/gallery/index.html`. The optional `MAZAT_HAIR_REFS` root for this study contains `Phone/refs/{jane,lighter,vivian,aria}-{0…6,c0…c6}.webp`. Only include stills you can use. Keep galleries, diagnostics and models in the ignored exports directory.

For a single-cut rebuild, follow the Study 01 commands with the new key and the study variable above. Also run `node tools/hair-lab/strands/test.mjs` before export and `node tools/hair-lab/strands/compare.mjs layers` before assembly. The latter rebuilds the three angles for the featured lock. Run `node tools/hair-lab/strands/framing.mjs` after changing a silhouette, camera or animation. It projects every hair vertex into every full view and every frame of the eight motion clips.

```sh
node tools/hair-lab/sketch.mjs layers --locks
node tools/hair-lab/sketch.mjs layers "lock=silk curl 1" bend=8 twist=15 width=.85 tone=inlay
node tools/hair-lab/strands/locate.mjs path/to/Mazat-hair-lab-locks-03.json
node tools/hair-lab/strands/locate.mjs curve 60 .439 .444
```

- `sketch` selects the study from the key. Use `--help` for ranges. Local edits require a named lock. `bend` and `push` move the tip across and out in millimeters, `twist` uses degrees, `width` and `depth` are ratios, and positive `taper` narrows the end. Edits ease away from the root. An attached tip follows the parent. The paired proof is under `exports/hair-lab-03/sketches`.
- `locate` uses the original local checkout and its exported Honey VRMs. Gallery colors share one mesh. Pass feedback JSON or a key, gallery view number and x/y fractions from the top left of the image. The number is the second field of the gallery link after the hash. This command projects a ray into the posed model and reports the hit section, nearby sections and an example edit command. A hit on an outline can fall outside the mesh. Inspect the adjacent sections before changing a guide.
- `strands/lock.mjs` sweeps the broad face and its narrow return over the guide. The brush limits compression at tight bends and checks the sampled sections for edges that would run backwards. `seat.mjs` drapes selected locks over existing surfaces while leaving the ends free. `bundle.mjs` groups several locks on one moving oval path. `pigment.mjs` draws tone and dye boundaries in the same coordinates as the shaped ridge.
- `strands/test.mjs` checks triangle winding on the front of each sculpted lock for default cuts, limit combinations, gallery edits and two local edit extremes on each featured lock. These checks cover the authored surface before fitting. They cannot prove that arbitrary poses, parameter combinations or neighbouring pieces will never intersect.

### Finish comparison

Build Study 03 once, then run this separate experiment in the same checkout. Keep its gallery and VRMs in place. The commands read them without changing the original cuts.

```powershell
$env:MAZAT_HAIR_STUDY = "03"
node tools/hair-lab/finish/export.mjs
node tools/hair-lab/finish/shots.mjs
node tools/hair-lab/finish/motion.mjs
node tools/hair-lab/finish/package.mjs
node tools/hair-lab/finish/test.mjs --webkit
```

Open `exports/hair-lab-03/finish/index.html`. Compare **Lab 03**, **Matte** and **Satin** at seven angles in both framings. References come from the same four local still sets. Each cut has one synchronized **Motion** clip showing the Accent swatch. Scrubbing pauses it. Switching finishes on a phone preserves the frame. Notes are local to this comparison and can bookmark a frame or a still. Use **Notes** to export them.

- `strands/locate.mjs` reports coordinates on the lock at the hit. The transverse coordinate `r` respects the side of the face and `v` runs from root to tip. The scalp has a separate polar chart.
- `finish/strokes.mjs` stores curves for selected locks. `finish/paint.mjs` draws pigment and reflected light into the export maps. Both new treatments use the same paint and color-dependent rim gain. Satin adds short glints. No per-frame shader changes are needed.
- The export check compares each experiment with its control, including the mesh, skin, normals, outlines and spring setup. The still renderer also checks that the only difference between Matte and Satin is the hair reflection map. Use matching keys and swatches on the first two commands for a partial rebuild, such as `shag inlay`. Rebuild the motion for that cut after an Accent change.

## Study 02 · Four cuts

Use this study to compare each original cut with the same cut in your checkout of Mazat. Both sides use real VRM exports, the AAA Anime shader, the same rig, light, pose, camera and dye settings. **Studio** pairs a different hair and brow color for each cut. **Honey**, **Ink**, **Pearl** and **Dusk** make it easier to compare materials across cuts. **Motion** uses Honey.

| Design | Key | Local adjustments | Visual reference |
| --- | --- | --- | --- |
| Parted Bob | `bob` | `swing`, `fringe`, `length` | Belle |
| Straight Fringe | `fringe` | `step`, `width`, `length` | Hoshimi Miyabi |
| Braided Bun | `coronet` | `roll`, `weave`, `sweep` | Evelyn |
| Swept Fade | `sweep` | `lift`, `wing`, `slope` | Wise and a supplemental look at Welt Yang |

### Try one change

After `npm ci`, these commands render a paired sheet of twelve angles without building either gallery. The first command lists the defaults and supported ranges. Length offsets use millimeters on the guide head. The other settings are design-specific multipliers or proportions.

```sh
node tools/hair-lab/sketch.mjs --help
node tools/hair-lab/sketch.mjs bob swing=.38 length=8 tone=studio
node tools/hair-lab/sketch.mjs coronet roll=.82 weave=.85 sweep=.32 tone=studio
```

Open `exports/hair-lab-02/sketches/<key>.png`. Each pair shows the authored default on the left and the change on the right. Each run replaces the previous sketch for that cut. The trial VRMs under `vrm/sketch-*` stay separate from the study exports. To keep a change, edit the third value of the corresponding range in `salon/index.mjs` and run the study again.

### Build the gallery

Use Node 24, Chrome with WebGL 2 and FFmpeg with ffprobe, H.264 and WebP support. Plan for about 2 GB beyond the checkout and dependencies. In PowerShell, run

```powershell
$env:MAZAT_HAIR_STUDY = "02"
node tools/hair-lab/build.mjs --full --webkit
```

On macOS or Linux set `export MAZAT_HAIR_STUDY=02`. Omit `--webkit` if Playwright WebKit is unavailable. The study selection applies to each of the individual steps below, too. Open `exports/hair-lab-02/gallery/index.html` for the result. Use `node tools/hair-lab/assemble.mjs --ui` for a UI-only refresh. Only serve the static gallery directory. Keep the exported VRMs, projects and diagnostics out of public builds.

The outside reference stills are optional. Set `MAZAT_HAIR_REFS` to your local image study before assembly to include them. The expected inputs are `Phone/refs/{belle,miyabi,evelyn,wise}-{0…6,c0…c6}.webp` and `study/Welt0.jpg`, `study/Welt2.jpg`. These are comparison stills only. No outside geometry, textures or reference files are required to build the cuts. Assemble in a fresh output folder if switching to a build without reference stills.

- **All three** shows the two Mazat exports and the nearest available still on desktop. On phones, switch between **Compare** and **Reference**. Tap the reference name for seven views in two framings. **Compare this angle** matches the camera turn and pitch on both Mazat exports. Free rotation uses the closest reference still. The original stills have independent lighting and framing.
- **Compare 3 edits** shows one changed control at a time from three angles. Further down, inspect hair-only triangle counts, spring chains and four headwear or clothing examples from four angles each.
- The same rotation, motion and feedback tools described below work here. This study has a separate note history.

### Construction

- `salon/comb.mjs` transports a frame along a guide, places locks around a cross section and cuts panels to a shared bevel. Each file named after a cut chooses a part, layering, local controls and painted strokes.
- `salon/bind.mjs` fits a pinned three-strand plait to the head with rays and rolls overlapping sections into a low bun. `salon/finish.mjs` paints the contact shadow, broad planes, highlights and outline width into the exported textures.
- `salon/probes.mjs` checks that an edit changes the intended shape while preserving the independent anchors. `verify.mjs` exercises every corner of each control range, validates the exported skin weights and compares all current cuts to the unmodified exporter byte for byte.
- `fit-check.mjs --full` tests both base rigs and five length and volume combinations. Read the scope of the shell checks below. Inspect unusual game poses separately.

## Study 01 · One base, four styles

Leave `MAZAT_HAIR_STUDY` unset or set it to `01` to select this study.

### Review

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

### Rebuild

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

### Authoring

1. `roots.mjs` lays down a fitted scalp, a single offset part and the face-framing locks. `guides.mjs` describes seven back sections and validates the controls. Width, length, bend and direction are authored per section.
2. `groom.mjs` leaves the sections loose, tensions them into a ponytail, groups them into three interwoven bundles or winds them into a coil. `finish.mjs` adds bands and the bound ends. Measurements are in millimeters on the neutral guide head.
3. `ink.mjs` paints broad continuous sweeps in head space. The strokes converge toward the fastening. Local shading follows the weave and coil. A baked MToon width texture favors visible edges over buried seams.
4. `session.mjs` redirects one import inside the export process. `mount.mjs` supplies each mesh to Mazat's usual garment fit, skinning and VRM export. A low band keeps its upper rows anchored to the head. The free lengths fade into the normal shoulder drape and spring weights.
5. `stage.js` loads the saved VRMs through Mazat's Three.js integration. The gallery ships stills and silent MP4s. It needs no WebGL renderer or hair simulation at review time.

The shared front in Study 01 is intentional. The test asks whether a character keeps the same identity as the back is gathered or released. The tools do not add a haircut workflow to character creation. A pilot VRM contains the finished mesh and `asset.extras.mazatHair` identifies the study, construction settings and source motion profile. The pilot IDs have no editor catalog registration. Keep these files as review artifacts.

## Checks and limits

- `verify.mjs` compares each control to a direct editor export byte for byte, checks skinned buffers, MToon outlines, VRM spring bindings and the elastic attachment, and checks MP4 metadata. All four experimental cuts stay below 30,000 hair triangles each.
- In Study 01, `study.mjs` checks the shared fringe vertex positions across the four styles and their single-control variants before draping.
- `motion.mjs` renders eight seconds at 30 fps. It measures a sample of vertices with and without hair spring rotations in the same pose. Each long cut also needs a moving lower section.
- `fit-check.mjs` tests default length and volume and all four extremes. The independent clothing shell flags more than one hair vertex over 3 mm inside a garment below the head. Hoods and packs intentionally enclose hair. These cases get buffer checks and representative visual examples. A resting fit check cannot rule out clipping in every animation.
- `test-gallery.mjs` covers local files, mobile and desktop views, scrubbing, frame bookmarks, blocked storage and feedback export. An optional HTTPS gallery URL tests the shared copy.
- The measured outputs cover Mazat's Three.js viewer. This experiment has no other engine-specific validation or timing study of authoring productivity.
