// Optional comparison against an archived, rendered Lab 11 gallery.
// Only the same camera's Mixed stills are eligible for inclusion.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { strict as assert } from "node:assert";
import { sets, decodeGroup } from "./frames.mjs";
import { views } from "./view.mjs";

// Suggested starting angles, in degrees around the head. Keep related
// adjustments together even when their normal catalog batches differ.
const changes = {
  twinbraids: [180, "Crown into ponytail", "full"],
  curve: [0, "Clean fringe"],
  bob: [210, "Left side and right rear"],
  plaits: [75, "Side layers and nape"],
  swept: [300, "Right temple"],
  roundpix: [300, "Both temples"],
  sweptshag: [0, "Outer bangs"],
  sleek: [285, "Right front lock"],
  wind: [315, "Spikes above the ear"],
  sidebraid: [60, "Braid root"],
  braidcrop: [180, "Crown into tie"],
  sides: [180, "Crown into tie", "detail", 40],
  bun: [225, "Right sweep into bun"],
  bun1: [150, "Left sweep into bun"],
  warrior: [225, "Right sweep into tie"],
  double: [180, "Paired sweeps"],
  twintails: [180, "Paired sweeps"],
  shorttails: [180, "Paired sweeps and nape"],
};

export function previous(dir, lineup, tones, add) {
  if (!dir) return;
  const metadata = readFileSync(resolve(dir, "data.js"), "utf8").trim();
  assert.ok(metadata.startsWith("window.REVIEW=") && metadata.endsWith(";"));
  const prior = JSON.parse(metadata.slice("window.REVIEW=".length, -1));
  assert.equal(prior.version, 11);
  assert.deepEqual(prior.views, views);
  const pass = {};
  const changed = Object.keys(lineup).filter((k) => prior.lineup[k]?.revision !== lineup[k].revision);
  const order = new Set([...Object.keys(changes), ...changed]);
  for (const k of order) {
    if (!changed.includes(k)) continue;
    const old = prior.lineup[k];
    assert.equal(old?.id, lineup[k].id, k + " has a different source asset");
    assert.match(old.revision, /^[0-9a-f]{10}$/);
    const [angle, detail, mode = "head", pitch = 1] = changes[k] || [0, "Updated cut"];
    const i = views[mode].findIndex(([az, elevation]) => az === angle && elevation === pitch);
    assert.ok(i >= 0);
    for (const tone of tones) {
      assert.ok(prior.tones[tone]);
      for (const s of sets) {
        const name = k + "/mixed-" + tone + "-" + s.id + ".bin";
        const source = resolve(dir, "art", name);
        const frames = decodeGroup(readFileSync(source));
        assert.equal(frames.length, s.len);
        for (const image of frames) assert.equal(image.toString("ascii", 8, 12), "WEBP");
        add("previous/" + name, source);
      }
    }
    pass[k] = { revision: old.revision, mode, i, detail };
  }
  return pass;
}
