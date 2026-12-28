"use client";

import { useEffect, useMemo, useRef } from "react";
import { MathUtils, type Group } from "three";
import { ContactShadow } from "./ContactShadow";
import { CROP, CROP_BOX, CropMarks, photo, Print } from "./ImageModel";
import { useModel, type ModelProps } from "./shared";

/** The original photo, above the camera that took it. */
const SOURCE = { x: -0.98, y: 0.55, scale: 0.82 };
/** Where the four results rest: a 2 × 2 grid with room for the rotated one. */
const CELL = { left: 0.5, right: 1.63, top: 0.55, bottom: -0.56 };
const COPY = { w: 0.88, h: 0.59 };

/** Project 4: a camera, its photo and the four operations of the app: crop, rotate, flip, resize. */
export function CameraScene({ index, count, palette, asset }: ModelProps & { asset: Group }) {
  const map = useMemo(() => photo(), []);
  useEffect(() => () => map.dispose(), [map]);
  const camera = useRef<Group>(null);
  const crop = useRef<Group>(null);
  const rotated = useRef<Group>(null);
  const flipped = useRef<Group>(null);
  const resized = useRef<Group>(null);

  const ref = useModel({ index, count }, (group, { enter, exit, rest }, t, _, { pointer }) => {
    if (!camera.current || !crop.current || !rotated.current || !flipped.current || !resized.current) return;
    const open = enter * (1 - exit);
    const ease = (from: number, to: number) => {
      const k = Math.min(1, Math.max(0, (rest - from) / (to - from)));
      return k * k * (3 - 2 * k);
    };
    group.position.set(0, (1 - enter) * -0.6, (1 - enter) * -6);
    group.rotation.set(0.06 - pointer.y * 0.05, -0.16 - (1 - enter) * 1.1 + pointer.x * 0.1, 0);
    camera.current.rotation.set(0.24, 0.55 + Math.sin(t * 0.4) * 0.08 + pointer.x * 0.1, 0);
    const float = (k: number) => Math.sin(t * 0.8 + k) * 0.02;
    // Each copy slides out of the original, already transformed
    const slide = (target: Group, x: number, y: number, k: number) =>
      target.position.set(
        MathUtils.lerp(SOURCE.x, x, open),
        MathUtils.lerp(SOURCE.y, y, open) + float(k),
        0.06 + k * 0.012,
      );
    slide(crop.current, CELL.left, CELL.top, 0);
    slide(rotated.current, CELL.right, CELL.top, 1.4);
    slide(flipped.current, CELL.left, CELL.bottom, 2.6);
    slide(resized.current, CELL.right, CELL.bottom, 4);
    rotated.current.rotation.z = -ease(0, 0.5) * (Math.PI / 2);
    flipped.current.rotation.y = ease(0.05, 0.6) * Math.PI;
    resized.current.scale.setScalar(1 - ease(0.1, 0.6) * 0.42);
  });

  return (
    <group ref={ref}>
      <group position={[SOURCE.x, SOURCE.y, -0.1]} scale={SOURCE.scale}>
        <Print w={2.1} h={1.4} map={map} />
        <CropMarks color={palette.hud} />
      </group>
      <group ref={camera} position={[-0.98, -0.79, 0.35]}>
        <primitive object={asset} scale={1.75} />
      </group>
      <ContactShadow position={[-0.98, -1.35, 0.35]} width={2.1} depth={1.3} opacity={palette.dark ? 0.55 : 0.25} />
      <group ref={crop}>
        <Print w={COPY.w} h={(COPY.w * CROP_BOX.h) / CROP_BOX.w} map={map} crop={CROP} />
      </group>
      <group ref={rotated}>
        <Print {...COPY} map={map} />
      </group>
      <group ref={flipped}>
        <Print {...COPY} map={map} />
      </group>
      <group ref={resized}>
        <Print {...COPY} map={map} />
      </group>
    </group>
  );
}
