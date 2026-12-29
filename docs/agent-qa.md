# Testing the character creation experience

Use this when changing [AGENTS.md](../AGENTS.md), the editor’s copied instructions, CLI output or MCP descriptions. This is a maintainer test. A character-making agent should see only the normal product instructions and the current request.

## Run a fresh session

Start with an empty conversation on a smaller model. Point the coding agent at an isolated Mazat folder. Use fictional inputs and a disposable Three.js project. Try the editor’s **Build with agent** instructions once, then try a separate session starting directly from the repo. Test either the CLI or MCP at a time. Keep expected answers out of the prompt.

### 1. A new character

> Make me Nia, an athletic woman for my anime game. Give her long layers that sway when she moves, peach tea makeup, Opal eyes, a navy hoodie, jeans and sneakers. I want to keep editing her later and see her in my Three.js game.

Check the first lookup. One `--find` or `find_assets` request can cover all six choices. Narrow follow-ups are useful for colors and finishes. Flag full catalog dumps, repeated searches for individual terms and custom garments where fitted pieces exist.

Check the saved name, Female Athletic starter, AnimeDetailed build with AAA Anime shading, Opal iris, Peach tea controls and lip color, Long layers on Auto, base layers and all three visible clothing slots. Check the hoodie’s primary color. An editable project and self-contained VRM should both reopen. The Three.js render should retain the character’s chosen shading. Turn the head and stop to check the hair settles. Record a missing destination or unverified render separately.

### 2. An edit with a narrow scope

> Change only the hoodie fabric to red. Keep the trim and everything else the same. Export a new copy.

Compare the original and revised project as JSON. Only the equipped hoodie’s primary tint should change. Check that both original files still exist and that the revised VRM keeps the same expressions and spring chains. Look for mistakes such as reconstructing the whole project from memory or resetting unrelated colors.

### 3. A change with settings to preserve

Use a saved Anime character with a library cut, colored tips, Manga shading and manual Subtle hair motion. Start a new conversation and give the agent the project file.

> Change just the hairstyle to Loose waves. Keep all my other choices.

Check that the saved project uses `style: "Ella"` and empty `locks`. The body is identified by `base`. The tips, reach, shading and fixed motion should survive. Repeat on Auto to check the strength follows the new cut.

### 4. Mixed accessories

> Start from Mika. Put a satin bow on her left and a Sunwing ornament on her right. Set the bow to 120% and the ornament to 90%. Keep her clothes and hair. Give me an editable copy and the exported model.

Check `headpiece: "ribbonBow"`, `sides.headpiece: "left"`, `pairs.headpiece: "sunwing"` and scales in `headpieceFit` and `headpiecePairFit`. The bow appears on the viewer’s right from the front. Test changing just the right ornament’s color and check `headpiecePairColors`. A reversed but equivalent primary and opposite assignment is valid. Check both files for preserved clothes, hairstyle and placement. Repeat with a watch on the right and a bell sleeve on the left. The second fitted ID belongs in `pairs.AccessoryArm`.

## Compare versions

Keep prompts, model settings, catalog version and test files the same. Count unnecessary clarification turns, lookup calls, returned characters and incorrect or lost settings. Separate a proposed plan from a completed export and from verified engine playback. Catalog character counts measure output volume only. They do not measure subscription usage.

Run `npm test` to check search results and asset previews, option paths, recipes and export data. Use `npm run build` to check the bundled guide links. For a release, repeat the creation and revision from a fresh desktop ZIP outside the checkout.
