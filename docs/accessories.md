# Accessories and asymmetric styling

Left and right always mean the **character’s** sides. When a character faces you, their left is on your right. Use a template or editable `.avatar.json` project to change the equipment. An imported VRM has the resulting meshes and materials.

## Try a mixed pair

1. Open Mika and choose **Clothes → Hair Accessories → Satin bow**.
2. Choose **Wear on → Left**. Open the **Right** row and choose **Sunwing ornament**.
3. Under **Edit side**, choose the item to recolor or reposition. For the look in the editing guide, leave **Placement** at Standard and set **Accessory size** to 120% on each side.
4. Turn the head and check both profiles. To keep only the bow, choose **None** in the Right row. **Both** instead replaces the second item with a matching bow. Clearing the main item clears both.

For different fitted garments, choose the side under **Material** before picking the fabric or dye. Full tights with a shared waistband stay together.

## Match the editor to the recipe

| In Clothes | Main field | Options |
| --- | --- | --- |
| Hair Accessories | `headpiece` | Pins, barrette, bow, ribbons and Sunwing support sides, position and size. The headband, studio headphones and forehead goggles are single items. |
| Earrings | `earrings` | Choose a matching pair, one ear or two different designs. |
| Face Gear → Eyewear | `eyewear` | Use **Eye side** for the stitched or medical eyepatch and the chain monocle. |
| Arms | `wear.AccessoryArm` | Gloves, watches and sleeves. **Armbands** have their own `wear.AccessoryBand` field. |
| Shoulders, Legs, Socks | `wear.AccessoryShoulder`, `wear.AccessoryLeg`, `wear.Socks` | Use **Wear on** when available. |
| Belts | `wear.AccessoryWaist` | Add a separate charm in `wear.AccessoryCharm`. Only the charm supports sides. |
| Outerwear | `wear.Outerwear` | Side armor has its own `wear.AccessorySide` field. |
| Neck | `wear.AccessoryNeck` | Neck headphones use this slot. A rolled gaiter or shemagh scarf uses `covering`. |

Use **Hats** for headwear, mounted optics and comms. Changing equipment in the editor can stow or remove overlapping gear. A `headpiece` conflicts with a hat, mounted optics or a communications headset. Use only one set of headphones. Avoid eyewear with a gas mask, flight helmet or riot helmet. Raise mounted optics before adding eyewear. See [tactical gear](tactical-gear.md).

## Export a working example

```sh
node tools/create.mjs --find "Satin bow" "Sunwing ornament" "ear cuffs" watch "bell sleeves" --body Female
node tools/create.mjs --find "Fox charm" --slot Belts
node tools/create.mjs --list sides pairs headpieceFit eyewear
node tools/create.mjs examples/anime.json ember
node tools/create.mjs examples/asymmetric.json rei
```

Search by the editor tab or the narrower group. For example, `--slot Belts` includes charms and `--slot Charms` restricts results to charms. Both return `wear.AccessoryCharm` for the Fox charm. Use `--pieces` for individual fitted slots and their dye keys.

[Ember](../examples/anime.json) uses Mika and the mixed pair above. [Rei](../examples/asymmetric.json) combines three pairs. Her watch is on her right wrist and her bell sleeve is on her left. Both results share one slot. Keep the first item in `wear` and put just the other ID in `pairs`. Here are the relevant fields from Rei, with the rest of the outfit omitted.

```json
{
  "wear": { "AccessoryArm": "AccessoryArm-Orbit" },
  "sides": { "AccessoryArm": "right" },
  "pairs": { "AccessoryArm": "AccessoryArm-Kite" }
}
```

- **Placement** — Use the `sideKey` and `defaultSide` returned by `--find`. Valid sides are `left`, `right` and `both`. With a pair and no explicit side, the first item goes on the left. The opposite item must be a different, separable ID in the same slot. For `both` remove the pair and its overrides.
- **Fit** — The five adjustable headpieces accept `headpieceFit` and `headpiecePairFit`. Set `position` to `low`, `standard` or `high` and integer `scale` from 80 to 120. Leave out fit settings on fixed items. Check placement again after changing hair.
- **Color** — Use `headpieceColors` and `earringsColors` for the main items, `headpiecePairColors` and `earringsPairColors` for the opposite pieces. Each takes optional `primary`, `secondary` and `tertiary` hex values. For clothes use each equipped ID’s own dye keys in `tints`.
- **Eyewear** — Use `eyewearColors` for frames, lens tint where applicable and accents. Use `eyewearSide` (`left` by default or `right`) for `patch`, `medical` or `monocle`. This field is independent of `sides` and `pairs`.

Supplying `wear` replaces the outfit. Preserve existing slots, tints, textures and layout markers on edits. A long shirt can cover a fitted sleeve and a long lock can cover an earring. Check the saved project and the exported VRM in motion. Fitted meshes and colors travel with the VRM. Keep the project for later changes to individual pieces.
