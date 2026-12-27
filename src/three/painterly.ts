/**
 * The world material — the single art-direction anchor.
 *
 * Every solid surface in the world runs this shader. That is the whole
 * point: a picture falls apart the moment two objects are lit by different
 * rules. So there is one lighting model here and everything obeys it.
 *
 * Since run 421 that model is physically based: GGX highlights from the sun
 * and the fire, diffuse and specular image-based light from a live HDR
 * capture of the sky (render/environment.ts), and per-material roughness,
 * metalness and detail relief (render/surfaces.ts, render/detailMaps.ts).
 * The authored colour script (sky keys, land key, shadow hue, haze) still
 * decides what colour the light is.
 *
 * What it does, and why each part earns its cost:
 *
 * - **Continuous diffuse.** The old three-band ramp is gone. sunResponse is
 *   a smooth curve through the values those bands averaged to, so the hours
 *   keep their exposure while a bump or a curve now shades like one.
 * - **Specular.** GGX for the sun and the hearth, plus the split-sum
 *   approximation against the sky capture. Water also marches last frame's
 *   depth for screen-space reflections.
 * - **Sky-tinted shadow.** Unlit faces are not "the albedo times 0.4" —
 *   they take a cool tint from the sky colour, warm faces take the sun.
 *   This one substitution is most of the difference between "flat" and
 *   "painted", and it is what makes dusk work.
 * - **Rim light.** A fresnel edge in the sky's colour separates silhouettes
 *   from the background without an outline pass. Cheaper than post-process
 *   outlines and much friendlier to a phone.
 * - **World-space breakup.** Two octaves of cheap value noise, sampled in
 *   *world* space so it doesn't swim when objects move, applied as a small
 *   value-and-warmth wobble. This is the "watercolour paper" grain.
 * - **Wind.** A vertex sway driven by a per-vertex weight, so grass tips
 *   and cloak hems move and roots and shoulders don't.
 * - **Height fog** matched to the sky gradient, so distance dissolves into
 *   the horizon instead of ending at a hard silhouette.
 *
 * Real shadow maps are included (three's own chunks) rather than faked
 * with blob decals: the long raking shadows at dawn and dusk are load-
 * bearing for the time-of-day mood, and a blob can't do them.
 */

import {
  Color,
  DoubleSide,
  FrontSide,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Matrix4,
  Vector2,
  Vector3,
  Vector4,
  type CubeTexture,
  type DataArrayTexture,
  type IUniform,
  type Side,
  type Texture,
} from 'three';
import { DETAIL_LAYERS, SURFACE_NAMES, SURFACES, type SurfaceName } from './render/surfaces';
import { DETAIL_SLOPE_RANGE } from './render/detailMaps';

/** Uniforms shared by every painterly surface in a scene. */
export interface PainterlyGlobals {
  uTime: IUniform<number>;
  uSunDirection: IUniform<Vector3>;
  uSunColor: IUniform<Color>;
  uSkyColor: IUniform<Color>;
  uHorizonColor: IUniform<Color>;
  uGroundBounce: IUniform<Color>;
  uFogColor: IUniform<Color>;
  uFogNear: IUniform<number>;
  uFogFar: IUniform<number>;
  uFogHeight: IUniform<number>;
  uWindStrength: IUniform<number>;
  uWindDirection: IUniform<Vector3>;
  uExposure: IUniform<number>;
  /**
   * The land key (landKey.ts): the biome's green-family chroma the
   * daylight hours bind near-family albedos toward, and how hard. Amount
   * is zero outside high sun by that module's schedule, so the carrying
   * hours never see it.
   */
  uLandKeyColor: IUniform<Color>;
  uLandKeyAmount: IUniform<number>;
  uLandKeyBreadth: IUniform<number>;
  /**
   * The skylight-ambient-saturation gate (skylightGate.ts, task 194 piece
   * 3): 0 across dawn/golden/dusk/night, full across morning/noon/
   * afternoon. Gates SKYLIGHT_SAT_BOOST so the chroma expansion on
   * `skyLight` never spends at the hours task 166's colour script protects.
   */
  uSkylightSatGate: IUniform<number>;
  /**
   * The low-sun value floor (valueFloor.ts): how much the sky floor is
   * boosted at the horizon hours, where the ambient it is sized from is
   * dim exactly when the display transform crushes the V ~0.2 band's
   * chroma. Zero at night and high day by that module's schedule.
   */
  uLowSunFloor: IUniform<number>;
  /**
   * The hearth: one warm point source, shared by every painterly surface.
   *
   * There is exactly one because the whole art direction rests on there
   * being one lighting model. The campfire is the only thing in the game
   * that lights the world from inside it, and before this existed the bard
   * rendered as a near-black mass at his own fire — the one frame DESIGN.md
   * says is allowed to be genuinely warm. The alternative on offer was a
   * warm tint faked onto the camp's own materials, which is a second
   * lighting model wearing the first one's clothes.
   *
   * Strength 0 means "no fire anywhere", which is the state for the whole
   * daylit walk, and the term costs a few instructions and no branch.
   */
  uHearthPosition: IUniform<Vector3>;
  uHearthColor: IUniform<Color>;
  uHearthStrength: IUniform<number>;
  uHearthRadius: IUniform<number>;
  /** The sky, captured in HDR (render/environment.ts), and its blurriest mip. */
  uEnvMap: IUniform<CubeTexture | null>;
  uEnvMaxLod: IUniform<number>;
  /** 0 until a capture exists; the analytic sky ambient carries it alone. */
  uEnvAmount: IUniform<number>;
  /** Normal, roughness and cavity maps (render/detailMaps.ts). */
  uDetailMap: IUniform<DataArrayTexture | null>;
  uDetailAmount: IUniform<number>;
  /** Metres at which the relief has faded out. The maps cost most where
   *  they show least, so weaker tiers stop sooner. */
  uDetailReach: IUniform<number>;
  /** Last frame's picture and depth, for reflections on water. */
  uPrevColor: IUniform<Texture | null>;
  uPrevDepth: IUniform<Texture | null>;
  uPrevViewProjection: IUniform<Matrix4>;
  /** (m22, m32) of the projection: linear depth = y / (ndc + x). */
  uPrevDepthRow: IUniform<Vector2>;
  /** 0 when there is no last frame to reflect. */
  uReflections: IUniform<number>;
  /** Depth of the figures from the sun (render/figureShadow.ts). */
  uFigureShadow: IUniform<Texture | null>;
  uFigureMatrix: IUniform<Matrix4>;
  /** On/off, depth range in metres, map widths per metre across and up. */
  uFigureFrame: IUniform<Vector4>;
  /** Which of the temporal pass's phases this frame is, for noise. */
  uFramePhase: IUniform<number>;
}

export interface PainterlyOptions {
  /** What it is made of: roughness, metalness and detail relief. */
  surface?: SurfaceName;
  /**
   * Read a per-vertex `aMatter` (render/surfaces.ts `matterId`), for a mesh
   * merged from several materials. Vertices without one keep `surface`.
   */
  matterAttribute?: boolean;
  /** Base albedo. Vertex colours multiply this when `vertexColors` is on. */
  color?: Color | number | string;
  /** Second albedo, mixed in by the world-space breakup noise. */
  colorVariant?: Color | number | string;
  /** How much the breakup noise swings value. 0 disables the grain. */
  grain?: number;
  /** World-space frequency of the grain. Bigger = finer. */
  grainScale?: number;
  /** Fresnel rim strength. Foliage wants more than architecture. */
  rim?: number;
  /** Fresnel falloff exponent. Lower = broader rim. */
  rimPower?: number;
  /** Extra darkening toward the bottom of the object's own bounding box. */
  baseShade?: number;
  /** Local-space height over which `baseShade` fades out. */
  baseShadeHeight?: number;
  /** Wind sway amplitude in metres at full vertex weight. */
  sway?: number;
  /** Wind sway speed multiplier. */
  swaySpeed?: number;
  /** Read a per-vertex `aSway` attribute instead of deriving from height. */
  swayAttribute?: boolean;
  /**
   * Read a per-vertex `aFade` attribute and multiply it into the fragment's
   * alpha (task 181). The one per-vertex-alpha door in this material, added
   * for the campfire smoke: a flat translucent polygon has a knife-edge
   * silhouette at any opacity, and three critique waves called the plume a
   * stack of glass plates. With a fade of 1 at a puff's centre falling to 0
   * at its rim, the interpolator turns each facet into a soft blob and the
   * overlaps blend instead of banding. Squared in the fragment so density
   * biases toward centres — a linear ramp still reads a rim.
   */
  fadeAttribute?: boolean;
  /** Derive sway weight from local Y over this height when no attribute. */
  swayHeight?: number;
  /** Use per-vertex colours. */
  vertexColors?: boolean;
  /**
   * Strength of the ground's own colour drift, 0 disables it.
   *
   * Only the terrain sets this. It turns on a pair of extra vertex
   * attributes, aToneLo and aToneHi, which give this fragment the dark
   * and pale ends of the ground palette it is standing on; the shader then
   * drifts between them with world-space noise. See the note by the drift
   * itself for why this cannot live in vertex colour.
   */
  groundTones?: number;
  /** Cast/receive shadows. Off for tiny scatter meshes that can't afford it. */
  receiveShadow?: boolean;
  /** How dark a shadowed surface goes, 0..1. Cosy games do not use black. */
  shadowDepth?: number;
  /**
   * Light thrown back up at the side the camera sees, 0 for none (M39, run 469).
   * For people met on the road: they face the bard, the camera stands behind him,
   * and all afternoon the sun is behind them, so their faces were in full shade.
   */
  fill?: number;
  /** Softening applied to the light bands. 0 = hard cel edges. */
  bandSoftness?: number;
  side?: Side;
  /** Alpha-tested cutout, for billboard grass and leaves. */
  alphaTest?: number;
  transparent?: boolean;
  /** Emissive lift, used by lanterns, the campfire, and song magic. */
  emissive?: Color | number | string;
  emissiveStrength?: number;
  /** Flat-shade: derive the normal from screen-space derivatives. */
  flatShading?: boolean;
  /**
   * Per-material multiplier on the distance fog, 1 = the world's own haze.
   *
   * Exists for one specific job: the thing at the end of the road has to stay
   * visible. Fog is capped at 0.60 globally, and 60% of the way to the sky
   * colour is enough to take a chapel on a ridge at 150 m to within a few per
   * cent of the sky behind it — measured, it was less visible than a nearby
   * tree, which makes the one landmark the walk is aimed at the least legible
   * thing in the frame.
   *
   * Deliberately a per-material dial and not a change to the global fog. The
   * haze is doing real work everywhere else: it is what separates the
   * middle distance from the ridge line and stops the treeline ending in a
   * hard silhouette. What is wrong is not the amount of fog but that a
   * destination is subject to the same amount as the scenery it is meant to
   * stand out from. Landmarks are the exception because they are the only
   * objects in the world whose *purpose* is to be seen from far away.
   */
  fogScale?: number;
}

/**
 * Build the shared uniform block. One of these per scene; every material
 * created against it holds the *same* uniform objects, so moving the sun
 * is a single assignment rather than a walk over every material.
 */
export function createPainterlyGlobals(): PainterlyGlobals {
  return {
    uTime: { value: 0 },
    uSunDirection: { value: new Vector3(0.4, 0.8, 0.45).normalize() },
    uSunColor: { value: new Color(0xffe3b8) },
    uSkyColor: { value: new Color(0x9fc6e8) },
    uHorizonColor: { value: new Color(0xf2d6b8) },
    uGroundBounce: { value: new Color(0x6b7a52) },
    uFogColor: { value: new Color(0xd8e4ee) },
    uFogNear: { value: 40 },
    uFogFar: { value: 260 },
    uFogHeight: { value: 26 },
    uWindStrength: { value: 1 },
    uWindDirection: { value: new Vector3(1, 0, 0.35).normalize() },
    uExposure: { value: 1 },
    uLandKeyColor: { value: new Color(0x568752) },
    uLandKeyAmount: { value: 0 },
    uLowSunFloor: { value: 0 },
    uLandKeyBreadth: { value: 0 },
    uSkylightSatGate: { value: 0 },
    uHearthPosition: { value: new Vector3(0, 0, 0) },
    uHearthColor: { value: new Color(0xff9a4e) },
    uHearthStrength: { value: 0 },
    uHearthRadius: { value: 4.2 },
    uEnvMap: { value: null },
    uEnvMaxLod: { value: 5 },
    uEnvAmount: { value: 0 },
    uDetailMap: { value: null },
    uDetailAmount: { value: 0 },
    uDetailReach: { value: 60 },
    uPrevColor: { value: null },
    uPrevDepth: { value: null },
    uPrevViewProjection: { value: new Matrix4() },
    uPrevDepthRow: { value: new Vector2(-1, -0.2) },
    uReflections: { value: 0 },
    uFigureShadow: { value: null },
    uFigureMatrix: { value: new Matrix4() },
    uFigureFrame: { value: new Vector4() },
    uFramePhase: { value: 0 },
  };
}

const VERTEX = /* glsl */ `
#include <common>
#include <shadowmap_pars_vertex>

uniform float uTime;
uniform float uSway;
uniform float uSwaySpeed;
uniform float uSwayHeight;
uniform float uWindStrength;
uniform vec3 uWindDirection;

#ifdef PAINTERLY_SHARED
  // A mesh without one of these reads whatever the slot last held, so each is
  // believed only where the material says its geometry carries it.
  uniform float uHasSway;
  uniform float uHasColor;
  uniform float uHasMatter;
  uniform float uDetailLayer;
  uniform float uDetailScale;
  uniform float uRelief;
  uniform float uRoughness;
  uniform float uMetalness;
  uniform float uF0;
#endif
#ifdef USE_SWAY_ATTRIBUTE
  attribute float aSway;
#endif
#ifdef USE_FADE_ATTRIBUTE
  attribute float aFade;
  varying float vFade;
#endif
#ifdef PAINTERLY_VERTEX_COLORS
  attribute vec3 color;
  varying vec3 vVertexColor;
#endif
#ifdef PAINTERLY_WATER
  // x: how much water stands here, 0 at a puddle's rim. y: 1 on a puddle, 0 on a river.
  attribute vec2 aFilm;
  varying vec2 vFilm;
#endif
#ifdef PAINTERLY_GROUND_TONES
  attribute vec3 aToneLo;
  attribute vec3 aToneHi;
  varying vec3 vToneLo;
  varying vec3 vToneHi;
#endif
/*
 * Declared unconditionally, and so is its twin in the fragment shader.
 *
 * The obvious version guards both with an ifdef on USE_INSTANCING_COLOR — and
 * it silently loses every per-instance colour in the game, because three
 * injects that define into the *vertex* prefix only. The vertex shader
 * dutifully wrote the varying, the fragment shader had no declaration to
 * read it back, both compiled without a warning, and every tree in the
 * world came out white. One interpolator is a very cheap price for that
 * class of bug never recurring.
 */
varying vec3 vInstanceColor;

varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying float vLocalHeight;
varying vec3 vDetailPosition;
varying vec3 vDetailNormal;

/*
 * Cheap 3D value noise. Deliberately not simplex: this is sampled once
 * per vertex for wind and a handful of times per fragment for grain, and
 * on a mid phone the instruction count matters more than the isotropy.
 */
float hash31(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise31(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
  float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
  float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
  float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
  float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
  float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
  float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
  float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
  return mix(
    mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
    mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
    f.z
  );
}

#ifdef PAINTERLY_SHARED
  // Looked up here, not per pixel. A face never mixes two materials, so the
  // interpolated values are constant across it.
  attribute float aMatter;
  varying vec4 vMatter;
  varying vec2 vMatterMap;
#endif

void main() {
  #ifdef PAINTERLY_SHARED
    // 0 is the material's own surface; the table starts at 1 (matterId).
    int matterId = uHasMatter > 0.5 ? int(aMatter + 0.5) : 0;
    vMatter = vec4(uRoughness, uMetalness, uF0, uRelief);
    vMatterMap = vec2(uDetailLayer, uDetailScale);
    MATTER_LOOKUP
  #endif
  vec3 transformed = position;
  vec3 objectNormal = normal;

  float swayWeight = uSwayHeight > 0.0 ? clamp(position.y / uSwayHeight, 0.0, 1.0) : 0.0;
  #ifdef PAINTERLY_SHARED
    if (uHasSway > 0.5) swayWeight = aSway;
  #elif defined(USE_SWAY_ATTRIBUTE)
    swayWeight = aSway;
  #endif
  #ifdef USE_FADE_ATTRIBUTE
    vFade = aFade;
  #endif

  // The instance matrix has to be applied before the world position is
  // known, and the wind phase has to key off the *world* position or an
  // entire instanced field of grass sways in lockstep like a single object.
  mat4 modelMatrixFinal = modelMatrix;
  #ifdef USE_INSTANCING
    modelMatrixFinal = modelMatrix * instanceMatrix;
    objectNormal = mat3(instanceMatrix) * objectNormal;
  #endif

  vec3 worldSeed = (modelMatrixFinal * vec4(0.0, 0.0, 0.0, 1.0)).xyz;

  if (uSway > 0.0 && swayWeight > 0.0) {
    float phase = uTime * uSwaySpeed + worldSeed.x * 0.35 + worldSeed.z * 0.27;
    // Two detuned sines plus a slow noisy gust envelope. A single sine is
    // instantly readable as a machine; the gust is what sells "weather".
    float gust = 0.55 + 0.45 * noise31(vec3(worldSeed.xz * 0.03, uTime * 0.08));
    float wave = sin(phase) * 0.7 + sin(phase * 1.7 + 1.3) * 0.3;
    float amount = uSway * uWindStrength * gust * swayWeight * swayWeight;
    transformed += uWindDirection * (wave * amount);
    // A little vertical dip as it leans over, so tall grass doesn't stretch.
    transformed.y -= abs(wave) * amount * 0.25;
  }

  vLocalHeight = position.y;

  vec4 worldPosition = modelMatrixFinal * vec4(transformed, 1.0);
  vWorldPosition = worldPosition.xyz;
  vWorldNormal = normalize(mat3(modelMatrixFinal) * normal);
  // The detail maps are projected in the object's own space, so the weave of
  // a cloak walks with the bard. Ground and water are the world itself.
  #if defined(PAINTERLY_GROUND_TONES) || defined(PAINTERLY_WATER)
    vDetailPosition = vWorldPosition;
    vDetailNormal = vec3(0.0, 1.0, 0.0);
  #else
    vDetailPosition = position;
    vDetailNormal = normal;
  #endif

  #ifdef PAINTERLY_SHARED
    vVertexColor = uHasColor > 0.5 ? color : vec3(1.0);
  #elif defined(PAINTERLY_VERTEX_COLORS)
    vVertexColor = color;
  #endif
  #ifdef PAINTERLY_WATER
    vFilm = aFilm;
  #endif
  #ifdef PAINTERLY_GROUND_TONES
    vToneLo = aToneLo;
    vToneHi = aToneHi;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vInstanceColor = instanceColor;
  #else
    vInstanceColor = vec3(1.0);
  #endif

  // three's shadow chunk expects these two names.
  vec3 transformedNormal = normalize(normalMatrix * objectNormal);
  #include <shadowmap_vertex>

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

const FRAGMENT = /* glsl */ `
#include <common>

