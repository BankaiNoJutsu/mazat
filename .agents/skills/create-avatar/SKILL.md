---
name: create-avatar
description: Build an editable Mazat character from a written brief, reference photos, or an existing project. Use for choosing a starter, shaping features, applying Anime makeup and hair motion, choosing fitted clothing, and exporting VRM 1.0 with MToon.
---

## Understand the design

Work in the project directory given by the user. If the user provided neither a reference nor a description, ask for one. Treat images as visual references. Use the requested silhouette, eye and brow shapes, face proportions, hair length and volume, outfit cut, colors and styling details. A written preference takes precedence over an inferred detail. Ask about the body starter only if the user has a preference you cannot determine from the brief. Keep source photos local and out of the exported project.

## Start from the right input

- **New** — Use a `body` ("Female" or "Male") or a `template` ID. A template keeps its look unless overridden. See `public/library/templates/<id>-full.webp`. Try `{"template":"akane","name":"Aya","hair":"White"}` for a small change. Use one of [Lina](../../../examples/anime-detailed.json) or [Sora](../../../examples/wardrobe.json) as a starting recipe if it fits.
- **Saved project** — Copy the full file. Modify the requested fields in place on the copy. Keep any custom maps, original build, manual motion and unrequested layers. Preserve embedded source data programmatically to avoid putting large base64 strings into chat.
- **Only a VRM** — Follow [edit-avatar-item](../edit-avatar-item/SKILL.md) using `inputVrm`. Skip starter selection. If a full installation unexpectedly reports `importOnly`, check the root and matching `public/library` first.

## Search the installed library

Use Node 22.12+ in the Mazat root. Install missing dependencies with `npm ci` (desktop ZIP, `npm ci --omit=dev`). In PowerShell use `npm.cmd` if needed. Pick **one** interface and run only the needed lookups.

