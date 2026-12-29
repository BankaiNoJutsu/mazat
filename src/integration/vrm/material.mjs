import * as T from "three";

// MeshLambertMaterial supplies skinning, morph targets, normal maps, lighting
// uniforms, fog and output encoding. Substitute the VRM shading model only.
const lighting = `
uniform vec3 shadeColorFactor, matcapFactor, parametricRimColorFactor, outlineColorFactor;
uniform float shadingToonyFactor, shadingShiftFactor, shadingShiftTextureScale;
uniform float rimLightingMixFactor, parametricRimFresnelPowerFactor, parametricRimLiftFactor;
uniform float outlineLightingMixFactor;
#include <shadowmask_pars_fragment>

float linearstep(float lo, float hi, float x) {
  return clamp((x-lo)/max(hi-lo,0.00001),0.,1.);
}

vec3 directBand(vec3 pigment, vec3 shade, vec3 normal, vec3 L, float shift, float shadow) {
  float shading = dot(normal,L) + shift;
  #ifdef MAZAT_HOYO
  float w = max(0.022, 1.0-shadingToonyFactor);
  float dark = smoothstep(-0.24-w, -0.24+w, shading);
  float sun = smoothstep(0.13-w, 0.13+w, shading);
  shading = 0.42*dark + 0.58*sun;
  #else
    float width = 1. - shadingToonyFactor;
    shading = linearstep(-width, width, shading);
  #endif
  return mix(shade,pigment,shading*shadow);
}
`;
const paint = `
  #ifdef OUTLINE
    normal=-normal;
  #endif
  vec3 viewDir = isOrthographic ? vec3(0,0,1) : normalize(vViewPosition);
  float shadow = getShadowMask();
  vec3 shade = shadeColorFactor;
  #ifdef USE_SHADE
    shade *= texture2D(shadeMap, shadeUV).rgb;
  #endif
  float shift = shadingShiftFactor;
  #ifdef USE_SHIFT
    shift += texture2D(shiftMap, shiftUV).r * shadingShiftTextureScale;
  #endif
  vec3 illumination = ambientLightColor;
  #if NUM_HEMI_LIGHTS > 0
    #pragma unroll_loop_start
    for (int i=0;i<NUM_HEMI_LIGHTS;i++) {
      illumination += getHemisphereLightIrradiance(hemisphereLights[i], normal);
    }
    #pragma unroll_loop_end
  #endif
  #if defined(USE_LIGHT_PROBES)
    illumination += getLightProbeIrradiance(lightProbe,normal);
  #endif
  vec3 col = illumination * diffuseColor.rgb;
  #if NUM_DIR_LIGHTS > 0
    #pragma unroll_loop_start
    for (int i=0;i<NUM_DIR_LIGHTS;i++) {
      col += directionalLights[i].color * directBand(diffuseColor.rgb, shade, normal, directionalLights[i].direction, shift, shadow);
      illumination += directionalLights[i].color;
    }
    #pragma unroll_loop_end
  #endif
  #if NUM_POINT_LIGHTS + NUM_SPOT_LIGHTS > 0
    IncidentLight local;
    #pragma unroll_loop_start
    for(int i=0;i<NUM_POINT_LIGHTS;i++) {
      getPointLightInfo(pointLights[i],-vViewPosition,local);
      col += local.color * directBand(diffuseColor.rgb, shade, normal, local.direction, shift, shadow);
      illumination += local.color;
    }
    #pragma unroll_loop_end
    #pragma unroll_loop_start
    for(int i=0;i<NUM_SPOT_LIGHTS;i++) {
      getSpotLightInfo(spotLights[i],-vViewPosition,local);
      col += local.color * directBand(diffuseColor.rgb, shade, normal, local.direction, shift, shadow);
      illumination += local.color;
    }
    #pragma unroll_loop_end
  #endif
  col *= RECIPROCAL_PI;
  float edge = clamp(1. - dot(normal,viewDir) + parametricRimLiftFactor, 0., 1.);
  vec3 rim = parametricRimColorFactor * pow(edge,max(.00001,parametricRimFresnelPowerFactor));
  #ifdef USE_CAP
    vec3 axis = normalize(vec3(viewDir.z,0.,-viewDir.x));
    vec2 projected = vec2(dot(normal,axis),-dot(normal,cross(viewDir,axis)));
    rim += texture2D(capMap,.5+.5*projected).rgb * matcapFactor;
  #endif
  #ifdef USE_RIM
    rim *= texture2D(rimMap,rimUV).rgb;
  #endif
  vec3 rimMix = mix(vec3(1.),illumination * RECIPROCAL_PI,rimLightingMixFactor);
  col += rimMix * rim;
  #if defined(MAZAT_HOYO) && defined(MAZAT_HAIR) && NUM_DIR_LIGHTS > 0 && !defined(OUTLINE)
  vec3 L = directionalLights[0].direction;
  float lit = smoothstep(0.25,0.48,dot(normal,L));
  float strand = dot(normal,normalize(viewDir+L));
  float band = smoothstep(0.90,0.965,strand)*(1.-smoothstep(.035,.078,abs(normal.y-.48)));
  col += vec3(.088,.057,.041)*band*lit*clamp(1.0-shadeColorFactor.g,0.,1.)*min(1.,length(directionalLights[0].color));
  #endif
  #ifdef OUTLINE
    col = mix(vec3(1.),col,outlineLightingMixFactor) * outlineColorFactor;
  #endif
  col += totalEmissiveRadiance;
  #ifdef MAZAT_MANGA
  float value=dot(col,vec3(.30,.59,.11));
  #if defined(OUTLINE)
    value=.002;
  #else

    #if NUM_DIR_LIGHTS > 0
      float facing=abs(dot(normal,viewDir));
      float side=dot(normal,directionalLights[0].direction);
      float strength=clamp(1.-shadeColorFactor.r,0.,1.);
      float power=clamp(length(directionalLights[0].color),0.,1.);
      #ifdef MAZAT_HAIR
        float glint=1.-smoothstep(.011,.028,abs(normal.y-.57));
        float silhouette=1.-smoothstep(.008,.023,abs(facing-.28));
        float accent=max(glint*smoothstep(.32,.45,facing),silhouette*step(.06,normal.y));
        value=mix(value,.96,accent*smoothstep(.33,.51,side)*strength*power);
      #endif
      #ifdef MAZAT_CLOTH
        value*=1.-strength*.95*(1.-smoothstep(-.32,-.27,side+shadingShiftFactor));
      #endif
    #endif
  #endif
  col=vec3(clamp(value,0.,1.));
  #endif
  // mazat:garment-shadow
  vec3 outgoingLight = col;
`;
// Scroll and rotation are measured from the original coordinates so the
// speed stays constant. The mask uses blue and the outline width uses green.
const animatedUV = `
  uniform vec3 uvMotion;
  vec2 animateUV(vec2 from, vec3 motion) {
    float s=sin(motion.z), c=cos(motion.z);
    return mat2(c,-s,s,c)*(from-.5)+.5+motion.xy;
  }
`;
const expand = `
  #include <project_vertex>
  #ifdef OUTLINE
    float width = outlineWidthFactor;
    #ifdef USE_WIDTH
      vec2 widthUV = (widthMatrix*vec3(uv,1.)).xy;
      #ifdef UV_MOTION
        widthUV = animateUV(widthUV,motion);
      #endif
      width *= texture2D(widthMap,widthUV).g;
    #endif
    // Three flips the view normal for a back-face material.
    vec3 n = -normalize(transformedNormal);
    #ifdef SCREEN_OUTLINE
      float k = min(1.,gl_Position.w);
      gl_Position.xy += width*k*vec2(projectionMatrix[0][0]/projectionMatrix[1][1],1.)*n.xy;
    #else
      gl_Position += projectionMatrix * vec4(n*width,0.);
    #endif
    gl_Position.z += .000001 * gl_Position.w;
  #endif
`;
const maps = {
  shade: ["shadeMultiplyTexture", true],
  cap: ["matcapTexture", true],
  width: ["outlineWidthMultiplyTexture"],
  rim: ["rimMultiplyTexture", true],
  shift: ["shadingShiftTexture"],
  uvMask: ["uvAnimationMaskTexture"],
};
function material(params, mt, textures, outline) {
  const m = new T.MeshLambertMaterial(params);
  if (outline) {
    m.name += " (Outline)";
    m.side = T.BackSide;
  }
  const uniforms = {};
  const rgb = {
    shadeColorFactor: [0, 0, 0],
    matcapFactor: [1, 1, 1],
    parametricRimColorFactor: [0, 0, 0],
    outlineColorFactor: [0, 0, 0],
  };
  const scalars = {
    outlineWidthFactor: 0,
    shadingShiftFactor: 0,
    shadingToonyFactor: 0.9,
    parametricRimLiftFactor: 0,
    parametricRimFresnelPowerFactor: 1,
    rimLightingMixFactor: 1,
    outlineLightingMixFactor: 1,
    shadingShiftTextureScale: mt.shadingShiftTexture?.scale ?? 1,
  };
  m.isOutline = outline;
  m.isMToonMaterial = true;
  m.outlineWidthMode = mt.outlineWidthMode ?? "none";
  m.forceSinglePass = true;
  m.defines = {};
  if (outline) {
    m.defines.OUTLINE = 1;
    if (m.outlineWidthMode === "screenCoordinates") m.defines.SCREEN_OUTLINE = 1;
  }
  for (const [key, def] of Object.entries({ ...rgb, ...scalars })) {
    const value = mt[key] ?? def;
    if (Array.isArray(value)) m[key] = new T.Color().fromArray(value);
    else m[key] = value;
    uniforms[key] = {
      get value() {
        return m[key];
      },
    };
  }
  let fragment = "",
    vertex = "uniform float outlineWidthFactor;\n",
    setUV = "";
  for (const id of Object.keys(maps)) {
    const tex = textures[id];
    if (!tex) continue;
    const name = id + "Map",
      isVertex = id === "width" || id === "uvMask";
    m.defines["USE_" + id.toUpperCase()] = 1;
    tex.updateMatrix();
    m[maps[id][0]] = tex;
    uniforms[name] = { value: tex };
    uniforms[id + "Matrix"] = { value: tex.matrix };
    if (isVertex) vertex += `uniform sampler2D ${name}; uniform mat3 ${id}Matrix;\n`;
    else {
      fragment += `uniform sampler2D ${name};\n`;
      if (id === "cap") continue;
      vertex += `uniform mat3 ${id}Matrix; varying vec2 ${id}UV;\n`;
      fragment += `varying vec2 ${id}UV;\n`;
      setUV += `${id}UV=(${id}Matrix*vec3(uv,1.)).xy;\n`;
    }
  }
  const speed = new T.Vector3(
    mt.uvAnimationScrollXSpeedFactor ?? 0,
    mt.uvAnimationScrollYSpeedFactor ?? 0,
    mt.uvAnimationRotationSpeedFactor ?? 0,
  );
  if (speed.lengthSq()) {
    vertex += animatedUV;
    m.defines.UV_MOTION = 1;
    const offset = new T.Vector3();
    m.advanceUV = (seconds) => offset.addScaledVector(speed, seconds);
    uniforms.uvMotion = { value: offset };
    setUV += "vec3 motion = uvMotion;\n";
    if (textures.uvMask)
      setUV += "motion *= texture2D(uvMaskMap,(uvMaskMatrix*vec3(uv,1.)).xy).b;\n";
    for (const [texture, coord] of [
      [m.map, "vMapUv"],
      [m.normalMap, "vNormalMapUv"],
      [m.emissiveMap, "vEmissiveMapUv"],
      [textures.shade, "shadeUV"],
      [textures.shift, "shiftUV"],
      [textures.rim, "rimUV"],
    ]) {
      if (texture) setUV += `${coord}=animateUV(${coord},motion);\n`;
    }
  }
  m.customProgramCacheKey = () => "mazat-band-" + Object.keys(m.defines).sort().join(".");
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader =
      vertex +
      shader.vertexShader
        .replace("#include <uv_vertex>", "#include <uv_vertex>\n" + setUV)
        .replace("#include <project_vertex>", expand);
    shader.fragmentShader =
      fragment +
      shader.fragmentShader
        .replace("void main() {", lighting + "\nvoid main() {")
        .replace(/#include <lights_lambert_fragment>[\s\S]*?#include <envmap_fragment>/, paint);
  };
  return m;
}

