/** GLSL for the post chain. finishing.ts owns the targets and the order. */

export const SCREEN_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const DEPTH = /* glsl */ `
uniform highp sampler2D tDepth;
/** (m22, m32) of the projection. */
uniform vec2 uDepthRow;
float linearDepth(float d) {
  return uDepthRow.y / (d * 2.0 - 1.0 + uDepthRow.x);
}
`;

const NOISE = /* glsl */ `
/** Interleaved gradient noise: the pattern TAA averages away fastest. */
float ign(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}
`;

const VELOCITY = /* glsl */ `
uniform sampler2D tVelocity;
uniform mat4 uReproject;
/** Screen motion since last frame, in uv. Movers wrote theirs; the still
 *  world's follows from its depth and the two cameras. */
vec2 velocityAt(vec2 uv, float depth) {
  vec4 own = textureLod(tVelocity, uv, 0.0);
  if (own.z > 0.5) return own.xy;
  vec4 before = uReproject * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
  return uv - (before.xy / before.w * 0.5 + 0.5);
}
`;

/* ---- velocity of things that move on their own ------------------------- */

export const VELOCITY_VERTEX = /* glsl */ `
uniform mat4 uModelBefore;
uniform mat4 uViewProjection;
uniform mat4 uViewProjectionBefore;
varying vec4 vNow;
varying vec4 vBefore;
void main() {
  vNow = uViewProjection * modelMatrix * vec4(position, 1.0);
  vBefore = uViewProjectionBefore * uModelBefore * vec4(position, 1.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

/** Keeps only the fragments that are the visible surface. */
export const VELOCITY_FRAGMENT = /* glsl */ `
${DEPTH}
uniform vec2 uSize;
varying vec4 vNow;
varying vec4 vBefore;
void main() {
  float scene = linearDepth(texture2D(tDepth, gl_FragCoord.xy / uSize).r);
  float here = linearDepth(gl_FragCoord.z);
  if (abs(scene - here) > 0.02 + here * 0.006) discard;
  gl_FragColor = vec4((vNow.xy / vNow.w - vBefore.xy / vBefore.w) * 0.5, 1.0, 1.0);
}
`;

/* ---- ambient occlusion and contact shadows ------------------------------ */

export const OCCLUSION_FRAGMENT = /* glsl */ `
${DEPTH}
${NOISE}
uniform vec2 uTexel;
/** (m00, m11) of the projection. */
uniform vec2 uFocal;
uniform vec3 uSunView;
uniform float uSunUp;
uniform float uPhase;
varying vec2 vUv;

vec3 viewAt(vec2 uv) {
  float d = linearDepth(textureLod(tDepth, uv, 0.0).r);
  return vec3((uv * 2.0 - 1.0) * d / uFocal, -d);
}

