"use client";

import { useEffect, useRef } from "react";
import { extend, useFrame, useThree } from "@react-three/fiber";
import { stage } from "@/lib/stage";
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  SphereGeometry,
} from "three";
import { HeartModel } from "./models/HeartModel";
import { ImageModel } from "./models/ImageModel";
import type { ModelProps } from "./models/shared";
import { TerrainModel } from "./models/TerrainModel";
import { UavModel } from "./models/UavModel";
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

/** Project slug → model. A featured project without an entry shows its caption and an empty model area. */
const MODELS: Record<string, React.ComponentType<ModelProps>> = {
  "uav-detection-tracking": UavModel,
  "heart-disease-prediction": HeartModel,
  "gps-free-autonomous-flight": TerrainModel,
  "image-processor-webapp": ImageModel,
};

const FOV = 28;
const DISTANCE = 11;
const VIEW_HEIGHT = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
/** Every model is built to fit this box, in scene units. */
const FIT = { w: 4.2, h: 2.7 };

/** Free area for the models, in pixels relative to the canvas. */
export type Area = { x: number; y: number; w: number; h: number; canvasW: number; canvasH: number };

type Props = { slugs: string[]; area: Area; live: boolean; onReady: () => void; onLost: () => void };

/** Smoothed cursor position in -1..1, shared by all models. */
function Pointer() {
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = 1 - (e.clientY / window.innerHeight) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  useFrame((_, delta) => {
    stage.pointer.x = MathUtils.damp(stage.pointer.x, target.x, 3, delta);
    stage.pointer.y = MathUtils.damp(stage.pointer.y, target.y, 3, delta);
  });
  return null;
}
const target = { x: 0, y: 0 };

/** Keeps the models hidden until their shaders are compiled off the main thread, so scrolling never stalls. */
function Warmup({ onReady, children }: { onReady: () => void; children: React.ReactNode }) {
  const group = useRef<Group>(null);
  const { gl, scene, camera, invalidate } = useThree();
  useEffect(() => {
    let alive = true;
    gl.compileAsync(scene, camera).then(() => {
      if (!alive || !group.current) return;
      group.current.visible = true;
      invalidate();
      onReady();
    });
    return () => {
      alive = false;
    };
  }, [gl, scene, camera, invalidate, onReady]);
  return (
    <group ref={group} visible={false}>
      {children}
    </group>
  );
}

export default function ProjectModels({ slugs, area, live, onReady, onLost }: Props) {
  const palette = usePalette();
  const unit = VIEW_HEIGHT / area.canvasH;
  const scale = Math.min((area.w * unit) / FIT.w, (area.h * unit) / FIT.h);
  const x = (area.x + area.w / 2 - area.canvasW / 2) * unit;
  const y = (area.canvasH / 2 - (area.y + area.h / 2)) * unit;

  return (
    <SceneCanvas className="absolute inset-0" fov={FOV} distance={DISTANCE} live={live} onLost={onLost}>
      {/* Blue sky fill, low amber sun from the right, cool rim from behind */}
      <hemisphereLight args={[palette.dark ? "#a9d4e6" : "#ffffff", palette.dark ? "#17323f" : "#b9cdd4", palette.dark ? 1.5 : 2.3]} />
      <directionalLight position={[5, 3.5, 4]} intensity={palette.dark ? 2.6 : 1.9} color="#ffd3a1" />
      <directionalLight position={[-5, 2, -4]} intensity={palette.dark ? 1.8 : 0.8} color="#8fd8e8" />
      <Pointer />
      <Warmup onReady={onReady}>
        <group position={[x, y, 0]} scale={scale}>
          {slugs.map((slug, i) => {
            const Model = MODELS[slug];
            return Model ? <Model key={slug} index={i} count={slugs.length} palette={palette} /> : null;
          })}
        </group>
      </Warmup>
    </SceneCanvas>
  );
}