/*
 * The two numbers that set the whole world's exposure.
 *
 * They are compile-time constants rather than uniforms on purpose: they are
 * a property of the *lighting model*, not of a moment in the day, and having
 * them adjustable per-material was an invitation for one object to quietly
 * disagree with the rest of the scene about how bright the sun is.
 *
 * Roughly: a fully-lit surface reaches about 1.25 and a fully-shadowed one
 * about 0.13, so there are just over three stops between light and shade —
 * which is about right for an overcast-to-sunny storybook look and leaves
 * the ACES curve something to do at the top end.
 */
/*
 * Ambient down from 0.42, and the reason is what it does to the *shaded*
 * side of things rather than to the lit side.
 *
 * On a field at midday the sun is about seven tenths of the light arriving,
 * so a quarter off the ambient costs the lit ground under a tenth of its
 * value — but a canopy underside, the away-side of a rise and the inside of
 * a shadow have nothing else, and they lose the whole quarter. That is the
 * gap between lit and unlit, which is the only thing giving a low-poly
 * landscape any form at all; at 0.42 a hillside turned away from the sun was
 * within a few per cent of one turned toward it and the middle distance came
 * out as one flat wash of green.
 *
 * The night frames do not pay for this. They are ambient and hearth almost
 * entirely, so the same fraction comes straight off them — the dusk and
 * night keys carry a compensating lift in their own exposure instead, which
 * is a per-hour dial and leaves the daylight keys where they are.
 *
 * Down again, 0.32 to 0.27, and this time as the other half of SKY_SCATTER
 * below rather than for a reason of its own. That term adds a slice of
 * sky-coloured light to the shade side; this takes a comparable slice back
 * out of the multiplied ambient, so the shade side ends up about as bright as
 * it was but a fraction of its light now arrives through a path that can
 * actually carry a hue. Without this second half, the additive term is a
 * milky wash over the picture instead of colour in the shadows.
 */
#define AMBIENT_STRENGTH 0.27
#define SUN_STRENGTH 0.92
/*
 * Scattered skylight, added rather than multiplied.
 *
 * This exists because a critique measured the thing DESIGN.md has always
 * claimed the lighting does — "shadows are always the complement of the sun"
 * — and found it simply was not happening: shadowed grass came back at H36
 * S0.73 against lit grass at H36 S0.67. Identical hue, pure value darken. At
 * golden hour there was not one cool pixel below the skyline.
 *
 * The cause is arithmetic, and no amount of palette tuning could have fixed
 * it. Every other light term here reaches the frame through
 * albedo * lighting, and a multiply cannot put back a channel the albedo
 * has already thrown away: village grass is 0x839749, so its blue is 0x49 —
 * about a quarter — and multiplying that by the bluest sky in the palette
 * still leaves a warm olive, only darker. The sky-tinted ambient above is
 * doing exactly what its comment says, and it was never going to be visible
 * through a warm albedo.
 *
 * So a shadow gets its colour ADDED. Physically this is the part of skylight
 * that reaches the eye without having been filtered by the surface —
 * scattering in the air between here and the viewer, which is genuinely
 * additive and genuinely the colour of the sky rather than of the leaf. That
 * is also why painters put a cool wash into a warm shadow and why it does not
 * look wrong.
 *
 * Kept small, and shaped three ways so it buys a cool shadow without paying
 * for it in contrast:
 *
 * - Scaled by 1 - sunAmount, so it is absent in full sun and full in
 *   shadow. It lifts the shade side only, which is where the hue is missing.
 * - Scaled by how skyward the surface is, so a downward face — which cannot
 *   see the sky — keeps its warm bounce instead of being handed a blue it has
 *   no business receiving.
 * - Carried by ambient, which already collapses with the sky at night, so
 *   the night frames need no separate gate: when the sky is dark this term
 *   goes dark with it and the darks stay dark.
 *
 * Distinct from the floorLight term further down, which is an anti-black
 * measure gated to fire only on fragments that are already nearly black
 * (exp(-luma * 22.0) is 0.005 by a luma of 0.24). The two barely overlap:
 * that one rescues soot, this one colours shade.
 *
 * On the number, and on the thing that had to change with it.
 *
 * Measured, this term's effect saturates almost immediately: 0.13 and 0.09
 * give morning a hue spread of 0.367 and 0.359 against a baseline of 0.208,
 * and cost the phone-portrait framing the same 0.7 stops either way. So the
 * strength is not the dial that trades hue against contrast — the two are not
 * on a slider, and an early version of this comment claimed a smaller number
 * "gives back most of the contrast", which the numbers plainly did not
 * support.
 *
 * The contrast cost is inherent to *adding* light to shade, and the fix is
 * therefore not to add less but to multiply less: AMBIENT_STRENGTH comes down
 * from 0.32 to 0.27 alongside this. That is the real move here. Shadowed
 * surfaces get the same amount of light in total, but a slice of it now
 * arrives through a term that carries the sky's hue instead of through one
 * the albedo strips the blue out of. Hue in, range kept, and the net light on
 * the shade side roughly where it was.
 */
#define SKY_SCATTER 0.09
/*
 * What that term is multiplied by when the sun is on the horizon.
 *
 * STATE.md item 9 was left half-open by the commit that added SKY_SCATTER:
 * the general fix worked (morning hue spread 0.208 -> 0.356) and golden hour
 * did not move at all (0.036 -> 0.031). The note filed it as "treat golden
 * hour as its own case" without saying why the term misses it. It is
 * arithmetic, and it is worth writing down because the number above looks
 * like it should apply everywhere.
 *
 * Worked through at day 0.82 for flat ground: the sun sits at 0.12 rad, so
 * ndl is 0.12, lit is 0.56, and sunAmount comes out at 0.425. The
 * scatter is scaled by 1 - sunAmount, which leaves 0.57 of 0.09 — about
 * 0.05 — against a direct term of 0.425 * 0.92 = 0.39. The cool addition
 * is a seventieth of the ambient it rides and a thirtieth of the sun. There
 * is nothing to see. At noon the same reasoning gives a bigger sunAmount
 * and a smaller multiplier, but the SHADE side there has sunAmount near
 * zero and the term lands with its full weight; at a low sun there is barely
 * any shade side to land on, because almost the whole frame is lit.
 *
 * The physical case for scaling it up rather than adding a golden-hour-only
 * term: skylight and sunlight do not fall off together as the sun drops. The
 * direct beam crosses ten to forty air masses at these elevations and is
 * attenuated by most of a stop per air mass in the blue, while the sky's own
 * scattered light is what that attenuation TURNS INTO. The ratio of skylight
 * to sunlight climbs steeply toward the horizon; it is the whole reason a
 * photograph taken an hour before sunset has blue shadows and one taken at
 * noon has grey ones. So this is not a new lighting model, it is the one
 * term in the existing model whose real-world magnitude actually depends on
 * sun height, finally saying so.
 *
 * Driven by lowSun (see its note at the point it is computed), which is 0
 * from mid-morning onward — so morning, noon and afternoon are
 * arithmetically untouched by this and cannot regress from it — and 0 again
 * once the sun is well below the horizon, so deep night is untouched too. It
 * reaches full strength at first light, dawn, golden hour and dusk, which is
 * exactly the set of hours the ratio argument above is about.
 */
#define LOW_SUN_SCATTER 3.0
/*
 * Task 194's skylight-ambient-saturation lever: tools/skylight-sat.mjs
 * measured (piece 1) that skyLight reads less saturated on a face it
 * alone is lighting than on a sun-facing one, at every hour tried. Piece 2
 * tried expanding it gated by sunAmount, then sunAmount * sunHeight,
 * and measured (rather than assumed) a real leak into the CARRYING hours
 * both times — neither variable ranks the hours the colour script's
 * dawn/golden/dusk/night-are-carrying rule needs (dawn's own sunHeight is
 * HIGHER than golden's, per CAST_SHADOW_HUE's own note below). uSkylightSatGate
 * (skylightGate.ts) is keyed on dayFraction instead, which ranks the hours
 * correctly by construction, and reads exactly 0 across dawn/golden/dusk/
 * night — see that module's own comment for the full shape and why piece 2's
 * gates couldn't reach an honest zero there.
 */
#define SKYLIGHT_SAT_BOOST 1.6
/*
 * How far an upward-facing surface's ambient swings from the zenith toward
 * the horizon as the sun drops.
 *
 * The gap this closes: at golden hour an apricot sky sits over cool olive
 * grass, and the sun side and the sky side of every canopy read as the same
 * value in the same hue. The cause is one line below — ambient mixes
 * uGroundBounce to uSkyColor by how skyward the normal is, and
 * uSkyColor is the ZENITH. At noon that is right: the zenith is the
 * brightest part of the hemisphere and a flat field's ambient really is
 * mostly zenith. At an elevation of seven degrees it is badly wrong. The
 * bright band of a golden-hour sky is the twenty degrees above the horizon,
 * which is where the light that has not yet been scattered out is piling up;
 * the zenith at that hour is the DIMMEST part of the sky and about four
 * stops under the horizon band. An upward face integrating that hemisphere
 * takes most of its light from the warm band, not from the blue overhead.
 *
 * So the warm bounce on upward faces is not a new term either — it is the
 * existing ambient finally pointing at the right part of the sky. The
 * sideways-facing horizon leak on the line after it stays exactly as it was:
 * that one is about grazing incidence and is a separate claim.
 *
 * Note what this does NOT touch. The scattered-skylight term above keeps its
 * own carrier (skyLight, computed before this warming), because that term
 * is the blue of the air between the surface and the eye and handing it the
 * horizon's apricot would cancel the very thing LOW_SUN_SCATTER exists to
 * buy. The result is the split the frames were missing: a face turned into
 * the light goes warm, and the same face inside a cast shadow goes cool.
 *
 * --- and it is weighted by the sun's BEARING, which the critique's own
 * prescription was not, because that version measured as the fault ---------
 *
 * Gap 2 is worded as "no warm bounce on upward faces", and the first build
 * here did exactly that: warmed the ambient by how skyward the normal is.
 * Measured on the six gate poses it made every low-sun frame MORE monochrome,
 * which is the opposite complaint from the same critique — golden hour's hue
 * spread fell 0.167 -> 0.106 and phone-landscape's 0.182 -> 0.097 — and it
 * cost golden 0.2 stops as well. Isolated by building each term alone: with
 * the scattered skylight and the haze change in and this one out, golden read
 * 0.184; with this one in and the skylight out, 0.080. The warming was not
 * merely failing to help, it was swamping the cool shadows the term beside it
 * had just bought.
 *
 * The reason is geometry, and it is the same shape of mistake as the one
 * sky.ts records about the zenith. At golden hour nearly every surface the
 * camera can see is upward-facing — it is a road across a meadow — so
 * "warm the upward faces" is "warm the frame", and a frame warmed uniformly
 * has no more colour in it than one that was not, only a different average.
 * What gap 2 is actually describing is a LOCAL difference: the sun side and
 * the sky side of one canopy reading alike. So the warmth is delivered along
 * the sun's own horizontal bearing instead, which is where a low sun's bright
 * band of sky actually is. A canopy now has a warm side and a cool side; a
 * flat field, whose normal is perpendicular to that bearing, is left alone,
 * which is why the whole-frame numbers hold. Same term, same physics, one
 * more factor — golden hour comes back at 0.182 against a baseline of 0.167.
 */
#define LOW_SUN_HORIZON 0.60
/*
 * How much of the shadow map's penumbra survives into the picture.
 *
 * Critique gap 3: broad soft dark ribbons rake the road with no visible
 * caster and their edges dissolve into blur. Measured by ablation — the same
 * pose rendered with uShadowDepth forced to 1, which is the only reliable
 * way to remove cast shadows at runtime (switching shadowMap.enabled off
 * leaves every material still sampling the now-stale map, and the frame
 * comes back byte-identical, which reads as "cast shadows do nothing") —
 * the ribbons ARE cast shadows and they do have casters: the roadside trees
 * at golden hour and the songboard itself in the morning frame.
 *
 * What they do not have is an EDGE. The shadow camera is 220 m across a 2048
 * map, so a texel is 10.7 cm and three's PCF kernel spans a few of them; at
 * a sun elevation of seven degrees that penumbra is projected along the
 * light direction and arrives on the ground stretched by a factor of eight.
 * A boundary that is 30 cm wide in the map is two and a half metres wide on
 * the road, which at these camera distances is a couple of hundred pixels of
 * gradient. A gradient that wide is not a shadow edge, it is a stain — and
 * the header of this file already makes the same argument about the light
 * bands: a gradient reads as untextured 3D and an edge broken up by noise
 * reads as a brush.
 *
 * The fix is a remap rather than a smaller kernel, because the kernel is
 * what stops the shadow aliasing into stair-steps in the first place and a
 * shadow map cannot be made sharper from inside a fragment shader anyway.
 * Centred on 0.5 so the shadow's AREA is unchanged — this narrows the
 * penumbra, it does not grow or shrink the shadow, which matters because the
 * long-shadow ladder at dawn and dusk is load-bearing for those frames and
 * must not be traded away for an edge.
 *
 * --- and then the narrowing alone was measured, and it was not enough ------
 *
 * 0.34 shipped for a round and the next blind critique put the cast shadows
 * back at the top of the list, five lenses out of six: "enormous soft
 * grey-brown smears", "they read as stains", "they clash with the hard-edged
 * low-poly vocabulary". The arithmetic above says why a narrowing on its own
 * cannot win. The penumbra on the morning road is about four hundred pixels
 * of gradient; 0.34 divides that by three, and a hundred and thirty pixels of
 * smooth ramp is still a stain, just a smaller one. Dividing further is the
 * obvious next move and it is the wrong one — a hard threshold on a PCF ramp
 * is a stair-step, which is the artifact the kernel exists to prevent, and it
 * arrives as a straight machine-cut line through a landscape whose entire
 * vocabulary is faceted planes.
 *
 * So the ramp is narrowed HARD and its centre is then walked about by
 * world-space noise. That is this file's own standing argument, applied to
 * the one boundary it had not been applied to: a gradient reads as untextured
 * 3D, an edge broken up by noise reads as a brush. The boundary lands
 * somewhere different every half metre, so what was a two-metre wash becomes
 * a ragged line of interlocking hard-edged lobes — the shape a shadow has
 * when a painter puts it down with a loaded brush, and the shape the rest of
 * this world is already made of.
 *
 * The two numbers are a pair and should be read as one. SHADOW_EDGE is how
 * wide the riser is; SHADOW_FRAY is how far the riser's centre wanders. The
 * fray must be several times the riser or the edge is merely soft again, and
 * their SUM must stay inside the penumbra or the boundary starts detaching
 * from the shadow it belongs to. 0.13 and 0.30 sit comfortably inside.
 *
 * The area argument from the paragraph above survives: the fray is zero-mean,
 * so it moves the boundary in and out in equal measure and the long-shadow
 * ladder at dawn and dusk keeps its reach.
 */
