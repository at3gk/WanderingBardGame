/** GLSL for the post pipeline. What runs when, and why, is in finishing.ts. */

export const FULLSCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

/** Shared by every pass that reads depth. */
const DEPTH_CHUNK = /* glsl */ `
uniform highp sampler2D tDepth;
uniform float uNear;
uniform float uFar;
/* xy: view-space half extents at one metre, zw: the projection's own shift */
uniform vec4 uFrustum;
float linearDepth(vec2 uv) {
  float z = texture2D(tDepth, uv).r;
  return uNear * uFar / (uFar - z * (uFar - uNear));
}
vec3 viewPosition(vec2 uv, float depth) {
  return vec3(((uv * 2.0 - 1.0) + uFrustum.zw) * uFrustum.xy * depth, -depth);
}
vec2 projectView(vec3 p) {
  return (p.xy / (-p.z * uFrustum.xy) - uFrustum.zw) * 0.5 + 0.5;
}
/* Interleaved gradient noise: neighbours differ as much as possible, so a
 * small blur averages it away. */
float dither(vec2 pixel, float frame) {
  return fract(52.9829189 * fract(dot(pixel + frame * 5.588238, vec2(0.06711056, 0.00583715))));
}
`;

/**
 * Half resolution. R: ambient occlusion, G: contact shadow, B: linear depth
 * (which next frame's water reflections march through).
 */
export const OCCLUSION_FRAGMENT = /* glsl */ `
${DEPTH_CHUNK}
varying vec2 vUv;
uniform vec2 uTexel;
uniform vec3 uSunView;
uniform float uSunUp;
uniform float uFrame;
void main() {
  float depth = linearDepth(vUv);
  if (depth > 70.0) {
    gl_FragColor = vec4(1.0, 1.0, depth, 1.0);
    return;
  }
  vec3 p = viewPosition(vUv, depth);
  // The nearer neighbour on each axis, so an edge never bends the normal.
  float l = linearDepth(vUv - vec2(uTexel.x, 0.0));
  float r = linearDepth(vUv + vec2(uTexel.x, 0.0));
  float d = linearDepth(vUv - vec2(0.0, uTexel.y));
  float u = linearDepth(vUv + vec2(0.0, uTexel.y));
  vec3 dx = abs(l - depth) < abs(r - depth)
    ? p - viewPosition(vUv - vec2(uTexel.x, 0.0), l)
    : viewPosition(vUv + vec2(uTexel.x, 0.0), r) - p;
  vec3 dy = abs(d - depth) < abs(u - depth)
    ? p - viewPosition(vUv - vec2(0.0, uTexel.y), d)
    : viewPosition(vUv + vec2(0.0, uTexel.y), u) - p;
  vec3 n = normalize(cross(dx, dy));

  float noise = dither(gl_FragCoord.xy, uFrame);

  // --- ambient occlusion: a spiral of depth samples about 0.7 m across ----
  vec2 radius = min(0.7 / (depth * uFrustum.xy) * 0.5, vec2(0.12));
  float sum = 0.0;
  for (int i = 0; i < OCCLUSION_SAMPLES; i++) {
    float k = (float(i) + noise) / float(OCCLUSION_SAMPLES);
    float angle = (float(i) * 2.399963) + noise * 6.2831853;
    vec2 at = vUv + vec2(cos(angle), sin(angle)) * radius * sqrt(k);
    vec3 v = viewPosition(at, linearDepth(at)) - p;
    float vv = dot(v, v);
    float falloff = max(0.0, 1.0 - vv / 0.7);
    sum += max(0.0, dot(v, n) - 0.02 - depth * 0.0025) / (vv + 0.02) * falloff;
  }
  float ao = clamp(1.0 - sum * 0.45 / float(OCCLUSION_SAMPLES), 0.25, 1.0);

  // --- contact shadow: a short march at the sun ---------------------------
  // The shadow map's texel is eleven centimetres, so a boot, a pebble or the
  // foot of a tuft casts nothing in it. This is the last 45 cm.
  float contact = 0.0;
  if (uSunUp > 0.01 && depth < 30.0) {
    float reach = 0.45;
    for (int i = 0; i < CONTACT_STEPS; i++) {
      float t = reach * (float(i) + 0.3 + noise * 0.7) / float(CONTACT_STEPS);
      vec3 q = p + n * (0.012 + depth * 0.002) + uSunView * t;
      vec2 at = projectView(q);
      if (at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0) break;
      float behind = -q.z - linearDepth(at);
      if (behind > 0.012 + depth * 0.0015 && behind < 0.3) {
        contact = 1.0 - t / reach * 0.6;
        break;
      }
    }
    // A face already turned from the sun has nothing left to lose.
    contact *= smoothstep(0.0, 0.2, dot(n, uSunView)) * uSunUp * (1.0 - smoothstep(18.0, 30.0, depth));
  }
  ao = mix(ao, 1.0, smoothstep(40.0, 70.0, depth));
  gl_FragColor = vec4(ao, 1.0 - contact, depth, 1.0);
}
`;

