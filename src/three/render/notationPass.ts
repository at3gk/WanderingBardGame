/**
 * The notation is drawn after the temporal passes, never through them.
 *
 * Temporal anti-aliasing blends each picture with the ones before it and
 * motion blur smears whatever moves; the notes are the one thing in this game
 * that moves and must be read. So the staff ribbon, the glyphs and the hit
 * sparks live on their own layer and are drawn at full resolution over the
 * finished picture.
 *
 * That target has no depth buffer of its own (the scene's is a different
 * size), so these shaders test against the scene's depth texture themselves.
 */
import { Vector2, type IUniform, type Texture } from 'three';

export const NOTATION_LAYER = 1;

/** One set for the page: the pass fills them, the three materials share them. */
export const notationUniforms: {
  uSceneDepth: IUniform<Texture | null>;
  uSceneDepthRow: IUniform<Vector2>;
  uNotationSize: IUniform<Vector2>;
  uNotationOver: IUniform<number>;
} = {
  uSceneDepth: { value: null },
  uSceneDepthRow: { value: new Vector2(-1, -0.2) },
  uNotationSize: { value: new Vector2(1, 1) },
  /** 1 while drawing over the finished picture, 0 inside the scene pass. */
  uNotationOver: { value: 0 },
};

export const NOTATION_CHUNK = /* glsl */ `
uniform highp sampler2D uSceneDepth;
uniform vec2 uSceneDepthRow;
uniform vec2 uNotationSize;
uniform float uNotationOver;

/** 1 in the clear, 0 behind the world. Eased over 4 cm so edges stay soft. */
float notationVisible() {
  if (uNotationOver < 0.5) return 1.0;
  float scene = texture2D(uSceneDepth, gl_FragCoord.xy / uNotationSize).r;
  float there = uSceneDepthRow.y / (scene * 2.0 - 1.0 + uSceneDepthRow.x);
  float here = uSceneDepthRow.y / (gl_FragCoord.z * 2.0 - 1.0 + uSceneDepthRow.x);
  return 1.0 - smoothstep(0.0, 0.04, here - there);
}
`;