/*
 * 0.13 → 0.08 (2026-08-05, the wave-9 form run). Waves 8 and 9 both put the
 * cast shadows' FORM at the top of the fault list under four lenses —
 * "smeared", "blurred soft wedge", "giant unattributed soft-edged masses" —
 * AFTER the colour (CAST_SHADOW_HUE chroma restore) and depth (terrain
 * shadowDepth 0.14) runs had landed. 183's earlier "softness is not the
 * fault" claim was measured against penumbra share alone; with the other two
 * variables fixed, two independent panels read softness as the remaining
 * fault, which is the licence this narrowing was waiting for. The ratio
 * argument above strengthens rather than weakens: 0.08 riser against 0.30
 * fray is nearly four lobes per ramp, further from "merely soft again".
 */
#define SHADOW_EDGE 0.08
#define SHADOW_FRAY 0.30
/*
 * The size of the lobes the shadow edge breaks into, as a world-space
 * frequency: 2.1 is a feature every fifty centimetres or so.
 *
 * Chosen against the road rather than against the shadow. Half a metre of
 * near ground is a couple of hundred pixels in one of these frames, which is
 * a brush mark; ten centimetres would be a pixel-level fuzz, which is the
 * same stain with more steps in it.
 *
 * And faded out with distance for the reason the near-ground mottle records
 * at length: there are no mipmaps on a noise function, and half a metre at
 * eighty metres is two pixels. A pattern sampled at two pixels a cycle is not
 * a brush mark, it is a hash — and on a shadow BOUNDARY it would crawl as the
 * camera moves, which is worse than the stain. Past the fade the riser is
 * still narrow, so the far shadows keep the edge and lose only the ragging;
 * at that range they are a few pixels across and there was never room for a
 * lobe in them.
 */
#define SHADOW_FRAY_SCALE 2.1
#define SHADOW_FRAY_NEAR_M 20.0
#define SHADOW_FRAY_FAR_M 70.0
/*
 * A second, much coarser fray octave that never fades — about three metres a
 * lobe — and the reason the fine one above could not do this job alone.
 *
 * Measured by ablation on the wave-3 build (the same pose shot with
 * shadowMask forced to 1 and differenced): the shadow layer at dawn and
 * morning is not a set of object silhouettes at all. It is the TERRAIN
 * SHADOWING ITSELF. At a sun elevation of nine to twenty-two degrees the
 * rolling ground occludes its own far side, and the difference image is a
 * field of broad soft undulating ribbons metres wide with the caster — a
 * rise forty metres away — either off frame or unreadable. That is exactly
 * what a critic means by "casterless formula bands invariant across suns":
 * the ribbons follow the LANDFORM, which does not move when the sun does.
 *
 * They are a real and wanted shadow. What they lack is the edge the note
 * above spent itself on, and the fine fray cannot give it to them, because
 * they live at twenty to seventy metres and that is precisely the range
 * SHADOW_FRAY_FAR_M fades the fine octave out over — for the good reason
 * recorded above, that half a metre at sixty metres is two pixels and a
 * pattern sampled at two pixels a cycle crawls.
 *
 * Three metres does not have that problem: it is thirty-odd pixels at sixty
 * metres, which is a brush mark, and it is a slow wander rather than noise in
 * the foreground where it is hundreds of pixels wide. World-space and
 * unfaded, so it cannot swim as the camera moves — the alternative on offer
 * was to scale the frequency with view depth to hold the lobes at a constant
 * screen size, which does exactly what a distance-varying noise always does
 * and boils along every edge as the bard walks toward it.
 */
#define SHADOW_FRAY_COARSE_SCALE 0.34
#define SHADOW_FRAY_COARSE 0.34
/*
 * How much sky-coloured light a fragment gets for being inside a CAST shadow,
 * as a multiple of the skylight already arriving there.
 *
 * DESIGN's standing rule is that shadows are coloured and never grey, and
 * SKY_SCATTER above is the term that delivers it — but read its own note
 * carefully and it only ever promised the SHADE side. It is scaled by
 * 1 - sunAmount, which is large on a face turned away from the sun and, at
 * the top of the day, small on flat ground that a tree happens to be standing
 * in front of: noon ground takes sunAmount 0.81 lit and about 0.28 under a
 * cast shadow, so the term lands at 0.065 of a small number against 0.017.
 * Worked through the palette that is under two thousandths of the road's
 * value. The cast shadow was a pure multiply — the same brown, darker — which
 * is exactly what "grey-brown smear" describes, and it is why the complaint
 * survived a round of edge work that was otherwise correct.
 *
 * LOW_SUN_SCATTER already triples the term at dawn and dusk and its note
 * gives the physical argument. This is the same argument at the other end of
 * the day, which that note explicitly leaves open: a cast shadow at noon is a
 * patch of ground whose ONLY light source is the sky dome, so its
 * illuminant really is a saturated blue, while the lit ground beside it is
 * taking three quarters of its light from a warm sun. The blue shadow on a
 * bright day is not a stylisation, it is the single most photographed fact in
 * landscape painting.
 *
 * Keyed on 1 - shadowMask rather than on 1 - sunAmount, which is the whole
 * point: this is about being OCCLUDED, not about facing away. A canopy
 * underside is already served by the term above and must not be paid twice.
 * Scaled by sunHeight so the low-sun hours keep LOW_SUN_SCATTER as their one
 * answer and night, where there is no sun to be occluded from, is
 * arithmetically untouched.
 *
 * --- and it was measured, and it does not deliver a blue shadow -----------
 *
 * Down from 0.20, with the job handed to CAST_SHADOW_HUE below. The argument
 * above is right about the physics and wrong about what ADDING that light
 * does to a warm surface, and the arithmetic is worth writing out because it
 * is the same trap SKY_SCATTER's own note describes from the other side.
 *
 * Worked through the morning road, whose albedo is a warm brown. Its lit
 * value comes out near (0.32, 0.22, 0.14) and the same fragment under a cast
 * shadow, before this term, near (0.124, 0.098, 0.072) — a darker brown,
 * which is the complaint. This term then adds about (0.021, 0.041, 0.062) and
 * the result is (0.145, 0.139, 0.134): the blue has climbed to meet the red
 * and the fragment is NEUTRAL GREY, saturation 0.08. Adding a near-complement
 * to a colour does not rotate it, it cancels it, and the amount that would be
 * needed to carry the blue past the red and out the other side is roughly
 * double — which is a visible lift on the one part of the frame whose job is
 * to be the dark.
 *
 * Measured on the shipped build across every pixel the shadow layer actually
 * darkens: dawn saturation 0.370 lit -> 0.325 shadowed, morning 0.415 ->
 * 0.392. The shadows were going DOWN in chroma, which is precisely the panel's
 * "darkens by desaturation toward grey", and it survived a round of edge work
 * because it was never an edge problem.
 *
 * A quarter of it is kept rather than none: a real cast shadow does receive
 * skylight, and this is also the term that stops a noon shadow crushing to
 * black under the rotation below.
 */
#define CAST_SHADOW_SKY 0.20
/*
 * How far a fragment inside a cast shadow is rotated toward the SKY'S OWN HUE,
 * at exactly the luminance the shadow left it with.
 *
 * The move CAST_SHADOW_SKY's note above arrives at. A shadow is not the
 * surface plus some blue; it is the surface under a different illuminant, and
 * an illuminant change is a rotation of hue, not an addition of light. Written
 * as a mix between the fragment and luminance * (sky / the sky's own
 * luminance), whose two endpoints have IDENTICAL luminance — so this moves
 * a shadow's colour and provably cannot move the frame's value structure, the
 * same guarantee the fog's hue lead and MODEL_SPLIT are both written for.
 *
 * That guarantee is why this can be large. Saturation does not collapse toward
 * the middle the way it does under an addition: the target is a colour with the
 * sky's chroma, so a shadow lands somewhere between its own hue and a blue,
 * with chroma all the way along, instead of passing through grey to get there.
 *
 * --- and THAT paragraph was measured too, and its chroma claim is wrong ---
 *
 * (Task 183/166, tools/shadowcast.mjs, final frames on the live build.)
 * A linear mix between two colours of equal luminance keeps chroma only when
 * the endpoints are neighbours on the wheel. A warm ground hue and this blue
 * sky are near-complements, so the halfway points of the mix pass close to
 * the grey axis — exactly the trap CAST_SHADOW_SKY's note works out for
 * addition, one operation later. Measured on the shipped frames: shadowed
 * land kept 34-43% of its lit saturation and its mean hue landed at
 * H 185-222° — a weakly saturated blue-grey, which a blind panel read as
 * "long dark streaks... render banding". The reference (A Short Hike,
 * rect-measured) keeps 63% and rotates +31°, staying in the surface's own
 * family: DARKER than ours, and more saturated.
 *
 * So the rotation now restores the chroma the mix loses: after mixing the
 * luminance-normalised hue toward the sky's, the result's deviation from
 * neutral is expanded back toward the fragment's own chroma magnitude,
 * capped at CAST_SHADOW_CHROMA_CAP so a hue that opposes the sky (the warm
 * road) cannot be blown into a garish blue — an opposed hue crosses near
 * grey, the expansion hits the cap, and the shadow stays a quiet slate
 * instead of either extreme. A neighbouring hue (the greens, most of the
 * world) loses little in the mix and is restored fully: green shadow stays
 * a deep saturated blue-green, the colour-script noon target. Luminance is
 * re-normalised after the expansion, so the value gate holds exactly as
 * before.
 *
 * Ridden by sunHeight, which weights it exactly where the evidence asks. The
 * frames a blind panel read as grey bands are dawn, morning, noon and the
 * portrait — sunHeight 0.59, 1, 1, 1. The one frame whose shadows the same
 * panel singled out to keep is golden hour, whose grass shadows already read
 * teal because at that hour LOW_SUN_SCATTER's tripled term lands on ground
 * dark enough for an addition to dominate it — and sunHeight there is 0.44,
 * so the frame that is already right is the one this changes least.
 */
#define CAST_SHADOW_HUE 0.50
#define CAST_SHADOW_CHROMA_CAP 2.2
/*
 * The fraction of the light a cast shadow removed that the additive skylight
 * terms are allowed to put back. Below 1.0 this is a PROOF, not a taste
 * setting: a cast shadow can never render lighter than the same surface
 * unshadowed.
 *
 * --- the defect this was aimed at does not exist -------------------------
 *
 * ROADMAP 179's measurement phase reported an inversion: at 04-golden the
 * bard's cast shadow at L*31.3 lying on a road of L*28.7. Re-measured the
 * only way that claim can be settled — same pixels, shadow ablated by
 * clearing castShadow on the bard's meshes and re-rendering, so lit and
 * shadowed values come from one surface at one distance under one fog — the
 * shipped build read 24.2 shadowed against 28.6 unshadowed. The shadow was
 * 4.4 points DARKER, not 2.6 lighter. The reported inversion was the
 * partition harness comparing shadow pixels against DIFFERENT road pixels
 * further from the camera; it is a cross-location artifact, not a shader
 * fault. 01-dawn measures the same way: 34.7 shadowed against 41.0.
 *
 * --- why the guarantee is worth having anyway ---------------------------
 *
 * Because the arithmetic that would produce an inversion is genuinely there,
 * and nothing was stopping it. The additive terms (SKY_SCATTER's shade lift,
 * tripled at low sun by LOW_SUN_SCATTER, plus CAST_SHADOW_SKY) do NOT pass
 * through the albedo — that is their whole point, a warm albedo cannot be
 * multiplied into a cool shadow. The sunlight a shadow removes DOES pass
 * through it. On a dark surface under a low sun the two are spent in
 * different currencies: a road albedo near a quarter quarters the removal
 * while the addition arrives at full strength and tripled. The margin at
 * golden hour was 4.4 points, and a darker albedo or a lower sun eats it.
 *
 * Two changes carry the guarantee. First, SKY_SCATTER's shade term now reads
 * sunFacing (orientation only) instead of sunAmount (orientation times
 * shadow), so entering a shadow no longer raises the term that exists to
 * colour shade sides — the shade side itself is untouched, only the cast
 * shadow stops being paid twice. Second, whatever a cast shadow still gains
 * (that term's residue, and CAST_SHADOW_SKY, which is a cast-shadow term by
 * design and stays) is capped against the luminance the shadow actually
 * removed, in final-picture units, albedo and aerial tint included.
 *
 * --- the number ----------------------------------------------------------
 *
 * 0.55. A shadow that keeps just over half of what it took reads as air in
 * the shade, which is the look those terms were built for; the remaining 45%
 * is the darkening. Measured same-surface, the pair deepens the low-sun cast
 * shadows slightly and touches nothing else: 01-dawn 6.3 -> 6.5 points under
 * its own lit value, 04-golden 4.4 -> 4.5, noon unchanged because a noon
 * shadow removes several times what the terms add and the cap never binds.
 * The change is small on purpose — the frames were not broken, they were
 * unguarded.
 *
 * What this cannot do is MAKE a shadow: the cap is a ceiling, not a floor,
 * and where no shadow is cast into frame there is nothing for it to bound.
 * That is the contact shadow's job -- see actors/ContactShadow.ts.
 *
 * CAST_SHADOW_HUE above is untouched and must stay untouched: it is a
 * luminance-preserving rotation applied after all of this, so it moves hue
 * and provably not value, and it is the term the wave-4 measurement credits
 * with the chroma gain in shadows.
 */
#define SHADOW_GAIN_CAP 0.55
/**
 * The two halves of a figure's fill (M39, run 469): sunlight thrown back up off
 * the ground, and what is left when there is no sun to throw.
 */
#define FILL_OF_SUN 0.30
#define FILL_AT_NIGHT 0.06
/*
 * How far the haze is pushed away from its own grey axis before it is mixed
 * into the picture — and the reason STATE.md item 10 survived the fix that
 * was supposed to close it.
 *
 * Item 10 prescribed committing the daylight fog keys to a hue at S~0.25-0.35
 * because they were near-neutral (it quotes morning 0xb2c1cc at S0.13). That
 * was done: sky.ts now ships morning 0xa4c3e3 at S0.278, high day
 * 0xa9c8e8 at S0.272, afternoon 0xd2c299 at S0.271, and the horizon keys
 * they are mixed with are saturated too. The distance still came back grey.
 *
 * The step nobody had put a number on is the tone mapper. The renderer runs
 * ACES filmic at an exposure of 1.05, and three's implementation multiplies
 * by toneMappingExposure / 0.6 first — so the real multiplier is 1.75, and
 * the haze is the BRIGHTEST large area in the frame after the sky. Worked
 * through the actual fit for the morning frame's fully-hazed distance: the
 * pre-tonemap fogTint is sRGB-equivalent S0.274, and it leaves the tone
 * mapper at S0.122. ACES desaturates its highlight shoulder by design — that
 * is what makes it look photographic — and it took more than half the hue
 * this file had just been given. Measured on the shipped build, the morning
 * frame's skyline band reads S0.121 and its far band S0.195; with the fog
 * switched off entirely the same bands read S0.273 and S0.377, so the haze
 * is cutting the distance's saturation almost exactly in half.
 *
 * So the correction has to be applied where the loss happens rather than at
 * the palette, and it has to be a HUE change and nothing else — see the note
 * on morning's horizon key in sky.ts for what happened the last time the
 * distance was reached for and its value moved: fog is applied after
 * uExposure, so anything taken out of the far land here cannot be paid
 * back by any later dial. mix(vec3(luma), c, k) at k > 1 pushes a colour
 * away from the grey axis and preserves its luminance EXACTLY, which is the
 * whole reason it is written that way rather than as a saturation curve.
 */
#define FOG_CHROMA 1.45
/*
 * How much further the haze carries the air's HUE than it carries its value,
 * and the second half of why item 10 outlived the fix aimed at it.
 *
 * fogAmount is capped at 0.60 — see the long note at the point of use for
 * why, and it is a good reason: a silhouette that dissolves completely into
 * the sky reads as a draw-distance failure. But the cap applies to the whole
 * mix, so the fully-hazed distance is still four tenths the terrain's own
 * colour, and the terrain's own colour is a warm olive. Four parts warm olive
 * to six parts cool blue is not a pale blue, it is a grey: the two hues are
 * near enough complementary that the average lands on the neutral axis. That
 * is item 10's own sentence — "a low-saturation cool mixed 60/40 into a
 * saturated warm lands on grey" — and the prescription it drew from it was to
 * saturate the cool, which does not help, because the arithmetic that
 * cancels is the MIX and not the endpoint.
 *
 * Real aerial perspective does not work that way either. A ridge eight miles
 * off has not become 60 per cent sky; it has lost its own colour almost
 * entirely while keeping a value distinctly below the sky's. Chroma is
 * scattered out of the sightline far faster than radiance is added to it,
 * which is exactly why a distant wood is BLUE and not a paler green. So the
 * blend is split: value blends at fogAmount and keeps every argument the cap
 * exists to protect, and hue blends most of the rest of the way to the air's
 * own, at the value the fog left it with.
 *
 * Not 1.0. At a full replacement the far land is one flat wash of air colour
 * with no trace of what it is made of, and the ridge's own comment in sky.ts
 * makes the matching point from the other side — a trace of the ground's own
 * colour is what keeps a forested skyline blue-GREEN rather than blue.
 */
