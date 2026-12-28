# Character editor backlog

These are ideas for future review, in the original priority order. The numbers refer to the initial comparison with the ZZZ reference models. They don't imply a release schedule.

The current work covers **hair motion** from #4 and **makeup** from #5, including a custom skin color. The remaining parts of those recommendations are listed separately below. The scope here is new Mazat designs using our own library.

| Rank | Recommendation | First useful experiment | Effort |
| --- | --- | --- | --- |
| 1 | Asymmetric styling | Offer Both, Left and Right on supported gloves, sleeves, stockings, thigh straps, knee pads, wrist pieces, shoulder pieces and earrings. Later allow a different item on each side. | Medium |
| 2 | Signature accessories | Try headphones, hairpins, bows, ear cuffs, forehead goggles, chokers, waist charms, lanyards, decorative chains, pouches and a jacket tied at the waist. Give applicable pieces a few fitting positions, scale and mirror options. | Medium |
| 3 | Expression editor | Mix eyes, brows and mouth with independent intensities. Add left and right mouth corners and lower lids. Save custom VRM expressions. Start with Smug, Sleepy, Playful, Determined, Suspicious and Deadpan. Check blinking and speech together. | Medium |
| 4 | Accessory motion | Extend secondary motion to ribbon ends, earrings, jacket tails and hanging accessories. Keep hardware rigid and allow a stable fallback without physics. | High |
| 5 | Iris details | Allow different left and right iris colors and independent catchlight designs. Check blinks, gaze changes and both eye shapes in close-up. | Low–medium |
| 6 | Garment graphics | Define print areas on the chest, back and sleeves. Support stripes, lettering, badges, original faction emblems and user PNGs. Bake onto garment textures at export. | Medium |
| 7 | Animal and fantasy features | Add tails with length, thickness, color and motion controls. Explore more animal ears, pointed ears, horns, antlers, fangs, claws and markings. | High |
| 8 | Hair color regions | Author regions for bangs, individual streaks, contrasting underlayers, darker roots, split dye and gradient direction on complete cuts. | Low–medium |
| 9 | Specialized materials | Compare leather, coated metal, rubber, satin, denim, sheer fabrics and luminous accents under several lights. Keep an attractive portable material for each. | High |
| 10 | Face proportions | Vary cheek fullness, facial length, forehead height, nose profile, jaw angle and lower face. Check the same cut, blink and smile on each. | Medium |
| 11 | Linked palettes | Allow opted-in clothes, hair accessories and equipment to share three palette swatches. Keep per-item overrides. | Low |
| 12 | Personality and idle | Preview and select confident, shy, energetic, relaxed, elegant and intimidating idles. Keep posture separate from the bind pose. | Medium |
| 13 | Clothing fit and styling | Author rolled sleeves, tucked hems, partially zipped fronts, raised collars and garment lengths for compatible cuts. Retest poses and layering. | High |
| 14 | Body surface details | Explore body freckles, tan lines, scars, tattoos, nail designs and subtle joint coloration. Keep these separate from facial cosmetics. | Low |
| 15 | Cybernetics | Prototype one mechanical forearm with a clean elbow transition, then legs, mechanical ears, artificial eyes and exposed joints. Verify skin weights and sleeve fit. | High |

## Review criteria

- Compare the same character in close-up, at gameplay distance and in motion. Check silhouette and readability before adding fine detail.
- Preserve older projects, make every option discoverable through the recipe tools and include a clear way to restore the base appearance.
- Inspect the actual exported VRM. Distinguish features baked into the model from ones that require an engine integration.
