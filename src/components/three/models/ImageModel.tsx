"use client";

import { useMemo, useRef } from "react";
import { CanvasTexture, DoubleSide, ExtrudeGeometry, Shape, SRGBColorSpace, type Group } from "three";
import { SHELL, useModel, type ModelProps } from "./shared";

/** A simple dusk landscape: recognizable as "a photo" at any size and orientation. */
export function photo() {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 512;
  const c = canvas.getContext("2d")!;
  const sky = c.createLinearGradient(0, 0, 0, 400);
  sky.addColorStop(0, "#1d5068");
  sky.addColorStop(0.55, "#6fa7ac");
  sky.addColorStop(1, "#ffd09a");
  c.fillStyle = sky;
  c.fillRect(0, 0, 768, 512);
  c.fillStyle = "#fff0d6";
  c.beginPath();
  c.arc(540, 215, 52, 0, Math.PI * 2);
  c.fill();
  const ridge = (color: string, points: [number, number][]) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 512);
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.lineTo(768, 512);
    c.fill();
  };
  ridge("#4d8790", [[0, 330], [130, 235], [220, 300], [330, 190], [470, 325], [600, 265], [768, 350]]);
  ridge("#275c69", [[0, 420], [110, 350], [240, 415], [400, 320], [560, 420], [680, 365], [768, 400]]);
  ridge("#12394a", [[0, 470], [200, 430], [380, 475], [590, 425], [768, 470]]);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function frameGeometry(w: number, h: number) {
  const r = 0.05;
  const pad = 0.045;
  const [x, y] = [w / 2 + pad, h / 2 + pad];
  const s = new Shape();
  s.moveTo(-x + r, -y).lineTo(x - r, -y).quadraticCurveTo(x, -y, x, -y + r);
  s.lineTo(x, y - r).quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y).quadraticCurveTo(-x, y, -x, y - r);
  s.lineTo(-x, -y + r).quadraticCurveTo(-x, -y, -x + r, -y);
  return new ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 }).translate(0, 0, -0.015);
}

type PrintProps = { w: number; h: number; map: CanvasTexture; crop?: [number, number, number, number] };

/** A framed print, visible from both sides (the back shows the mirrored image). */
export function Print({ w, h, map, crop }: PrintProps) {
  const frame = useMemo(() => frameGeometry(w, h), [w, h]);
  const texture = useMemo(() => {
    if (!crop) return map;
    const t = map.clone();
    t.offset.set(crop[0], crop[1]);
    t.repeat.set(crop[2], crop[3]);
    return t;
  }, [map, crop]);
  return (
    <>
      <mesh geometry={frame}>
        <meshStandardMaterial color={SHELL} roughness={0.5} />
      </mesh>
      {[1, -1].map((side) => (
        <mesh key={side} position-z={side * 0.029}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={texture} side={DoubleSide} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export const CROP: [number, number, number, number] = [0.42, 0.3, 0.5, 0.52];
export const CROP_BOX = { x: 0.36, y: 0.13, w: 1.05, h: 0.73 };

/** Crop marks on the original. */
export function CropMarks({ color }: { color: string }) {
  return [-1, 1].flatMap((sx) =>
    [-1, 1].map((sy) => (
      <group key={`${sx}${sy}`} position={[CROP_BOX.x + (sx * CROP_BOX.w) / 2, CROP_BOX.y + (sy * CROP_BOX.h) / 2, 0.05]}>
        <mesh position-x={-sx * 0.07}>
          <boxGeometry args={[0.16, 0.02, 0.01]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position-y={-sy * 0.07}>
          <boxGeometry args={[0.02, 0.16, 0.01]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
    )),
  );
}

/** Project 4: one photo and the four operations of the app: crop, rotate, flip, resize. */
export function ImageModel({ index, count, palette }: ModelProps) {
  const map = useMemo(() => photo(), []);
  const crop = useRef<Group>(null);
  const rotated = useRef<Group>(null);
  const flipped = useRef<Group>(null);
  const resized = useRef<Group>(null);

  const ref = useModel({ index, count }, (group, { enter, exit, rest }, t, _, { pointer }) => {
    if (!crop.current || !rotated.current || !flipped.current || !resized.current) return;
    const open = enter * (1 - exit);
    const ease = (from: number, to: number) => {
      const k = Math.min(1, Math.max(0, (rest - from) / (to - from)));
      return k * k * (3 - 2 * k);
    };
    group.scale.setScalar(1.12);
    group.position.set(-0.3, (1 - enter) * -0.6 + 0.1, (1 - enter) * -6);
    group.rotation.set(0.12 - pointer.y * 0.07, -0.5 - (1 - enter) * 1.1 + pointer.x * 0.14, 0);
    const float = (k: number) => Math.sin(t * 0.8 + k) * 0.025;
    // Each copy slides out of the original, already transformed
    crop.current.position.set(0.36 + open * 0.62, 0.13 + open * 0.52 + float(0), open * 0.62);
    rotated.current.position.set(open * 1.5, open * -0.42 + float(1.4), open * 0.72);
    rotated.current.rotation.z = -ease(0, 0.5) * (Math.PI / 2);
    flipped.current.position.set(open * -0.72, open * -0.72 + float(2.6), open * 0.8);
    flipped.current.rotation.y = ease(0.05, 0.6) * Math.PI;
    resized.current.position.set(open * 0.42, open * -0.86 + float(4), open * 1.25);
    resized.current.scale.setScalar(1 - ease(0.1, 0.6) * 0.42);
  });

  return (
    <group ref={ref}>
      <Print w={2.1} h={1.4} map={map} />
      <CropMarks color={palette.hud} />
      <group ref={crop}>
        <Print w={CROP_BOX.w} h={CROP_BOX.h} map={map} crop={CROP} />
      </group>
      <group ref={rotated}>
        <Print w={0.93} h={0.62} map={map} />
      </group>
      <group ref={flipped}>
        <Print w={0.93} h={0.62} map={map} />
      </group>
      <group ref={resized}>
        <Print w={0.93} h={0.62} map={map} />
      </group>
    </group>
  );
}