#define FOG_HUE_LEAD 0.65
/*
 * How far the veil's shape is pulled back from a doubled smoothstep toward a
 * single one — that is, how much of the haze happens in the near and middle
 * distance rather than all of it at the back.
 *
 * The shape it corrects, and the arithmetic of why the old one built a wall,
 * are set out at the point of use. What belongs here is the number and the
 * factor it rides, because both were measured against the alternative.
 *
 * Not 1.0, and ridden by the SQUARE of sun height, which is the whole reason
 * this ships at all. Shot at a full single smoothstep on the six gate poses,
 * against the same build with it off:
 *
 *   02-morning   land p90 164 -> 168, stops 3.27 -> 3.09, hue 0.506 -> 0.516
 *   08-portrait  hue 0.547 -> 0.576, modal share 0.087 -> 0.088
 *   04-golden    hue 0.219 -> 0.177, stops 4.61 -> 4.52
 *   09-landscape hue 0.246 -> 0.196
 *
 * The two frames it hurts are the two low-sun ones, and they are the two a
 * blind panel singled out to keep. The reason is not subtle once measured:
 * at golden hour the air's colour is an apricot and the land is a cool
 * olive, so hazing the middle distance mixes the frame's two opposed hues
 * together and the picture loses the split that makes it work. At noon the
 * air and the land are nearer neighbours and the haze reads as depth.
 *
 * That is also the physical answer rather than a dodge. The visible veil is
 * sunlight scattered INTO the sightline, so its brightness goes with how
 * strongly the air column between here and there is lit; with the sun on the
 * horizon that column is in its own shadow for most of its length and there
 * is very little to scatter. Hazy blue distance is a high-sun phenomenon.
 * Squared rather than linear so that golden hour, whose sunHeight is 0.44,
 * keeps four fifths of its old shape rather than half. Measured at 0.60 and
 * gated: golden comes back at 0.208 hue against a 0.211 baseline, morning
 * holds 0.513, portrait rises to 0.565, and the morning land's ninetieth
 * percentile — the number that must never fall — goes 163 to 169.
 */
#define FOG_NEARNESS 0.60
/*
 * How hard the near-ground mark rides the scattered-skylight term above.
 *
 * A relative swing on SKY_SCATTER, not an amplitude in its own right — see
 * the long note at the point of use for why the mark needs a second carrier
 * at a low sun and why this is the term it borrows rather than a new one.
 *
 * Shot at 0.85 and at 1.50 on the two frames the mark was missing, and the
 * larger one is better on every reading of both:
 *
 *   06-dusk-encounter  largest connected flat region 19.8 → 14.6 → 10.6 per
 *                      cent of frame, and its top edge moves down 129 rows,
 *                      so it is the plane breaking up rather than shrinking
 *   05-golden-busk     near band modal share 47.7 → 43.7 → 41.3, sd 10.7 →
 *                      10.9 → 11.1, every scale-resolved difference up
 *
 * Not higher than this. The clamp at the point of use starts to bind here:
 * at 1.50 the damp end of the patchwork takes the scatter term to zero over
 * the bottom sixth of the noise, and past that the extra amplitude is spent
 * flattening those patches against each other instead of separating them.
 * The measured cost is small and real — 06's land hue spread falls 0.103 to
 * 0.091 — and the cool-pixel share, which is what item 9 is actually about,
 * holds at 4.9 → 4.8 per cent.
 */
#define NEAR_SHADE_MARK 1.50
/*
 * --- the foreground tier -----------------------------------------------
 *
 * The one term that separates five metres from thirty-five, and it exists
 * because NOTHING ELSE IN THIS SHADER DOES. The fog block at the bottom of
 * this file claims to be "the only term in the frame that separates a
 * hundred and sixty metres from twenty", and that claim is true and is also
 * the whole problem: read it the other way round and the frame has no
 * distance cue at all inside the fog's near edge.
 *
 * The arithmetic, done properly, because the numbers in this file's own
 * defaults are not the numbers the game runs. "createPainterlyGlobals"
 * initialises uFogNear/uFogFar to 40 and 260, and "RoadStage" overwrites both
 * before the first frame with TERRAIN_REACH * 0.12 and * 1.47 — 19.8 m and
 * 242.5 m. It is worse than the defaults suggest, not better, because
 * "distanceFog" puts the smoothstep through a SECOND smoothstep:
 *
 *     depth     40 m    60 m    90 m   120 m   160 m
 *     fogAmount 0.001   0.013   0.084   0.233   0.463
 *
 * So the veil is a tenth of one per cent at forty metres and a hundredth at
 * sixty. On a walking frame the near and mid thirds of the picture are both
 * inside sixty metres — measured with a depth pass rather than a horizon row,
 * the phone-portrait frame reads 25 per cent of its pixels at 0-8 m, 19 per
 * cent at 8-20 m and 7 per cent at 20-40 m — and every one of those pixels is
 * lit and hazed identically. That is why the land reads as one grey tier: not
 * because it has no shape, but because two thirds of it is at one value.
 *
 * What this term is: a short-range darkening of the direct light, full at the
 * camera's feet and gone by forty-five metres, which hands the near ground a
 * value of its own to be read against the middle distance. It is the
 * reverse-facing half of aerial perspective — haze lightens the far, a
 * foreground shadow darkens the near — and it is the device a painter uses
 * when the near ground has nothing standing in it to cast one.
 *
 * Why it is scaled by sunHeight, which is the part worth keeping if anything
 * here is ever retuned. The two frames in this game's own sheet that already
 * have a genuine two-tier field are golden hour and dusk, and both get it from
 * long low-sun cast shadows lying across the foreground. Those frames need
 * nothing from this term and must not be paid for by it; the high-sun frames,
 * whose shadows are directly under the things casting them, are exactly the
 * ones that come back flat. Riding sunHeight puts the term where the shadows
 * are not, and takes it to zero at night, where the near ground is the
 * campfire's business and the hearth term owns it.
 *
 * Applied to "albedo * lighting" only — before the scattered skylight, the
 * rim, the hearth and the black floor. That ordering is deliberate three
 * times over: shade that is already dark barely moves (its light is mostly
 * scatter, which is not scaled), a near silhouette keeps its rim so the tier
 * cannot swallow an edge, and the anti-soot floor still fires underneath, so
 * this can darken the foreground without ever crushing it to black.
 */
#define FG_TIER_DEPTH 0.30
#define FG_TIER_NEAR_M 4.0
#define FG_TIER_FAR_M 45.0
/*
 * --- and the same ladder again, as TREADS rather than as a ramp -----------
 *
 * The term above was built as a smooth curve from four metres to forty-five,
 * and the next critique named the result precisely: a broad soft dark area
 * owning the bottom of the frame, dragging the eye to the bottom edge, with
 * no shape and no boundary. That is a fair description of a four-hundred-pixel
 * gradient, and it is the same complaint the cast shadows drew — this file has
 * now been told twice, by two independent routes, that a smooth value gradient
 * across a low-poly landscape reads as a smudge rather than as space.
 *
 * So the ramp is quantised into three treads with a narrow riser between them.
 * The near ground, the middle distance and the ground beyond forty-five metres
 * become three PLANES of different value, which is how a landscape painter
 * builds depth and is the same device the fog uses at the far end. The riser
 * is broken with the grain, exactly as the shadow edge is, so the boundary
 * between two treads is a brush line and not a contour on a map.
 *
 * The endpoints are unchanged by construction — floor(0) is 0 and floor(3)/3
 * is 1 — so the near ground is as dark as it was and the far ground as light,
 * and everything the note above says about the term's size still holds. What
 * moves is the middle: it used to sit wherever the curve happened to put it,
 * and now it sits on a tread with a stated value of its own.
 *
 * Three, not four or five. Four treads put a riser inside the near band where
 * the mottle already lives and the two patterns fought; two is the ramp again
 * with one step in it.
 */
#define FG_TIER_TREADS 3.0
#define FG_TIER_RISER 0.10
#define FG_TIER_FRAY 0.30
/*
 * How far each tread of the ladder above steps toward the colour of the air.
 *
 * The other half of the same critique: between the near ground's full local
 * colour and the haze band on the skyline there is no tinted middle rung, so
 * the noon frame reads as one bleached band. That is true and it is a gap in
 * the model rather than in the palette. The fog is the only term in this
 * shader that knows about distance, and by its own note it is a tenth of one
 * per cent at forty metres — so everything from the bard's feet out to sixty
 * metres is hazed identically, which is to say not at all.
 *
 * Aerial perspective is not only a veil, it is a HUE ROTATION, and it starts
 * far nearer than the veil does: the middle distance of a landscape is cooler
 * and less local than the foreground long before it is any paler. So each
 * tread takes a step toward the air's own hue, which hands the middle distance
 * a colour that is neither the foreground's green nor the horizon's wash.
 *
 * Normalised to unit luminance before it is applied, so this is a rotation and
 * not a lift: the ladder's VALUE is the term above's business and this must not
 * quietly re-tune it. Ridden by sunHeight for the same reason the ladder is —
 * at night the air has no colour of its own to lend.
 */
#define FG_TIER_HUE 0.50
/*
 * The warm/cool split across a mass, and how much value comes with it.
 *
 * Critique gap: the sun's direction exists in this world ONLY in the cast
 * shadows. A tree crown, a rock, a fallen log renders at one flat value
 * whether it faces the sun or turns away from it, and every reference frame
 * the panel judged against splits each form warm on one side and cool on the
 * other. That reads as a missing lighting term and it is not one — the banded
 * diffuse above has always had ndl. What it does not have, on the objects that
 * matter most, is a NORMAL that can carry it.
 *
 * world/geometry.ts tilts the foliage normals ninety-two per cent of the way
 * toward straight up, deliberately and with a good reason: it is what makes a
 * canopy read as one mass rather than as a heap of little walls. The price,
 * never written down, is that the horizontal component of a leaf normal is
 * left about eight hundredths of a unit long — so dot(N, L) on a crown at noon
 * separates its sun side from its shade side by a few per cent of one band,
 * and the crown comes back flat. The tilt is right and the flatness is right
 * next to it; both follow from the same line.
 *
 * The way out is that the tilt scales the bearing down without destroying it.
 * Normalising the horizontal part of the normal recovers WHICH WAY the surface
 * faces at full length whatever the tilt did to its magnitude, and a term
 * riding that gives a crown a sun side without giving back the heap of walls —
 * because it is the crown's HUE that splits, and its value only slightly.
 *
 * Hue first, and mostly hue, for two reasons. It is the honest one: the sun
 * side of a form is lit by sunlight and the shade side by skylight, and those
 * are two different colours, which is the whole of the physics here. And it is
 * the safe one: the split is applied as a luminance-normalised rotation of the
 * light, so a mass gains a warm side and a cool side without the frame's value
 * structure moving underneath the gates that guard it.
 *
 * MODEL_TURN sits the band edge slightly onto the shade side rather than at
 * the terminator, so the lit side is the larger of the two. That is what a
 * sphere does — the terminator on a real form is past the halfway point from
 * the viewer's side — and a form split exactly in half reads as a two-tone
 * decal instead.
 */
#define MODEL_SPLIT 0.36
/*
 * The physically based terms (run 421).
 *
 * ENV_DIFFUSE is how much of the ambient comes from the captured sky rather
 * than from the authored three-colour one. Not all of it: the authored mix
 * carries the low-sun horizon warmth the colour script was tuned on.
 * ENV_SPECULAR scales the capture into the ambient's units; like the ambient
 * it is a display colour, so full strength would mirror the sky at paper
 * white. Water is exempt and reflects at full strength, because a reflection
 * of the sky should be the brightness of the sky.
 */
#define ENV_DIFFUSE 0.55
#define ENV_SPECULAR 0.4
/*
 * Diffuse response to the sun. Lands on 0.72 at noon's ndl of 0.37 and 0.43
 * at golden hour's 0.12, the averages of the three-band ramp it replaced.
 *
 * The toe is a soft one, and softer still once the sun is under the horizon:
 * what lights a dusk field is a glowing quarter of the sky, not a point, so
 * it wraps past the terminator. A hard toe there turned every grain of relief
 * into an on/off speckle and took a third of the light off the ground.
 */
float sunResponse(float ndl, float sunY) {
  float x = ndl + 0.04;
  float w = mix(0.36, 0.2, smoothstep(-0.1, 0.1, sunY));
  return 1.0 - exp(-1.4 * (x + sqrt(x * x + w * w)));
}
/* Sunlight scattered forward by haze: the glow round a low sun. */
#define MIE_G 0.72
#define MIE_STRENGTH 0.20
#define MODEL_VALUE 0.26
#define MODEL_TURN 0.16
/**
 * How far the rim is turned up with the sun on the horizon. See the note at
 * the point it is applied: critique gap 7, the bard as the darkest thing in
 * the frame with no edge.
 */
#define RIM_LOW_SUN 0.6
/** Rec. 709 luminance weights, for the two hue rotations that must not lift. */
#define LUMA_W vec3(0.2126, 0.7152, 0.0722)
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

uniform vec3 uColor;
uniform vec3 uColorVariant;
uniform vec3 uEmissive;
uniform float uEmissiveStrength;
uniform vec3 uSunDirection;
uniform vec3 uSunColor;
uniform vec3 uLandKeyColor;
uniform float uLandKeyAmount;
uniform float uLowSunFloor;
uniform float uLandKeyBreadth;
uniform float uSkylightSatGate;
uniform vec3 uSkyColor;
uniform vec3 uHorizonColor;
uniform vec3 uGroundBounce;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uFogHeight;
uniform float uFogScale;
uniform float uGrain;
uniform float uGrainScale;
uniform float uRim;
uniform float uRimPower;
uniform float uBaseShade;
uniform float uBaseShadeHeight;
uniform float uShadowDepth;
uniform float uFill;
uniform float uBandSoftness;
uniform float uExposure;
uniform float uOpacity;
uniform vec3 uHearthPosition;
uniform vec3 uHearthColor;
uniform float uHearthStrength;
uniform float uHearthRadius;
uniform float uTime;
uniform samplerCube uEnvMap;
uniform float uEnvMaxLod;
uniform float uEnvAmount;
uniform mediump sampler2DArray uDetailMap;
uniform float uDetailAmount;
uniform float uDetailReach;
uniform float uDetailLayer;
uniform float uDetailScale;
uniform float uRelief;
uniform float uRoughness;
uniform float uMetalness;
uniform float uF0;
#ifdef PAINTERLY_SHARED
  uniform float uFlatShading;
  varying vec4 vMatter;
  varying vec2 vMatterMap;
  #define M_ROUGHNESS vMatter.x
  #define M_METALNESS vMatter.y
  #define M_F0 vMatter.z
  #define M_RELIEF vMatter.w
  #define M_LAYER vMatterMap.x
  #define M_SCALE vMatterMap.y
#else
  #define M_ROUGHNESS uRoughness
  #define M_METALNESS uMetalness
  #define M_F0 uF0
  #define M_RELIEF uRelief
  #define M_LAYER uDetailLayer
  #define M_SCALE uDetailScale
#endif
varying vec3 vDetailPosition;
varying vec3 vDetailNormal;

varying vec3 vWorldPosition;
varying vec3 vWorldNormal;
varying float vLocalHeight;
varying vec3 vInstanceColor;
#ifdef USE_FADE_ATTRIBUTE
  varying float vFade;
#endif
#ifdef PAINTERLY_VERTEX_COLORS
  varying vec3 vVertexColor;
#endif
#ifdef PAINTERLY_GROUND_TONES
  uniform float uGroundTones;
  varying vec3 vToneLo;
  varying vec3 vToneHi;
#endif

float hash31f(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}

