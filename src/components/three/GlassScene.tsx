"use client";

import { useEffect, useMemo, useRef } from "react";
import { extend, useFrame, useThree } from "@react-three/fiber";
import { ExtrudeGeometry, Mesh, ShaderMaterial, Shape, Vector2, Vector3 } from "three";
import { fragmentShader, vertexShader } from "./glass-shader";
import { readPalette } from "./palette";
import { SceneCanvas } from "./SceneCanvas";

// Registering only what is used keeps the rest of Three.js out of the bundle
extend({ Mesh });

/** Canvas size relative to the plate, so the tilted corners are not cropped. */
const BLEED = 1.24;
const PLATE = { width: 2, height: 2.5, radius: 0.15 };
const FOV = 30;
const CAMERA_Z = (PLATE.height * BLEED) / 2 / Math.tan((FOV * Math.PI) / 360);

function slabGeometry() {
  const bevel = 0.035;
  const w = PLATE.width / 2 - bevel;
  const h = PLATE.height / 2 - bevel;
  const r = PLATE.radius;
  const shape = new Shape();
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.absarc(w - r, -h + r, r, -Math.PI / 2, 0, false);
  shape.lineTo(w, h - r);
  shape.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
  shape.lineTo(-w + r, h);
  shape.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI, false);
  shape.lineTo(-w, -h + r);
  shape.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5, false);
  const depth = 0.1;
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 5,
    curveSegments: 14,
  });
  // Front face at z = 0, where the camera framing is calculated
  return geometry.translate(0, 0, -depth - bevel);
}

/** The shader works directly in display space, so no color management here. */
function setHex(target: Vector3, hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  target.set(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function createMaterial() {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uBg: { value: new Vector3() },
      uSurface: { value: new Vector3() },
      uHud: { value: new Vector3() },
      uWarm: { value: new Vector3() },
      uLight: { value: new Vector2(-1.5, 1.7) },
    },
  });
}

function syncTheme({ uniforms }: ShaderMaterial) {
  const palette = readPalette();
  setHex(uniforms.uBg.value, palette.bg);
  setHex(uniforms.uSurface.value, palette.surface);
  setHex(uniforms.uHud.value, palette.hud);
  setHex(uniforms.uWarm.value, palette.dark ? "#ffb765" : "#ffd9ad");
}

function GlassSlab() {
  const geometry = useMemo(() => slabGeometry(), []);
  const material = useMemo(() => createMaterial(), []);
  const mesh = useRef<Mesh>(null);
  const invalidate = useThree((s) => s.invalidate);
  const canvas = useThree((s) => s.gl.domElement);
  const target = useRef({ rx: 0.05, ry: -0.12, lx: 0.55, ly: 0.75 });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (window.scrollY > window.innerHeight) return;
      const box = canvas.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = 0.5 - (e.clientY - box.top) / box.height;
      target.current = {
        ry: ((e.clientX / window.innerWidth) * 2 - 1) * 0.24,
        rx: ((e.clientY / window.innerHeight) * 2 - 1) * 0.15,
        lx: Math.max(-1.5, Math.min(1.5, x * PLATE.width * BLEED)),
        ly: Math.max(-1.6, Math.min(1.6, y * PLATE.height * BLEED)),
      };
      invalidate();
    };
    const theme = new MutationObserver(() => {
      syncTheme(material);
      invalidate();
    });
    theme.observe(document.documentElement, { attributeFilter: ["class"] });
    syncTheme(material);
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      theme.disconnect();
      window.removeEventListener("pointermove", onMove);
    };
  }, [canvas, invalidate, material]);

  useFrame((_, delta) => {
    if (!mesh.current) return;
    // Clamped: after an idle pause the first delta can be seconds long
    const k = 1 - Math.exp(-Math.min(delta, 1 / 30) * 5);
    const { rotation } = mesh.current;
    const light = mesh.current.material as ShaderMaterial;
    const l = light.uniforms.uLight.value as Vector2;
    const t = target.current;
    const rest = Math.abs(t.rx - rotation.x) + Math.abs(t.ry - rotation.y) + Math.abs(t.lx - l.x) + Math.abs(t.ly - l.y);
    rotation.x += (t.rx - rotation.x) * k;
    rotation.y += (t.ry - rotation.y) * k;
    l.set(l.x + (t.lx - l.x) * k, l.y + (t.ly - l.y) * k);
    // Render on demand: the loop stops as soon as the slab settles
    if (rest > 0.002) invalidate();
  });

  return <mesh ref={mesh} geometry={geometry} material={material} />;
}

/** The hero's glass slab. Fills its parent and calls `onReady` once the first frame is on screen. */
export default function GlassScene({ onReady, onLost }: { onReady: () => void; onLost: () => void }) {
  return (
    <SceneCanvas className="absolute -inset-[12%]" fov={FOV} distance={CAMERA_Z} onReady={onReady} onLost={onLost}>
      <GlassSlab />
    </SceneCanvas>
  );
}
