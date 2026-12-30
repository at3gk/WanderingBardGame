/**
 * Ambient particles: fireflies, drifting seed-fluff, falling leaves, dust
 * in the light, embers over the fire.
 *
 * These are **entirely GPU-resident**. Each particle carries a handful of
 * static attributes (a seed, a home offset, a speed) and computes its own
 * position in the vertex shader from `uTime`; nothing is simulated on the
 * CPU and no buffer is ever re-uploaded. The alternative — stepping a few
 * thousand particles in JavaScript and pushing an instance matrix buffer
 * every frame — is one of the reliable ways to lose a phone's frame budget
 * to something the player registers as "nice atmosphere".
 *
 * The particles live in a box that follows the bard, and each one wraps
 * around that box using `mod`. So the field is effectively infinite, has a
 * fixed cost, and never pops: a firefly that leaves the box on the left
 * re-enters on the right at a position it would plausibly have drifted to.
 *
 * They are drawn as camera-facing quads with a soft radial falloff, additively
 * blended and depth-tested but not depth-written, which is the combination
 * that lets a hundred overlapping motes build up into a glow instead of a
 * stack of visible discs.
 */

import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  ShaderMaterial,
  Vector3,
  Vector4,
} from 'three';
import { RING_SEC, RING_SPEED, RING_WIDTH_M } from '../../core/airAnswer';
import { mulberry32 } from '../../core/rng';

export type ParticleKind = 'firefly' | 'fluff' | 'leaf' | 'dust' | 'ember' | 'mist' | 'rain' | 'snow';

export interface ParticleFieldOptions {
  kind: ParticleKind;
  count: number;
  /** Half-extent of the box the field wraps in, metres. */
  extent: Vector3;
  /** Vertical offset of the box's centre from the follow point. */
  centreY?: number;
  color: number;
  colorAlt?: number;
  size: number;
  /** Metres per second of drift. */
  speed: number;
  /** How much the particle bobs perpendicular to its drift. */
  wander?: number;
  /** Vertical bob, if not `wander`. Mist keeps 0 so the ground never cuts it. */
  wanderY?: number;
  /** 0 = never blinks, 1 = blinks hard. Fireflies only. */
  blink?: number;
  /** Falling speed. Leaves and embers use this; fireflies do not. */
  fall?: number;
  additive?: boolean;
  /** Height of a quad over its width (1 = round). Mist lies flat and wide. */
  aspect?: number;
  /** Weight of the bright core; 0 leaves only the soft halo (mist). */
  core?: number;
  /** Weight of the soft halo; defaults by blending as before. */
  softness?: number;
  /** Ceiling on each quad's alpha, so many large quads can overlap thinly. */
  peak?: number;
  /** Metres from the camera inside which a quad fades out (0 = never). */
  nearFade?: number;
  /** What a note's ring does to a mote it passes (core/airAnswer.ts). Without it the air does not hear the tune. */
  answer?: AirAnswer;
}

export interface AirAnswer {
  /** Metres up. */
  lift: number;
  /** Metres outward, along with the ring. */
  push: number;
  /** How much larger it is drawn, as a share of itself. */
  swell: number;
  /** The light it catches. */
  color: number;
}