async function loadSurface(parser, index, hasTangents) {
  const d = parser.json.materials[index],
    mt = d.extensions.VRMC_materials_mtoon;
  const pbr = d.pbrMetallicRoughness ?? {},
    rgba = pbr.baseColorFactor ?? [1, 1, 1, 1];
  const params = {
    color: new T.Color().fromArray(rgba),
    opacity: rgba[3],
    name: d.name ?? "",
    emissive: new T.Color().fromArray(d.emissiveFactor ?? [0, 0, 0]),
    emissiveIntensity: d.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1,
    transparent: d.alphaMode === "BLEND",
    depthWrite: d.alphaMode !== "BLEND" || !!mt.transparentWithZWrite,
    alphaTest: d.alphaMode === "MASK" ? (d.alphaCutoff ?? 0.5) : 0,
    side: d.doubleSided ? T.DoubleSide : T.FrontSide,
  };
  const textures = {},
    requests = [];
  function load(obj, name, info, srgb = false) {
    if (!info) return;
    requests.push(parser.assignTexture(obj, name, info, srgb ? T.SRGBColorSpace : undefined));
  }
  load(params, "map", pbr.baseColorTexture, true);
  load(params, "emissiveMap", d.emissiveTexture, true);
  load(params, "normalMap", d.normalTexture);
  const ns = d.normalTexture?.scale ?? 1;
  params.normalScale = new T.Vector2(ns, hasTangents ? ns : -ns);
  for (const [name, [key, srgb]] of Object.entries(maps)) load(textures, name, mt[key], srgb);
  await Promise.all(requests);
  return { index, params, mt, textures };
}