void main() {
  vec3 p = viewAt(vUv);
  float depth = -p.z;
  // Past this the haze has the picture and a half-metre crease is a pixel.
  float fade = 1.0 - smoothstep(45.0, 80.0, depth);
  if (fade <= 0.0) {
    gl_FragColor = vec4(1.0);
    return;
  }

  // The nearer neighbour on each axis, so normals do not bend over an edge.
  vec3 r = viewAt(vUv + vec2(uTexel.x, 0.0)) - p;
  vec3 l = p - viewAt(vUv - vec2(uTexel.x, 0.0));
  vec3 t = viewAt(vUv + vec2(0.0, uTexel.y)) - p;
  vec3 b = p - viewAt(vUv - vec2(0.0, uTexel.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b));

  float noise = fract(ign(gl_FragCoord.xy) + uPhase * 0.61803);

  // Alchemy-style obscurance over a golden-angle spiral.
  const float RADIUS = 0.65;
  vec2 extent = min(RADIUS * uFocal * 0.5 / depth, vec2(0.14));
  float sum = 0.0;
  for (int i = 0; i < AO_SAMPLES; i++) {
    float f = (float(i) + noise) / float(AO_SAMPLES);
    float a = float(i) * 2.39996 + noise * 6.28318;
    vec3 v = viewAt(vUv + vec2(cos(a), sin(a)) * f * extent) - p;
    float dd = dot(v, v);
    float near = max(0.0, 1.0 - dd / (RADIUS * RADIUS));
    sum += near * max(0.0, dot(v, n) - 0.012 * depth * 0.2 - 0.01) / (sqrt(dd) + 0.02);
  }
  float ao = clamp(1.0 - sum * 1.5 / float(AO_SAMPLES), 0.0, 1.0);

  // Contact: walk toward the sun through the depth buffer. The shadow map's
  // texel is 11 cm; this is what joins a boot to its own shadow.
  float contact = 1.0;
  float facing = smoothstep(0.02, 0.2, dot(n, uSunView));
  if (uSunUp * facing > 0.01) {
    float reach = 0.28 + depth * 0.012;
    vec3 stride = uSunView * reach / float(CONTACT_STEPS);
    vec3 q = p + n * (0.006 + depth * 0.0015) + stride * noise;
    for (int i = 0; i < CONTACT_STEPS; i++) {
      vec2 uv = q.xy * uFocal / -q.z * 0.5 + 0.5;
      if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
      float behind = -q.z - linearDepth(textureLod(tDepth, uv, 0.0).r);
      if (behind > 0.004 + depth * 0.001 && behind < 0.22) {
        contact = 1.0 - (1.0 - float(i) / float(CONTACT_STEPS)) * uSunUp * facing;
        break;
      }
      q += stride;
    }
  }
  gl_FragColor = vec4(mix(1.0, ao, fade), mix(1.0, contact, fade), 1.0, 1.0);
}
`;

export const OCCLUSION_BLUR_FRAGMENT = /* glsl */ `
${DEPTH}
uniform sampler2D tOcclusion;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  float here = linearDepth(textureLod(tDepth, vUv, 0.0).r);
  vec2 sum = vec2(0.0);
  float total = 0.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 uv = vUv + vec2(float(x), float(y)) * uTexel;
      float there = linearDepth(textureLod(tDepth, uv, 0.0).r);
      float w = exp(-abs(there - here) * 12.0 / (0.3 + here * 0.15)) + 1e-4;
      sum += texture2D(tOcclusion, uv).rg * w;
      total += w;
    }
  }
  gl_FragColor = vec4(sum / total, 1.0, 1.0);
}
`;

/* ---- temporal anti-aliasing and upscaling ------------------------------- */

export const TEMPORAL_FRAGMENT = /* glsl */ `
${DEPTH}
${VELOCITY}
uniform sampler2D tScene;
uniform sampler2D tOcclusion;
uniform sampler2D tHistory;
uniform vec2 uSceneSize;
uniform vec2 uOutputSize;
uniform vec2 uJitterUv;
uniform float uOcclusion;
/** 0 live; otherwise this picture's weight in a still being built up. */
uniform float uStill;
uniform float uHistoryValid;
varying vec2 vUv;

const vec3 W = vec3(0.2126, 0.7152, 0.0722);

vec3 toYCoCg(vec3 c) {
  return vec3(dot(c, vec3(0.25, 0.5, 0.25)), dot(c, vec3(0.5, 0.0, -0.5)), dot(c, vec3(-0.25, 0.5, -0.25)));
}
vec3 fromYCoCg(vec3 c) {
  return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z);
}

/** Catmull-Rom in five bilinear taps: history stays sharp when resampled. */
vec3 historyAt(vec2 uv) {
  vec2 p = uv * uOutputSize;
  vec2 c = floor(p - 0.5) + 0.5;
  vec2 f = p - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 w3 = f * f * (-0.5 + 0.5 * f);
  vec2 w12 = w1 + w2;
  vec2 t0 = (c - 1.0) / uOutputSize;
  vec2 t12 = (c + w2 / w12) / uOutputSize;
  vec2 t3 = (c + 2.0) / uOutputSize;
  vec4 s = vec4(textureLod(tHistory, vec2(t12.x, t0.y), 0.0).rgb, 1.0) * (w12.x * w0.y)
    + vec4(textureLod(tHistory, vec2(t0.x, t12.y), 0.0).rgb, 1.0) * (w0.x * w12.y)
    + vec4(textureLod(tHistory, t12, 0.0).rgb, 1.0) * (w12.x * w12.y)
    + vec4(textureLod(tHistory, vec2(t3.x, t12.y), 0.0).rgb, 1.0) * (w3.x * w12.y)
    + vec4(textureLod(tHistory, vec2(t12.x, t3.y), 0.0).rgb, 1.0) * (w12.x * w3.y);
  return max(s.rgb / s.a, vec3(0.0));
}

