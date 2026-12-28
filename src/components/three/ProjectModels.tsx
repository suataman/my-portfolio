"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { extend, useFrame, useThree } from "@react-three/fiber";
import { stage } from "@/lib/stage";
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HalfFloatType,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PlaneGeometry,
  PMREMGenerator,
  SphereGeometry,
  ShaderMaterial,
  Texture,
  WebGLRenderTarget,
  type Camera,
  type Material,
  type WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { loadCamera, loadDrone, loadHeart, loadTerrain, loadUav, type Asset } from "./load-models";
import { CameraScene } from "./models/CameraScene";
import { DroneScene } from "./models/DroneScene";
import { HeartModel } from "./models/HeartModel";
import { HeartScene } from "./models/HeartScene";
import { ImageModel } from "./models/ImageModel";
import type { ModelProps } from "./models/shared";
import { TerrainModel } from "./models/TerrainModel";
import { UavModel } from "./models/UavModel";
import { UavScene } from "./models/UavScene";
import { usePalette } from "./palette";
import { SceneCanvas } from "./SceneCanvas";

extend({
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
});

/**
 * Project slug → model. `load` fetches the files; if it fails, `Fallback` (drawn
 * in code) takes its place. A featured project without an entry shows its caption
 * and an empty model area.
 */
type Entry = {
  load: () => Promise<Asset<React.ComponentType<ModelProps>>>;
  Fallback: React.ComponentType<ModelProps>;
};

/** Binds a loaded asset to the scene that shows it. */
async function scene<T>(
  load: Promise<Asset<T>>,
  Scene: React.ComponentType<ModelProps & { asset: T }>,
): Promise<Asset<React.ComponentType<ModelProps>>> {
  const { value, dispose } = await load;
  return { value: (props) => <Scene {...props} asset={value} />, dispose };
}

async function droneScene(): Promise<Asset<React.ComponentType<ModelProps>>> {
  const [drone, terrain] = await Promise.allSettled([loadDrone(), loadTerrain()]);
  if (drone.status === "fulfilled" && terrain.status === "fulfilled") {
    return {
      value: (props) => <DroneScene {...props} asset={drone.value.value} terrain={terrain.value.value} />,
      dispose: () => {
        drone.value.dispose();
        terrain.value.dispose();
      },
    };
  }
  if (drone.status === "fulfilled") drone.value.dispose();
  if (terrain.status === "fulfilled") terrain.value.dispose();
  throw new Error("drone scene: files missing");
}

const MODELS: Record<string, Entry> = {
  "uav-detection-tracking": { load: () => scene(loadUav(), UavScene), Fallback: UavModel },
  "heart-disease-prediction": { load: () => scene(loadHeart(), HeartScene), Fallback: HeartModel },
  "gps-free-autonomous-flight": { load: droneScene, Fallback: TerrainModel },
  "image-processor-webapp": { load: () => scene(loadCamera(), CameraScene), Fallback: ImageModel },
};

type Loaded = Record<string, React.ComponentType<ModelProps>>;

/** Loads every model once per mount; undefined until all have arrived or failed. */
function useModels(slugs: string[]) {
  const [models, setModels] = useState<Loaded>();
  const key = slugs.join();
  useEffect(() => {
    let alive = true;
    const disposers: (() => void)[] = [];
    const found = key.split(",").filter((slug) => MODELS[slug]);
    void Promise.all(
      found.map(async (slug) => {
        try {
          const asset = await MODELS[slug].load();
          if (alive) disposers.push(asset.dispose);
          else asset.dispose();
          return [slug, asset.value] as const;
        } catch (error) {
          console.warn(`3D model of ${slug} not loaded`, error);
          return [slug, MODELS[slug].Fallback] as const;
        }
      }),
    ).then((entries) => alive && setModels(Object.fromEntries(entries)));
    return () => {
      alive = false;
      disposers.forEach((dispose) => dispose());
    };
  }, [key]);
  return models;
}

/**
 * Compiles, off the main thread, the programs the generator needs to bake `room`.
 * A first pass with drawing switched off only collects the materials it would draw.
 */
function compileStudio(gl: WebGLRenderer, generator: PMREMGenerator, room: RoomEnvironment, camera: Camera) {
  const passes = new Map<Material, Mesh>();
  const { render } = gl;
  gl.render = (object) =>
    object.traverse((child) => {
      const { geometry, material } = child as Mesh;
      if (material instanceof ShaderMaterial) passes.set(material, new Mesh(geometry, material));
    });
  try {
    generator.fromScene(room, 0.04).dispose();
  } finally {
    gl.render = render;
  }
  // baking draws into a target, which takes other programs than drawing to the screen
  const probe = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  gl.setRenderTarget(probe);
  const compiled = [room, ...passes.values()].map((object) => gl.compileAsync(object, camera));
  gl.setRenderTarget(null);
  return Promise.all(compiled).finally(() => probe.dispose());
}

