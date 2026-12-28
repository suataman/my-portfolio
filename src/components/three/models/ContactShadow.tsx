"use client";

import { useEffect, useMemo } from "react";
import { CanvasTexture } from "three";

/** A soft dark ellipse under a model: grounds it without a shadow map. */
export function ContactShadow({ width, depth, opacity, ...props }: { width: number; depth: number; opacity: number } & { position: [number, number, number] }) {
  const map = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const c = canvas.getContext("2d")!;
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, "rgba(0,0,0,1)");
    fade.addColorStop(0.55, "rgba(0,0,0,0.55)");
    fade.addColorStop(1, "rgba(0,0,0,0)");
    c.fillStyle = fade;
    c.fillRect(0, 0, 128, 128);
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh {...props} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}