| Need | CLI after `node tools/create.mjs` | MCP |
| --- | --- | --- |
| Search by name | `--find "Loose waves" "Rose petal" hoodie --body Female` | `find_assets({"terms":["Loose waves","Rose petal","hoodie"],"body":"Female"})` |
| Match both [tags](../../../AGENTS.md#tags) | `--find "Cozy Casual" --slot Tops --body Male` | `find_assets({"terms":["Cozy Casual"],"slot":"Tops","body":"Male"})` |
| Read specific options | `--list hair detailed.designs.iris` | `avatar_options({"fields":["hair","detailed.designs.iris"]})` |
| Browse beyond five matches | `--pieces bob --slot AllHair` | `list_pieces({"query":"bob","slot":"AllHair","compact":true})` |
| Alternate finishes and dye keys | `--pieces Tops-009 --details` | `list_pieces({"query":"Tops-009"})` |

Inspect the previews. For “navy hoodie” a partial result can say `matched: "hoodie"`. Apply the navy color separately. Combine the chosen `set` fields into **one** recipe by slot. Merge `detailed` keys (for example iris plus makeup) individually. Use `primary` as a key inside `tints`. Keep `autoMotion`, `preview` and other search metadata out of the recipe. Try a shorter name or use `--offset` with `nextOffset` for another page of pieces. Filtered `--list` and `avatar_options` results use the exact requested paths as keys, such as `options["detailed.designs.iris"]`.

Prefer nearby library cuts, colors and patterns. Explain visible differences. Only for requested custom clothing, [author a reusable fitted piece](../../../docs/wardrobe-authoring.md) based on similar cuts. Keep clothing in Mazat. Raw stock IDs cannot be worn.

### Anime

For detailed anatomy, independent face designs, makeup or automatic hair motion, start with [Lina's recipe](../../../examples/anime-detailed.json). Use `build: "AnimeDetailed"` and a separate shader such as `shading.preset: "AAA Anime"`. Preserve a saved character's build and unrequested choices.

- Request only the needed controls, such as `--list detailed.Female` or the same field in `avatar_options`. Pick `detailed.preset` for the body and apply absolute overrides in `detailed.values`. Female `bust` ranges from 0 to 700, with visual A–H landmarks every 100. Female `detailed.motion` controls body springs independently of hair.
- Select IDs from `detailed.designs` for `detailed.eye`, `detailed.iris`, `detailed.brow` and `detailed.mouth`. Use `base` for the original feature. Clear a top-level `eyeColor` override to restore the iris palette.
- For a makeup look, copy **both** `detailed.makeup.looks.<key>.makeup` from the options into the recipe's `detailed.makeup` and that look's `lip` hex into the recipe's top-level `lip`. For a single edit, change only that control. Use `detailed.skinColor` for a custom skin hex. Keep `facePaint` separate.
- Choose one complete cut from `detailed.styles`. Place an `AllHair-…` ID in `locks.AllHair`, or put a rig ID in `style` and clear `locks` to `{}`. Use `hair`, `values.hairLength` and `values.hairVolume` as usual. Adjust `detailed.saturation` from 0 (Natural) to 100 (Classic), `detailed.tips` for tip color and `detailed.reach` from 0 to 1.
- Leave `detailed.hairMotion` on `auto` to follow the cut. The catalog shows the **resolved** response. Copying it into the project selects a fixed strength. Keep manual choices (`off`, `subtle`, `natural`, `expressive`, `dynamic`) during unrelated edits.

Check the [export and playback steps](../../../docs/anime-detailed.md#check-an-export). Blink and smile to check makeup. Turn and stop to check hair against collars, packs, hats and hoods. Lina should reopen on Auto and export with Expressive hair springs.

### Other builds and shared controls

Use `AnimeDetailed` for Anime, `PS2` for retro or `Chibi` for compact proportions. For example, `{"template":"mika","build":"Chibi"}` exports a smaller rig with Mika's look. Keep the automatic PS2 shader on export. Its geometry and color maps alone only approximate the look.

- Use a `tone` number from `skinTones` for a matched SkinColor face/body pair or `fantasySkinTones` for non-human colors and a listed `hair` label for cel shading. Zero tone and empty hair retain source maps.
- Use `shading` for rendering preferences. New Anime starters default to `{"preset":"AAA Anime"}`. Choose `Toon` for flat color, `Simple` for cel shading or `Manga` for monochrome ink. Use `avatar_options` for control ranges. Preserve existing overrides during revisions. The project stores light settings. New Anime exports also carry light hints for the kit. The destination must provide its own lighting and rendering passes. Textures and MToon material controls travel with the VRM.
- For Classic, Chibi and PS2, pick a listed `iris`, optional `eyeColor` as #RRGGBB and numeric `brow`. On any build, set `browColor` to `"hair"` or a `#RRGGBB` value, or leave the saved value unchanged. Check `public/library/features` for swatches.
- Set only relevant `values` using the exact feature keys. Start with subtle changes in the range −30 to 30. Limits are −100 and 100.
- For headwear, use a listed `hat` style or `"none"`. Set `hatColors` to override the crown, band and accent colors, e.g. `{"hat":"ranger","hatColors":{"primary":"#794328","secondary":"#202942","tertiary":"#edb550"}}`. Hair fits under the hat automatically. Clear `hatColors` when changing styles to restore the new default palette.
- Animal ears support optional `earColors` overrides. For example, `{"ears":"dog","earColors":{"primary":"#563323","secondary":"#d68983","tertiary":"#ffe6c3"}}` colors the fur, inner ear and tuft. Omit any channel to keep its original color.
- Use a fitted garment’s material keys or an imported VRM’s material indices for `tints` (#RRGGBB) or `textures` (base64-encoded UV-matched PNG data without the data URL prefix). Clear obsolete keys only for items being replaced. Follow the sibling edit-avatar-item skill for custom surface work.

See [tactical gear](../../../docs/tactical-gear.md) for helmets, optics, comms, layered armor, packs, uniforms and their slot conflicts.

### PS2 and older projects

Use `sculpt` for PS2 and for editing legacy `Sculpt` builds. Choose `sculpt.preset` from Slim, Athletic, Curvy and Hourglass for Female or Slim, Athletic, Muscular and Heavyweight for Male. Check `avatar_options` for the exact keys by body. Use absolute overrides under `sculpt.values` in the range −100 to 100, for example `{"body":"Male","build":"PS2","sculpt":{"preset":"Muscular","values":{"arms":72,"frame":65}}}`. Ordinary `values` still controls the face and hair. Its five body sliders apply only in the other styles. Preserve both sets of settings on edits. Check the fit in motion. Save the editable project alongside the baked VRM.

### Fitted parts

- A supplied `wear` replaces the selection. Include the desired `InnerTop`, `InnerBottom`, shoes and accessories. Use separates or `Onepiece`. The male ribbed tank uses `"InnerTop":"InnerTop-003"`, with `"InnerTop-003.layer":"#ffffff"` for white. Keep old bundled rig outfits only to preserve existing projects.
- Use `sideKey` in an accessory result to set the wearer’s side in `sides`. For different items on the two sides, put the opposite ID under the same key in `pairs`. Keep `headpiece` and `earrings` at the top level. See [Rei's recipe](../../../examples/asymmetric.json) and the [accessory guide](../../../docs/accessories.md).
- Use `preserveFullBody: true` if the user wants all skin under fitted clothes in the VRM. Check for clipping in motion with that setting.
- A clothing search groups finishes of the same cut. For alternatives use the chosen `finishes[].id` in `wear` and that finish's `dyes[].key` in `tints`. See [Sora's recipe](../../../examples/wardrobe.json). Inspect panel boundaries on the result. Use `materials[].key` to recolor a whole surface. A `.layer` key controls a painted layer. Numeric VRM indices can move when the outfit changes.
- For a full style, replace all of `locks`. Bald uses `{"locks":{"AllHair":"Bald"}}`. Modular hair is limited to Anime, Chibi and PS2. Search by slot such as `Front` or `Back` with `--pieces`. Legacy cuts move with the head. Check the neckline and scalp from multiple angles.

## Produce and check both files

Call `create_avatar` with a recipe object and simple output stem, or save a UTF-8 JSON recipe and run `node tools/create.mjs recipe.json sora`. Each run makes a new directory in exports. This example uses a fitted tee, trousers and sneakers with a layered crop.

```json
{
  "name": "Sora",
  "base": "Yvette-Proto",
  "style": "Astrid",
  "wear": {"Tops":"Tops-007","Bottoms":"Bottoms-003","Shoes":"Shoes-007","InnerBottom":"InnerBottom-001","InnerTop":"InnerTop-005"},
  "hair": "Blond",
  "tone": 17,
  "iris": "Rimor",
  "eyeColor": "#3676be",
  "brow": 151,
  "values": {"eyeSize": 12, "jaw": -10, "hairVolume": 8},
  "tints": {"Tops-007.0.primary": "#6547ab"}
}
```

Confirm both output paths exist and check the reported MToon count. Use **Open character** to inspect the project, then reopen the exported VRM. Check the face, clothing coverage and fit. For engine delivery follow [import-mazat](../import-mazat/SKILL.md) and compare a target render against the kit PNG. A material count alone cannot verify shading. Explain approximations and untested views. Give the user both absolute file paths. Keep original assets and prior versions intact.