/** Depth-aware 3x3 tent over the noisy half-resolution terms. */
export const OCCLUSION_BLUR_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform highp sampler2D tOcclusion;
uniform vec2 uTexel;
void main() {
  vec4 centre = texture2D(tOcclusion, vUv);
  vec2 sum = centre.rg;
  float weight = 1.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      if (x == 0 && y == 0) continue;
      vec3 s = texture2D(tOcclusion, vUv + vec2(float(x), float(y)) * uTexel * 1.5).rgb;
      float w = exp(-abs(s.b - centre.b) * 6.0 / (0.3 + centre.b * 0.1));
      sum += s.rg * w;
      weight += w;
    }
  }
  gl_FragColor = vec4(sum / weight, centre.b, 1.0);
}
`;

/** Velocity of things that move on their own, in UV per frame. */
export const VELOCITY_VERTEX = /* glsl */ `
uniform mat4 uPreviousModel;
uniform mat4 uPreviousViewProjection;
uniform mat4 uCurrentViewProjection;
varying vec4 vNow;
varying vec4 vThen;
void main() {
  vNow = uCurrentViewProjection * modelMatrix * vec4(position, 1.0);
  vThen = uPreviousViewProjection * uPreviousModel * vec4(position, 1.0);
  gl_Position = vNow;
}
`;
export const VELOCITY_FRAGMENT = /* glsl */ `
uniform highp sampler2D tOcclusion;
uniform vec2 uTargetTexel;
varying vec4 vNow;
varying vec4 vThen;
void main() {
  // Hidden behind something in the picture: not this object's pixel.
  if (vNow.w > texture2D(tOcclusion, gl_FragCoord.xy * uTargetTexel).b + 0.15) discard;
  gl_FragColor = vec4((vNow.xy / vNow.w - vThen.xy / vThen.w) * 0.5, 1.0, 1.0);
}
`;

const VELOCITY_CHUNK = /* glsl */ `
uniform sampler2D tVelocity;
uniform mat4 uReproject;
/* How far this pixel's surface has moved across the screen since last frame:
 * the camera's own motion from depth, unless a moving thing wrote its own. */
vec2 velocityAt(vec2 uv, float rawDepth) {
  vec4 own = texture2D(tVelocity, uv);
  if (own.b > 0.5) return own.rg;
  vec4 then = uReproject * vec4(vec3(uv, rawDepth) * 2.0 - 1.0, 1.0);
  return uv - (then.xy / then.w * 0.5 + 0.5);
}
`;

/** Lays occlusion over the lit scene and accumulates it across frames. */
export const TEMPORAL_FRAGMENT = /* glsl */ `
${DEPTH_CHUNK}
${VELOCITY_CHUNK}
varying vec2 vUv;
uniform sampler2D tScene;
uniform sampler2D tHistory;
uniform highp sampler2D tOcclusion;
uniform vec2 uTexel;
uniform vec2 uJitter;
uniform float uHistory;
uniform vec3 uShadowTint;