void main() {
  vec2 at = (vUv + uJitterUv) * uSceneSize;
  ivec2 base = ivec2(floor(at));
  ivec2 last = ivec2(uSceneSize) - 1;

  vec3 current = vec3(0.0);
  float currentWeight = 0.0;
  float nearestWeight = 0.0;
  vec3 mean = vec3(0.0);
  vec3 square = vec3(0.0);
  float closest = 1.0;
  ivec2 closestAt = base;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      ivec2 q = clamp(base + ivec2(x, y), ivec2(0), last);
      vec3 c = min(texelFetch(tScene, q, 0).rgb, vec3(24.0));
      float d = texelFetch(tDepth, q, 0).r;
      if (d < closest) {
        closest = d;
        closestAt = q;
      }
      vec2 off = vec2(base + ivec2(x, y)) + 0.5 - at;
      float w = exp(-2.3 * dot(off, off));
      nearestWeight = max(nearestWeight, w);
      // Weighted by inverse luma so one spark does not own its neighbourhood.
      float hw = w / (1.0 + dot(c, W));
      current += c * hw;
      currentWeight += hw;
      vec3 k = toYCoCg(c / (1.0 + dot(c, W)));
      mean += k;
      square += k * k;
    }
  }
  current /= currentWeight;

  // Occlusion is laid on before accumulation, so history averages its noise.
  // Cooler than grey, like every other shadow here, and never on a light.
  vec2 occ = mix(vec2(1.0), texture2D(tOcclusion, vUv + uJitterUv).rg, uOcclusion);
  occ = mix(occ, vec2(1.0), smoothstep(0.9, 1.8, dot(current, W)));
  vec3 tint = pow(vec3(max(occ.r, 0.02)), vec3(1.08, 1.0, 0.86))
    * mix(vec3(0.46, 0.56, 0.86), vec3(1.0), occ.g);
  current *= tint;
  float shade = dot(tint, W);

  if (uStill > 0.0) {
    vec3 sofar = uStill < 1.0 ? textureLod(tHistory, vUv, 0.0).rgb : vec3(0.0);
    gl_FragColor = vec4(mix(sofar, current, uStill), 1.0);
    return;
  }

  vec2 motion = velocityAt((vec2(closestAt) + 0.5) / uSceneSize - uJitterUv, closest);
  // The mover's own velocity is stored in jittered pixels; read it there.
  vec4 own = texelFetch(tVelocity, closestAt, 0);
  if (own.z > 0.5) motion = own.xy;
  vec2 was = vUv - motion;
  float valid = uHistoryValid
    * step(0.0, was.x) * step(0.0, was.y) * step(was.x, 1.0) * step(was.y, 1.0);

  mean /= 9.0;
  vec3 sigma = sqrt(max(square / 9.0 - mean * mean, vec3(0.0)));
  mean.x *= shade;
  sigma.x *= max(shade, 0.5);

  vec3 history = historyAt(was);
  vec3 h = toYCoCg(history / (1.0 + dot(history, W)));
  vec3 span = sigma * 1.25 + 0.002;
  vec3 off = h - mean;
  vec3 over = abs(off) / span;
  float worst = max(over.x, max(over.y, over.z));
  if (worst > 1.0) h = mean + off / worst;

  // Blend in the same compressed space the clip works in.
  float speed = length(motion * uOutputSize);
  float alpha = mix(0.05, 0.12, nearestWeight) + min(speed * 0.004, 0.1);
  vec3 now = toYCoCg(current / (1.0 + dot(current, W)));
  vec3 blended = fromYCoCg(mix(now, h, (1.0 - alpha) * valid));
  float luma = min(dot(blended, W), 0.97);
  gl_FragColor = vec4(max(blended / (1.0 - luma), vec3(0.0)), 1.0);
}
`;

/* ---- single-frame anti-aliasing and upscaling (low tier) ----------------- */

/**
 * FXAA along the local edge, reading the small scene and writing full size.
 * Works on compressed light, so a lamp's edge smooths like any other.
 */
export const SPATIAL_FRAGMENT = /* glsl */ `
uniform sampler2D tScene;
/** One pixel of the scene, in uv. */
uniform vec2 uTexel;
varying vec2 vUv;
const vec3 W = vec3(0.2126, 0.7152, 0.0722);
vec3 at(vec2 uv) {
  vec3 c = min(textureLod(tScene, uv, 0.0).rgb, vec3(24.0));
  return c / (1.0 + dot(c, W));
}
void main() {
  vec3 here = at(vUv);
  float m = dot(here, W);
  float nw = dot(at(vUv + vec2(-0.5, 0.5) * uTexel), W);
  float ne = dot(at(vUv + vec2(0.5, 0.5) * uTexel), W);
  float sw = dot(at(vUv + vec2(-0.5, -0.5) * uTexel), W);
  float se = dot(at(vUv + vec2(0.5, -0.5) * uTexel), W);
  float low = min(m, min(min(nw, ne), min(sw, se)));
  float high = max(m, max(max(nw, ne), max(sw, se)));
  vec3 c = here;
  if (high - low > max(0.012, high * 0.08)) {
    // Across the brightness gradient, which is along the edge.
    vec2 along = vec2((nw + ne) - (sw + se), (nw + sw) - (ne + se));
    float ease = max((nw + ne + sw + se) * 0.03125, 0.0078);
    along = clamp(along / (min(abs(along.x), abs(along.y)) + ease), -6.0, 6.0) * uTexel;
    vec3 near = 0.5 * (at(vUv - along / 6.0) + at(vUv + along / 6.0));
    vec3 far = near * 0.5 + 0.25 * (at(vUv - along * 0.5) + at(vUv + along * 0.5));
    float l = dot(far, W);
    c = l < low || l > high ? near : far;
  }
  gl_FragColor = vec4(c / (1.0 - min(dot(c, W), 0.97)), 1.0);
}
`;

/* ---- motion blur and sharpening ----------------------------------------- */

export const MOTION_FRAGMENT = /* glsl */ `
${DEPTH}
${VELOCITY}
${NOISE}
uniform sampler2D tResolved;
uniform vec2 uOutputSize;
uniform float uShutter;
uniform float uSharpen;
varying vec2 vUv;
void main() {
  vec3 here = textureLod(tResolved, vUv, 0.0).rgb;
  vec2 px = 1.0 / uOutputSize;

  vec2 v = velocityAt(vUv, textureLod(tDepth, vUv, 0.0).r) * uShutter;
  float speed = length(v * uOutputSize);
  if (speed > 1.0) {
    // Never longer than 2% of the frame: a hint of travel, not a smear.
    float most = 0.02 * uOutputSize.y;
    v *= min(1.0, most / speed);
    float spread = ign(gl_FragCoord.xy) - 0.5;
    vec3 sum = here;
    float total = 1.0;
    for (int i = 0; i < MOTION_TAPS; i++) {
      vec2 uv = vUv + v * ((float(i) + 0.5 + spread) / float(MOTION_TAPS) - 0.5);
      // Things holding still in the frame (the bard) do not smear outward.
      vec2 theirs = velocityAt(uv, textureLod(tDepth, uv, 0.0).r) * uShutter;
      float w = clamp(length(theirs * uOutputSize) / speed, 0.0, 1.0);
      sum += textureLod(tResolved, uv, 0.0).rgb * w;
      total += w;
    }
    gl_FragColor = vec4(sum / total, 1.0);
    return;
  }

  // Win back the softness of accumulating, held inside the neighbours' range.
  vec3 a = textureLod(tResolved, vUv + vec2(px.x, 0.0), 0.0).rgb;
  vec3 b = textureLod(tResolved, vUv - vec2(px.x, 0.0), 0.0).rgb;
  vec3 c = textureLod(tResolved, vUv + vec2(0.0, px.y), 0.0).rgb;
  vec3 d = textureLod(tResolved, vUv - vec2(0.0, px.y), 0.0).rgb;
  vec3 low = min(here, min(min(a, b), min(c, d)));
  vec3 high = max(here, max(max(a, b), max(c, d)));
  vec3 crisp = here + (here - (a + b + c + d) * 0.25) * uSharpen;
  gl_FragColor = vec4(clamp(crisp, low, high), 1.0);
}
`;

/* ---- bloom --------------------------------------------------------------- */

/** Five-tap dual filter, down. The first level also takes the bright pass. */
export const BLOOM_DOWN_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
uniform float uThreshold;
varying vec2 vUv;
vec3 tap(vec2 uv) {
  vec3 c = min(textureLod(tSource, uv, 0.0).rgb, vec3(12.0));
  if (uThreshold > 0.0) {
    float top = max(c.r, max(c.g, c.b));
    float knee = clamp(top - uThreshold * 0.7, 0.0, uThreshold * 0.6);
    knee = knee * knee / (uThreshold * 1.2);
    c *= max(knee, top - uThreshold) / max(top, 1e-4);
    // Karis: a lone bright pixel must not flicker the whole pyramid.
    c /= 1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722)) * 0.5;
  }
  return c;
}
void main() {
  vec3 c = tap(vUv) * 4.0
    + tap(vUv + uTexel) + tap(vUv - uTexel)
    + tap(vUv + vec2(uTexel.x, -uTexel.y)) + tap(vUv + vec2(-uTexel.x, uTexel.y));
  gl_FragColor = vec4(c / 8.0, 1.0);
}
`;