export async function bindMaterials(gltf) {
  const { scene, parser } = gltf,
    cache = new Map(),
    regular = new Set();
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const ref = parser.associations.get(mesh);
    if (ref?.meshes === undefined) return;
    const index = parser.json.meshes[ref.meshes].primitives[ref.primitives ?? 0].material;
    const ext = parser.json.materials?.[index]?.extensions?.VRMC_materials_mtoon;
    if (!ext) {
      if (mesh.material) regular.add(mesh.material);
      return;
    }
    const hasTangents = !!mesh.geometry.attributes.tangent;
    const key = index + ":" + hasTangents;
    if (!cache.has(key))
      cache.set(key, { source: loadSurface(parser, index, hasTangents), meshes: [] });
    cache.get(key).meshes.push(mesh);
  });
  // Three uses material IDs to break opaque draw ties. Decode in parallel,
  // then assign IDs in scene order so overlapping surfaces stay consistent
  // across the editor, the PNG reference and the installed loader.
  const entries = [...cache.values()];
  const loaded = await Promise.all(entries.map((entry) => entry.source));
  const materials = [];
  for (const [i, { index, params, mt, textures }] of loaded.entries()) {
    const front = material(params, mt, textures, false);
    const list = [front];
    if (mt.outlineWidthMode && mt.outlineWidthMode !== "none" && mt.outlineWidthFactor > 0)
      list.push(material(params, mt, textures, true));
    for (const m of list) parser.associations.set(m, { materials: index });
    materials.push(...list);
    for (const mesh of entries[i].meshes) {
      mesh.renderOrder =
        (front.transparent && front.depthWrite ? 10 : 19) + (mt.renderQueueOffsetNumber ?? 0);
      if (list.length === 1) {
        mesh.material = front;
        continue;
      }
      const g = mesh.geometry;
      if (g.groups.length === 0) {
        const count = (g.index ?? g.attributes.position).count;
        g.addGroup(0, count, 0);
        g.addGroup(0, count, 1);
      }
      mesh.material = list;
    }
  }
  return [...materials, ...regular];
}