vec3 toYcocg(vec3 c) {
  return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25)));
}
vec3 fromYcocg(vec3 c) {
  float t = c.x - c.z;
  return vec3(t + c.y, c.x + c.z, t - c.y);
}
/* Averaged in a compressed range, so one hot pixel cannot sparkle. */
vec3 squash(vec3 c) { return c / (1.0 + max(c.r, max(c.g, c.b))); }
vec3 unsquash(vec3 c) { return c / max(1.0 - max(c.r, max(c.g, c.b)), 1e-3); }
/* History through a sharp filter (Catmull-Rom in five fetches). Bilinear
 * here would soften the picture a little more on every frame it survives. */
vec3 historyAt(vec2 uv) {
  vec2 size = 1.0 / uTexel;
  vec2 p = uv * size;
  vec2 base = floor(p - 0.5) + 0.5;
  vec2 f = p - base;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (base - 1.0) * uTexel;
  vec2 t3 = (base + 2.0) * uTexel;
  vec2 t12 = (base + w2 / w12) * uTexel;
  vec4 c = vec4(texture2D(tHistory, vec2(t12.x, t12.y)).rgb, 1.0) * w12.x * w12.y;
  c += vec4(texture2D(tHistory, vec2(t12.x, t0.y)).rgb, 1.0) * w12.x * w0.y;
  c += vec4(texture2D(tHistory, vec2(t0.x, t12.y)).rgb, 1.0) * w0.x * w12.y;
  c += vec4(texture2D(tHistory, vec2(t3.x, t12.y)).rgb, 1.0) * w3.x * w12.y;
  c += vec4(texture2D(tHistory, vec2(t12.x, t3.y)).rgb, 1.0) * w12.x * w3.y;
  return max(c.rgb / c.a, vec3(0.0));
}
vec3 sceneAt(vec2 uv) { return toYcocg(squash(max(texture2D(tScene, uv).rgb, vec3(0.0)))); }

