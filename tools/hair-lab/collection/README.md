# Lab 11 · Mixed collection

This experiment builds replacement hair for the Anime catalog in a separate export session. It leaves the editor's assets, template choices, saved IDs and shader unchanged. All generated files belong under the ignored `exports/hair-lab-05/` directory.

## Review a cut

Open the batch name to jump to **To review**, **Updated** or **Revisions**. The original four pilot cuts start approved. Each alternate finish on Braided Bun, Coiled Bun and Twisted Bun has its own review record. A changed render keeps the earlier notes and marks the cut **Updated** until it is reviewed again.

- Compare **Current** with **Mixed** at the same angle and color. **Reference** uses separate stills with their own framing. **Motion** compares both VRMs in Honey through the same four actions.
- Drag to turn. Use **Forehead** for the fringe, **Details** for the crown and nape and **Full** for the whole silhouette. Pin an issue on Mixed to capture the lock, view and tone.
- **Review** exports the decisions and pins as JSON. Import them on another device to continue. Notes are local to this browser and origin. Export before switching browsers or clearing storage.
- A link like `#cut=curtain&view=full&angle=12&tone=honey&show=mixed` opens the Curtain Part nape. The link carries the view only.

## Change a recipe

1. Find the key in [list.mjs](list.mjs). Its base is the editor's stable hair ID. `b0` holds the four pilot cuts and `b1` through `b14` group the other 56 by family. Selecting a batch includes its alternate finishes.
2. Follow `design()` in [build.mjs](build.mjs) to the family recipe. Use [studio.mjs](studio.mjs) to trace an existing guide, draw a lock in millimeters or preserve the three rails of an angled panel. Reserve surfaces for liners, plaits, ties and other structures with their own topology.
3. Give each stroke a unique name. Start with the automatic fit. Use a `lead` profile for the silhouettes that define the style, including at least one fringe. Check the crown, both temples, back, underside and forehead. When a lower strand shows through, adjust its depth and taper under the upper strand.
4. Review the fixed and moving portions separately. A pinned braid still has to resize with the hair beneath it. Each spring should influence real vertices. Check the slider extremes with a hat and the long ends with shoulder gear.

## Reproduce the study

Run from the repository root with the project dependencies installed, Node 24, Chrome, a Playwright WebKit build compatible with the installed `playwright-core`, FFmpeg and ffprobe. The tests and recipe builds need no external references. Use a local reference gallery only when packing the site. For each lowercase muse key in [list.mjs](list.mjs), supply seven regular and seven close stills in `Phone/refs/`, e.g. `belle-0.webp` through `belle-6.webp` and `belle-c0.webp` through `belle-c6.webp`.

```powershell
$env:MAZAT_HAIR_STUDY = "05"
node --test tools/hair-lab/collection/test.mjs
node tools/hair-lab/collection/stock.mjs b6 honey
node tools/hair-lab/collection/build.mjs b6 honey
node tools/hair-lab/collection/proof.mjs b6 --both
```

Inspect the contact sheets in `proof/`. For a faster geometry pass, `build.mjs b6 --design` writes only diagnostics. Replace `b6` with a single key to iterate on one cut. Rebuild all tones before packaging that cut.

```powershell
node tools/hair-lab/collection/stock.mjs --all
node tools/hair-lab/collection/build.mjs --all
node tools/hair-lab/collection/audit.mjs --all --colors
node tools/hair-lab/collection/audit.mjs --all --rebuild
node tools/hair-lab/collection/proof.mjs --all --both
node tools/hair-lab/collection/fit.mjs --all --full
node tools/hair-lab/collection/fit.mjs --all --gear --keep
node tools/hair-lab/collection/gear.mjs --all
node tools/hair-lab/collection/frames.mjs --all
node tools/hair-lab/collection/overlap.mjs --all --gaps
node tools/hair-lab/collection/motion.mjs --all
$env:MAZAT_HAIR_REFS = "D:/path/to/reference-gallery"
node tools/hair-lab/collection/pack.mjs --all --strict
node tools/hair-lab/collection/qa-web.mjs
python -m http.server 8091 --bind 127.0.0.1 --directory exports/hair-lab-05/site
```

- `audit` checks the geometry, weights, spring identities and live joint influences of the exported VRMs. `--colors` compares six dyes per version. `--rebuild` compares Honey exports byte for byte with a fresh build. If a stock editor control differs after a long batch, it also checks a fresh isolated editor process and reports the discrepancy.
- `fit --full` tests both rigs at the default size and four slider extremes with the upper wardrobe. For open garments, it flags two or more vertices over 3 mm inside the sampled garment below the head. Closed layers get mesh and skinning checks. Use the gear sheets in `validation/` for the cap, helmet, hood and rucksack. Review the motion clips for pose-dependent intersections.
- `overlap` flags possible visual gaps in the lock masks. Inspect them before editing, since an opening in a braid can be intentional.
- `frames` and `motion` accept `--reuse` for unchanged inputs. Rebuild without it after changing render code. `pack` requires full batches and rejects stale inputs and unexpected files. Use a fresh output directory when reducing the batch set. Only `site/` is intended for a preview. Keep all VRMs, rig measurements, source models and reference meshes private.
- `qa-web` serves the local bundle automatically. Set `LAB_REVIEW_URL` to check an existing preview instead. It tests touch layouts, comparisons, pins, previous revisions, note transfer, alternate finishes and playback.
