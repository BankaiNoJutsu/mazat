# Mazat agent guide

Mazat builds rigged 3D characters. Use the fitted library, create the character and deliver an editable `.avatar.json` plus a VRM 1.0. If the user requests a game or scene, also [integrate the shader and verify playback](#engine-delivery).

## What did the user give you?

- **Brief or reference** — Preserve explicit choices. Infer sensible defaults for the rest. Ask only about blocking decisions. Keep photos local. Follow the creation steps below.
- **Saved project** — Copy the whole `.avatar.json`, edit only the requested fields and [export](#export-and-check). Saved files use `base`. If the body is needed, match `base` to the `id` in `node tools/create.mjs --list rigs`. For “only recolor the hoodie”, change its equipped dye key in `tints`. Compare the project diff. Keep every other setting, including manual motion.
- **VRM only** — For import, go to [engine delivery](#engine-delivery). For edits, [inspect the materials](.agents/skills/edit-avatar-item/SKILL.md). The VRM lacks the editable recipe. Omit `shading` to preserve source materials.

Work in the Mazat root. If dependencies are missing use Node 22.12+ and `npm ci` in a checkout or `npm ci --omit=dev` in a desktop ZIP. Pick CLI **or** MCP. Read only the references relevant to the task.

## Choose a build

| Intent | `build` | Main features |
| --- | --- | --- |
| Anime for PC, console or detailed characters | `AnimeDetailed` | Default Anime, full-height figure, face designs, makeup and complete hairstyles with springs |
| Chibi, mobile or distant gameplay | `Chibi` | Compact silhouette, readable expressions |
| Early 2000s retro | `PS2` | Faceted geometry, low-res textures, dedicated shader |

For a new character set `name` and choose `body` or a `template` ID. The output filename does not set the character’s name. Templates retain their build. Anime uses `detailed.preset`. PS2 uses `sculpt.preset`. These starters default to Athletic. Chibi has its own proportions.

Keep `Sculpt` (Anime Classic) and its modular hair on older projects. Preserve old shading IDs when editing.

- `Female` — Slim, Athletic, Curvy, Hourglass
- `Male` — Slim, Athletic, Muscular, Heavyweight

## Look up several choices at once

```sh
node tools/create.mjs --find "Loose waves" "Soft arch" "Rose petal" hoodie jeans sneakers --body Female
```

Or use MCP `find_assets` with `{"terms":["Loose waves","Soft arch","Rose petal","hoodie","jeans","sneakers"],"body":"Female"}`. A `matched` field means only part of the phrase matched. Check colors separately. Inspect previews under `public/library/`. **Merge only the chosen `set` fields by key** into one recipe. Keep one `wear` and one `detailed` object.

- **Eyewear** — Search names like `round glasses`, `aviators` or `eyepatch` with `--find` or `find_assets`. Apply `eyewear` at the top level. Use `eyewearColors` with `primary`, `secondary` and `tertiary` hex colors. For `patch`, `medical` or `monocle`, set `eyewearSide` to the wearer’s `left` (default) or `right`. Stow helmet optics with `opticsRaised: true` and avoid gas masks and closed visors.
- **Clothes** — `wear` replaces the entire outfit. Include the returned `baseLayers` inside it plus shoes and all wanted pieces. Choose separates or `Onepiece`. Use each `primary` value as a key in `tints` with a hex color. See [a dressed recipe](examples/wardrobe.json).
- **Accessories** — Search `hair clip`, `ear cuffs`, `watch` or `fox charm`. Use the returned `set` fields. A `sideKey` allows `left`, `right` or `both` from the character’s perspective. Put the first item’s side in `sides` and a different item ID for the opposite side in `pairs`, both keyed by `sideKey`. See [a mixed pair](examples/asymmetric.json) and [fit and color controls](docs/accessories.md).
- **Hair** — For Anime use one complete cut. For an `AllHair-…` ID replace `locks` with `{"AllHair":"<id>"}`. For a rig haircut set **both** `style` and `locks: {}` as returned. Keep existing `detailed.tips` and `detailed.reach`. Bald uses `{"locks":{"AllHair":"Bald"}}`. Use a palette label in `hair` and `"browColor":"hair"` to match.
- **Motion** — For new characters use `"hairMotion":"auto"` inside `detailed`. Keep manual choices on edits. The result `autoMotion` describes that haircut. Copying it locks a strength across cuts. `detailed.motion` controls female body springs separately.
- **Face** — Inside `detailed` use design IDs for `eye`, `iris`, `brow` and `mouth`. A makeup look supplies both `detailed.makeup` and top-level `lip`. See [a runnable recipe](examples/anime-detailed.json) and [controls](docs/anime-detailed.md).

For alternative finishes use `node tools/create.mjs --pieces Tops-009 --details` or `list_pieces` on the selected ID. For specific controls use `node tools/create.mjs --list hair detailed.designs.iris` or `avatar_options` with `fields`. Skip the full catalog for routine tasks.

If a match is missing, broaden the name or [search by tag](#tags). Use the nearest fitted piece and explain the difference. Only [author new clothes](docs/wardrobe-authoring.md) on request, as reusable Mazat library items based on similar cuts. Avoid makeshift geometry or painted substitutes in the game engine.

## Export and check

For a new Anime character, use **AAA Anime** (the default) for warm skin, shaped cheek shadows, hair highlights, cool rim light and garment edges. Set `shading.preset` to **Simple** for crisp cel shadows, **Toon** for flatter colors or **Manga** for black-and-white ink. PS2 applies its dedicated shader. Old project IDs `Anime` and `Flat` mean Simple and Toon. Hoyo and Illustrated retain their legacy look.

Save the recipe as UTF-8 JSON. For example, `{"name":"Maya","body":"Female","build":"AnimeDetailed","detailed":{"preset":"Athletic","hairMotion":"auto"}}` uses the starter outfit. Run `node tools/create.mjs recipe.json hero` or `create_avatar` with `recipe` and `stem`. Each run creates a new folder under `exports/`.

1. Check build, shading and MToon count. On Anime check `hairMotion.choice`, `resolved` and `chains`. Bald and Off have zero hair chains.
2. Reopen both outputs. Check layers, armpits and hems. Test available expressions, turn the head and stop. Check hair against collars and gear.
3. Return both absolute paths, build, physique, shader and visible compromises. Distinguish file checks from rendered and animated checks. Report unverified steps.

## Engine delivery

Follow [import-mazat](.agents/skills/import-mazat/SKILL.md). Use **Home → Integrate with agent** with the final VRM. Read the matching kit’s AGENTS.md and manifest. Keep the full ID, MToon materials, expressions and `VRMC_springBone`. Compare a real render with `references/<id>.png` before changing lights. Test motion separately. Bring the verified shader and render passes into the delivered scene.

| Target | First check |
| --- | --- |
| Three.js | Kit loader. Use `const view = await previewMazat(id, canvas)`. Each frame after posing call `view.vrm.update(deltaSeconds)` then `view.render()`. |
| Blender | Any kit, VRM extension and `blender_preview.py`. Use Blender 4.3.2 and F12 with compositing for garment ink. |
| Unity | `<id>_Mazat.unity` with URP MToon and kit overrides |
| Unreal | `MazatPreview` with post process and `Studio/SK_Studio` |
| Godot | `<id>_Preview.tscn` with godot-vrm and MToon |

For AAA Anime, preserve custom face normals, MToon shift maps, rim masks and matcaps. The VRM uses `mazatStyle: "Anime"` for the clothing pass and `mazatHybrid` to distinguish AAA Anime from Simple. Three.js is the visual reference. Other engines can differ. When a target is unavailable, deliver the kit and next command or scene path, marking playback and visual verification pending.

## Tags

Use one or two [tags](src/asset-tags.json) per slot. Quote a pair together to match both. Try `node tools/create.mjs --find "Tactical Rugged" --slot Tops --body Male`. See [creation details](.agents/skills/create-avatar/SKILL.md) and [tactical equipment](docs/tactical-gear.md) as needed.

- **Vibe** — Cool, Cute, Sexy, Handsome, Elegant, Nerdy, Frumpy, Cozy, Rugged, Edgy, Playful, Serious
- **Aesthetic** — Casual, Streetwear, Formal, School, Sporty, Tactical, Workwear, Fantasy, Traditional, Futuristic, Alternative, Loungewear
- **Presentation** — Masculine, Feminine, Neutral, Minimal, Detailed, Statement

## Repository maintenance

- Keep the reviewed public/library tree complete. Keep recent characters, personal projects, source VRMs, credentials and exports outside Git and the published build.
- Run `npm ci`, `npm test` and `npm run build` before sharing. The Pages artifact is site/dist.
- For bug reports from a source checkout, read `CONTRIBUTING.md`. Search open and closed issues before filing. Only file with permission. Do not open pull requests.