void main() {
  // Occlusion takes light away toward the sky's colour, never toward grey.
  vec2 occ = texture2D(tOcclusion, vUv).rg;
  float shade = occ.r * mix(0.62, 1.0, occ.g);
  vec3 shadow = mix(uShadowTint, vec3(1.0), shade);

  // Not unjittered: each frame's exact sample, averaged, IS the filter.
  vec2 uv = vUv;
  vec3 centre = sceneAt(uv);
  vec3 lo = centre;
  vec3 hi = centre;
  vec3 mean = centre;
  vec3 square = centre * centre;
  float nearest = texture2D(tDepth, uv).r;
  vec2 nearestUv = uv;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      if (x == 0 && y == 0) continue;
      #ifdef CROSS_NEIGHBOURHOOD
        if (x != 0 && y != 0) continue;
      #endif
      vec2 at = uv + vec2(float(x), float(y)) * uTexel;
      vec3 c = sceneAt(at);
      mean += c;
      square += c * c;
      lo = min(lo, c);
      hi = max(hi, c);
      float z = texture2D(tDepth, at).r;
      if (z < nearest) { nearest = z; nearestUv = at; }
    }
  }
  #ifdef CROSS_NEIGHBOURHOOD
    const float taps = 5.0;
  #else
    const float taps = 9.0;
  #endif
  mean /= taps;
  vec3 sigma = sqrt(max(square / taps - mean * mean, vec3(0.0)));
  lo = max(lo, mean - sigma * 1.25);
  hi = min(hi, mean + sigma * 1.25);

  vec2 velocity = velocityAt(nearestUv - uJitter, nearest);
  vec2 back = vUv - velocity;
  vec3 result = unsquash(fromYcocg(centre)) * shadow;
  bool seen = back.x > 0.0 && back.x < 1.0 && back.y > 0.0 && back.y < 1.0;
  if (uHistory > 0.0 && seen) {
    // Clip the history to the box of what is here now, shaded the same way.
    vec3 h = toYcocg(squash(historyAt(back)));
    vec3 a = toYcocg(squash(unsquash(fromYcocg(lo)) * shadow));
    vec3 b = toYcocg(squash(unsquash(fromYcocg(hi)) * shadow));
    vec3 slack = vec3(0.012, 0.006, 0.006);
    h = clamp(h, min(a, b) - slack, max(a, b) + slack);
    // Less of the past the faster it moves: resampling softens it.
    float keep = uHistory * (1.0 - min(length(velocity / uTexel) * 0.02, 0.35));
    // Open sky has no edges to smooth, and its stars are smaller than the
    // jitter: averaging would put them out.
    if (nearest > 0.99999) keep *= 0.4;
    result = unsquash(fromYcocg(mix(toYcocg(squash(result)), h, keep)));
  }
  gl_FragColor = vec4(max(result, vec3(0.0)), 1.0);
}
`;

/** Blur along the velocity, or a plain copy where nothing moved. */
export const MOTION_BLUR_FRAGMENT = /* glsl */ `
${VELOCITY_CHUNK}
varying vec2 vUv;
uniform highp sampler2D tOcclusion;
uniform float uNear;
uniform float uFar;
uniform sampler2D tScene;
uniform vec2 uTexel;
uniform float uShutter;
uniform float uFrame;
void main() {
  vec3 color = texture2D(tScene, vUv).rgb;
  // Depth comes from the occlusion target, not the depth texture: this pass
  // draws into the target that texture is attached to.
  #if MOTION_SAMPLES > 0
    float depth = texture2D(tOcclusion, vUv).b;
    float raw = uFar * (depth - uNear) / (depth * (uFar - uNear));
    vec2 v = velocityAt(vUv, raw) * uShutter;
    float pixels = length(v / uTexel);
    if (pixels > 0.75) {
      // Capped at 14 pixels: a feel, not an effect anyone should notice.
      v *= min(1.0, 14.0 / pixels);
      float start = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame * 5.588238, vec2(0.06711056, 0.00583715)))) - 0.5;
      float weight = 1.0;
      for (int i = 0; i < MOTION_SAMPLES; i++) {
        float t = (float(i) + 0.5 + start) / float(MOTION_SAMPLES) - 0.5;
        vec2 at = vUv + v * t;
        // Something well in front (the bard) must not smear over this pixel.
        float w = step(depth * 0.85 - 0.4, texture2D(tOcclusion, at).b);
        color += texture2D(tScene, at).rgb * w;
        weight += w;
      }
      color /= weight;
    }
  #endif
  gl_FragColor = vec4(color, 1.0);
}
`;

/** Bloom: a 4-tap tent down and a 9-tap tent up. */
export const BLOOM_DOWN_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tInput;
uniform vec2 uTexel;
uniform float uThreshold;
vec3 fetch(vec2 uv) {
  vec3 c = min(texture2D(tInput, uv).rgb, vec3(12.0));
  if (uThreshold <= 0.0) return c;
  // A soft knee, so nothing pops as it crosses the line.
  float l = max(c.r, max(c.g, c.b));
  float knee = clamp(l - uThreshold * 0.6, 0.0, uThreshold * 0.8);
  float keep = max(l - uThreshold, knee * knee / (uThreshold * 1.6)) / max(l, 1e-4);
  return c * keep / (1.0 + l * keep * 0.25);
}
void main() {
  vec3 c = fetch(vUv + uTexel * vec2(-0.5, -0.5));
  c += fetch(vUv + uTexel * vec2(0.5, -0.5));
  c += fetch(vUv + uTexel * vec2(-0.5, 0.5));
  c += fetch(vUv + uTexel * vec2(0.5, 0.5));
  gl_FragColor = vec4(c * 0.25, 1.0);
}
`;
export const BLOOM_UP_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform sampler2D tInput;
uniform vec2 uTexel;
void main() {
  vec3 c = texture2D(tInput, vUv).rgb * 4.0;
  c += texture2D(tInput, vUv + vec2(uTexel.x, 0.0)).rgb * 2.0;
  c += texture2D(tInput, vUv - vec2(uTexel.x, 0.0)).rgb * 2.0;
  c += texture2D(tInput, vUv + vec2(0.0, uTexel.y)).rgb * 2.0;
  c += texture2D(tInput, vUv - vec2(0.0, uTexel.y)).rgb * 2.0;
  c += texture2D(tInput, vUv + uTexel).rgb;
  c += texture2D(tInput, vUv - uTexel).rgb;
  c += texture2D(tInput, vUv + vec2(uTexel.x, -uTexel.y)).rgb;
  c += texture2D(tInput, vUv + vec2(-uTexel.x, uTexel.y)).rgb;
  gl_FragColor = vec4(c / 16.0, 1.0);
}
`;

/** Quarter resolution: open sky smeared away from the sun, so trees cut it. */
export const SHAFTS_FRAGMENT = /* glsl */ `
varying vec2 vUv;
uniform highp sampler2D tOcclusion;
uniform vec2 uSunUv;
uniform float uAspect;
uniform float uFrame;
void main() {
  vec2 step_ = (uSunUv - vUv) * 0.75 / float(SHAFT_SAMPLES);
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFrame * 5.588238, vec2(0.06711056, 0.00583715))));
  vec2 at = vUv + step_ * noise;
  float light = 0.0;
  float weight = 1.0;
  float total = 0.0;
  for (int i = 0; i < SHAFT_SAMPLES; i++) {
    vec2 toSun = (uSunUv - at) * vec2(uAspect, 1.0);
    light += step(400.0, texture2D(tOcclusion, at).b) * exp(-dot(toSun, toSun) * 9.0) * weight;
    total += weight;
    weight *= 0.96;
    at += step_;
  }
  gl_FragColor = vec4(vec3(light / total), 1.0);
}
`;

/**
 * The tonemapping/colorspace chunks do their work because this material is
 * `toneMapped` and draws to the canvas. The LUT lookup maps [0,1] onto texel
 * *centres*, so black and white land exactly on the corner entries.
 */
export const COMPOSITE_FRAGMENT = /* glsl */ `
precision mediump sampler3D;
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tShafts;
uniform mediump sampler3D tLut;
uniform vec2 uTexel;
uniform float uBloom;
uniform vec3 uShaftColor;
uniform float uSharpen;
uniform float uVignette;
varying vec2 vUv;
void main() {
  vec3 color = texture2D(tScene, vUv).rgb;
  if (uSharpen > 0.0) {
    // Gives back what temporal accumulation and the upscale soften. Held
    // inside the neighbourhood's own range, so it cannot ring.
    vec3 n = texture2D(tScene, vUv + vec2(0.0, uTexel.y)).rgb;
    vec3 s = texture2D(tScene, vUv - vec2(0.0, uTexel.y)).rgb;
    vec3 e = texture2D(tScene, vUv + vec2(uTexel.x, 0.0)).rgb;
    vec3 w = texture2D(tScene, vUv - vec2(uTexel.x, 0.0)).rgb;
    vec3 lo = min(color, min(min(n, s), min(e, w)));
    vec3 hi = max(color, max(max(n, s), max(e, w)));
    color = clamp(color + (color - (n + s + e + w) * 0.25) * uSharpen, lo, hi);
  }
  color += texture2D(tBloom, vUv).rgb * uBloom;
  color += texture2D(tShafts, vUv).r * uShaftColor;
  vec2 lens = vUv - 0.5;
  color *= 1.0 - dot(lens, lens) * uVignette;
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float n_ = LUT_SIZE_F;
  vec3 uvw = clamp(gl_FragColor.rgb, 0.0, 1.0) * ((n_ - 1.0) / n_) + 0.5 / n_;
  gl_FragColor.rgb = texture(tLut, uvw).rgb;
  // Under one 8-bit step of static grain: breaks the banding a smooth sky
  // shows once it is quantised, and is invisible as grain.
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  gl_FragColor.rgb += grain / 255.0;
}
`;