/** Soft studio light from a generated room, for reflections and fill. */
function Studio({ intensity, onReady }: { intensity: number; onReady: () => void }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, scene, camera } = get();
    // reading each program's log blocks the main thread until the driver has finished it
    gl.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    let alive = true;
    let environment: WebGLRenderTarget | undefined;
    const room = new RoomEnvironment();
    const generator = new PMREMGenerator(gl);
    const free = () => {
      room.dispose();
      generator.dispose();
    };
    void compileStudio(gl, generator, room, camera).then(() => {
      if (alive) {
        environment = generator.fromScene(room, 0.04);
        scene.environment = environment.texture;
        onReady();
      }
      free();
    });
    return () => {
      alive = false;
      scene.environment = null;
      environment?.dispose();
    };
  }, [get, onReady]);
  useLayoutEffect(() => {
    const { scene, invalidate } = get();
    scene.environmentIntensity = intensity;
    invalidate();
  }, [get, intensity]);
  return null;
}

const FOV = 28;
const DISTANCE = 11;
const VIEW_HEIGHT = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
/** Every model is built to fit this box, in scene units. */
const FIT = { w: 4.2, h: 2.7 };

/** Free area for the models, in pixels relative to the canvas. */
export type Area = { x: number; y: number; w: number; h: number; canvasW: number; canvasH: number };

type Props = { slugs: string[]; area: Area; live: boolean; onReady: () => void; onLost: () => void };

/** How fast the model clock catches up with the scroll: settled in about 0.2 s. */
const FOLLOW = 18;

/**
 * Advances the shared clock and the smoothed cursor position (-1..1). Must stay
 * before the models, so they read this frame's values. Own `elapsed` time,
 * because R3F restarts its clock whenever the canvas pauses and resumes.
 */
function Clock() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  useFrame((_, delta) => {
    stage.elapsed += Math.min(delta, 1 / 30);
    stage.time = MathUtils.damp(stage.time, stage.target, FOLLOW, Math.min(delta, 0.1));
    if (Math.abs(stage.time - stage.target) < 0.002) stage.time = stage.target;
    stage.pointer.x = MathUtils.damp(stage.pointer.x, target.x, 3, delta);
    stage.pointer.y = MathUtils.damp(stage.pointer.y, target.y, 3, delta);
  });
  return null;
}
const target = { x: 0, y: 0 };

/** Keeps the models hidden until their shaders are compiled off the main thread, so scrolling never stalls. */
function Warmup({ onReady, children }: { onReady: () => void; children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const get = useThree((state) => state.get);
  useEffect(() => {
    let alive = true;
    const { gl, scene, camera, invalidate } = get();
    gl.compileAsync(scene, camera).then(async () => {
      // one texture upload per frame, so no model stalls the first time it scrolls in
      const textures = new Set<Texture>();
      scene.traverse((object) => {
        const { material } = object as Mesh;
        for (const value of Object.values(material ?? {})) if (value instanceof Texture) textures.add(value);
      });
      for (const texture of textures) {
        if (!alive) return;
        gl.initTexture(texture);
        await new Promise(requestAnimationFrame);
      }
      if (!alive || !group.current) return;
      group.current.visible = true;
      invalidate();
      onReady();
    });
    return () => {
      alive = false;
    };
  }, [get, onReady]);
  return (
    <group ref={group} visible={false}>
      {children}
    </group>
  );
}

export default function ProjectModels({ slugs, area, live, onReady, onLost }: Props) {
  const palette = usePalette();
  const models = useModels(slugs);
  const [lit, setLit] = useState(false);
  const onLit = useCallback(() => setLit(true), []);
  const unit = VIEW_HEIGHT / area.canvasH;
  const scale = Math.min((area.w * unit) / FIT.w, (area.h * unit) / FIT.h);
  const x = (area.x + area.w / 2 - area.canvasW / 2) * unit;
  const y = (area.canvasH / 2 - (area.y + area.h / 2)) * unit;

  return (
    <SceneCanvas
      className="absolute inset-0"
      fov={FOV}
      distance={DISTANCE}
      toneMapping={NeutralToneMapping}
      live={live}
      onLost={onLost}
    >
      {/* studio fill, warm key from the upper right, cool rim from behind */}
      <Studio intensity={palette.dark ? 0.75 : 1} onReady={onLit} />
      <directionalLight position={[5, 4, 4]} intensity={palette.dark ? 2.2 : 1.8} color="#ffe2bd" />
      <directionalLight position={[-5, 2.5, -4]} intensity={palette.dark ? 2.2 : 0.9} color="#9fdcea" />
      <Clock />
      {models && lit && (
        <Warmup onReady={onReady}>
          <group position={[x, y, 0]} scale={scale}>
            {slugs.map((slug, i) => {
              const Model = models[slug];
              return Model ? <Model key={slug} index={i} count={slugs.length} palette={palette} /> : null;
            })}
          </group>
        </Warmup>
      )}
    </SceneCanvas>
  );
}
