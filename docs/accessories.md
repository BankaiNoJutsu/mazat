# Accessories and asymmetric styling

In **Clothes**, choose the item first. If **Wear on** appears, choose the character’s left or right. Open the other side’s row to add a different item. Use **Both** for a matching pair. Removing the first item clears the pair.

Hair accessories have their own tab. Look under **Arms** for armbands, **Belts** for charms and **Outerwear** for side armor. These can be worn together with the main item in their tab. Fitted hair ornaments follow the hairstyle. Check placement after changing cuts. A long lock can cover an earring or clip during motion.

## Make a character

```sh
node tools/create.mjs --find "orbit barrette" "ear cuffs" "watch" "bell sleeves" --body Female
node tools/create.mjs --list sides pairs headpieceFit
node tools/create.mjs examples/asymmetric.json rei
```

Copy each result’s `set` fields into the recipe. A `sideKey` tells you which key to use in `sides` and `pairs`. Use the wearer’s perspective even in a front view. For example, this [complete recipe](../examples/asymmetric.json) gives Rei a watch on the right wrist and a bell sleeve on the left.

- Use `left`, `right` or `both` in `sides`. Omitting the key keeps the item's `defaultSide`. With a pair and no explicit side, the first item goes on the left.
- Use a different compatible ID in `pairs` for the opposite side. Each item has its own color keys. Remove the pair before switching to `both`. Full tights with a shared waistband stay together.
- For clothes, put the first ID under `wear` and use the dye keys returned for each ID in `tints`. Keep the complete outfit in `wear`. An arm wrap over a loose shirt gathers its sleeve. A long shirt can cover a fitted racing sleeve.
- Put `headpiece` and `earrings` at the top level. Use `headpieceColors` or `earringsColors` with `primary`, `secondary` and `tertiary` hex values. For the opposite item, use `headpiecePairColors` or `earringsPairColors`.
- Pins, clips, bows, ribbons and the Sunwing ornament support `headpieceFit` and `headpiecePairFit`. Use `position` of `low`, `standard` or `high` and integer `scale` from 80 to 120 percent. Leave fit settings out for headbands, headphones and goggles.
- Choose a headpiece, a hat or mounted optics. Avoid combining headpieces with a communications headset or wearing two sets of headphones. The editor clears conflicts when you change selections. Omit conflicting fields in recipes.

The VRM contains fitted meshes, skin weights and baked textures. Use the saved `.avatar.json` to edit individual sides later. No runtime accessory generator is required.
