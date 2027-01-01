# [Mazat](https://mazat.maravilla.fun/)

Create a rigged Chibi, Anime or PS2 character for a game or animation. Try a different palette, compare toon shading, and see how the character reads from a gameplay camera. Work in the visual editor or give an AI agent a saved project to make variations.

## Tactical presets in this fork

![Vesper, Kestrel and Iona](docs/media/tactical.webp)

Run `npm ci` and `npm run build` in this checkout, then open **Start Studio.cmd** on Windows or **Start Studio.command** on macOS. Choose Vesper, Kestrel or Iona from Templates. To mix their looks on a female Anime character, open [Tactical presets](docs/anime-detailed.md#tactical-presets) under Body, Face, Hair or Clothes. In **Body**, use **Figure proportions** to lengthen the limbs and torso and reduce head size. Adjust the shoulders, pelvis and leg muscles with **Anatomy detail**. Under **Lower body**, use **Hip and thigh volume** to add fullness and **Lower body fit** to bring stretch fabric and straps closer. Fine-tune **Waist taper** under Torso and **Hip curve**, **Glute lift** and **Thigh sweep** under Lower body. Sculpt the face under **Face → Features**, and tune **Strand detail** in Hair. **Shading → AAA Anime → Illustration** adds inked eyes, broken hair highlights and painted skin shadows. Lower it to bring back more of the **Studio shading** reflections. Both Anime rigs also have a tintable Vector iris.

## Upstream Mazat

**[Launch the editor](https://mazat.maravilla.fun/studio/)** · [Download for Windows and macOS](https://github.com/maravillalabs/mazat/releases/latest/download/Mazat.zip) · [Play the demo](https://mazat.maravilla.fun/#play) · [Read the guides](https://mazat.maravilla.fun/docs/intro/)

[![Momo waves beside Zephyr, Rei salutes in her Solar racing jersey, and Lumi and Nox stand on the right](docs/media/cast.webp)](https://mazat.maravilla.fun/studio/)

*Momo (Chibi) · Zephyr, [Rei](examples/asymmetric.json) and Lumi (Anime) · Nox (PS2)*

## Try it in two minutes

1. Open the editor in a browser. Start from a template or choose **New character** and pick a style and body.
2. On [Anime](docs/anime-detailed.md), choose a full hairstyle, try a makeup look and see how the hair moves. Open **Clothes → Hair Accessories** to put [a different ornament on each side](docs/accessories.md).
3. Use **Save** to keep an editable `.avatar.json` project. Choose **Export VRM** to take a rigged character into your engine.
4. Open [Canopy Walk](https://mazat.maravilla.fun/#play) (DEMO) and choose **+ VRM** to try your export in a 3D scene.

[![Akane in the editor with AAA Anime selected and the shading controls open](docs/media/editor.jpg)](https://mazat.maravilla.fun/studio/)

Recent characters stay in your browser. Use **Open character** with the saved project to keep your editable layers, dyes and motion settings. A self-contained VRM 1.0 reopens with controls limited by its rig and materials. Projects can embed a copy of your model, so check the file before sharing it.

## Launch trailer

https://github.com/user-attachments/assets/0e4baf39-dd09-4fde-a6f9-b5fcadf5feb3

## Run the desktop download

Use the desktop package for offline editing or local agent tools.

Extract the [ZIP](https://github.com/maravillalabs/mazat/releases/latest/download/Mazat.zip) first. Install Python 3.10 or later. On Windows double-click **Start Studio.cmd**. On macOS run `python3 launch.py` from the extracted folder. Keep `public/library` with the editor. The optional command-line robot samples are in `Samples/`. The local server listens on your computer only.

## Work with an agent

On the editor home screen, choose **Build with agent**. Paste the instructions into a coding agent with access to your local Mazat folder. Describe the character, what you want to keep and where you'll use it. A short brief is enough.

> Make me an athletic anime courier for Three.js. Give her long brown hair that moves when she runs, soft peach makeup, a navy hoodie, jeans and sneakers. I want to keep editing her later.

For changes, give the agent the saved `.avatar.json` project.

> Change only the hoodie fabric to red. Keep the trim and everything else the same. Export a new copy.

For local agent tools, install Node.js 22.12 or newer and run `npm ci` in a checkout or `npm ci --omit=dev` in the desktop download. Start with [AGENTS.md](AGENTS.md). List the templates, search the installed library or export [Rei](examples/asymmetric.json) with a different accessory on each wrist.

```sh
node tools/create.mjs --list templateIndex
node tools/create.mjs --find "Long layers" "Peach tea" hoodie --body Female
node tools/create.mjs examples/asymmetric.json rei
```

Use **Integrate with agent** on the home screen to package your final VRM with a reference render and engine setup instructions.

For MCP, run `node` with the absolute path to `tools/mcp.js` as its argument. See [creation](.agents/skills/create-avatar/SKILL.md), [VRM edits](.agents/skills/edit-avatar-item/SKILL.md) or [engine handoff](.agents/skills/import-mazat/SKILL.md) for the relevant steps.

[Unity](https://mazat.maravilla.fun/docs/unity/) · [Unreal Engine](https://mazat.maravilla.fun/docs/unreal/) · [Godot](https://mazat.maravilla.fun/docs/godot/) · [Three.js](https://mazat.maravilla.fun/docs/web/) · [Blender and compatibility notes](docs/compatibility.md)

## Made with Mazat

[Browse the showcase](https://mazat.maravilla.fun/#showcase)

## Build from source

```sh
git clone https://github.com/maravillalabs/mazat.git
cd mazat
npm ci
npm run dev
```

Open the URL printed by Vite. Run `npm test` for the test suite, `npm run build` to generate and validate the site and desktop package inputs, and `npm run preview` to review the result. Run `python tools/package_studio.py` after building to create a complete desktop ZIP. Cloudflare Pages hosts the site and editor. GitHub Actions publishes the desktop release and redirects the old website. See [website maintenance](site/README.md) for the release process.

## Community

Forks are welcome. Pull requests are disabled.

To report a bug, have your agent follow the [reporting instructions](CONTRIBUTING.md) and check existing issues first.

## License

Mazat is free and open source under the [MIT License](LICENSE).

**You can use characters created with Mazat in personal and commercial projects**, including games, films, animations, videos and other creative works. Maravilla Labs requires no royalties, attribution or additional purchases to use your exported characters.

You are welcome to fork Mazat, modify the editor, extend its asset library and build your own character creation tools.

Third-party assets featured in the Canopy Walk demo are subject to their respective licenses. Assets you import yourself remain subject to their original terms.

See [credits and notices](https://mazat.maravilla.fun/docs/license/).

Copyright © 2026 Maravilla Labs LLC.