float noise31f(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31f(i), hash31f(i + vec3(1,0,0)), f.x),
        mix(hash31f(i + vec3(0,1,0)), hash31f(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash31f(i + vec3(0,0,1)), hash31f(i + vec3(1,0,1)), f.x),
        mix(hash31f(i + vec3(0,1,1)), hash31f(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

#ifdef PAINTERLY_GROUND_TONES
/*
 * A two-dimensional twin of the noise above, for the ground only.
 *
 * The ground's drift is a property of the map, not of altitude, so the
 * third dimension buys it nothing — and it costs a great deal: a 3D lattice
 * needs eight corners where a 2D one needs four. The terrain is most of
 * every frame, and on a software rasteriser the difference between five 3D
 * octaves and two 2D ones plus the grain is the difference between a frame
 * and a timeout. That is not a hypothetical; it is what the first version
 * of this did.
 */
float hash21f(vec2 p) {
  p = fract(p * 0.3183099 + vec2(0.71, 0.113));
  p *= 27.13;
  return fract(p.x * p.y * (p.x + p.y));
}

float noise21f(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21f(i), hash21f(i + vec2(1.0, 0.0)), f.x),
    mix(hash21f(i + vec2(0.0, 1.0)), hash21f(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
#endif

vec4 detailTap(vec2 uv, vec2 dx, vec2 dy) {
  vec4 t = textureGrad(uDetailMap, vec3(uv, M_LAYER), dx, dy);
  t.rg = (t.rg * 2.0 - 1.0) * DETAIL_SLOPE_RANGE;
  return t;
}

/*
 * Relief, roughness and cavity at this fragment: triplanar in the object's
 * own space, returned as a height gradient in xyz-order plus (rough, cavity)
 * through the out parameter. Explicit gradients, because the branches would
 * otherwise leave the mip level undefined.
 */
vec3 sampleDetail(vec3 p, vec3 n, out vec2 matter) {
  vec3 dx = dFdx(p);
  vec3 dy = dFdy(p);
  #ifdef PAINTERLY_WATER
    vec2 drift = vec2(0.045, 0.028) * uTime;
    vec4 a = detailTap(p.xz + drift, dx.xz, dy.xz);
    vec4 b = detailTap(p.zx * 2.3 - drift * 1.7, dx.zx * 2.3, dy.zx * 2.3);
    matter = vec2(0.5, 1.0);
    return vec3(a.r + b.g * 0.6, 0.0, a.g + b.r * 0.6);
  #elif defined(PAINTERLY_GROUND_TONES)
    vec4 t = detailTap(p.xz, dx.xz, dy.xz);
    matter = t.ba;
    return vec3(t.r, 0.0, t.g);
  #else
    vec3 w = abs(n);
    w *= w;
    w *= w;
    w /= max(w.x + w.y + w.z, 1e-4);
    vec3 g = vec3(0.0);
    matter = vec2(0.0);
    float used = 0.0;
    if (w.x > 0.15) {
      vec4 t = detailTap(p.zy, dx.zy, dy.zy);
      g += w.x * vec3(0.0, t.g, t.r);
      matter += w.x * t.ba;
      used += w.x;
    }
    if (w.y > 0.15) {
      vec4 t = detailTap(p.xz, dx.xz, dy.xz);
      g += w.y * vec3(t.r, 0.0, t.g);
      matter += w.y * t.ba;
      used += w.y;
    }
    if (w.z > 0.15) {
      vec4 t = detailTap(p.xy, dx.xy, dy.xy);
      g += w.z * vec3(t.r, t.g, 0.0);
      matter += w.z * t.ba;
      used += w.z;
    }
    g /= max(used, 1e-4);
    matter /= max(used, 1e-4);
    return g;
  #endif
}

/*
 * Tilt a world normal by a height gradient given in detail space. Working
 * from screen derivatives of both positions means no tangents and no
 * per-instance matrix in the fragment shader (Mikkelsen's surface gradient).
 */
vec3 bumpNormal(vec3 n, vec3 gradient) {
  vec3 sx = dFdx(vWorldPosition);
  vec3 sy = dFdy(vWorldPosition);
  vec3 r1 = cross(sy, n);
  vec3 r2 = cross(n, sx);
  float det = dot(sx, r1);
  float hx = dot(gradient, dFdx(vDetailPosition));
  float hy = dot(gradient, dFdy(vDetailPosition));
  vec3 slope = sign(det) * (hx * r1 + hy * r2);
  vec3 bent = abs(det) * n - slope;
  float len = length(bent);
  return len > 1e-12 ? bent / len : n;
}

/** GGX distribution times Smith visibility, times pi: ready for E/pi light. */
float ggx(float ndh, float ndl, float ndv, float rough) {
  float a = rough * rough;
  float a2 = a * a;
  float d = ndh * ndh * (a2 - 1.0) + 1.0;
  float k = a * 0.5;
  float vis = 0.25 / ((ndl * (1.0 - k) + k) * (ndv * (1.0 - k) + k));
  return a2 / max(d * d, 1e-5) * vis;
}

/*
 * Reflectance at grazing. Below 4% f0 is not a smoother material but a
 * porous one (soil, leaves) whose own cavities eat the sheen; without this a
 * field with the sun ahead of it washes to straw. Water really is a mirror.
 */
float grazing(vec3 f0) {
  #ifdef PAINTERLY_WATER
    return 1.0;
  #else
    return clamp(f0.g * 14.0 - 0.05, 0.0, 1.0);
  #endif
}

vec3 schlick(vec3 f0, float cosine) {
  float m = 1.0 - clamp(cosine, 0.0, 1.0);
  float m2 = m * m;
  return f0 + (grazing(f0) - f0) * m2 * m2 * m;
}

/** Karis's fit of the split-sum table: no lookup texture to fetch. */
vec3 envBrdf(vec3 f0, float rough, float ndv) {
  vec4 r = rough * vec4(-1.0, -0.0275, -0.572, 0.022) + vec4(1.0, 0.0425, 1.04, -0.04);
  float a004 = min(r.x * r.x, exp2(-9.28 * ndv)) * r.x + r.y;
  vec2 ab = vec2(-1.04, 1.04) * a004 + r.zw;
  return f0 * ab.x + ab.y * grazing(f0);
}

uniform highp sampler2D uFigureShadow;
uniform mat4 uFigureMatrix;
uniform vec4 uFigureFrame;
uniform float uFramePhase;

/*
 * The shadow of whoever is on the road: sharp where it meets the boot, wider
 * with the distance it has travelled. Only figures are in the map, so the
 * ground can never shadow itself here. The turning of the taps is averaged
 * away by the temporal pass, which every tier with shadows has.
 */
#define FIGURE_SUN_SPREAD 0.022
#define FIGURE_PENUMBRA_MIN 0.008
#define FIGURE_PENUMBRA_MAX 0.12
#define FIGURE_BIAS_M 0.02
float figureShadow(vec3 at, vec3 normal) {
  if (uFigureFrame.x < 0.5) return 1.0;
  vec3 q = (uFigureMatrix * vec4(at + normal * 0.015, 1.0)).xyz * 0.5 + 0.5;
  if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0 || q.z < 0.0) return 1.0;
  vec2 perMetre = uFigureFrame.zw;
  // Ground the shadow falls on is mostly past the end of the map, where empty
  // texels read 1. Capped, they stay empty; q.z keeps the real distance.
  float reach = min(q.z, 1.0) - FIGURE_BIAS_M / uFigureFrame.y;
  float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))
    + uFramePhase * 0.61803) * 6.28318;

  float blockers = 0.0;
  float blockerDepth = 0.0;
  for (int i = 0; i < 6; i++) {
    float a = float(i) * 2.39996 + turn;
    vec2 off = vec2(cos(a), sin(a)) * sqrt(float(i) / 6.0) * FIGURE_PENUMBRA_MAX;
    float d = textureLod(uFigureShadow, q.xy + off * perMetre, 0.0).r;
    if (d < reach) {
      blockers += 1.0;
      blockerDepth += d;
    }
  }
  if (blockers < 0.5) return 1.0;

  float travelled = (q.z - blockerDepth / blockers) * uFigureFrame.y;
  float radius = clamp(travelled * FIGURE_SUN_SPREAD, FIGURE_PENUMBRA_MIN, FIGURE_PENUMBRA_MAX);
  float lit = 0.0;
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 2.39996 + turn;
    vec2 off = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 8.0) * radius;
    lit += step(reach, textureLod(uFigureShadow, q.xy + off * perMetre, 0.0).r);
  }
  return lit / 8.0;
}

#ifdef PAINTERLY_WATER
#define PUDDLE_STILL 0.6
#define PUDDLE_DAMP 0.14
#define PUDDLE_NEAR_M 10.0
#define PUDDLE_FAR_M 26.0
uniform highp sampler2D uPrevColor;
uniform highp sampler2D uPrevDepth;
uniform mat4 uPrevViewProjection;
uniform vec2 uPrevDepthRow;
uniform float uReflections;
varying vec2 vFilm;

/*
 * March the reflected ray through last frame's depth. Steps grow, so the
 * near bank is sampled finely and the far trees still get a chance; a miss
 * returns zero weight and the sky capture answers instead.
 */
vec4 screenReflection(vec3 origin, vec3 dir) {
  float reach = 0.35;
  float previousReach = 0.0;
  for (int i = 0; i < 14; i++) {
    vec4 clip = uPrevViewProjection * vec4(origin + dir * reach, 1.0);
    if (clip.w <= 0.0) return vec4(0.0);
    vec3 ndc = clip.xyz / clip.w;
    if (abs(ndc.x) > 1.0 || abs(ndc.y) > 1.0) return vec4(0.0);
    vec2 uv = ndc.xy * 0.5 + 0.5;
    float seen = uPrevDepthRow.y / (textureLod(uPrevDepth, uv, 0.0).r * 2.0 - 1.0 + uPrevDepthRow.x);
    float behind = clip.w - seen;
    if (behind > 0.0 && behind < (reach - previousReach) * 1.6 + 0.3) {
      vec2 edge = smoothstep(vec2(1.0), vec2(0.8), abs(ndc.xy));
      return vec4(min(textureLod(uPrevColor, uv, 0.0).rgb, vec3(4.0)), edge.x * edge.y);
    }
    previousReach = reach;
    reach *= 1.42;
  }
  return vec4(0.0);
}
#endif