const VERTEX = /* glsl */ `
uniform float uTime;
uniform vec3 uOrigin;
uniform vec3 uExtent;
uniform float uCentreY;
uniform float uSize;
uniform float uSpeed;
uniform float uWander;
uniform float uWanderY;
uniform float uFall;
uniform float uOpacity;
uniform float uBlink;
uniform float uAspect;
uniform float uPeak;
uniform float uNearFade;
uniform vec3 uWindDirection;
uniform float uWindStrength;

uniform vec4 uRings;
uniform vec3 uAnswer;

attribute vec3 aHome;
attribute vec4 aSeed;

varying vec2 vUv;
varying float vAlpha;
varying float vTint;
varying float vLit;

void main() {
  vUv = position.xy;

  vec3 box = uExtent * 2.0;
  vec3 centre = uOrigin + vec3(0.0, uCentreY, 0.0);

  // Drift. Each particle gets its own direction and rate from its seed, and
  // the wind pushes the whole field. Using the same wind uniform the grass
  // and the cloak read is deliberate — a firefly that ignores a gust the
  // grass is bending in breaks the illusion faster than a worse-looking
  // firefly would.
  vec3 drift = vec3(
    sin(aSeed.x * 12.9 + uTime * uSpeed * (0.4 + aSeed.y * 0.6)),
    sin(aSeed.y * 7.3 + uTime * uSpeed * 0.7),
    cos(aSeed.z * 9.1 + uTime * uSpeed * (0.3 + aSeed.x * 0.5))
  ) * vec3(uWander, uWanderY, uWander);

  vec3 pos = aHome + drift;
  pos += uWindDirection * uWindStrength * uTime * uSpeed * 0.35;
  pos.y -= uFall * uTime * (0.6 + aSeed.w * 0.8);

  // Wrap into the box around the follow point. The mod-of-a-mod keeps this
  // correct for negative values, which a plain mod() does not.
  vec3 rel = pos - centre + uExtent;
  rel = mod(mod(rel, box) + box, box);
  vec3 world = rel - uExtent + centre;

  // Fade out at the box edges so nothing is ever seen to wrap.
  vec3 edge = 1.0 - smoothstep(uExtent * 0.62, uExtent, abs(world - centre));
  float edgeFade = min(edge.x, min(edge.y, edge.z));

  // A note goes out from the bard as a ring: what it passes lifts and lights up.
  // All four rings at once, one to a component.
  vLit = 0.0;
  if (uAnswer.z > 0.0) {
    vec2 out2 = world.xz - centre.xz;
    float away = length(out2);
    vec4 age = max(uTime - uRings, 0.0);
    vec4 pale = max(1.0 - age / ${RING_SEC.toFixed(2)}, 0.0);
    vec4 off = (away - age * ${RING_SPEED.toFixed(2)}) / ${RING_WIDTH_M.toFixed(2)};
    vLit = min(1.0, dot(pale * pale * exp(-off * off), vec4(2.4)));
    world.y += uAnswer.x * vLit;
    world.xz += out2 / max(away, 0.3) * uAnswer.y * vLit;
  }

  float blink = 1.0;
  if (uBlink > 0.0) {
    // Slow, irregular, and never fully off — a firefly that goes black is
    // a firefly that pops back in, which reads as a rendering fault.
    float b = sin(uTime * (0.7 + aSeed.z * 1.3) + aSeed.w * 30.0);
    blink = mix(1.0, smoothstep(-0.5, 0.9, b), uBlink);
  }

  vAlpha = uOpacity * uPeak * edgeFade * mix(blink, 1.0, vLit);
  vTint = aSeed.y;

  // Camera-facing quad. Built from the view matrix's basis vectors rather
  // than a lookAt per particle, which is the cheap way to billboard.
  vec4 view = viewMatrix * vec4(world, 1.0);
  // A big soft quad right at the lens reads as a smudge on the glass.
  if (uNearFade > 0.0) vAlpha *= smoothstep(uNearFade * 0.4, uNearFade, -view.z);
  float size = uSize * (0.6 + aSeed.x * 0.8) * (1.0 + uAnswer.z * vLit);
  view.xy += position.xy * vec2(1.0, uAspect) * size;

  gl_Position = projectionMatrix * view;
}
`;

const FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uColorAlt;
uniform vec3 uLit;
uniform float uSoftness;
uniform float uCore;

varying vec2 vUv;
varying float vAlpha;
varying float vTint;
varying float vLit;

