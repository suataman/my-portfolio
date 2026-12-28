import {
  Box3,
  Color,
  Group,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  Vector3,
  type Material,
  type Mesh,
  type MeshPhysicalMaterial,
  type Object3D,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/*
 * The model files in public/models (credits: `modelCredits` in content/data.ts).
 * Nothing here runs before the project scene mounts.
 */

/** A loaded file and the way to free its GPU memory. */
export type Asset<T> = { value: T; dispose: () => void };

export function disposeObject(root: Object3D) {
  root.traverse((object) => {
    const mesh = object as Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry.dispose();
    for (const material of [mesh.material].flat() as Material[]) {
      for (const value of Object.values(material)) {
        if (value instanceof Texture) {
          value.dispose();
        }
      }
      material.dispose();
    }
  });
}

/** Loads a glTF file, centred on the origin with its longest side 1 unit long. */
async function loadGlb(url: string, prepare?: (scene: Group) => void): Promise<Asset<Group>> {
  const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  prepare?.(scene);
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(scene);
  const size = box.getSize(new Vector3());
  scene.position.sub(box.getCenter(new Vector3()));
  const value = new Group();
  value.add(new Group().add(scene));
  value.children[0].scale.setScalar(1 / Math.max(size.x, size.y, size.z));
  return { value, dispose: () => disposeObject(value) };
}

export const loadUav = () => loadGlb("/models/uav.glb");
export const loadHeart = () => loadGlb("/models/heart.glb");
/** A light outline along the silhouette, so the drone stands off the ground below it. */
function addRim(scene: Group) {
  scene.traverse((object) => {
    const material = (object as Mesh).material as Material | undefined;
    if (!material) return;
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.55, 0.85, 0.95) * pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);`,
      );
    };
  });
}

export const loadDrone = () => loadGlb("/models/drone.glb", addRim);

export const loadCamera = () =>
  loadGlb("/models/camera.glb", (scene) => {
    // real transmission costs a second render pass: plain dark glass instead
    scene.traverse((object) => {
      const material = (object as Mesh).material as MeshPhysicalMaterial | undefined;
      if (!material?.transmission) return;
      material.transmission = 0;
      material.transparent = true;
      material.opacity = 0.3;
      material.color = new Color("#1a2a33");
    });
  });

export type Terrain = {
  map: Texture;
  /** Normalised heights, row by row from north to south. */
  heights: Uint16Array;
  columns: number;
  rows: number;
};

/** Grid written together with terrain.bin: 176 × 128 cells. */
const GRID = { columns: 177, rows: 129 };

export async function loadTerrain(): Promise<Asset<Terrain>> {
  // raw bytes, not an image: no canvas and no colour management in the way of the heights
  const [bytes, map] = await Promise.all([
    fetch("/models/terrain.bin").then((r) => {
      if (!r.ok) throw new Error(`terrain.bin: ${r.status}`);
      return r.arrayBuffer();
    }),
    new TextureLoader().loadAsync("/models/terrain.webp"),
  ]);
  const heights = new Uint16Array(bytes);
  if (heights.length !== GRID.columns * GRID.rows) {
    map.dispose();
    throw new Error("terrain.bin: unexpected size");
  }
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  return { value: { map, heights, ...GRID }, dispose: () => map.dispose() };
}