/** Eight-tap tent, up. Drawn additively onto the level above. */
export const BLOOM_UP_FRAGMENT = /* glsl */ `
uniform sampler2D tSource;
uniform vec2 uTexel;
varying vec2 vUv;
void main() {
  vec2 t = uTexel;
  vec3 c = textureLod(tSource, vUv + vec2(t.x * 2.0, 0.0), 0.0).rgb
    + textureLod(tSource, vUv - vec2(t.x * 2.0, 0.0), 0.0).rgb
    + textureLod(tSource, vUv + vec2(0.0, t.y * 2.0), 0.0).rgb
    + textureLod(tSource, vUv - vec2(0.0, t.y * 2.0), 0.0).rgb
    + 2.0 * (textureLod(tSource, vUv + t, 0.0).rgb
    + textureLod(tSource, vUv - t, 0.0).rgb
    + textureLod(tSource, vUv + vec2(t.x, -t.y), 0.0).rgb
    + textureLod(tSource, vUv + vec2(-t.x, t.y), 0.0).rgb);
  gl_FragColor = vec4(c / 12.0, 1.0);
}
`;

/* ---- light shafts -------------------------------------------------------- */

export const SHAFT_FRAGMENT = /* glsl */ `
${NOISE}
uniform highp sampler2D tDepth;
uniform vec2 uSunUv;
uniform float uAspect;
varying vec2 vUv;
void main() {
  vec2 stride = (uSunUv - vUv) / float(SHAFT_TAPS);
  vec2 uv = vUv + stride * ign(gl_FragCoord.xy);
  float open = 0.0;
  for (int i = 0; i < SHAFT_TAPS; i++) {
    float sky = step(0.99999, textureLod(tDepth, clamp(uv, 0.0, 1.0), 0.0).r);
    vec2 d = (uv - uSunUv) * vec2(uAspect, 1.0);
    open += sky * exp(-dot(d, d) * 18.0);
    uv += stride;
  }
  vec2 d = (vUv - uSunUv) * vec2(uAspect, 1.0);
  float strength = open / float(SHAFT_TAPS) * exp(-dot(d, d) * 1.6);
  gl_FragColor = vec4(vec3(strength), 1.0);
}
`;