void main() {
  float d = length(vUv) * 2.0;
  // Two-stage falloff: a small bright core inside a much wider soft halo.
  // A single smoothstep gives an evenly-shaded disc that reads as a bokeh
  // circle rather than a light.
  float core = smoothstep(1.0, 0.0, d) ;
  float halo = smoothstep(1.0, 0.15, d);
  float alpha = (core * core * uCore + halo * uSoftness) * vAlpha;
  if (alpha < 0.004) discard;
  vec3 color = mix(mix(uColor, uColorAlt, vTint), uLit, vLit);
  gl_FragColor = vec4(color, alpha);
}
`;

export class ParticleField {
  readonly mesh: Mesh;
  private readonly material: ShaderMaterial;
  private readonly geometry: InstancedBufferGeometry;

  constructor(options: ParticleFieldOptions, seed = 1) {
    const {
      kind,
      count,
      extent,
      centreY = 0,
      color,
      colorAlt = color,
      size,
      speed,
      wander = 0.6,
      wanderY = wander,
      blink = 0,
      fall = 0,
      additive = true,
      aspect = 1,
      core = 0.75,
      softness = additive ? 0.35 : 0.6,
      peak = 1,
      nearFade = 0,
      answer,
    } = options;

    const rand = mulberry32(seed + kind.length * 7919);

    // One quad, instanced. The base geometry is in "unit quad" space and
    // the vertex shader scales it in view space, so a particle is always
    // exactly `size` metres across regardless of orientation.
    const geometry = new InstancedBufferGeometry();
    geometry.setAttribute(
      'position',
      new BufferAttribute(
        new Float32Array([
          -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0,
          -0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
        ]),
        3,
      ),
    );

    const homes = new Float32Array(count * 3);
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      homes[i * 3] = (rand() * 2 - 1) * extent.x;
      homes[i * 3 + 1] = (rand() * 2 - 1) * extent.y + centreY;
      homes[i * 3 + 2] = (rand() * 2 - 1) * extent.z;
      seeds[i * 4] = rand();
      seeds[i * 4 + 1] = rand();
      seeds[i * 4 + 2] = rand();
      seeds[i * 4 + 3] = rand();
    }
    geometry.setAttribute('aHome', new InstancedBufferAttribute(homes, 3));
    geometry.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 4));
    geometry.instanceCount = count;
    // The wrap makes any bounding volume meaningless — the field is always
    // around the camera, so culling it can only ever be wrong.
    geometry.boundingSphere = null;

    this.material = new ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOrigin: { value: new Vector3() },
        uExtent: { value: extent.clone() },
        uCentreY: { value: centreY },
        uSize: { value: size },
        uSpeed: { value: speed },
        uWander: { value: wander },
        uWanderY: { value: wanderY },
        uFall: { value: fall },
        uOpacity: { value: 1 },
        uBlink: { value: blink },
        uColor: { value: new Color(color) },
        uColorAlt: { value: new Color(colorAlt) },
        uSoftness: { value: softness },
        uCore: { value: core },
        uAspect: { value: aspect },
        uPeak: { value: peak },
        uNearFade: { value: nearFade },
        uRings: { value: new Vector4(-1000, -1000, -1000, -1000) },
        uAnswer: { value: new Vector3(answer?.lift ?? 0, answer?.push ?? 0, answer?.swell ?? 0) },
        uLit: { value: new Color(answer?.color ?? color) },
        uWindDirection: { value: new Vector3(1, 0, 0.35).normalize() },
        uWindStrength: { value: 1 },
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: additive ? AdditiveBlending : NormalBlending,
    });

    this.geometry = geometry;
    this.mesh = new Mesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
    this.mesh.name = `particles-${kind}`;
  }

  /** Move the field's box to follow a point, and advance its clock. */
  update(origin: Vector3, time: number, windDirection: Vector3, windStrength: number): void {
    this.material.uniforms.uOrigin.value.copy(origin);
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uWindDirection.value.copy(windDirection);
    this.material.uniforms.uWindStrength.value = windStrength;
  }

  /** When the last notes were played, on the clock `update` is given. */
  setRings(at: readonly number[]): void {
    this.material.uniforms.uRings.value.fromArray(at);
  }

  /** 0 hides the field entirely; the draw call is skipped when invisible. */
  setOpacity(opacity: number): void {
    this.material.uniforms.uOpacity.value = opacity;
    this.mesh.visible = opacity > 0.001;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}

/**
 * The stock fields, keyed to when they should appear.
 *
 * Fireflies only after dusk, fluff in the open biomes by day, leaves in the
 * forest, dust wherever the sun is low enough to shaft through anything.
 * The weighting by time of day is what stops the world reading as "the
 * particle system is on" and starts it reading as evening.
 */
export function fireflies(count: number): ParticleFieldOptions {
  return {
    kind: 'firefly',
    count,
    extent: new Vector3(28, 3.2, 28),
    centreY: 1.4,
    color: 0xc8ff9a,
    colorAlt: 0xfff2a8,
    size: 0.16,
    speed: 0.35,
    wander: 1.6,
    blink: 0.85,
    additive: true,
  };
}

/**
 * Glow-beetles (task 317): "Beetles come up out of the bracken with their
 * small green lights, about one to a bar." Not the dusk fireflies: those are
 * a wide, high field, half of them yellow, that a phone sees as a few warm
 * specks overhead. These are few, green only, in a close low box around the
 * bard, and they rise slowly from the ground cover and blink, so what the
 * shot shows is lights coming *up out of* the undergrowth. Additive like
 * the fireflies, with a big bright core so each one still reads as a light
 * under the canopy at 0.55. Only the glow-beetle meeting lifts it.
 */
export function glowBeetles(count: number): ParticleFieldOptions {
  return {
    kind: 'firefly',
    count,
    extent: new Vector3(6, 0.7, 7),
    centreY: 0.75,
    color: 0x8dff5a,
    colorAlt: 0xb4ff7a,
    size: 0.17,
    speed: 0.12,
    wander: 0.5,
    wanderY: 0.15,
    // Negative fall: they come up, as the embers do, and wrap back to the
    // bracken at the top of the box.
    fall: -0.18,
    blink: 0.7,
    core: 1,
    // A tight halo: each one a point of light, not a lamp.
    softness: 0.22,
    // A light between the lens and the bard would be a green blot over him
    // on a phone held upright (the camera sits ~4-5 m behind him), so they
    // fade out before then and the ones that read are beside and past him.
    nearFade: 4.5,
    additive: true,
    answer: { lift: 0.25, push: 0, swell: 0.9, color: 0xa8ff6a },
  };
}

export function seedFluff(count: number): ParticleFieldOptions {
  return {
    kind: 'fluff',
    count,
    extent: new Vector3(34, 6, 34),
    centreY: 3,
    color: 0xfff6e0,
    colorAlt: 0xe8f0c8,
    size: 0.1,
    speed: 0.5,
    wander: 1.1,
    fall: 0.12,
    additive: false,
  };
}

/**
 * The seed-fluff meeting's tide (task 307): the same motes as `seedFluff`,
 * but packed into a low, close box so a phone held upright sees them
 * crossing the road rather than one speck by a far tree. Only a meeting
 * lifts it; the biome's own fluff stays the sparse pasture air it was.
 */
export function seedFluffTide(count: number): ParticleFieldOptions {
  return {
    ...seedFluff(count),
    extent: new Vector3(10, 1.8, 14),
    centreY: 1.9,
    size: 0.22,
    answer: { lift: 0.5, push: 0.5, swell: 0.5, color: 0xffd873 },
  };
}

/**
 * Knee mist (task 308): a few dozen big, flat, coreless quads lying low
 * along the road around the bard, each very thin, so together they build a
 * pale band at knee height that the road and the bard's boots show through.
 * Not fog: the scene's fog thickens with distance, and this mist is close,
 * which is what makes the road look as though it is floating. Only the
 * knee-mist meeting lifts it.
 */
export function kneeMist(count: number): ParticleFieldOptions {
  return {
    kind: 'mist',
    count,
    // Thin and flat on purpose: a quad the ground cuts through shows a hard
    // horizontal line, so every quad's bottom edge stays at or just above
    // the road (see kneeMist.test.ts) and nothing bobs vertically.
    extent: new Vector3(7, 0.05, 12),
    centreY: 0.5,
    color: 0xeef0ea,
    colorAlt: 0xdfe6ea,
    size: 4.2,
    aspect: 0.16,
    speed: 0.08,
    wander: 0.9,
    wanderY: 0,
    core: 0,
    softness: 1,
    peak: 0.34,
    nearFade: 5,
    additive: false,
    answer: { lift: 0.12, push: 0.6, swell: 0.15, color: 0xffe2a0 },
  };
}

/**
 * Sun-shower rain (task 309): thin streaks falling fast through a close box
 * around the bard, pale and warm so they catch the low sun the line names
 * rather than reading as a grey storm. A streak is the same instanced quad
 * as every other mote, stretched tall (`aspect`) and narrow, with the bright
 * core doing the work so each one tapers at both ends. Only the sun-shower
 * meeting lifts it; it is a verse long, so it never needs puddles or sound.
 */
export function sunShower(count: number): ParticleFieldOptions {
  return {
    kind: 'rain',
    count,
    extent: new Vector3(7, 3.4, 11),
    centreY: 3,
    color: 0xfff1dc,
    colorAlt: 0xdfe8f2,
    size: 0.05,
    aspect: 12,
    speed: 0.3,
    // Rain does not meander: a sideways bob on a streak reads as a wobble.
    wander: 0.04,
    wanderY: 0,
    fall: 7,
    core: 1,
    softness: 0.25,
    peak: 0.65,
    // A streak passing the lens would be a scratch across the whole frame.
    nearFade: 2.5,
    additive: false,
    answer: { lift: 0, push: 0, swell: 0.7, color: 0xffd873 },
  };
}

/**
 * Snow out of season (task 310): white flakes falling slowly through a close
 * box around the bard, with a little sideways drift. It has to read as snow
 * and not as the seed-fluff meeting's tide, so against those motes it is
 * whiter (cool white, no green), slower to drift but steadily falling, and
 * denser. Normal-blended so the flakes stay white against a bright sky
 * rather than washing out. Only the unseasonal-snow meeting lifts it: "settles
 * on nothing", so nothing gathers on the ground.
 */
export function unseasonalSnow(count: number): ParticleFieldOptions {
  return {
    kind: 'snow',
    count,
    extent: new Vector3(8, 3.2, 12),
    centreY: 2.8,
    color: 0xffffff,
    colorAlt: 0xeef3fa,
    size: 0.11,
    speed: 0.35,
    // Flakes tumble a little, unlike rain, but less than fluff on the wind.
    wander: 0.35,
    wanderY: 0.1,
    fall: 0.7,
    core: 1,
    softness: 0.5,
    peak: 0.9,
    // A flake on the lens would be a white blot across the frame.
    nearFade: 3,
    additive: false,
    answer: { lift: 0.45, push: 0.3, swell: 0.6, color: 0xffd873 },
  };
}

export function fallingLeaves(count: number, color: number, colorAlt: number): ParticleFieldOptions {
  return {
    kind: 'leaf',
    count,
    extent: new Vector3(26, 7, 26),
    centreY: 4,
    color,
    colorAlt,
    size: 0.16,
    speed: 0.7,
    wander: 1.9,
    fall: 0.55,
    additive: false,
  };
}

export function sunDust(count: number): ParticleFieldOptions {
  return {
    kind: 'dust',
    count,
    extent: new Vector3(20, 5, 20),
    centreY: 2.4,
    color: 0xfff0cf,
    colorAlt: 0xffd9a0,
    size: 0.07,
    speed: 0.22,
    wander: 0.8,
    additive: true,
  };
}

export function embers(count: number): ParticleFieldOptions {
  return {
    kind: 'ember',
    count,
    extent: new Vector3(1.6, 2.4, 1.6),
    centreY: 1.5,
    color: 0xffb257,
    colorAlt: 0xff7a3c,
    size: 0.075,
    speed: 0.9,
    wander: 0.5,
    // Negative fall: embers rise. Reusing the same uniform rather than
    // adding a second one keeps the shader to one branch fewer.
    fall: -0.55,
    additive: true,
  };
}
