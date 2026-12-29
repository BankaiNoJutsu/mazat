const groups = {
  overrideMouth: ["aa", "ih", "ou", "ee", "oh"],
  overrideBlink: ["blink", "blinkLeft", "blinkRight"],
  overrideLookAt: ["lookUp", "lookDown", "lookLeft", "lookRight"],
};
const colors = {
  color: "color",
  shadeColor: "shadeColorFactor",
  matcapColor: "matcapFactor",
  rimColor: "parametricRimColorFactor",
  outlineColor: "outlineColorFactor",
  emissionColor: "emissive",
};
const groupFor = (name) => Object.keys(groups).find((g) => groups[g].includes(name));

export function expressions(data, nodes, materials, parser) {
  const byName = Object.create(null),
    resets = new Map(),
    expressions = [];
  const targets = new Map(),
    sharedMaps = new Map();
  for (const m of materials) {
    const id = parser.associations.get(m)?.materials;
    if (!targets.has(id)) targets.set(id, []);
    targets.get(id).push(m);
  }
  function reset(key, fn) {
    if (!resets.has(key)) resets.set(key, fn);
  }
  function morph(actions, { node, index, weight = 1 }) {
    const bound = nodes[node];
    if (!bound) return;
    // GLTFLoader groups the primitives of a multi-material mesh under
    // the same node. A child glTF node can have unrelated morphs.
    function bind(obj) {
      const a = obj.morphTargetInfluences;
      if (!a || a[index] == null) return;
      let slots = resets.get(a);
      if (!slots) {
        slots = new Set();
        resets.set(a, slots);
      }
      slots.add(index);
      actions.push((w) => (a[index] += w * weight));
    }
    bind(bound);
    for (const obj of bound.children) if (parser.associations.get(obj)?.nodes == null) bind(obj);
  }
  function pigment(actions, { material, type, targetValue }) {
    for (const m of targets.get(material) ?? []) {
      const color = m[colors[type]];
      if (!color?.isColor) continue;
      // Color.sub clamps negative values. A bind can darken a channel.
      const original = color.clone();
      const [dr, dg, db] = original.toArray().map((v, i) => targetValue[i] - v);
      reset(color, () => color.copy(original));
      actions.push((w) => {
        color.r += w * dr;
        color.g += w * dg;
        color.b += w * db;
      });
      if (type === "color" && targetValue[3] != null) {
        const old = m.opacity;
        reset(m, () => (m.opacity = old));
        actions.push((w) => (m.opacity += w * (targetValue[3] - old)));
      }
    }
  }
  function transform(actions, { material, scale = [1, 1], offset = [0, 0] }) {
    for (const m of targets.get(material) ?? []) {
      if (!m.map) continue;
      if (!sharedMaps.has(m)) {
        m.map = m.map.clone();
        m.map.needsUpdate = true;
        sharedMaps.set(m, m.map);
      }
      const tex = m.map,
        repeat = tex.repeat.clone(),
        base = tex.offset.clone();
      const size = repeat.clone().fromArray(scale).sub(repeat),
        shift = base.clone().fromArray(offset).sub(base);
      reset(tex, () => {
        tex.repeat.copy(repeat);
        tex.offset.copy(base);
      });
      actions.push((w) => {
        tex.repeat.addScaledVector(size, w);
        tex.offset.addScaledVector(shift, w);
      });
    }
  }
  for (const [name, spec] of Object.entries({ ...data?.custom, ...data?.preset })) {
    const actions = [];
    for (const bind of spec.morphTargetBinds ?? []) morph(actions, bind);
    for (const bind of spec.materialColorBinds ?? []) pigment(actions, bind);
    for (const bind of spec.textureTransformBinds ?? []) transform(actions, bind);
    const e = {
      expressionName: name,
      weight: 0,
      isBinary: !!spec.isBinary,
      actions,
      group: groupFor(name),
      spec,
    };
    byName[name] = e;
    expressions.push(e);
  }
  const clear = [];
  for (const [array, fn] of resets) {
    if (typeof fn === "function") clear.push(fn);
    else
      clear.push(() => {
        for (const i of fn) array[i] = 0;
      });
  }
  const factors = {};
  function update() {
    for (const fn of clear) fn();
    for (const channel in groups) {
      let scale = 1;
      for (const e of expressions) {
        if (e.group === channel) continue;
        const weight = e.isBinary ? Number(e.weight > 0.5) : e.weight;
        if (e.spec[channel] === "block" && weight > 0) scale = 0;
        if (e.spec[channel] === "blend") scale -= weight;
      }
      factors[channel] = Math.max(0, scale);
    }
    for (const e of expressions) {
      if (!e.weight) continue;
      const factor = factors[e.group] ?? 1;
      const v = e.isBinary ? Number(e.weight > 0.5 && factor === 1) : e.weight * factor;
      if (v) for (const apply of e.actions) apply(v);
    }
  }
  return {
    expressions,
    expressionMap: byName,
    update,
    getExpression: (name) => byName[name] ?? null,
    getValue: (name) => byName[name]?.weight ?? null,
    setValue(name, value) {
      if (byName[name]) byName[name].weight = Math.min(1, Math.max(0, value));
    },
    resetValues() {
      for (const e of expressions) e.weight = 0;
    },
  };
}
