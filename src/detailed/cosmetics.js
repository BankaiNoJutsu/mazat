// Stable recipe IDs. "base" preserves the design baked into the eye or
// mouth. A sparse makeup object never requires migrating an old project.
export const cosmeticChoices = {
  lashes: {
    base: "Base", fine: "Fine", clean: "Clean", silk: "Silky", wisp: "Wispy", doll: "Doll",
    flutter: "Flutter", sweep: "Swept", tapered: "Tapered", spike: "Spiky", velvet: "Velvet",
  },
  lower: { none: "None", fine: "Fine", outer: "Outer corner", dots: "Dots", fan: "Fan" },
  liner: { none: "None", slim: "Thin line", wing: "Winged", drop: "Puppy", split: "Double wing" },
  shadow: { none: "None", wash: "Soft wash", halo: "Halo", sweep: "Smoky", sunset: "Sunset" },
  blush: { none: "None", cheek: "Round", lift: "Lifted", bridge: "Nose bridge", strokes: "Hatched" },
  mark: { none: "None", eye: "Under eye", cheek: "Cheek", lip: "By lip", pair: "Twin dots" },
  markSide: { left: "Left", right: "Right" },
  finish: { base: "Base", matte: "Matte", stain: "Lip stain", gloss: "Gloss" },
};
export const cosmeticStrengths = {
  shadowStrength: 65, underEye: 0, blushStrength: 55, lipStrength: 65,
};
export const cosmeticColors = {
  lashColor: "", linerColor: "", shadowColor: "#aa515c", blushColor: "#ef5864",
};
export const makeupDefaults = {
  ...Object.fromEntries(Object.entries(cosmeticChoices).map(([k, options]) => [k, Object.keys(options)[0]])),
  ...cosmeticColors,
  ...cosmeticStrengths,
};

export const customColor = (x) => typeof x === "string" && /^#[0-9a-f]{6}$/i.test(x);

// Empty ink fields follow the starter and lash color. Resolve them here so
// the color picker shows the same ink as the eyelid texture.
export function makeupInk(m, sex) {
  const lashColor = m.lashColor || (sex === "F" ? "#301820" : "#25181a");
  const linerColor = m.linerColor || lashColor.replace(/[\da-f]{2}/gi, (channel) =>
    Math.round(parseInt(channel, 16) * 0.56).toString(16).padStart(2, "0"));
  return { lashColor, linerColor };
}

export function makeupSettings(input = {}) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("Invalid makeup settings.");
  for (const [k, v] of Object.entries(input)) {
    if (!Object.hasOwn(makeupDefaults, k)) throw Error("Unknown makeup control: " + k);
    if (Object.hasOwn(cosmeticChoices, k)) {
      if (typeof v !== "string" || !Object.hasOwn(cosmeticChoices[k], v)) throw Error("Unknown makeup style: " + k);
    } else if (Object.hasOwn(cosmeticStrengths, k)) {
      if (!Number.isInteger(v) || v < 0 || v > 100) throw Error("Invalid makeup strength: " + k);
    } else if (!customColor(v) && !(v === "" && !cosmeticColors[k])) throw Error("Invalid makeup color: " + k);
  }
  return { ...makeupDefaults, ...input };
}

// Looks are shortcuts, not another layer. Each writes individual values so
// further edits, agents and saved projects are independent of these recipes.
export const looks = {
  peach: {
    name: "Peach tea", lip: "#df5a45",
    makeup: {
      lashes: "silk", lashColor: "#361b26", lower: "fine",
      shadow: "wash", shadowColor: "#ee6841", shadowStrength: 70,
      blush: "cheek", blushColor: "#f36050", blushStrength: 49, finish: "stain", lipStrength: 73,
    },
  },
  petal: {
    name: "Rose petal", lip: "#d23a59",
    makeup: {
      lashes: "doll", lashColor: "#37152a", lower: "dots", liner: "slim",
      shadow: "halo", shadowColor: "#bd639c", shadowStrength: 75,
      blush: "strokes", blushColor: "#ff516a", blushStrength: 56, finish: "gloss", lipStrength: 64, mark: "eye",
    },
  },
  dusk: {
    name: "Plum smoke", lip: "#9a3658",
    makeup: {
      lashes: "sweep", lashColor: "#321831", liner: "wing", lower: "outer", shadow: "sweep", shadowColor: "#944c89",
      shadowStrength: 87, underEye: 27, blush: "lift", blushColor: "#cb3057", blushStrength: 46,
      finish: "matte", mark: "lip", markSide: "right",
    },
  },
  umber: {
    name: "Soft umber", lip: "#995144",
    makeup: {
      lashes: "clean", lashColor: "#30181e", lower: "fine", shadow: "wash",
      shadowColor: "#86362d", shadowStrength: 45, underEye: 23, finish: "stain", lipStrength: 35,
    },
  },
  flash: {
    name: "After dark", lip: "#b32945",
    makeup: {
      lashes: "spike", lower: "fan", liner: "split", linerColor: "#a51b44",
      shadow: "sunset", shadowColor: "#d23640", shadowStrength: 85, underEye: 13,
      blush: "lift", blushStrength: 40, mark: "pair", finish: "gloss", lipStrength: 85,
    },
  },
};
