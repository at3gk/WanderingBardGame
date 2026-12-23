/**
 * Shadows of the people and animals on the road, and when the world's own
 * shadow map has to be redrawn.
 *
 * The sun's map covers 220 m, so one of its texels is 11 cm: a tree is fine
 * and a shin is nothing. The bard's coat cast a shadow and his legs did not,
 * which left the shadow lying on the road a stride away from him. Figures
 * now cast into a map of their own, fitted to them along the sun's axis. A
 * shadow runs along that axis, so a map as wide as the figure holds the whole
 * of it however low the sun is.
 *
 * That leaves only things that stand still in the big map, so it is redrawn
 * when it goes stale (SunShadowClock) instead of on every frame.
 */
import {
  DepthTexture,
  DoubleSide,
  MeshBasicMaterial,
  MeshDepthMaterial,
  NearestFilter,
  OrthographicCamera,
  Scene,
  Sphere,
  UnsignedIntType,
  Vector3,
  WebGLRenderTarget,
  type InstancedMesh,
  type Mesh,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import type { PainterlyGlobals } from '../painterly';

/** Free of the main camera (0) and the notation (see notationPass.ts). */
const FIGURE_LAYER = 5;
/** Figures further from the bard than this stay in the big map. */
export const FIGURE_REACH_M = 14;
const MAP_SIZE = 1024;
/** Room for the filter to look past a silhouette. */
const MARGIN_M = 0.2;

export interface LightFrame {
  x: number;
  y: number;
  halfWidth: number;
  halfHeight: number;
  /** Extent toward (max) and away from (min) the sun. */
  min: number;
  max: number;
}

/** The box, in light space, that holds every sphere given. */
export function fitLightFrame(
  spheres: readonly { x: number; y: number; z: number; r: number }[],
): LightFrame | null {
  if (spheres.length === 0) return null;
  const lo = [Infinity, Infinity, Infinity];
  const hi = [-Infinity, -Infinity, -Infinity];
  for (const s of spheres) {
    [s.x, s.y, s.z].forEach((v, i) => {
      lo[i] = Math.min(lo[i], v - s.r);
      hi[i] = Math.max(hi[i], v + s.r);
    });
  }
  // Rounded up, so a swinging arm does not rescale the map every frame.
  const half = (i: number) => Math.ceil(((hi[i] - lo[i]) / 2 + MARGIN_M) * 4) / 4;
  return {
    x: (lo[0] + hi[0]) / 2,
    y: (lo[1] + hi[1]) / 2,
    halfWidth: half(0),
    halfHeight: half(1),
    min: lo[2] - MARGIN_M,
    max: hi[2] + MARGIN_M,
  };
}

/**
 * Move `target` onto the shadow map's own grid of texels, as seen from the
 * sun. Every redraw then lands its samples on the same spots of the world,
 * and the edge of a tree's shadow does not hop when the map moves along.
 */
export function snapToTexels(target: Vector3, toSun: Vector3, texelM: number): Vector3 {
  const right = new Vector3(toSun.z, 0, -toSun.x).normalize();
  const up = new Vector3().crossVectors(toSun, right);
  for (const axis of [right, up]) {
    const at = target.dot(axis);
    target.addScaledVector(axis, Math.round(at / texelM) * texelM - at);
  }
  return target;
}

/** Decides when the big map is stale. Pure, so the rules can be tested. */
export class SunShadowClock {
  /** Walked this far: the 220 m the map covers has barely moved. */
  static readonly MOVE_M = 2;
  /** A quarter of a degree: 4 cm at the tip of a ten-metre tree. */
  static readonly TURN_COS = Math.cos((0.25 * Math.PI) / 180);
  /** New scenery streams in without telling anyone. */
  static readonly MAX_AGE_S = 0.5;

  private readonly at = new Vector3(Infinity, 0, 0);
  private readonly direction = new Vector3();
  private age = 0;

  /** True when the map must be redrawn; `direction` is then the one to use. */
  due(target: Vector3, direction: Vector3, dt: number, force = false): boolean {
    this.age += dt;
    // The sky eases the sun by lerping it, so it arrives a little short of unit.
    const turned = this.direction.dot(direction) / (direction.length() || 1) < SunShadowClock.TURN_COS;
    const moved = !(this.at.distanceTo(target) < SunShadowClock.MOVE_M);
    if (!force && !turned && !moved && this.age < SunShadowClock.MAX_AGE_S) return false;
    // Holding the old angle until it matters keeps every edge on the same
    // texels from one redraw to the next.
    if (force || turned) this.direction.copy(direction).normalize();
    this.at.copy(target);
    this.age = 0;
    return true;
  }

  get heldDirection(): Vector3 {
    return this.direction;
  }
}

export class FigureShadow {
  private readonly target: WebGLRenderTarget;
  private readonly camera = new OrthographicCamera();
  private readonly casters = new Scene();
  private readonly depth = new MeshDepthMaterial({ side: DoubleSide, colorWrite: false });
  /** Stands in for a figure in the big map, and draws nothing there. */
  private readonly absent = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  private readonly sphere = new Sphere();
  private readonly toSun = new Vector3();
  private readonly right = new Vector3();
  private readonly up = new Vector3();
  private members = 0;

  constructor(private readonly globals: PainterlyGlobals) {
    const depthTexture = new DepthTexture(MAP_SIZE, MAP_SIZE, UnsignedIntType);
    depthTexture.minFilter = NearestFilter;
    depthTexture.magFilter = NearestFilter;
    this.target = new WebGLRenderTarget(MAP_SIZE, MAP_SIZE, { depthTexture });
    this.casters.overrideMaterial = this.depth;
    this.casters.matrixWorldAutoUpdate = false;
    this.camera.matrixAutoUpdate = false;
    this.camera.layers.set(FIGURE_LAYER);
    globals.uFigureShadow.value = depthTexture;
  }

  /**
   * Draw the map. Returns true when a figure came into or left it, which is
   * when the big map needs redrawing without or with them.
   */
  update(renderer: WebGLRenderer, figures: Object3D, focus: Vector3): boolean {
    const toSun = this.toSun.copy(this.globals.uSunDirection.value).normalize();
    // Light space: right, up, and toward the sun, measured from the focus.
    this.right.set(toSun.z, 0, -toSun.x).normalize();
    this.up.crossVectors(toSun, this.right);

    figures.updateWorldMatrix(true, true);
    const spheres: { x: number; y: number; z: number; r: number }[] = [];
    let members = 0;
    figures.traverseVisible((object) => {
      const mesh = object as Mesh;
      if (!mesh.isMesh) return;
      let near = false;
      if (mesh.castShadow) {
        const own = mesh as unknown as InstancedMesh;
        const bounded = own.isInstancedMesh ? own : mesh.geometry;
        if (!bounded.boundingSphere) bounded.computeBoundingSphere();
        const s = this.sphere.copy(bounded.boundingSphere!).applyMatrix4(mesh.matrixWorld);
        s.center.sub(focus);
        near = s.center.length() < FIGURE_REACH_M;
        if (near) {
          spheres.push({
            x: s.center.dot(this.right),
            y: s.center.dot(this.up),
            z: s.center.dot(toSun),
            r: s.radius,
          });
          members = (Math.imul(members, 31) + mesh.id) | 0;
        }
      }
      if (near) mesh.layers.enable(FIGURE_LAYER);
      else mesh.layers.disable(FIGURE_LAYER);
      mesh.customDepthMaterial = near ? this.absent : undefined;
    });

    const changed = members !== this.members;
    this.members = members;
    const frame = fitLightFrame(spheres);
    this.globals.uFigureFrame.value.x = frame ? 1 : 0;
    if (!frame) return changed;

    const range = frame.max - frame.min;
    const camera = this.camera;
    camera.left = -frame.halfWidth;
    camera.right = frame.halfWidth;
    camera.top = frame.halfHeight;
    camera.bottom = -frame.halfHeight;
    camera.near = 0;
    camera.far = range;
    camera.updateProjectionMatrix();
    camera.matrix
      .makeBasis(this.right, this.up, toSun)
      .setPosition(
        this.right
          .clone()
          .multiplyScalar(frame.x)
          .addScaledVector(this.up, frame.y)
          .addScaledVector(toSun, frame.max)
          .add(focus),
      );
    camera.updateMatrixWorld(true);
    this.globals.uFigureMatrix.value.multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
    this.globals.uFigureFrame.value.set(1, range, 0.5 / frame.halfWidth, 0.5 / frame.halfHeight);

    // Borrowed, not re-parented: the figures still belong to their stage.
    this.casters.children = [figures];
    renderer.setRenderTarget(this.target);
    renderer.render(this.casters, camera);
    renderer.setRenderTarget(null);
    return changed;
  }

  dispose(): void {
    this.casters.children = [];
    this.target.depthTexture?.dispose();
    this.target.dispose();
    this.depth.dispose();
    this.absent.dispose();
  }
}