void main() {
  vec3 N = normalize(vWorldNormal);
  #ifdef PAINTERLY_SHARED
    if (uFlatShading > 0.5) {
      // Screen-space derivatives give an unsigned facet normal; flip it back
      // toward the interpolated one so back-facing quantisation doesn't
      // invert the lighting on a silhouette.
      vec3 facet = normalize(cross(dFdx(vWorldPosition), dFdy(vWorldPosition)));
      N = facet * sign(dot(facet, vWorldNormal));
    }
  #endif

  // The distance to the camera is wanted twice — once by the ground's fine
  // drift below and once by the fog at the end — so the vector is kept and
  // the view direction falls out of it. This is one square root fewer per
  // fragment than computing V and the fog depth separately.
  vec3 toCamera = cameraPosition - vWorldPosition;
  float viewDepth = length(toCamera);
  vec3 V = toCamera / max(viewDepth, 0.0001);
  vec3 L = normalize(uSunDirection);

  // --- relief ------------------------------------------------------------
  // Ng is the form; N is the form with its material's relief on it. Terms
  // about which way a MASS faces read Ng, terms about light landing read N.
  vec3 Ng = N;
  float roughness = M_ROUGHNESS;
  float cavity = 1.0;
  float reliefFade = uDetailAmount * (1.0 - smoothstep(uDetailReach * 0.4, uDetailReach, viewDepth));
  if (reliefFade > 0.001 && M_RELIEF > 0.0) {
    vec2 matter;
    vec3 gradient = sampleDetail(vDetailPosition * M_SCALE, vDetailNormal, matter);
    #ifdef PAINTERLY_WATER
      // Nothing ripples a puddle: a river's waves on it were stripes.
      gradient *= 1.0 - PUDDLE_STILL * vFilm.y;
    #endif
    N = bumpNormal(N, gradient * M_RELIEF * reliefFade);
    roughness += (matter.x - 0.5) * 2.0 * reliefFade;
    cavity = mix(1.0, matter.y, reliefFade);
  }
  roughness = clamp(roughness, 0.045, 1.0);

  /*
   * How high the sun is, 0 at the horizon and 1 by mid-morning.
   *
   * Two things in this shader are only honest under a high sun, and both of
   * them turn black when it drops. This is the single term they are driven
   * from, so that they fade together and the world darkens along one axis
   * rather than three.
   */
  float sunHeight = smoothstep(-0.05, 0.32, uSunDirection.y);

  /*
   * The twilight band: 0 with the sun high, 1 with it on the horizon, and 0
   * again once it is well below.
   *
   * Two terms below are about what happens when the sun is LOW, and the
   * obvious driver for both is 1 - sunHeight. It is wrong at the bottom end
   * and the frames said so: driven that way, the night pose lost 0.77 stops
   * (6.18 -> 5.41) and every low-sun frame's hue spread fell — golden 0.167
   * -> 0.100, phone-landscape 0.182 -> 0.097 — because 1 - sunHeight is 1 at
   * midnight, so a deep-night frame was being handed the full golden-hour
   * treatment. Both claims are specifically about the RATIO of skylight to
   * sunlight and about where in the sky the bright band sits, and at midnight
   * there is no sunlight to have a ratio to and no bright band. Fading back
   * out below the horizon puts the terms where the argument for them holds
   * and leaves deep night arithmetically untouched.
   */
  float lowSun = (1.0 - sunHeight) * smoothstep(-0.22, 0.0, uSunDirection.y);

  // --- world-space grain -------------------------------------------------
  // Sampled in world space so it belongs to the *scene*, like paper
  // texture under the whole painting, rather than sliding around on each
  // object as it moves.
  float grainA = noise31f(vWorldPosition * uGrainScale);
  float grainB = noise31f(vWorldPosition * uGrainScale * 2.7 + 11.3);
  float grain = grainA * 0.68 + grainB * 0.32;

  // The near-ground mottle, carried out of the albedo block so the shade
  // side can use it too. Zero on every surface that is not near ground, and
  // on every material without PAINTERLY_GROUND_TONES, which is what keeps
  // the term below inert everywhere except the strip it is for.
  float nearWeight = 0.0;
  float nearMark = 0.0;

  vec3 albedo = uColor;
  #ifdef PAINTERLY_VERTEX_COLORS
    albedo *= vVertexColor;
  #endif
  // Per-instance colour: one draw call covers a whole biome's worth of
  // trees in different greens. Defaults to white for non-instanced meshes.
  albedo *= vInstanceColor;

  #ifdef PAINTERLY_GROUND_TONES
    /*
     * Where the meadow's colour drift lives, and why it is here.
     *
     * It used to be baked into the terrain's vertex colours, and it produced
     * the worst artifact the world has had: hard-edged tonal wedges with
     * dead-straight boundaries lying across the fields with no landform
     * under them, in six frames out of ten. The cause is that the drift is
     * built out of clamped ramps — a patch either has reached the dry tone
     * or it has not — and a clamp has a kink in it. Sample that kink every
     * 3.75 m along the road and every 5 to 15 m across it, interpolate
     * linearly over the quads in between, and the kink comes out as a crease
     * along the triangulation diagonal: a straight line, tens of metres
     * long, that no amount of tuning the colours will remove.
     *
     * Evaluated per fragment the same ramps are simply smooth, and the
     * result no longer depends on how finely the ground happens to be
     * tessellated — which is what the art direction was asking for in the
     * first place when it said texture comes from world-space noise.
     *
     * Vertex colour still carries what it is good at: the road and its
     * shoulder, and the slow business of one biome becoming the next.
     */
    // Two fresh octaves at roughly 70 m and 21 m, and the paper grain the
    // fragment had already paid for as the third.
    float driftA = noise21f(vWorldPosition.xz * 0.0145 + 17.3);
    float driftB = noise21f(vWorldPosition.xz * 0.0470 + 4.1);
    float drift = driftA * 0.52 + driftB * 0.30 + grainA * 0.18;
    /*
     * The edges sit close in around the mean on purpose. Three octaves of
     * value noise added together pile up near 0.5 — a standard deviation of
     * about an eighth — so ramps running out to 0 and 1 are ramps the ground
     * almost never reaches, and the first version of this left the meadow a
     * flat wash. These reach their ends at roughly two deviations out, which
     * is often enough to be a field with weather in it.
     *
     * Asymmetric: the pale tone comes in over a narrower range than the dark
     * one, so bleached ground reads as patches and damp ground reads as most
     * of the field.
     *
     * --- and the pale half did neither of those things ---------------------
     *
     * The paragraph above describes what these two lines are meant to do; the
     * numbers used to say something else, and nobody had put them next to the
     * noise field's own deviation.
     *
     *   dark ramp  0.50 -> 0.27   full at 1.84 sd below the mean, span 0.23
     *   pale ramp  0.56 -> 0.82   full at 2.56 sd ABOVE it,       span 0.26
     *
     * So the pale ramp was the WIDER of the two where the comment claims it is
     * the narrower, and it topped out two and a half deviations up, which on a
     * field of this size is a patch every few hundred metres. Between that and
     * a reach of 0.62, the pale tone in palette.ts was a colour the ground
     * could not actually arrive at: measured with a land-masked histogram, the
     * only pixels in a daylight frame above L170 were fog.
     *
     * THE FINDING STANDS; THE FIX WAS REVERTED, AND BOTH ARE RECORDED BECAUSE
     * THE NEXT ATTEMPT SHOULD START FROM HERE. 0.55 -> 0.73 with a reach of
     * 0.85 was built and shipped briefly: mirrored to the same 1.84 deviations
     * as the dark ramp, span 0.18, genuinely narrower, with a patch reaching
     * most of the way to the tone rather than two thirds.
     *
     * It was backed out when ROADMAP task 121 landed on main independently and
     * raised grass, grassVariant, grassDry, road and roadShoulder 35 per cent
     * across all three biomes. This ramp had been tuned against a much smaller
     * lift (only each biome's *Dry tone, by about a sixth), and the two
     * compound: a wider, further-reaching ramp toward an already much paler
     * tone lifts the darks instead of adding patches. Measured on the merge,
     * with the widened ramp against without it, everything else identical:
     *
     *   phone-portrait  2.57 -> 2.78 stops     noon  2.64 -> 2.73
     *   morning, golden, night, landscape unchanged
     *
     * — that is, the narrow-and-far ramp was costing 0.21 stops on the tightest
     * pose, which sits nearest the gate floor. So the constants below are the
     * pre-existing ones, and they are still wrong in the way described above.
     * Redoing this properly means re-deriving the span and the reach against
     * the NEW albedos rather than reinstating these numbers.
     */
    albedo = mix(albedo, vToneLo, smoothstep(0.50, 0.27, drift) * uGroundTones * 0.72);
    albedo = mix(albedo, vToneHi, smoothstep(0.56, 0.82, drift) * uGroundTones * 0.62);

    /*
     * --- and then the same thing again at a metre, for the near ground ----
     *
     * Everything above is calibrated for ground seen at fifty metres, and
     * the bottom of the frame is not that. It is worth being exact about the
     * scales, because the obvious repair is an order of magnitude too timid.
     * The bottom fifth of a 1600-pixel frame shows ground from about two
     * metres out to about six, which is under two metres of world across the
     * whole width of the bottom row: driftA's 69 m contributes a constant
     * across it, driftB's 21 m under a tenth of a cycle, and the paper grain
     * at 9 m not much more. That is the whole reason the near ground reads as
     * a flat fill with grass standing on it rather than as ground.
     *
     * A fourth octave at 4.5 m was tried first, which is what the arithmetic
     * gives if the near ground is taken to be ten metres deep — and then at
     * 0.95 m, added into the drift sum at a weight that leaves the field's overall
     * deviation and its dark and pale area fractions where they were. Both
     * were shot and measured and both are gone. The near band's modal
     * ten-level share moved from 32.0 to 28.2 per cent on the morning frame
     * and the wrong way, 46.9 to 50.1, on noon; the band's own standard
     * deviation fell slightly in all four frames. The reason is structural
     * rather than a matter of tuning: vToneLo and vToneHi on the
     * carriageway are deliberately pulled close to the road's own colour so
     * that a track stays a track, so the whole distance from one end of the
     * ramps to the other is about thirty levels of albedo there, and two
     * standard deviations of a fourth octave is a small fraction of thirty.
     *
     * So this is multiplicative instead, and it is not spending the ramps'
     * budget. A wet hollow in a cart track is darker and cooler than the
     * earth around it and a baked crust is lighter and warmer, in whatever
     * biome, so the two ends can be factors rather than tones — which makes
     * the amplitude a fraction of the surface's own albedo and takes it out
     * of the ramps' calibration entirely. One noise call, the same one the
     * failed version paid for.
     *
     * The distance fade is not a performance dodge, it is what makes a
     * feature this small safe at all. There are no mipmaps on a noise
     * function; a metre of ground at a hundred and fifty metres is two
     * pixels, and a pattern sampled at two pixels a cycle is not texture, it
     * is a hash. Gone by forty-five metres, a metre is still fourteen pixels
     * across, which is a brush mark. Beyond the fade the ground is
     * bit-identical to what it was, which is wanted: the mid and far bands of
     * these frames measure well and had nothing to gain here.
     *
     * Steepened into patches rather than left as the raw noise, and that is
     * the difference between a term that measures and a term that is
     * visible. The smooth version shipped for one round: it moved the near
     * band's modal ten-level share from 32.0 to 30.1 per cent on morning and
     * 52.7 to 42.3 on portrait, and in the zoomed frame the near ground was
     * indistinguishable from before. A gradient of fifteen levels spread
     * across four hundred pixels is not a mark. The same fifteen levels
     * either side of an edge a few tens of pixels wide is, which is the
     * argument this file's header already makes about the light bands: a
     * gradient reads as untextured 3D and an edge broken up by noise reads
     * as a brush.
     */
    float nearness = 1.0 - smoothstep(10.0, 45.0, viewDepth);
    float mottle = noise21f(vWorldPosition.xz * 1.05 + 31.7);
    // Four fifths of the way to a two-tone patchwork. Not all the way: at
    // full steepening the near ground reads as two colours of paint and the
    // last fifth of raw noise is what keeps a patch's interior from being
    // dead flat.
    mottle = mix(mottle, smoothstep(0.38, 0.62, mottle), 0.8);
    vec3 damp = vec3(0.78, 0.83, 0.93);
    vec3 baked = vec3(1.23, 1.18, 1.05);
    albedo *= mix(vec3(1.0), mix(damp, baked, mottle), nearness);
    nearWeight = nearness;
    // Signed, so the two ends of the patchwork pull opposite ways about the
    // field's own value rather than only lifting it.
    nearMark = mottle * 2.0 - 1.0;
  #endif

  albedo = mix(albedo, albedo * uColorVariant, smoothstep(0.35, 0.75, grain) * uGrain);

  // --- the land key ------------------------------------------------------
  // The hour relights the land (landKey.ts carries the argument). An
  // attraction in the chroma plane, not a tint: albedos whose chroma
  // points within 90 degrees of the biome key's rotate part-way toward
  // it; everything pointing away — the terracotta road, the bard's red,
  // flowers, firelight — is untouched by construction, which is the
  // palette's one-family-one-dissenter rule enforced by the hour. Luma
  // is preserved exactly, and chroma MAGNITUDE is preserved exactly too:
  // the mix below walks the chord between the two directions, and a raw
  // chord mix loses up to a fifth of its length near ninety degrees —
  // measured on the golden frames as the pull literally desaturating the
  // grass it was binding (mean dS -0.03 at amount 0.45), which is the
  // "chroma-dead" read three panel waves have faulted, being manufactured
  // by the fix. Renormalising to the original magnitude makes the pull a
  // true rotation: it can only bind hues, never brighten, and now never
  // drain either. Safe by construction: the chord only nears zero length
  // when the pull is large AND the albedo is anti-family, and the weight
  // is zero exactly there.
  if (uLandKeyAmount > 0.0) {
    float albLuma = dot(albedo, LUMA_W);
    vec3 albChroma = albedo - albLuma;
    float albMag = length(albChroma);
    vec3 keyChroma = uLandKeyColor - dot(uLandKeyColor, LUMA_W);
    vec3 keyDir = keyChroma / max(length(keyChroma), 1e-4);
    float sim = dot(albChroma, keyDir) / max(albMag, 1e-4);
    // Breadth (landKey.ts, night mode): the daylight cone ignores chroma
    // orthogonal to the key, which at night is exactly the offending case
    // (green field, violet sky). breadth * (1 - |sim|) captures 90-degree
    // hues fully and still leaves the anti-family — the fire's warmth —
    // at zero by construction.
    float pull = uLandKeyAmount * (max(sim, 0.0) + uLandKeyBreadth * (1.0 - abs(sim)));
    vec3 mixedChroma = mix(albChroma, keyDir * albMag, pull);
    mixedChroma *= albMag / max(length(mixedChroma), 1e-4);
    albedo = max(vec3(0.0), albLuma + mixedChroma);
  }

  #ifdef PAINTERLY_WATER
    // The painted colour was standing in for a reflection of the sky. Now
    // there is a real one, so what is left is the water's own body.
    albedo *= 0.6;
  #endif

  // Metals have no diffuse body: what the albedo describes is their mirror.
  // A little is kept because this world's brass is old brass.
  vec3 specularColor = mix(vec3(M_F0), albedo, M_METALNESS);
  albedo *= 1.0 - 0.75 * M_METALNESS;

  // --- diffuse -----------------------------------------------------------
  float ndl = dot(N, L);
  // See SHADOW_EDGE: three hands back a penumbra that a low sun stretches
  // into a stain metres wide. The riser is narrowed hard and then its centre
  // is walked about by world-space noise, so the boundary lands somewhere
  // different every half metre and the wash becomes a ragged line of
  // hard-edged lobes. Zero-mean, so the shadow keeps its place and its area.
  //
  // Only inside the penumbra. The walked edge spans 0.14 to 0.86 at its very
  // widest (0.5 +- half of each fray +- half the edge), so outside that the
  // answer is already 0 or 1 and three octaves of 3D noise would be spent
  // confirming it, on every pixel of the frame.
  float shadowMask = getShadowMask();
  if (shadowMask <= 0.14) {
    shadowMask = 0.0;
  } else if (shadowMask >= 0.86) {
    shadowMask = 1.0;
  } else {
    float frayA = noise31f(vWorldPosition * SHADOW_FRAY_SCALE);
    float frayB = noise31f(vWorldPosition * SHADOW_FRAY_SCALE * 2.9 + 5.1);
    float frayFade = 1.0 - smoothstep(SHADOW_FRAY_NEAR_M, SHADOW_FRAY_FAR_M, viewDepth);
    // See SHADOW_FRAY_COARSE: the fine octave above is faded out over exactly
    // the twenty-to-seventy metre band where the terrain's own self-shadow
    // ribbons live, so those boundaries were the one part of the shadow layer
    // the edge work never reached. This octave is metres wide and never fades.
    float frayC = noise31f(vWorldPosition * SHADOW_FRAY_COARSE_SCALE + 23.7);
    float shadowCentre = 0.5
      + (frayA * 0.62 + frayB * 0.38 - 0.5) * SHADOW_FRAY * frayFade
      + (frayC - 0.5) * SHADOW_FRAY_COARSE;
    shadowMask = smoothstep(
      shadowCentre - SHADOW_EDGE * 0.5,
      shadowCentre + SHADOW_EDGE * 0.5,
      shadowMask
    );
  }
  shadowMask = min(shadowMask, figureShadow(vWorldPosition, N));

  // Nudges the warm/cool split's edge so it does not run like a contour line.
  float wobble = (grain - 0.5) * 0.09;
  float soft = max(uBandSoftness, 0.001);
  // Cast shadows only bite into the sunlit part: a face already turned away
  // from the sun does not get darker for also being in shadow, which is
  // physically wrong and visually much calmer.
  // sunFacing is what the surface's ORIENTATION earns before the cast
  // shadow bites; sunAmount is what survives it. The two are kept apart
  // because the additive skylight terms below must be able to tell "this
  // face is turned away from the sun" (a shade side, which they exist to
  // colour) from "this face is behind something" (a cast shadow, which they
  // must never brighten). See SHADOW_GAIN_CAP.
  float sunFacing = sunResponse(ndl, uSunDirection.y);
  float sunAmount = sunFacing * mix(uShadowDepth, 1.0, shadowMask);

  /*
   * --- what is NOT here: a cloud shadow ---------------------------------
   *
   * Two octaves of noise multiplying the sun term, driven by the same
   * coverage the sky's cloud uses, gated to the hours when the sun is high.
   * It is the classic answer to a flat midday field and it was built, tuned
   * three times and measured each time against the frame with the term
   * switched off in the same page session, and it is not here because it
   * lost every one of those comparisons.
   *
   * The reason is perspective, and it is worth writing down so nobody
   * builds it a fourth time. The near ground of one of these frames is
   * about ten metres deep and eight to twenty-five metres wide: nearly half
   * the picture's height, and a patch of world small enough to fit inside a
   * single cloud. Any shadow field whose features are larger than that
   * covers the whole foreground or none of it, and a veil that is uniform
   * across a band does not model that band — it multiplies it, which
   * *compresses* its contrast. Measured on the noon frame the near band
   * went from 0.67 stops between its tenth and ninetieth percentile to
   * 0.63, and the whole picture lost a tenth of its value, at every scale
   * from fifty metres down to twenty.
   *
   * What the near ground actually needs is a caster standing in it. The
   * meadow grass was tried for that and is not here either: a tuft is a
   * root patch 22 cm across against a shadow map whose texel is 10.7 cm at
   * this frustum, so two texels under a filter kernel that spans three, and
   * the twenty thousand instances it would add to the depth pass measured
   * as doubling a phone frame while the ten postcards came back flat or
   * slightly worse — the low-sun ones worse, because grass that receives
   * its neighbours' long shadows goes uniformly darker and loses the range
   * it had. That leaves the near ground of a high-sun frame genuinely
   * unsolved rather than solved badly.
   */

  // Ambient is *directional*: sky from above, warm bounce from below. This
  // is the whole trick — it gives shadowed faces colour instead of grey.
  //
  // It is scaled well below 1. The sky and horizon uniforms are *display*
  // colours — what you see when you look at the sky — and a surface lit by
  // the full value of them is a surface as bright as the sky itself. The
  // first version added them at full strength on top of a sun term and the
  // entire world came out as white paper.
  float skyFacing = N.y * 0.5 + 0.5;
  // The sky's own colour arriving here, kept before any horizon warming.
  // This is the carrier for the scattered-skylight term further down and for
  // nothing else: see LOW_SUN_HORIZON for why that term must not be handed
  // the warm end of the sky.
  vec3 skyLight = mix(uGroundBounce, uSkyColor, skyFacing) * AMBIENT_STRENGTH;
  /*
   * The skylight-ambient-saturation lever (SKYLIGHT_SAT_BOOST, task 194):
   * expand skyLight's own chroma, the deviation of its unit-luminance hue
   * from grey, rather than adding or rotating it, so a face lit by nothing
   * but the sky reads more like the sky's own colour and less like a
   * desaturated version of it. Luminance-preserving by construction (divide
   * out, expand, divide back in), the same idiom CAST_SHADOW_HUE uses below
   * for its own chroma restore. Gated by uSkylightSatGate, which is 0 across
   * dawn/golden/dusk/night by construction — see that uniform's own comment
   * for why sunAmount/sunHeight couldn't do this job.
   */
  if (uSkylightSatGate > 0.0) {
    float skyLum = dot(skyLight, LUMA_W);
    vec3 skyUnit = skyLight / max(skyLum, 1e-4);
    float boost = mix(1.0, SKYLIGHT_SAT_BOOST, uSkylightSatGate);
    vec3 boosted = vec3(1.0) + (skyUnit - vec3(1.0)) * boost;
    boosted /= max(dot(boosted, LUMA_W), 1e-4);
    skyLight = skyLum * boosted;
  }
  // See LOW_SUN_HORIZON: an upward face takes the zenith at noon and the
  // horizon band at golden hour, because that is where the light is.
  // Weighted by how far the surface turns toward the sun's own bearing, and
  // that clause is the whole difference between this term working and this
  // term being the monochrome fault. See LOW_SUN_HORIZON.
  float sunBearing = clamp(dot(N, normalize(vec3(L.x, 0.0, L.z) + vec3(1e-5))), 0.0, 1.0);
  vec3 upperSky = mix(uSkyColor, uHorizonColor, lowSun * LOW_SUN_HORIZON * sunBearing);
  vec3 ambient = mix(uGroundBounce, upperSky, skyFacing);
  // Horizon warmth leaks into faces pointing sideways, which is what makes
  // dawn and dusk read as dawn and dusk.
  ambient = mix(ambient, uHorizonColor, (1.0 - abs(N.y)) * 0.35);
  // Image-based diffuse: the captured sky, blurred to near a hemisphere, in
  // the direction this fragment faces. See ENV_DIFFUSE.
  if (uEnvAmount > 0.0) {
    ambient = mix(ambient, textureLod(uEnvMap, N, uEnvMaxLod - 0.4).rgb, ENV_DIFFUSE * uEnvAmount);
  }
  ambient *= AMBIENT_STRENGTH * mix(1.0, cavity, 0.8);

  vec3 lighting = ambient + uSunColor * sunAmount * SUN_STRENGTH;

  /*
   * --- the sun side and the shade side of a mass -------------------------
   *
   * See MODEL_SPLIT. sunBearing above already asks which way a surface
   * turns relative to the sun, but it takes the raw normal — and on foliage
   * that normal has been tilted almost straight up, so the answer it gets is
   * within a few per cent of the same on both sides of a crown. Normalising
   * the horizontal part recovers the DIRECTION at full length whatever the
   * tilt did to its length, which is the one piece of information the tilt
   * scaled down rather than threw away.
   */
  vec3 sunHeading = normalize(vec3(L.x, 0.0, L.z) + vec3(1e-4, 0.0, 0.0));
  vec3 faceHeading = vec3(Ng.x, 0.0, Ng.z);
  float faceMag = length(faceHeading);
  float facing = faceMag > 1e-4 ? dot(faceHeading / faceMag, sunHeading) : 0.0;
  // Flat ground has no bearing to speak of and must not be handed one; by a
  // tenth of a unit — a gentle hillside, or a canopy normal after the tilt —
  // there is a side to model and the term is fully in.
  float faceWeight = smoothstep(0.02, 0.10, faceMag)
    // No sun below the horizon means no sun side. Deliberately not sunHeight,
    // which is already half gone at golden hour — the hour that needs this
    // most.
    * smoothstep(-0.10, 0.06, uSunDirection.y);
  // Banded with the same wobble and softness as the diffuse, so the split
  // arrives as a painted plane rather than as a gradient across the form.
  float faceBand = smoothstep(-MODEL_TURN - soft, -MODEL_TURN + soft, facing + wobble);
  // The sun side is lit by sunlight and the shade side by skylight. Both keys
  // normalised to unit luminance, so this rotates the light's hue and leaves
  // its value to the terms that own it.
  vec3 warmKey = uSunColor / max(dot(uSunColor, LUMA_W), 1e-4);
  vec3 coolKey = uSkyColor / max(dot(uSkyColor, LUMA_W), 1e-4);
  lighting *= mix(vec3(1.0), mix(coolKey, warmKey, faceBand), MODEL_SPLIT * faceWeight);
  lighting *= mix(1.0, mix(1.0 - MODEL_VALUE, 1.0 + MODEL_VALUE, faceBand), faceWeight);

  /*
   * See FG_TIER_DEPTH for what this term is and FG_TIER_TREADS for why it is
   * a staircase rather than a curve: the near ground, the middle distance and
   * everything past forty-five metres are three planes of stated value, with
   * a narrow riser between them broken by the grain so the boundary is a
   * brush line. The endpoints are exactly where the ramp left them.
   */
  float depthRamp = 1.0 - smoothstep(FG_TIER_NEAR_M, FG_TIER_FAR_M, viewDepth);
  float tread = depthRamp * FG_TIER_TREADS;
  float riser = smoothstep(
    0.5 - FG_TIER_RISER,
    0.5 + FG_TIER_RISER,
    fract(tread) + (grain - 0.5) * FG_TIER_FRAY
  );
  float foreground = (floor(tread) + riser) / FG_TIER_TREADS;
  float foregroundTier = 1.0 - FG_TIER_DEPTH * foreground * sunHeight;
  // See FG_TIER_HUE: each tread also steps toward the colour of the air, so
  // the middle distance is neither the foreground's local colour nor the
  // horizon's haze. Luminance-normalised, so this is the rotation and the
  // line above is the value.
  vec3 airKey = uFogColor / max(dot(uFogColor, LUMA_W), 1e-4);
  vec3 airward = mix(vec3(1.0), airKey, FG_TIER_HUE * (1.0 - foreground) * sunHeight);

  vec3 color = albedo * lighting * foregroundTier * airward;

  // See SHADOW_GAIN_CAP. The luminance the cast shadow actually TOOK out of
  // this fragment, in final-picture units: the sunlight it removed, through
  // the albedo and the aerial tint, exactly as the line above spends it.
  // foregroundTier is deliberately absent — it multiplies both sides of
  // the comparison below and cancels.
  float shadowRemoved = dot(albedo * uSunColor * airward, LUMA_W)
    * (sunFacing - sunAmount) * SUN_STRENGTH;
  // The most the additive terms may put back, expressed in the units the
  // scatter terms are spent in (they are multiplied by skyLight).
  float castGainCeiling = SHADOW_GAIN_CAP * shadowRemoved
    / max(dot(skyLight, LUMA_W), 1e-4);

  // The one light term that does not pass through the albedo. See
  // SKY_SCATTER: a warm albedo cannot be multiplied into a cool shadow, so
  // the shade side is given its colour additively instead.
  // See LOW_SUN_SCATTER for why the strength depends on sun height: skylight
  // and sunlight do not fall off together, and this term was a seventieth of
  // the light at golden hour, which is why item 9 stayed open there.
  float scatterKey = SKY_SCATTER * (1.0 + lowSun * (LOW_SUN_SCATTER - 1.0))
    * mix(0.25, 1.0, skyFacing);
  float scatter = scatterKey * (1.0 - sunFacing);
  /*
   * --- the near-ground mark's second carrier -----------------------------
   *
   * Not a new light term. The mark above is a factor on albedo, and a factor
   * on albedo is a fixed RELATIVE change in linear light — which the sRGB
   * encode turns into a level difference very nearly proportional to the
   * level itself. Measured through the real encode with the shipped damp and
   * baked constants, the same shader term is worth 12.8 sRGB levels at the
   * morning frame's near-band mean of L74 and 5.7 at the dusk frame's L25.
   * Against a ten-level bucket that is the difference between a band spread
   * over three buckets and a band sitting in one, and it is exactly the shape
   * of the failure: the mottle measures well on the six high-sun frames and
   * misses 05-golden-busk and 06-dusk-encounter, the two where the near
   * ground is LARGEST.
   *
   * The multiply cannot be turned up to fix it. Its amplitude is a fraction
   * of the surface's own albedo by construction — that is the whole reason it
   * is multiplicative rather than a fourth octave in the drift, and the note
   * above records what happened when the drift's own budget was spent
   * instead. At a low sun the surface simply has little light to take a
   * fraction of.
   *
   * So the mark rides the one term that is BIGGEST where the multiply is
   * weakest. SKY_SCATTER is scaled by 1 - sunAmount, so it is near nothing at
   * noon (flat ground there takes sunAmount ~0.81) and near everything at
   * dusk (the sun is below the horizon by 06's hour, so ~0.85 of it survives)
   * — the two frames that needed this are the two that get it, and the six
   * that already measure well are barely touched. It is the same patchwork
   * with the same edges, reinforcing the multiply rather than fighting it.
   *
   * The amplitude is a relative swing on a small term, not a term of its own,
   * so it cannot introduce light where the sky is dark: the ambient collapses
   * with the sky at night exactly as SKY_SCATTER's own note describes, and
   * the clamp keeps the damp end from ever subtracting more scatter than
   * there is.
   */
  float nearShade = clamp(1.0 + nearMark * NEAR_SHADE_MARK * nearWeight, 0.0, 2.0);
  scatter *= nearShade;
  // See CAST_SHADOW_SKY: the term above serves the SHADE side and, by its own
  // arithmetic, barely reaches a cast shadow under a high sun. A patch of
  // ground a tree is standing in front of at noon has the sky dome for its
  // only illuminant, so it is the one genuinely blue thing in the frame.
  // Everything a fragment gains FOR BEING IN A CAST SHADOW, gathered into
  // one number so it can be capped. Two contributors: the skylight term
  // above used to see 1 - sunAmount, so entering a shadow raised it (that
  // is the first line below, preserved exactly, nearShade and all); and
  // CAST_SHADOW_SKY, which is deliberately a cast-shadow-only term.
  float castGain = scatterKey * (sunFacing - sunAmount) * nearShade
    + CAST_SHADOW_SKY * (1.0 - shadowMask) * sunHeight * mix(0.35, 1.0, skyFacing);
  color += skyLight * (scatter + min(castGain, castGainCeiling)) * foregroundTier;

  /*
   * --- the colour of being occluded -------------------------------------
   *
   * See CAST_SHADOW_HUE. Everything above this line lights the fragment; this
   * line says what illuminant it was lit BY. Inside a cast shadow the answer
   * is the sky and nothing else, so the fragment is rotated toward the sky's
   * own hue at the luminance the shadow already decided: castLum * skyHue
   * has, by construction, exactly the luminance of color, so both ends of
   * the mix weigh the same and no amount of this can move a value gate.
   *
   * Placed after the scattered skylight rather than before it so that what
   * gets rotated is the finished shade colour, including the cool wash that
   * term adds; rotating first and washing afterwards would let the wash pull
   * the result back toward the neutral this exists to get it off.
   */
  float castShade = (1.0 - shadowMask) * sunHeight;
  float castLum = dot(color, LUMA_W);
  vec3 skyHue = uSkyColor / max(dot(uSkyColor, LUMA_W), 1e-4);
  // The rotation, then the chroma restore CAST_SHADOW_HUE's note argues for:
  // the mix's halfway points pass near grey when the surface opposes the sky,
  // so the shifted hue's deviation from neutral is expanded back toward the
  // fragment's own chroma magnitude (capped), and luminance re-normalised so
  // the equal-luminance guarantee survives the expansion untouched.
  vec3 fragHue = color / max(castLum, 1e-4);
  vec3 shifted = mix(fragHue, skyHue, CAST_SHADOW_HUE * castShade);
  float ownChroma = length(fragHue - vec3(1.0));
  float gotChroma = length(shifted - vec3(1.0));
  shifted = vec3(1.0)
    + (shifted - vec3(1.0)) * clamp(ownChroma / max(gotChroma, 1e-4), 1.0, CAST_SHADOW_CHROMA_CAP);
  shifted /= max(dot(shifted, LUMA_W), 1e-4);
  color = castLum * shifted;

  // --- rim ---------------------------------------------------------------
  float fresnel = pow(1.0 - clamp(dot(Ng, V), 0.0, 1.0), uRimPower);
  // Rim only where the sun can plausibly wrap around, plus a constant sliver
  // of sky light, so silhouettes never disappear into the fog.
  float sunWrap = clamp(dot(N, L) * 0.5 + 0.75, 0.0, 1.0);
  vec3 rimColor = mix(uSkyColor, uSunColor, 0.65);
  // Scaled by the surface's own albedo rather than added flat. A flat
  // additive rim is what turned a field of grass — thin blades, seen almost
  // edge-on, so fresnel is ~1 across the whole blade — into a field of white
  // slivers. Tying it to albedo keeps a rim a *highlight on a thing* instead
  // of a light source in its own right.
  /*
   * And turned up when the sun is on the horizon, which is critique gap 7:
   * in the vista, busk and encounter frames the bard is the darkest thing in
   * the picture with no edge to lift him off the ground behind him.
   *
   * This is the one term in the shader that models light wrapping round a
   * silhouette, and a low sun is when that actually happens — a figure with
   * the sun behind him at golden hour carries a bright line down one side,
   * and it is the single most reliable way a reference frame separates a
   * character from a landscape. Not a new light and not a per-object dial:
   * the same rim, riding the same lowSun the two colour terms above ride, so
   * a mood cannot disagree with the world about how the light works.
   *
   * The grass regression this file records is guarded by the multiply. That
   * failure was a FLAT addition; this one is scaled by uRim, which is 0.05 on
   * meadow blades and 0.5 to 1.15 on the bard's cloth. Turning the whole term
   * up by half turns the grass up from a twentieth to a thirteenth and the
   * figure up from a half to three quarters, which is the ratio that was
   * wanted in the first place.
   */
  color += rimColor * (0.35 + albedo * 0.65) * fresnel * uRim
    * (0.3 + 0.7 * sunWrap) * (1.0 + lowSun * RIM_LOW_SUN);

  // --- fill --------------------------------------------------------------
  // What a painter calls the reflector: see PainterlyOptions.fill. Only where
  // the sun does not reach and only toward the camera, so a lit figure is
  // untouched and a shaded one keeps its sides darker than its front. Nearly
  // white, because the shade it lands in is the sky's blue-green and skin lit
  // by that alone is not skin.
  if (uFill > 0.0) {
    vec3 fillHue = mix(vec3(1.0), warmKey, 0.35);
    float toCamera = clamp(dot(Ng, V), 0.0, 1.0);
    float level = dot(uSunColor, LUMA_W) * FILL_OF_SUN + FILL_AT_NIGHT;
    color += albedo * fillHue * uFill * level * toCamera * (1.0 - sunAmount);
  }

  // --- specular ----------------------------------------------------------
  // abs: leaves and blades are double sided and share one normal.
  float ndv = max(abs(dot(N, V)), 0.03);
  if (M_F0 > 0.0) {
    float ndlSpec = max(ndl, 0.0);
    vec3 H = normalize(L + V);
    vec3 sunSpec = schlick(specularColor, dot(V, H))
      * ggx(max(dot(N, H), 0.0), ndlSpec, ndv, roughness) * ndlSpec;
    // Capped: a mirror glint at a thousand times white is honest and is also
    // a firefly in every pass downstream.
    color += min(sunSpec, vec3(6.0)) * uSunColor * SUN_STRENGTH * shadowMask * cavity;

    if (uEnvAmount > 0.0) {
      vec3 R = reflect(-V, N);
      #ifdef PAINTERLY_WATER
        R.y = abs(R.y);
      #endif
      vec3 mirrored = textureLod(uEnvMap, R, roughness * uEnvMaxLod).rgb * uEnvAmount;
      vec3 brdf = envBrdf(specularColor, roughness, ndv);
      #ifdef PAINTERLY_WATER
        if (uReflections > 0.0) {
          vec4 seen = screenReflection(vWorldPosition, R);
          // Divided by the exposure this fragment is about to be given: the
          // picture it samples has already had its own.
          mirrored = mix(mirrored, seen.rgb / max(uExposure, 0.1), seen.a * uReflections);
        }
        // Reflected light replaces what the water body would have shown.
        color *= 1.0 - brdf.g;
        color += mirrored * brdf;
      #else
        // Rays that dive below the surface's own horizon hit the surface.
        float horizon = clamp(1.0 + dot(R, Ng), 0.0, 1.0);
        color += mirrored * brdf * ENV_SPECULAR * cavity * horizon * horizon
          * mix(0.45, 1.0, shadowMask);
      #endif
    }
  }

  // --- hearth ------------------------------------------------------------
  // Deliberately NOT banded, unlike the sun. Banding is a stylisation of
  // hard directional light; a fire is a small, flickering, close source and
  // its falloff is what makes a camp read as a pool of warmth rather than a
  // spotlight. Wrapped lambert (the 0.55/0.45 remap) lets the light bend
  // round a silhouette the way firelight actually does, so a figure sitting
  // with his back half-turned still catches an edge of it.
  if (uHearthStrength > 0.0) {
    vec3 toHearth = uHearthPosition - vWorldPosition;
    float hearthDist = length(toHearth);
    vec3 HL = toHearth / max(hearthDist, 1e-4);
    // Inverse-square, softened near zero so standing in the fire does not
    // divide by nothing and blow the frame out.
    float falloff = 1.0 / (1.0 + (hearthDist * hearthDist) / max(uHearthRadius * uHearthRadius, 1e-4));
    float wrapped = max(dot(N, HL) * 0.55 + 0.45, 0.0);
    vec3 fire = uHearthColor * falloff * uHearthStrength;
    color += albedo * wrapped * fire;
    // Firelight glints too: it is what makes varnish and brass come alive.
    float ndf = max(dot(N, HL), 0.0);
    vec3 FH = normalize(HL + V);
    color += min(schlick(specularColor, dot(V, FH))
      * ggx(max(dot(N, FH), 0.0), ndf, ndv, max(roughness, 0.2)) * ndf, vec3(4.0)) * fire;
  }

  // --- contact shading ---------------------------------------------------
  // A soft darkening toward an object's base. Fakes the occlusion where a
  // trunk meets grass, which is otherwise the tell that nothing is touching.
  //
  // Faded out as the sun drops. Contact shading is an occlusion of the sun,
  // and under a low sun there is nothing much to occlude: the same figure
  // that reads as a tuft standing in grass at noon reads as a scorch mark at
  // dusk, because it is subtracting a third of a value that has already
  // fallen to almost nothing. Keeping a fifth of it at night stops the base
  // of every blade lifting off the ground it is standing in.
  if (uBaseShadeHeight > 0.0) {
    float base = 1.0 - clamp(vLocalHeight / uBaseShadeHeight, 0.0, 1.0);
    color *= mix(1.0, 1.0 - uBaseShade * mix(0.2, 1.0, sunHeight), base * base);
  }

  /*
   * --- sky floor ---------------------------------------------------------
   *
   * The one place the ambient stops being a plain multiplier, and the reason
   * is the standing rule that a shadow is coloured and never grey.
   *
   * A blade of grass is a thin double-sided sliver with a near-horizontal
   * normal. Under a low sun its diffuse term is nothing, so all it has left
   * is ambient times a dark green albedo — and a dark green albedo is about
   * two per cent reflectance in the red, so the product is not a dark green,
   * it is black. Mid-ground grass at golden hour was coming out as flecks of
   * soot. What is missing physically is that thin foliage does not only
   * reflect the sky, it transmits and scatters it, and what it scatters is
   * much closer to the colour of the light than to the colour of the leaf.
   *
   * So: a floor in the colour of the light arriving here, carrying part of
   * the surface's own hue so that grass at dusk goes deep blue-green rather
   * than mauve, and gated hard on how dark the fragment already is. The gate
   * is what keeps this out of the rest of the picture — by a fifth of a stop
   * up from black the term is already half gone, so noon keeps its contrast
   * and a night scene keeps its darks, which at night are dark because the
   * sky itself is dark and the floor comes down with it.
   */
  vec3 hue = albedo / max(max(albedo.r, max(albedo.g, albedo.b)), 0.001);
  vec3 floorLight = ambient * mix(vec3(1.0), hue, 0.5) * 0.28;
  // The low-sun boost (valueFloor.ts): this floor is sized from the
  // ambient, so it shrinks at dusk and golden exactly when the display
  // transform is crushing the V ~0.2 band to grey — the 144/169 family's
  // mechanism, measured at three independent sites (the 12/13 dusk
  // stripes, wave 16's "midtones scooped" verdict, the travellers'
  // "navy voids"). uLowSunFloor scales the SAME term at the horizon
  // hours only, so the darkness gate below keeps choosing the fragments
  // and night/noon stay untouched by schedule.
  floorLight *= 1.0 + uLowSunFloor;
  color += floorLight * foregroundTier * exp(-dot(color, vec3(0.30, 0.59, 0.11)) * 22.0);

  /*
   * The emissive floor rides the surface's own painted field.
   *
   * It used to be added flat — one constant, the same on every fragment of
   * the material, laid on top of the albedo. A constant added to two values
   * compresses the ratio between them, and that is not a small effect here
   * because this term is at its largest exactly when the light is at its
   * smallest: the songboard's floor is sized as LIGHT_FLOOR minus the world's
   * own luminance, so at dusk it is most of what the plank is made of. The
   * plank carries its weathering and its printed rules as VERTEX COLOUR, a
   * 22 per cent value swing between fresh and worn timber and a factor of
   * eleven between paper and ink (BOARD_INK is 0.09 of the paper) — and a
   * flat addition arrives on all of them equally, so the worn end and the
   * fresh end converge and, worse, the rules fill in toward the paper at the
   * hour a player most needs to read a pitch off them.
   *
   * Multiplying by the painted field fixes both without touching the floor's
   * size: a fragment that is nine per cent of the paper's albedo receives
   * nine per cent of the lift, so every ratio the artist painted survives the
   * floor intact and the plank as a whole is lifted by the same amount it was.
   *
   * Deliberately vVertexColor * vInstanceColor and NOT the full albedo. The
   * distinction is what makes this safe: the field is the part of the albedo
   * somebody painted per vertex or per instance, while the rest of the albedo
   * (uColor, the grain's colour variant, the ground drift) is the material's
   * own base tone, and dividing a light term by that would tint every emitter
   * with the square of its own colour. Of the eight emissive surfaces in the
   * game, seven are the campfire's — flames, coals, lantern glass — and every
   * one of them is a plain mesh with neither vertex nor instance colour, so
   * this leaves the fire arithmetically identical. The songboard's timber is
   * the only material in the world with both, which is the one this is for.
   */
  vec3 emissiveField = vInstanceColor;
  #ifdef PAINTERLY_VERTEX_COLORS
    emissiveField *= vVertexColor;
  #endif
  color += uEmissive * uEmissiveStrength * emissiveField;
  color *= uExposure;

  // --- fog ---------------------------------------------------------------
  // Distance fog, thinned with altitude so hilltops stay legible while the
  // valley floor dissolves. Tinted toward the horizon low down.
  float depth = viewDepth;
  // A steeper near ramp, then a long tail.
  //
  // One smoothstep across the whole range spreads the veil so evenly that
  // the middle distance and the far distance sit within a few per cent of
  // each other — no staircase, so no depth. Squaring the near half pushes
  // most of the change into the first stretch beyond the treeline, which is
  // where the eye reads distance from, and leaves the tail to separate the
  // ridge from the sky.
  /*
   * --- and the second smoothstep is most of why it arrived as a wall -------
   *
   * The paragraph above is the argument for a steep near ramp and a long
   * tail, and it is right about wanting one. What it built was a smoothstep
   * through a smoothstep, and those are the numbers the FG_TIER note above
   * had to quote in order to justify inventing a depth cue from nothing:
   *
   *     depth      40 m    60 m    90 m   120 m   146 m   165 m
   *     doubled    0.001   0.013   0.084   0.233   0.60*   0.60*
   *     single     0.023   0.086   0.235   0.446   0.586   0.60*
   *                                                (* at the cap)
   *
   * Squaring an S-curve does not steepen its near half, it FLATTENS it — the
   * curve is already near zero there and squaring a small number makes it
   * smaller. So every scrap of the veil was pushed into the last third of
   * the range, where it then ran into the 0.60 cap at about a hundred and
   * forty-six metres in a world that streams to a hundred and sixty-five:
   * the far eighth of the depth range all arrived at one value. Measured on
   * the morning frame's land row profile that is a ninety-row plateau at
   * L153-157 with no structure in it, standing over a foreground at L90 — a
   * flat pale curtain beginning at a depth plane, which is the complaint
   * word for word.
   *
   * Pulled most of the way to the single curve, and only where a high sun
   * makes the veil real: see FOG_NEARNESS for the measured table that says
   * why the two low-sun frames must keep the old shape. The far end is
   * deliberately unmoved either way — both curves reach the cap before the
   * world ends, so the value that sky.ts's horizon and fog notes spend their
   * length protecting is exactly where they left it.
   */
  float fogRaw = smoothstep(uFogNear, uFogFar, depth);
  float distanceFog = mix(fogRaw * fogRaw * (3.0 - 2.0 * fogRaw), fogRaw, FOG_NEARNESS * sunHeight * sunHeight);
  float heightFalloff = uFogHeight > 0.0
    ? exp(-max(vWorldPosition.y, 0.0) / uFogHeight)
    : 1.0;
  // Capped below 1: a silhouette that dissolves *completely* into the sky
  // reads as a draw-distance failure rather than as distance.
  //
  // Raised from 0.82 once the sky dome grew its own bands of distant land.
  // The cap exists so that the furthest thing drawn does not vanish and
  // leave a hole; with a ridge standing behind it there is no hole to leave,
  // and the last tenth is worth having. It is the only term in the frame
  // that separates a hundred and sixty metres from twenty: the surfaces at
  // both ends are the same albedo under the same sun, so whatever value
  // range those two bands end up with, this is where it comes from.
  // Capped well below 1, and lower than it was.
  //
  // At 0.90 the far ground effectively became the fog colour, so a hill at
  // the limit had no silhouette left and the middle distance and the far
  // distance arrived at the same tone — the picture had a foreground and
  // then one undifferentiated pale mass. A cap of 0.60 keeps the furthest
  // land a recognisable value below the sky it stands against, which is what
  // makes it read as land rather than as haze.
  // uFogScale is per-material and 1 for everything except the landmarks the
  // road is aimed at. See the note on fogScale in PainterlyOptions: the cap
  // below is right for scenery and wrong for a destination.
  float fogAmount = clamp(distanceFog * mix(0.45, 1.0, heightFalloff) * uFogScale, 0.0, 0.60);
  vec3 fogTint = mix(uFogColor, uHorizonColor, clamp(0.55 - vWorldPosition.y * 0.02, 0.0, 0.6));
  // Haze scatters sunlight forward, so air between the eye and a low sun
  // glows and air with the sun behind it does not (Henyey-Greenstein, scaled
  // to 1 straight at the sun).
  float mu = dot(-V, L);
  float mie = pow((1.0 - MIE_G) * (1.0 - MIE_G)
    / max(1.0 + MIE_G * MIE_G - 2.0 * MIE_G * mu, 1e-3), 1.5);
  fogTint += uSunColor * mie * MIE_STRENGTH * smoothstep(-0.12, 0.08, uSunDirection.y)
    * (0.35 + 0.65 * lowSun);
  // What rises past the horizon stands in front of the hills painted on the
  // sky (nearRidge in sky.ts), which are half the sky's brightness, so its haze
  // is that hill's colour, sun side and glow included. With the sky's own, far
  // trees glowed on the hill (run 488). Run far-trees.mjs after changing either.
  vec3 hill = mix(mix(uHorizonColor, uFogColor, 0.36) * 0.48, uGroundBounce, 0.20);
  float hillToSun = max(dot(normalize(V.xz + vec2(1e-5)), -normalize(L.xz + vec2(1e-5))), 0.0);
  hill = mix(hill, uSunColor, 0.22 * hillToSun * hillToSun);
  hill += uSunColor * pow(max(mu, 0.0), 6.0) * 0.16;
  float overHill = smoothstep(-0.05, -0.01, -V.y);
  fogTint = mix(fogTint, hill, overHill);
  vec3 hazed = mix(color, fogTint, fogAmount);

  // See FOG_HUE_LEAD and FOG_CHROMA. The value of the distance is whatever
  // the mix above made it and is not touched here — that is the whole point,
  // since fog is applied after uExposure and nothing downstream can pay this
  // band back. What moves is only its hue: most of the way to the air's own,
  // pre-compensated for the saturation ACES will take off it, and held at the
  // luminance the haze already decided.
  const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
  float hazedLuma = dot(hazed, LUMA);
  float airLuma = dot(fogTint, LUMA);
  float hazeDepth = clamp(fogAmount * (1.0 / 0.60), 0.0, 1.0);
  // The hill is too dark for ACES to take its colour, so it is owed none back.
  vec3 airChroma = (fogTint - airLuma) * mix(FOG_CHROMA, 1.0, overHill);
  color = max(vec3(0.0), hazedLuma + mix(hazed - hazedLuma, airChroma, hazeDepth * FOG_HUE_LEAD));

  float painterlyAlpha = uOpacity;
  #ifdef USE_FADE_ATTRIBUTE
    painterlyAlpha *= vFade * vFade;
  #endif
  #ifdef PAINTERLY_WATER
    // A puddle runs out into the earth of its rut instead of ending at an edge,
    // and far off, where all it can show is a white fleck of sky, it has not
    // filled yet (run 484). A river is water from bank to bank.
    float ragged = vFilm.x + (noise31f(vWorldPosition * 4.0) - 0.5) * 0.2;
    float mirrors = smoothstep(0.1, 0.45, ragged);
    float stands = mix(smoothstep(0.0, 0.2, ragged) * PUDDLE_DAMP, 1.0, mirrors);
    // Between the water and the dry road the earth is only wet, which is dark.
    color *= mix(1.0, mirrors / max(stands, 0.02), vFilm.y);
    stands *= 1.0 - smoothstep(PUDDLE_NEAR_M, PUDDLE_FAR_M, viewDepth);
    painterlyAlpha *= mix(1.0, stands, vFilm.y);
    if (painterlyAlpha < 0.02) discard;
  #endif
  gl_FragColor = vec4(color, painterlyAlpha);

  #ifdef PAINTERLY_ALPHATEST
    if (gl_FragColor.a < PAINTERLY_ALPHATEST) discard;
  #endif

  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

/**
 * The surface table as GLSL, in `matterId` order from 1. Branches, never a
 * constant array: Android's emulator draws nothing at all, and reports no
 * error, for a vertex shader that holds one, so from run 423 the app had no
 * trees and from run 432 no bard (run 460, `tools/android-smoke.mjs`).
 */
function matterTable(): Record<string, string> {
  const glsl = (x: number) => x.toFixed(4);
  const rows = SURFACE_NAMES.map((name, i) => {
    const s = SURFACES[name];
    const light = [s.roughness, s.metalness, s.f0, s.relief].map(glsl).join(', ');
    const map = [DETAIL_LAYERS.indexOf(s.detail), s.detailScale].map(glsl).join(', ');
    return `if (matterId == ${i + 1}) { vMatter = vec4(${light}); vMatterMap = vec2(${map}); }`;
  });
  return { MATTER_LOOKUP: rows.join(' else ') };
}

/**
 * Create a painterly material bound to a scene's shared globals.
 *
 * The returned material shares the global uniform *objects*, so a single
 * write to globals.uSunDirection.value moves the sun for the whole world.
 * Per-material uniforms (colour, rim, sway) are private to each instance.
 */
export function createPainterlyMaterial(
  globals: PainterlyGlobals,
  options: PainterlyOptions = {},
): ShaderMaterial {
  const {
    color = 0x8fa86b,
    colorVariant = 0xffffff,
    grain = 0.5,
    grainScale = 0.35,
    rim = 0.2,
    rimPower = 2.5,
    baseShade = 0,
    baseShadeHeight = 0,
    sway = 0,
    swaySpeed = 1.1,
    swayAttribute = false,
    fadeAttribute = false,
    swayHeight = 1,
    vertexColors = false,
    groundTones = 0,
    receiveShadow = true,
    shadowDepth = 0.35,
    fill = 0,
    bandSoftness = 0.07,
    side = FrontSide,
    alphaTest = 0,
    transparent = false,
    emissive = 0x000000,
    emissiveStrength = 0,
    flatShading = false,
    fogScale = 1,
    surface = 'cloth',
    matterAttribute = false,
  } = options;
  const matter = SURFACES[surface];

  const defines: Record<string, string | number | boolean> = {
    DETAIL_SLOPE_RANGE: DETAIL_SLOPE_RANGE.toFixed(1),
  };
  /*
   * One program for every ordinary surface (run 432). Each program costs a
   * phone tens of milliseconds to link, in front of the first frame or as a
   * hitch when something new walks into view, and these used to differ only by
   * which attributes the geometry had and whether it was faceted. Those are
   * uniforms now. Ground, water and smoke do different work per pixel and keep
   * their own; three still splits on instancing and on double-sidedness.
   */
  const shared = surface !== 'water' && groundTones === 0 && !fadeAttribute;
  if (shared) {
    Object.assign(defines, matterTable());
    defines.PAINTERLY_SHARED = '';
  } else if (flatShading || matterAttribute) {
    throw new Error(`painterly: ${surface} has its own program, without facets or a matter attribute`);
  }
  if (surface === 'water') defines.PAINTERLY_WATER = '';
  if (shared || vertexColors) defines.PAINTERLY_VERTEX_COLORS = '';
  if (groundTones > 0) defines.PAINTERLY_GROUND_TONES = '';
  if (shared || swayAttribute) defines.USE_SWAY_ATTRIBUTE = '';
  if (fadeAttribute) defines.USE_FADE_ATTRIBUTE = '';
  if (alphaTest > 0) defines.PAINTERLY_ALPHATEST = alphaTest.toFixed(4);

  const material = new ShaderMaterial({
    defines,
    // UniformsLib.lights carries the shadow-map samplers and light structs
    // three's chunks expect; `lights: true` is what makes the renderer
    // actually populate them.
    uniforms: UniformsUtils.merge([
      UniformsLib.lights,
      {
        uColor: { value: new Color(color as never) },
        uColorVariant: { value: new Color(colorVariant as never) },
        uEmissive: { value: new Color(emissive as never) },
        uEmissiveStrength: { value: emissiveStrength },
        uGroundTones: { value: groundTones },
        uGrain: { value: grain },
        uGrainScale: { value: grainScale },
        uRim: { value: rim },
        uRimPower: { value: rimPower },
        uBaseShade: { value: baseShade },
        uBaseShadeHeight: { value: baseShadeHeight },
        uFogScale: { value: fogScale },
        uShadowDepth: { value: shadowDepth },
        uFill: { value: fill },
        uBandSoftness: { value: bandSoftness },
        uOpacity: { value: 1 },
        uRoughness: { value: matter.roughness },
        uMetalness: { value: matter.metalness },
        uF0: { value: matter.f0 },
        uDetailLayer: { value: DETAIL_LAYERS.indexOf(matter.detail) },
        uDetailScale: { value: matter.detailScale },
        uRelief: { value: matter.relief },
        uSway: { value: sway },
        uSwaySpeed: { value: swaySpeed },
        uSwayHeight: { value: swayHeight },
        uHasSway: { value: swayAttribute ? 1 : 0 },
        uHasColor: { value: vertexColors ? 1 : 0 },
        uHasMatter: { value: matterAttribute ? 1 : 0 },
        uFlatShading: { value: flatShading ? 1 : 0 },
      },
    ]),
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    lights: true,
    transparent,
    side,
    fog: false,
  });

  // Point the shared uniforms at the *same objects* the globals hold, after
  // the merge (UniformsUtils.merge deep-clones, which would otherwise give
  // every material its own private copy of the sun).
  bindGlobals(material, globals);

  material.userData.painterly = true;
  material.userData.receivesPainterlyShadow = receiveShadow;
  return material;
}

/** Re-point a material's shared uniforms at a globals block. */
export function bindGlobals(material: ShaderMaterial, globals: PainterlyGlobals): void {
  const shared = globals as unknown as Record<string, IUniform>;
  for (const key of Object.keys(shared)) {
    material.uniforms[key] = shared[key];
  }
}

/**
 * A double-sided cutout variant for billboarded foliage. Split out because
 * getting side and alphaTest wrong on grass is the single most common
 * way stylised foliage ends up looking like cardboard.
 */
export function createFoliageMaterial(
  globals: PainterlyGlobals,
  options: PainterlyOptions = {},
): ShaderMaterial {
  return createPainterlyMaterial(globals, {
    side: DoubleSide,
    surface: 'foliage',
    // Foliage gets *less* rim than solid geometry, not more. Leaves and
    // blades are thin and mostly seen close to edge-on, so their fresnel
    // term sits near 1 over almost the whole surface — the same rim figure
    // that reads as a delicate edge on a rock reads as a light bulb here.
    rim: 0.16,
    rimPower: 2.4,
    bandSoftness: 0.12,
    shadowDepth: 0.45,
    baseShade: 0.35,
    ...options,
  });
}