/* ---- the display transform ----------------------------------------------- */

/**
 * ACES and the sRGB encode through three's own chunks, then the LUT in
 * display space. The lookup maps [0,1] onto texel centres so black and white
 * land on the corner entries.
 */
export const COMPOSITE_FRAGMENT = /* glsl */ `
precision mediump sampler3D;
${NOISE}
uniform sampler2D tScene;
uniform sampler2D tBloom;
uniform sampler2D tShafts;
uniform float uBloom;
uniform vec3 uShaftColor;
uniform float uVignette;
uniform mediump sampler3D tLut;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(tScene, vUv);
  gl_FragColor.rgb += texture2D(tBloom, vUv).rgb * uBloom;
  gl_FragColor.rgb += texture2D(tShafts, vUv).r * uShaftColor;
  vec2 c = vUv - 0.5;
  gl_FragColor.rgb *= 1.0 - uVignette * smoothstep(0.12, 0.55, dot(c, c));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  float n = LUT_SIZE_F;
  vec3 uvw = clamp(gl_FragColor.rgb, 0.0, 1.0) * ((n - 1.0) / n) + 0.5 / n;
  gl_FragColor.rgb = texture(tLut, uvw).rgb;
  // Half a level of dither: a dusk sky has more steps than a screen does.
  gl_FragColor.rgb += (ign(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor.a = 1.0;
}
`;
